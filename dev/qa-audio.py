#!/usr/bin/env python3
"""말소리·BGM 검수 — 로컬 서버로 앱을 띄워 데모 영상을 실제로 내보내고 오디오 스트림·음량·구간별 소리를 확인한다.

실행:
  LD_LIBRARY_PATH=/workspace/.tmp/browserlibs:/workspace/.tmp/browserlibs/nss python3 dev/qa-audio.py
결과:
  downloads/쌈둥하우스_비타민C세럼_AI데모_말소리_15초.webm  (앱이 실제로 저장한 파일)
  shots/audio_*.png                                        (화면 캡처)
  JSON 요약을 표준출력에 적는다.
"""
import json
import os
import re
import subprocess
import sys
import threading
import http.server
import socketserver
from playwright.sync_api import sync_playwright
import imageio_ffmpeg
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(HERE)
ROOT = os.path.dirname(os.path.dirname(APP))
SHOTS = os.path.join(APP, "shots")
DOWNLOADS = os.path.join(ROOT, "downloads")
PORT = 8771
BASE_URL = os.environ.get("BASE_URL")  # 지정하면 라이브(GitHub Pages)를 그대로 검수
OUT_NAME = "쌈둥하우스_비타민C세럼_AI데모_말소리_15초.webm"
FF = imageio_ffmpeg.get_ffmpeg_exe()


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def __init__(self, *a, **kw):
        super().__init__(*a, directory=APP, **kw)


def serve():
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(("127.0.0.1", PORT), Quiet)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def ff(args):
    p = subprocess.run([FF, "-hide_banner", "-nostats"] + args, capture_output=True, text=True)
    return p.stderr


def probe(path):
    err = ff(["-i", path])
    info = {}
    m = re.search(r"Duration:\s*(\d+:\d+:\d+\.\d+)", err)
    info["duration_header"] = m.group(1) if m else None
    info["video"] = bool(re.search(r"Stream #\d+:\d+.*: Video:", err))
    info["audio"] = bool(re.search(r"Stream #\d+:\d+.*: Audio:", err))
    m = re.search(r"Video: ([^\n]+)", err)
    info["video_codec"] = m.group(1).strip() if m else None
    m = re.search(r"Audio: ([^\n]+)", err)
    info["audio_codec"] = m.group(1).strip() if m else None
    info["size"] = os.path.getsize(path) if os.path.exists(path) else 0
    # MediaRecorder webm은 헤더에 길이가 없어 디코딩해서 실제 길이를 잰다
    err2 = ff(["-i", path, "-f", "null", "-"])
    m = re.search(r"time=(\d+:\d+:\d+\.\d+)", err2)
    info["decoded_duration"] = m.group(1) if m else None
    if info["decoded_duration"]:
        h, mi, s = info["decoded_duration"].split(":")
        info["seconds"] = round(int(h) * 3600 + int(mi) * 60 + float(s), 2)
    return info


def loudness(path):
    err = ff(["-i", path, "-af", "volumedetect", "-f", "null", "-"])
    out = {}
    for k in ("mean_volume", "max_volume"):
        m = re.search(k + r":\s*(-?[\d.]+) dB", err)
        out[k] = float(m.group(1)) if m else None
    x = decode_mono(path, 48000)
    rms = float(np.sqrt(np.mean(x * x))) if len(x) else 0.0
    out["rms_db_full"] = round(20 * np.log10(rms) if rms > 0 else -999.0, 1)
    out["peak_db_full"] = round(20 * np.log10(float(np.max(np.abs(x))) or 1e-12), 1) if len(x) else None
    out["decoded_seconds"] = round(len(x) / 48000, 2)
    return out


def per_stage_rms(path):
    """2·4·6·3초 구간별 평균 음량 — 말소리가 그 구간에 실제로 들어갔는지.
    (webm은 헤더에 길이가 없어 -ss 탐색이 어긋난다. 통째로 디코딩해 구간을 자른다.)"""
    x = decode_mono(path, 48000)
    out = []
    for s, d in [(0, 2), (2, 4), (6, 6), (12, 3)]:
        seg = x[int(s * 48000): int((s + d) * 48000)]
        rms = float(np.sqrt(np.mean(seg * seg))) if len(seg) else 0.0
        out.append({"start": s, "dur": d, "mean_db": round(20 * np.log10(rms) if rms > 0 else -999.0, 1)})
    return out


