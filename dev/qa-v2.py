#!/usr/bin/env python3
"""v2 검수 — 모델 만들기 · 목소리 · AI 엔진 · 9:16 데모 미리보기 (PC 1280×800 / 모바일 390×844).
실행:
  LD_LIBRARY_PATH=/workspace/.tmp/browserlibs:/workspace/.tmp/browserlibs/nss python3 dev/qa-v2.py
"""
import json, os, threading, functools, http.server, socketserver
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SHOTS = os.path.join(ROOT, "shots")
R = {}


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


socketserver.ThreadingTCPServer.allow_reuse_address = True
httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT))
httpd.daemon_threads = True
PORT = httpd.server_address[1]
threading.Thread(target=httpd.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{PORT}/index.html"


def sig(page):
    return page.evaluate("""() => {
      const c = document.getElementById('stage');
      if (!c) return null;
      const x = c.getContext('2d');
      const d = x.getImageData(0, 0, c.width, c.height).data;
      let sum = 0, bright = 0;
      for (let i = 0; i < d.length; i += 4 * 997) {
        sum += d[i] + d[i+1] + d[i+2];
        if (d[i] + d[i+1] + d[i+2] > 210) bright++;
      }
      return {sum, bright, w: c.width, h: c.height};
    }""")


def jump(page, sel):
    """부드러운 스크롤을 끄고 섹션으로 즉시 이동 (스크린샷 검수용)"""
    page.evaluate("""(sel) => {
      document.documentElement.style.scrollBehavior = 'auto';
      const el = document.querySelector(sel);
      if (el) window.scrollTo(0, el.offsetTop);
    }""", sel)
    page.wait_for_timeout(450)


def unlock(page):
    """입장 코드(PIN) 잠금 해제 — QA 전용"""
    if page.evaluate("document.documentElement.classList.contains('pin-locked')"):
        page.fill("#pinInput", "1124")
        page.wait_for_timeout(900)
    return page.evaluate("!document.documentElement.classList.contains('pin-locked')")


def run():
    os.makedirs(SHOTS, exist_ok=True)
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        ctx = b.new_context(viewport={"width": 1280, "height": 800},
                            permissions=["clipboard-read", "clipboard-write"])
        p = ctx.new_page()
        errs, perrs = [], []
        p.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        p.on("pageerror", lambda e: perrs.append(str(e)))
        p.goto(URL, wait_until="networkidle")
        p.wait_for_timeout(1200)
        R["pc_unlocked"] = unlock(p)

        R["pc_overflow"] = p.evaluate("({sw: document.documentElement.scrollWidth, iw: window.innerWidth})")
        R["sections"] = p.eval_on_selector_all("section[id]", "els => els.map(e => e.id)")

        # ── 모델 만들기 ──
        R["model_chips"] = {g: p.eval_on_selector_all(f'#{g} .seg-btn', "els => els.map(e => e.textContent.trim())")
                            for g in ["modelGender", "modelAge", "modelSpace", "modelPose", "modelStyle"]}
        R["demo_cards"] = p.eval_on_selector_all(".demo-card", "els => els.map(e => e.querySelector('.dc-title').textContent)")
        R["demo_img_loaded"] = p.eval_on_selector_all(".demo-card img", "els => els.map(e => e.complete && e.naturalWidth > 0)")
        R["prompt_en_len"] = len(p.text_content("#promptEn") or "")
        R["prompt_en_head"] = (p.text_content("#promptEn") or "")[:120]
        R["summary_default"] = p.text_content("#modelSummary")

        # 상품명 없이도 프롬프트 생성
        p.fill("#productName", "겨울 방풍비닐")
        p.click("#generateBtn")
        p.wait_for_timeout(600)
        R["model_product_autofill"] = p.input_value("#modelProduct")
        R["prompt_has_product"] = "겨울 방풍비닐" in (p.text_content("#promptEn") or "")

        # 데모 카드 적용 (3번째 = 30대 남성 카페)
        p.locator(".demo-card").nth(2).click()
        p.wait_for_timeout(700)
        R["after_demo_summary"] = p.text_content("#modelSummary")
        R["after_demo_prompt_has_cafe"] = "cafe" in (p.text_content("#promptEn") or "")
        R["after_demo_preview"] = p.evaluate("""() => {
          const im = document.getElementById('modelPreviewImg');
          return {hidden: im.hidden, ok: im.complete && im.naturalWidth > 0, w: im.naturalWidth, h: im.naturalHeight};
        }""")
        R["after_demo_aria"] = p.eval_on_selector_all(".demo-card", "els => els.map(e => e.getAttribute('aria-pressed'))")

        # 카메라 무빙 교체
        before_cam = p.text_content("#camLabel")
        p.click("#camNext")
        p.wait_for_timeout(250)
        R["cam_move"] = [before_cam, p.text_content("#camLabel")]

        # 프롬프트 복사 (EN)
        p.click('[data-copy-prompt="en"]')
        p.wait_for_timeout(250)
        try:
            R["clip_prompt_en_len"] = len(p.evaluate("navigator.clipboard.readText()"))
        except Exception as e:
            R["clip_prompt_en_len"] = "err:" + str(e)[:40]

        # ── 9:16 데모 미리보기 ──
        before = sig(p)
        p.click("#demoToStage")
        p.wait_for_timeout(1400)
        R["demo_photo_count"] = p.text_content("#photoCount")
        R["canvas_demo"] = sig(p)
        R["canvas_changed"] = (before or {}).get("sum") != (R["canvas_demo"] or {}).get("sum")
        jump(p, "#step4")
        p.click("#playBtn")
        p.wait_for_timeout(2600)
        R["play_label"] = p.text_content("#playBtn")
        R["time_label"] = p.text_content("#timeLabel")
        R["canvas_playing"] = sig(p)
        p.screenshot(path=os.path.join(SHOTS, "v2_studio_play.png"))

        # ── 목소리 ──
        jump(p, "#stepVoice")
        R["voice_cards"] = p.eval_on_selector_all(".voice", "els => els.map(e => [e.dataset.voice, e.getAttribute('aria-checked')])")
        R["voice_sample"] = p.text_content("#voiceSample")
        R["tts"] = p.evaluate("!!(window.speechSynthesis && window.SpeechSynthesisUtterance)")
        R["voice_sys_options"] = p.eval_on_selector_all("#voiceSys option", "els => els.map(e => e.textContent)")
        p.click(".voice[data-voice='shortform']")
        p.wait_for_timeout(250)
        R["voice_after_click"] = p.eval_on_selector_all(".voice", "els => els.map(e => [e.dataset.voice, e.getAttribute('aria-checked')])")
        p.click("#voicePlayScript")
        p.wait_for_timeout(900)
        R["voice_now"] = p.text_content("#voiceNow")
        p.click("#voiceStop")
        p.wait_for_timeout(200)
        R["voice_after_stop"] = p.text_content("#voiceNow")
        R["prosody"] = p.eval_on_selector_all(".prosody .pr", "els => els.map(e => e.textContent.trim())")

        # 단계별 듣기 버튼
        R["stage_voice_btns"] = p.eval_on_selector_all(".stage-voice", "els => els.length")
        p.locator(".stage-voice").nth(1).click()
        p.wait_for_timeout(500)
        R["stage_speaking_class"] = p.eval_on_selector_all(".stage", "els => els.map(e => e.classList.contains('speaking'))")

        # ── AI 엔진 ──
        jump(p, "#stepEngine")
        R["engines"] = p.eval_on_selector_all(
            ".engine",
            """els => els.map(e => ({
                name: e.querySelector('.engine-name').textContent,
                link: e.querySelector('a').getAttribute('href'),
                guide: e.querySelectorAll('.engine-guide li').length}))""")
        p.click('[data-copy-engine="kling"]')
        p.wait_for_timeout(300)
        try:
            clip = p.evaluate("navigator.clipboard.readText()")
            R["clip_engine_len"] = len(clip)
            R["clip_engine_has_camera"] = "Camera:" in clip
        except Exception as e:
            R["clip_engine_len"] = "err:" + str(e)[:40]

        order = p.text_content("#orderPreview") or ""
        R["order_len"] = len(order)
        R["order_checks"] = {
            "product": "겨울 방풍비닐" in order,
            "model": "■ 모델" in order,
            "voice": "경쾌한 20대 숏폼톤" in order,
            "script": "후킹" in order and "CTA" in order,
            "prompt": "Vertical 9:16" in order
        }
        p.click("#copyOrder")
        p.wait_for_timeout(300)
        try:
            R["clip_order_len"] = len(p.evaluate("navigator.clipboard.readText()"))
        except Exception as e:
            R["clip_order_len"] = "err:" + str(e)[:40]

        # 업로드 요청서에 모델·목소리 줄이 들어갔는지
        p.click('[data-copy-all="request"]')
        p.wait_for_timeout(300)
        try:
            req = p.evaluate("navigator.clipboard.readText()")
            R["request_has_model"] = "모델 연출:" in req
            R["request_has_voice"] = "목소리:" in req
        except Exception as e:
            R["request_has_model"] = "err"

        # ── 스크린샷 ──
        jump(p, "#stepModel")
        p.add_style_tag(content=".toast{display:none!important}")
        p.screenshot(path=os.path.join(SHOTS, "v2_pc.png"))
        p.locator("#stepModel .card").screenshot(path=os.path.join(SHOTS, "v2_pc_model.png"))
        p.locator("#stepVoice .card").screenshot(path=os.path.join(SHOTS, "v2_pc_voice.png"))
        p.locator("#stepEngine .card").screenshot(path=os.path.join(SHOTS, "v2_pc_engine.png"))
        p.locator("#scriptCard").screenshot(path=os.path.join(SHOTS, "v2_pc_script.png"))

        R["console_errors_pc"] = errs
        R["page_errors_pc"] = perrs
        ctx.close()

        # ══════════ 모바일 ══════════
        m = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                          is_mobile=True, has_touch=True,
                          user_agent="Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36")
        mp = m.new_page()
        merr, mperr = [], []
        mp.on("console", lambda x: merr.append(x.text) if x.type == "error" else None)
        mp.on("pageerror", lambda e: mperr.append(str(e)))
        mp.goto(URL, wait_until="networkidle")
        mp.wait_for_timeout(1200)
        R["mobile_unlocked"] = unlock(mp)
        R["mobile_overflow"] = mp.evaluate("({sw: document.documentElement.scrollWidth, iw: window.innerWidth})")
        R["mobile_overflow_detail"] = mp.evaluate("""() => {
          const bad = [];
          document.querySelectorAll('body *').forEach(el => {
            const r = el.getBoundingClientRect();
            if (r.width > 0 && (r.right > innerWidth + 1 || r.left < -1)) {
              bad.push(el.tagName + '.' + (el.className || '').toString().slice(0, 40) + ' ' + Math.round(r.left) + '~' + Math.round(r.right));
            }
          });
          return bad.slice(0, 8);
        }""")
        mp.fill("#productName", "겨울 방풍비닐")
        mp.click("#mGenerate")
        mp.wait_for_timeout(700)
        mp.locator(".demo-card").nth(0).click()
        mp.wait_for_timeout(600)
        mp.click("#demoToStage")
        mp.wait_for_timeout(1200)
        R["mobile_photo_count"] = mp.text_content("#photoCount")
        jump(mp, "#stepModel")
        mp.add_style_tag(content=".toast{display:none!important}")
        mp.screenshot(path=os.path.join(SHOTS, "v2_mobile.png"))
        mp.locator("#stepModel .card").screenshot(path=os.path.join(SHOTS, "v2_mobile_model.png"))
        jump(mp, "#stepVoice")
        mp.screenshot(path=os.path.join(SHOTS, "v2_mobile_voice.png"))
        jump(mp, "#stepEngine")
        mp.screenshot(path=os.path.join(SHOTS, "v2_mobile_engine.png"))
        R["console_errors_mobile"] = merr
        R["page_errors_mobile"] = mperr
        m.close()
        b.close()
    httpd.shutdown()
    print(json.dumps(R, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    run()
