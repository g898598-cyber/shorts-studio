#!/usr/bin/env python3
"""내 목소리(음성 파일) 경로 검수 — 올린 음성이 BGM과 함께 영상에 녹음되는지.

실행:
  LD_LIBRARY_PATH=/workspace/.tmp/browserlibs:/workspace/.tmp/browserlibs/nss python3 dev/qa-voice-upload.py
결과: downloads/쌈둥하우스_내목소리_테스트.webm + 상관계수 JSON
"""
import json
import os
import sys
import http.server
import socketserver
import threading
from playwright.sync_api import sync_playwright
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from importlib.machinery import SourceFileLoader
qa = SourceFileLoader("qa", os.path.join(os.path.dirname(os.path.abspath(__file__)), "qa-audio.py")).load_module()

HERE = qa.HERE
APP = qa.APP
DOWNLOADS = qa.DOWNLOADS
PORT = 8772
OUT = os.path.join(DOWNLOADS, os.environ.get("OUT_NAME", "쌈둥하우스_내목소리_테스트.webm"))
VOICE_SRC = os.environ.get("VOICE_SRC", os.path.join(APP, "assets", "audio", "demo-d5-hook.mp3"))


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
        b = pw.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        ctx = b.new_context(viewport={"width": 1280, "height": 900}, accept_downloads=True)
        p = ctx.new_page()
        errs, perrs = [], []
        p.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        p.on("pageerror", lambda e: perrs.append(str(e)))
        p.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="networkidle")
        p.fill("#pinInput", "1124")
        p.wait_for_timeout(1000)
        p.fill("#productName", "국산 참기름 180ml")
        p.click("#generateBtn")
        p.wait_for_timeout(400)
        p.click('.demo-card[data-demo="d5"]')
        p.wait_for_timeout(300)
        p.click("#demoToStage")
        p.wait_for_timeout(900)
        R["before_mode"] = p.evaluate("() => window.ShortsStudio.audio.mode()")

        p.set_input_files("#voiceFileInput", VOICE_SRC)
        p.wait_for_timeout(900)
        R["after_upload"] = p.evaluate("""() => ({
          mode: window.ShortsStudio.audio.mode(),
          source: window.ShortsStudio.audio.source(),
          hasTrack: window.ShortsStudio.audio.hasTrack(),
          label: document.getElementById('voiceTrackName').textContent
        })""")


        try:
            with p.expect_download(timeout=60000) as dl:
                p.click("#exportBtn")
            dl.value.save_as(OUT)
            R["saved"] = OUT
        except Exception as e:
            R["download_error"] = str(e)
        p.wait_for_timeout(1000)
        R["console_errors"] = errs
        R["page_errors"] = perrs
        b.close()
    httpd.shutdown()

    if os.path.exists(OUT):
        R["file"] = qa.probe(OUT)
        R["loudness"] = qa.loudness(OUT)
        R["stage_rms"] = qa.per_stage_rms(OUT)
        # 올린 음성(d5-hook)이 0초부터 그대로 들어갔는지
        mix = qa.decode_mono(OUT)
        clip = qa.decode_mono(VOICE_SRC)
        a = qa.envelope(clip)[:200]
        seg = qa.envelope(mix)[:400]
        best = 0.0
        for lag in range(0, 40):
            bb = seg[lag:lag + len(a)]
            n = min(len(a), len(bb))
            x, y = a[:n] - a[:n].mean(), bb[:n] - bb[:n].mean()
            r = float(np.dot(x, y) / ((np.linalg.norm(x) * np.linalg.norm(y)) or 1e-9))
            best = max(best, r)
        R["uploaded_voice_corr"] = round(best, 3)
    print(json.dumps(R, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
