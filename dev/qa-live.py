#!/usr/bin/env python3
"""라이브(GitHub Pages) 검수 — HTTP 상태 · 잠금 화면 · 해제 동작.
실행:
  LD_LIBRARY_PATH=/workspace/.tmp/browserlibs:/workspace/.tmp/browserlibs/nss python3 dev/qa-live.py
"""
import json, os, urllib.request
from playwright.sync_api import sync_playwright

BASE = "https://g898598-cyber.github.io/shorts-studio/"
HERE = os.path.dirname(os.path.abspath(__file__))
SHOTS = os.path.join(os.path.dirname(HERE), "shots")
R = {}


def head(url):
    try:
        req = urllib.request.Request(url, method="GET", headers={"User-Agent": "Mozilla/5.0 qa"})
        with urllib.request.urlopen(req, timeout=20) as r:
            body = r.read()
            return {"status": r.status, "bytes": len(body), "type": r.headers.get("content-type")}
    except Exception as e:
        return {"error": str(e)}


def main():
    for path in ["", "index.html", "lock.js", "styles.css", "app.js", "manifest.json", "robots.txt", "assets/icon-192.png"]:
        R.setdefault("http", {})[path or "/"] = head(BASE + path)

    html = urllib.request.urlopen(BASE, timeout=20).read().decode("utf-8", "ignore")
    R["live_html_checks"] = {
        "noindex": '<meta name="robots" content="noindex, nofollow"' in html,
        "pin_locked_class": 'class="pin-locked"' in html,
        "lock_markup": 'id="pinLock"' in html,
        "lock_js_linked": 'src="lock.js"' in html,
        "plaintext_1124": "1124" in html,
    }
    js = urllib.request.urlopen(BASE + "lock.js", timeout=20).read().decode("utf-8", "ignore")
    R["live_js_checks"] = {
        "sha256_constant": "736e537f0f664a3d8208e88c114f2c5a16fff5800e5c146b0b83b1c43213d003" in js,
        "plaintext_1124": "1124" in js,
    }

    with sync_playwright() as pw:
        b = pw.chromium.launch()
        # PC
        c = b.new_context(viewport={"width": 1280, "height": 800}, device_scale_factor=2)
        p = c.new_page()
        errs, perrs = [], []
        p.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        p.on("pageerror", lambda e: perrs.append(str(e)))
        p.goto(BASE, wait_until="networkidle")
        p.wait_for_timeout(1200)
        R["live_locked"] = p.evaluate("""() => {
          const box = document.getElementById('pinLock');
          return {
            title: document.title,
            html_locked: document.documentElement.classList.contains('pin-locked'),
            lock_display: getComputedStyle(box).display,
            main_visibility: getComputedStyle(document.querySelector('main')).visibility,
            covers: Math.round(box.getBoundingClientRect().width) >= innerWidth - 1,
            center_hit: box.contains(document.elementFromPoint(innerWidth/2, innerHeight/2)),
            fonts: document.fonts ? document.fonts.status : 'n/a'
          };
        }""")
        p.screenshot(path=os.path.join(SHOTS, "live_lock.png"))

        # 잘못된 코드 → 여전히 잠김
        p.fill("#pinInput", "0000")
        p.wait_for_timeout(800)
        R["live_wrong"] = p.evaluate("({locked: document.documentElement.classList.contains('pin-locked'), err: document.getElementById('pinError').textContent})")

        # 올바른 코드 → 해제 + 스튜디오 동작
        p.fill("#pinInput", "1124")
        p.wait_for_timeout(1200)
        p.fill("#productName", "겨울 방풍비닐")
        p.click("#generateBtn")
        p.wait_for_timeout(700)
        R["live_unlocked"] = p.evaluate("""() => ({
          locked: document.documentElement.classList.contains('pin-locked'),
          lock_display: getComputedStyle(document.getElementById('pinLock')).display,
          main_visibility: getComputedStyle(document.querySelector('main')).visibility,
          title: document.getElementById('outTitle').textContent,
          kw_zh: document.getElementById('kwZh').textContent,
          stages: document.querySelectorAll('.stage').length
        })""")
        p.screenshot(path=os.path.join(SHOTS, "live_unlocked.png"))

        # 새 세션 → 다시 잠김
        c2 = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        m = c2.new_page()
        m.goto(BASE, wait_until="networkidle")
        m.wait_for_timeout(1000)
        R["live_mobile_locked"] = m.evaluate("({locked: document.documentElement.classList.contains('pin-locked'), display: getComputedStyle(document.getElementById('pinLock')).display, overflow: getComputedStyle(document.documentElement).overflow})")
        m.screenshot(path=os.path.join(SHOTS, "live_lock_mobile.png"))

        R["console_errors"] = errs
        R["page_errors"] = perrs
        b.close()

    print(json.dumps(R, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