def decode_mono(path, sr=16000):
    """파일을 sr Hz 모노 float32로 디코딩 (웹소스/영상 공통)."""
    p = subprocess.run([FF, "-hide_banner", "-loglevel", "error", "-i", path, "-ac", "1", "-ar", str(sr),
                        "-f", "s16le", "-"], capture_output=True)
    return np.frombuffer(p.stdout, dtype="<i2").astype(np.float32) / 32768.0


def envelope(x, sr=16000, win_ms=20):
    w = int(sr * win_ms / 1000)
    n = len(x) // w * w
    if n == 0:
        return np.zeros(0, dtype=np.float32)
    return np.abs(x[:n]).reshape(-1, w).mean(axis=1)


def verify_narration(path, demo_id="d1", sr=16000):
    """추출한 영상 오디오에서 내장 성우 MP3와 같은 파형이 그 구간에 있는지 상관으로 확인."""
    mix = decode_mono(path, sr)
    mix_env = envelope(mix, sr)
    rows = []
    stage_start = 0
    for stage, sec in [("hook", 2), ("empathy", 4), ("solve", 6), ("cta", 3)]:
        clip_path = os.path.join(APP, "assets", "audio", f"demo-{demo_id}-{stage}.mp3")
        clip = decode_mono(clip_path, sr)
        cenv = envelope(clip, sr)
        seg = mix_env[int(stage_start * 50): int((stage_start + sec) * 50)]
        best, best_lag = 0.0, 0
        for lag in range(-8, 9):  # ±160ms
            a = cenv[: len(seg) - max(0, lag)] if lag >= 0 else cenv[-lag:]
            b = seg[max(0, lag):] if lag >= 0 else seg[: len(seg) + lag]
            n = min(len(a), len(b))
            if n < 20:
                continue
            a, b = a[:n] - a[:n].mean(), b[:n] - b[:n].mean()
            d = (np.linalg.norm(a) * np.linalg.norm(b)) or 1e-9
            r = float(np.dot(a, b) / d)
            if r > best:
                best, best_lag = r, lag
        rows.append({"stage": stage, "corr": round(best, 3), "lag_ms": int(best_lag * 20),
                     "clip_sec": round(len(clip) / sr, 2)})
        stage_start += sec
    return rows


def rms_window(path, start, dur, sr=48000):
    x = decode_mono(path, sr)
    seg = x[int(start * sr): int((start + dur) * sr)]
    if not len(seg):
        return None
    rms = float(np.sqrt(np.mean(seg * seg)))
    return round(20 * np.log10(rms) if rms > 0 else -999.0, 1)


