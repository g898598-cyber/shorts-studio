#!/usr/bin/env python3
"""입장 코드(PIN) 잠금 검수 — 로컬 서버 + 헤드리스 Chromium.
실행:
  LD_LIBRARY_PATH=/workspace/.tmp/browserlibs:/workspace/.tmp/browserlibs/nss python3 dev/qa-lock.py
"""
import functools, http.server, json, os, re, socketserver, threading, urllib.request
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SHOTS = os.path.join(ROOT, "shots")
R = {}


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    handler = functools.partial(Quiet, directory=ROOT)
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
    httpd.daemon_threads = True
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def state(page):
    return page.evaluate("""() => {
      const box = document.getElementById('pinLock');
      const cs = getComputedStyle(box);
      const mainCs = getComputedStyle(document.querySelector('main'));
      const r = box.getBoundingClientRect();
      const hit = document.elementFromPoint(window.innerWidth/2, window.innerHeight/2);
      return {
        html_locked: document.documentElement.classList.contains('pin-locked'),
        lock_hidden_attr: box.hasAttribute('hidden'),
        lock_display: cs.display,
        lock_visibility: cs.visibility,
        lock_covers: Math.round(r.width) >= window.innerWidth - 1 && Math.round(r.height) >= window.innerHeight - 1,
        lock_z: cs.zIndex,
        main_visibility: mainCs.visibility,
        hero_h1_visibility: getComputedStyle(document.querySelector('#step1 h1')).visibility,
        center_hit_inside_lock: !!(hit && box.contains(hit)),
        active_el: document.activeElement ? (document.activeElement.id || document.activeElement.tagName) : null,
        error_text: (document.getElementById('pinError') || {}).textContent || '',
        input_value: (document.getElementById('pinInput') || {}).value || '',
        scrollY: window.scrollY,
        overflow_html: getComputedStyle(document.documentElement).overflow,
        robots: (document.querySelector('meta[name="robots"]') || {}).content || '(none)'
      };
    }""")


