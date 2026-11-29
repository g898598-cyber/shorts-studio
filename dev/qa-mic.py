#!/usr/bin/env python3
"""내 목소리 '녹음'(마이크) 경로 + 화면 검수.

가짜 마이크(크롬 --use-file-for-fake-audio-capture)로 15초를 녹음해
그 소리가 저장 영상에 실제로 들어가는지 상관계수로 확인하고,
말소리 패널·모바일 화면 캡처를 남긴다.

실행:
  LD_LIBRARY_PATH=/workspace/.tmp/browserlibs:/workspace/.tmp/browserlibs/nss python3 dev/qa-mic.py
준비물: /tmp/fake-mic.wav (48kHz 모노, 15초)
"""
import json
import os
import sys
import http.server
import socketserver
import threading
from playwright.sync_api import sync_playwright
import numpy as np
from importlib.machinery import SourceFileLoader

HERE = os.path.dirname(os.path.abspath(__file__))
qa = SourceFileLoader("qa", os.path.join(HERE, "qa-audio.py")).load_module()
APP = qa.APP
DOWNLOADS = qa.DOWNLOADS
SHOTS = qa.SHOTS
PORT = 8773
OUT = os.path.join(DOWNLOADS, "쌈둥하우스_내목소리녹음_테스트.webm")
FAKE_MIC = "/tmp/fake-mic.wav"


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def __init__(self, *a, **kw):
        super().__init__(*a, directory=APP, **kw)


def main():
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(("127.0.0.1", PORT), Quiet)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    if os.path.exists(OUT):
        os.remove(OUT)
    R = {}
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=[
            "--autoplay-policy=no-user-gesture-required",
            "--use-fake-ui-for-media-stream",
            "--use-fake-device-for-media-stream",
            f"--use-file-for-fake-audio-capture={FAKE_MIC}",
        ])
        ctx = b.new_context(viewport={"width": 1280, "height": 900}, accept_downloads=True,
                            permissions=["microphone"])
        p = ctx.new_page()
        errs, perrs = [], []
        p.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        p.on("pageerror", lambda e: perrs.append(str(e)))
        p.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="networkidle")
        p.fill("#pinInput", "1124")
        p.wait_for_timeout(1000)
        p.fill("#productName", "수분 크림 50ml")
        p.click("#generateBtn")
        p.wait_for_timeout(400)
        p.click('.demo-card[data-demo="d4"]')
        p.wait_for_timeout(300)
        p.click("#demoToStage")
        p.wait_for_timeout(900)

        # 패널 · 스튜디오 캡처
        p.locator("#audioPanel").screenshot(path=os.path.join(SHOTS, "audio_panel_pc.png"))
        p.locator("#step4 .studio").screenshot(path=os.path.join(SHOTS, "audio_studio_pc.png"))

        # 마이크 녹음
        p.click("#micBtn")
        p.wait_for_timeout(600)
        R["recording_ui"] = p.evaluate("""() => ({
          btn: document.getElementById('micBtn').textContent,
          meter: document.getElementById('audioMeterLabel').textContent
        })""")
        p.wait_for_timeout(15500)
        R["after_recording"] = p.evaluate("""async () => {
          const s = window.ShortsStudio.state;
          const vt = s.audio.voiceTrack;
          let info = { hasTrack: window.ShortsStudio.audio.hasTrack(), source: window.ShortsStudio.audio.source(),
                       btn: document.getElementById('micBtn').textContent };
          if (vt) {
            const blob = await (await fetch(vt.url)).blob();
            info.bytes = blob.size;
            info.type = blob.type;
            try {
              const ac = new AudioContext();
              const buf = await ac.decodeAudioData(await blob.arrayBuffer());
              const d = buf.getChannelData(0);
              let sum = 0, peak = 0;
              for (let i = 0; i < d.length; i++) { sum += d[i] * d[i]; peak = Math.max(peak, Math.abs(d[i])); }
              info.seconds = +buf.duration.toFixed(2);
              info.rms_db = +(20 * Math.log10(Math.sqrt(sum / d.length) || 1e-9)).toFixed(1);
              info.peak_db = +(20 * Math.log10(peak || 1e-9)).toFixed(1);
            } catch (e) { info.decode_error = String(e); }
          }
          return info;
        }""")
        p.locator("#audioPanel").screenshot(path=os.path.join(SHOTS, "audio_panel_recorded.png"))

        try:
            with p.expect_download(timeout=60000) as dl:
                p.click("#exportBtn")
            dl.value.save_as(OUT)
            R["saved"] = OUT
        except Exception as e:
            R["download_error"] = str(e)
        p.wait_for_timeout(1200)

        # 모바일 화면
        m = b.new_context(viewport={"width": 414, "height": 896}, accept_downloads=False, is_mobile=True)
        mp = m.new_page()
        mp.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="networkidle")
        mp.fill("#pinInput", "1124")
        mp.wait_for_timeout(1200)
        mp.locator("#audioPanel").screenshot(path=os.path.join(SHOTS, "audio_panel_mobile.png"))
        mp.evaluate("document.getElementById('audioPanel').scrollIntoView({block:'center'})")
        mp.wait_for_timeout(400)
        mp.screenshot(path=os.path.join(SHOTS, "audio_mobile_full.png"))

        R["console_errors"] = errs
        R["page_errors"] = perrs
        b.close()
    httpd.shutdown()

    if os.path.exists(OUT):
        R["file"] = qa.probe(OUT)
        R["loudness"] = qa.loudness(OUT)
        R["stage_rms"] = qa.per_stage_rms(OUT)
        # 가짜 마이크 소리(demo-d5-hook 반복)가 0초부터 들어갔는지
        mix = qa.decode_mono(OUT)
        clip = qa.decode_mono(os.path.join(APP, "assets", "audio", "demo-d5-hook.mp3"))
        a = qa.envelope(clip)[:180]
        seg = qa.envelope(mix)[:300]
        best = 0.0
        for lag in range(0, 30):
            bb = seg[lag:lag + len(a)]
            n = min(len(a), len(bb))
            x, y = a[:n] - a[:n].mean(), bb[:n] - bb[:n].mean()
            r = float(np.dot(x, y) / ((np.linalg.norm(x) * np.linalg.norm(y)) or 1e-9))
            best = max(best, r)
        R["mic_voice_corr"] = round(best, 3)
        # 15초 전체가 마이크 소리로 차 있는지(구간별 음량)
        R["mic_rms_tail"] = qa.rms_window(OUT, 13.0, 1.5)
    print(json.dumps(R, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