def main():
    os.makedirs(DOWNLOADS, exist_ok=True)
    os.makedirs(SHOTS, exist_ok=True)
    httpd = serve() if not BASE_URL else None
    url = (BASE_URL or f"http://127.0.0.1:{PORT}/") + ("index.html" if not BASE_URL else "")
    R = {"http": {"code": 200}, "url": url}
    target = os.path.join(DOWNLOADS, OUT_NAME)
    if os.path.exists(target):
        os.remove(target)

    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        ctx = b.new_context(viewport={"width": 1280, "height": 900}, device_scale_factor=1, accept_downloads=True)
        p = ctx.new_page()
        errs, perrs, reqfail = [], [], []
        p.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        p.on("pageerror", lambda e: perrs.append(str(e)))
        p.on("requestfailed", lambda r: reqfail.append(f"{r.url} {r.failure}"))

        p.goto(url, wait_until="networkidle")
        p.wait_for_timeout(600)
        p.fill("#pinInput", "1124")
        p.wait_for_timeout(1200)
        R["unlocked"] = p.evaluate("!document.documentElement.classList.contains('pin-locked')")

        # ① 상품 → 대본 (자막 4줄이 데모 상품과 맞도록)
        p.fill("#productName", "비타민C 세럼 30ml")
        p.click("#generateBtn")
        p.wait_for_timeout(500)

        # ② 데모 카드 d1 → 9:16에 넣기
        p.click('.demo-card[data-demo="d1"]')
        p.wait_for_timeout(300)
        p.click("#demoToStage")
        p.wait_for_timeout(1200)
        R["studio"] = p.evaluate("""() => {
          const s = window.ShortsStudio.state;
          return {
            photos: s.photos.length,
            demoId: s.audio.demoId,
            narrationMode: window.ShortsStudio.audio.mode(),
            audioSource: window.ShortsStudio.audio.source(),
            subs: s.studio.subs
          };
        }""")

        # ③ 오디오 자산 로딩
        R["prepared"] = p.evaluate("() => window.ShortsStudio.audio.prepare()")
        p.screenshot(path=os.path.join(SHOTS, "audio_panel.png"), clip={"x": 780, "y": 100, "width": 480, "height": 820})

        # ④ 미리보기 재생 중 음량 미터 확인
        p.click("#playBtn")
        p.wait_for_timeout(1400)
        R["meter"] = p.evaluate("""() => ({
          label: document.getElementById('audioMeterLabel').textContent,
          width: document.getElementById('audioMeterFill').style.width,
          time: document.getElementById('timeLabel').textContent
        })""")
        p.screenshot(path=os.path.join(SHOTS, "audio_playing.png"))
        p.wait_for_timeout(2000)
        p.click("#playBtn")  # 일시정지
        p.wait_for_timeout(300)

        # ⑤ 실제 저장 (다운로드 이벤트로 받는다)
        try:
            with p.expect_download(timeout=60000) as dl:
                p.click("#exportBtn")
            d = dl.value
            d.save_as(target)
            R["download"] = {"name": d.suggested_filename, "saved": target}
        except Exception as e:
            R["download_error"] = str(e)

        p.wait_for_timeout(1500)
        R["export_ui"] = p.evaluate("""() => ({
          btn: document.getElementById('exportBtn').textContent,
          note: document.getElementById('exportNote').textContent,
          dl: Array.from(document.querySelectorAll('#downloads .dl b')).map(x => x.textContent)
        })""")
        p.screenshot(path=os.path.join(SHOTS, "audio_exported.png"))

        # ⑥ 대조 실험 — BGM을 끄고 다시 저장하면 '말소리만' 남는다(말소리가 파일에 있는지 증명)
        voice_only = os.path.join(DOWNLOADS, "쌈둥하우스_비타민C세럼_AI데모_말소리만.webm")
        if os.path.exists(voice_only):
            os.remove(voice_only)
        p.evaluate("() => { const b = document.getElementById('bgmOn'); b.checked = false; b.dispatchEvent(new Event('change')); }")
        p.wait_for_timeout(400)
        try:
            with p.expect_download(timeout=60000) as dl2:
                p.click("#exportBtn")
            dl2.value.save_as(voice_only)
            R["download_voice_only"] = voice_only
        except Exception as e:
            R["download_voice_only_error"] = str(e)
        p.wait_for_timeout(1200)

        R["console_errors"] = errs
        R["page_errors"] = perrs
        R["request_failed"] = reqfail
        b.close()

    if httpd:
        httpd.shutdown()

    if os.path.exists(target):
        R["file"] = probe(target)
        R["loudness"] = loudness(target)
        R["stage_rms"] = per_stage_rms(target)
    else:
        R["file"] = {"missing": target}

    voice_only = os.path.join(DOWNLOADS, "쌈둥하우스_비타민C세럼_AI데모_말소리만.webm")
    if os.path.exists(voice_only):
        R["voice_only"] = {
            "file": probe(voice_only),
            "loudness": loudness(voice_only),
            "stage_rms": per_stage_rms(voice_only),
        }
        R["tail_bgm_off_db"] = rms_window(voice_only, 14.4, 0.55)
    if os.path.exists(target):
        R["tail_bgm_on_db"] = rms_window(target, 14.4, 0.55)
        R["narration_match"] = verify_narration(target, "d1")

    with open(os.path.join(HERE, "audio-qa.json"), "w") as f:
        json.dump(R, f, ensure_ascii=False, indent=2)

    print(json.dumps(R, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