def main():
    os.makedirs(SHOTS, exist_ok=True)
    httpd = serve()
    port = httpd.server_address[1]
    URL = f"http://127.0.0.1:{port}/index.html"
    print("serving", ROOT, "on", port)

    # ① 소스에 평문 PIN이 남아 있지 않은지 (서버가 내보내는 파일 그대로)
    src_hits = {}
    for name in ["index.html", "lock.js", "app.js", "styles.css", "manifest.json", "README.md"]:
        try:
            body = urllib.request.urlopen(f"http://127.0.0.1:{port}/{name}", timeout=5).read().decode("utf-8", "ignore")
        except Exception as e:
            src_hits[name] = f"fetch-fail:{e}"
            continue
        src_hits[name] = sorted(set(re.findall(r".{0,14}1124.{0,14}", body)))
    R["plaintext_pin_in_sources"] = src_hits

    with sync_playwright() as pw:
        browser = pw.chromium.launch()

        # ══════════ 1) 처음 방문 : 잠금 차단 ══════════
        ctx = browser.new_context(viewport={"width": 1280, "height": 800}, device_scale_factor=2)
        page = ctx.new_page()
        errs, perrs = [], []
        page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: perrs.append(str(e)))
        page.goto(URL, wait_until="networkidle")
        page.wait_for_timeout(600)
        R["1_first_visit"] = state(page)
        page.screenshot(path=os.path.join(SHOTS, "lock_screen.png"))
        page.screenshot(path=os.path.join(SHOTS, "lock_screen_pc.png"))

        # 잠금 상태에서 스크롤·키 입력이 뒤 화면으로 새지 않는지
        page.mouse.wheel(0, 3000)
        page.wait_for_timeout(400)
        R["1_scroll_after_wheel"] = page.evaluate("window.scrollY")
        page.keyboard.press("Tab")
        page.wait_for_timeout(150)
        R["1_tab_focus"] = page.evaluate("document.activeElement.id || document.activeElement.tagName")

        # ══════════ 2) 틀린 PIN ══════════
        page.fill("#pinInput", "9999")
        page.wait_for_timeout(700)
        R["2_wrong_pin"] = state(page)
        page.screenshot(path=os.path.join(SHOTS, "lock_wrong.png"))
        # 4자리 미만 잠금 유지
        page.fill("#pinInput", "11")
        page.keyboard.press("Enter")
        page.wait_for_timeout(400)
        R["2b_short_pin"] = {k: state(page)[k] for k in ["html_locked", "error_text", "main_visibility"]}

        # ══════════ 3) 올바른 PIN → 해제 ══════════
        page.fill("#pinInput", "")
        page.fill("#pinInput", "1124")
        page.wait_for_timeout(900)
        R["3_unlock"] = state(page)
        # 스튜디오 기능이 실제로 동작하는지
        page.fill("#productName", "온데 끼우는 문풍지")
        page.click("#generateBtn")
        page.wait_for_timeout(500)
        R["3_studio_after_unlock"] = {
            "title": page.text_content("#outTitle"),
            "kw_zh": page.text_content("#kwZh"),
            "stages": page.eval_on_selector_all(".stage", "els=>els.length"),
            "canvas_px": page.evaluate("(()=>{const c=document.getElementById('stage');const d=c.getContext('2d').getImageData(0,0,60,60).data;let s=0;for(let i=0;i<d.length;i+=4)s+=d[i]+d[i+1]+d[i+2];return s;})()"),
        }
        page.screenshot(path=os.path.join(SHOTS, "lock_unlocked_studio.png"))

        # ══════════ 4) 새로고침 → 기억(sessionStorage) ══════════
        page.reload(wait_until="networkidle")
        page.wait_for_timeout(600)
        R["4_after_reload"] = {k: state(page)[k] for k in
                               ["html_locked", "lock_display", "main_visibility", "center_hit_inside_lock"]}
        R["4_storage"] = page.evaluate("({ss: sessionStorage.getItem('shortsStudio.unlock'), ls: !!localStorage.getItem('shortsStudio.unlockAt')})")

        # ══════════ 5) 새 브라우저 세션 → 다시 잠김 ══════════
        ctx2 = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                                   is_mobile=True, has_touch=True,
                                   user_agent="Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36")
        m = ctx2.new_page()
        m.goto(URL, wait_until="networkidle")
        m.wait_for_timeout(600)
        R["5_new_session"] = state(m)
        R["5_mobile_overflow"] = m.evaluate("({sw: document.documentElement.scrollWidth, iw: window.innerWidth})")
        m.screenshot(path=os.path.join(SHOTS, "lock_screen_mobile.png"))

        # ══════════ 6) localStorage 기억(7일) → 잠금 없이 열림 ══════════
        ctx3 = browser.new_context(viewport={"width": 1280, "height": 800})
        ctx3.add_init_script("try{localStorage.setItem('shortsStudio.unlockAt', String(Date.now()));}catch(e){}")
        p3 = ctx3.new_page()
        p3.goto(URL, wait_until="networkidle")
        p3.wait_for_timeout(500)
        R["6_ls_remembered"] = {k: state(p3)[k] for k in ["html_locked", "lock_display", "main_visibility"]}

        # ══════════ 7) crypto.subtle 없는 환경(file:// 등) 폴백 ══════════
        ctx4 = browser.new_context(viewport={"width": 1280, "height": 800})
        ctx4.add_init_script("""
          try { Object.defineProperty(window.crypto, 'subtle', { get: () => undefined, configurable: true }); } catch (e) {
            try { Object.defineProperty(Object.getPrototypeOf(window.crypto), 'subtle', { get: () => undefined, configurable: true }); } catch (e2) {}
          }
        """)
        p4 = ctx4.new_page()
        p4.goto(URL, wait_until="networkidle")
        p4.wait_for_timeout(400)
        R["7_fallback_subtle_available"] = p4.evaluate("!!(window.crypto && window.crypto.subtle)")
        p4.fill("#pinInput", "1124")
        p4.wait_for_timeout(700)
        R["7_fallback_unlock"] = {k: state(p4)[k] for k in ["html_locked", "lock_display", "main_visibility"]}

        # ══════════ 8) 다시 잠그기 API ══════════
        p4.evaluate("window.ShortsPin.lock()")
        p4.wait_for_timeout(300)
        R["8_relock"] = {k: state(p4)[k] for k in ["html_locked", "lock_display", "main_visibility", "active_el"]}

        R["console_errors"] = errs
        R["page_errors"] = perrs
        browser.close()

    httpd.shutdown()
    print(json.dumps(R, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
