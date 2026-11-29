#!/usr/bin/env python3
"""로컬 서버 + 헤드리스 브라우저 검수 (PC 1280x800 / 모바일 390x844).
실행:
  LD_LIBRARY_PATH=/workspace/.tmp/browserlibs:/workspace/.tmp/browserlibs/nss python3 test-review.py
"""
import base64, json, os, re, sys, threading, time, functools, http.server, socketserver
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
PORT = 0
URL = ""
SHOTS = os.path.join(ROOT, "shots")
FIX = os.path.join(HERE, "fixtures")


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    handler = functools.partial(Quiet, directory=ROOT)
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", PORT), handler)
    httpd.daemon_threads = True
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def make_video(page):
    page.set_content("<canvas id=c width=480 height=854></canvas>")
    data = page.evaluate("""async () => {
      const c = document.getElementById('c'), x = c.getContext('2d');
      const stream = c.captureStream(24);
      const rec = new MediaRecorder(stream, {mimeType:'video/webm;codecs=vp8'});
      const chunks = [];
      rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      rec.start(100);
      const t0 = performance.now();
      await new Promise(res => {
        function frame(){
          const t = (performance.now()-t0)/1000;
          if (t > 4) { res(); return; }
          const g = x.createLinearGradient(0,0,480,854);
          g.addColorStop(0, `hsl(${(t*40)%360} 55% 20%)`);
          g.addColorStop(1, '#05070f');
          x.fillStyle = g; x.fillRect(0,0,480,854);
          x.fillStyle = '#3ff0cf';
          x.beginPath(); x.arc(240, 300 + Math.sin(t*2)*120, 90, 0, Math.PI*2); x.fill();
          x.fillStyle = '#fff'; x.font = 'bold 34px sans-serif'; x.textAlign='center';
          x.fillText('TEST ' + t.toFixed(1), 240, 640);
          requestAnimationFrame(frame);
        }
        frame();
      });
      rec.stop();
      await new Promise(r => { rec.onstop = r; setTimeout(r, 800); });
      const blob = new Blob(chunks, {type:'video/webm'});
      const buf = await blob.arrayBuffer();
      let bin = ''; const bytes = new Uint8Array(buf);
      for (let i=0;i<bytes.length;i++) bin += String.fromCharCode(bytes[i]);
      return {b64: btoa(bin), size: bytes.length};
    }""")
    path = os.path.join(FIX, "sample.webm")
    with open(path, "wb") as f:
        f.write(base64.b64decode(data["b64"]))
    print(f"  · 테스트 영상 생성: {data['size']} bytes")
    return path


def make_photos():
    from PIL import Image, ImageDraw
    paths = []
    colors = [((30, 46, 88), (80, 200, 190)), ((70, 30, 40), (255, 150, 90)), ((20, 50, 40), (120, 230, 150))]
    for i, (bg, accent) in enumerate(colors, 1):
        img = Image.new("RGB", (900, 1200), bg)
        d = ImageDraw.Draw(img)
        for y in range(1200):
            d.line([(0, y), (900, y)], fill=(bg[0] + int(y * 0.04), bg[1] + int(y * 0.03), bg[2] + int(y * 0.05)))
        d.rounded_rectangle([110, 360 + i * 40, 790, 860 + i * 30], radius=60, fill=(242, 242, 246))
        d.ellipse([300, 460 + i * 30, 600, 760 + i * 30], fill=accent)
        d.text((150, 180), f"PHOTO {i}", fill=(255, 255, 255))
        p = os.path.join(FIX, f"photo{i}.jpg")
        img.save(p, quality=88)
        paths.append(p)
    return paths


def unlock(page):
    """입장 코드(PIN) 잠금 해제 — 검수 전용"""
    if page.evaluate("document.documentElement.classList.contains('pin-locked')"):
        page.fill("#pinInput", "1124")
        page.wait_for_timeout(900)
    return page.evaluate("!document.documentElement.classList.contains('pin-locked')")


def sig(page):
    return page.evaluate("""() => {
      const c = document.getElementById('stage');
      const x = c.getContext('2d');
      const d = x.getImageData(0,0,c.width,c.height).data;
      let sum = 0, bright = 0, colored = 0;
      for (let i=0;i<d.length;i+=4*997) {
        sum += d[i]+d[i+1]+d[i+2];
        if (d[i]+d[i+1]+d[i+2] > 210) bright++;
        if (Math.abs(d[i]-d[i+2]) > 24) colored++;
      }
      return {sum, bright, colored, w:c.width, h:c.height};
    }""")


def main():
    os.makedirs(SHOTS, exist_ok=True)
    os.makedirs(FIX, exist_ok=True)
    httpd = serve()
    global URL
    URL = f"http://127.0.0.1:{httpd.server_address[1]}/index.html"
    print(f"serving {ROOT} on {httpd.server_address[1]}")
    R = {}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        vp = browser.new_page()
        video_path = make_video(vp)
        vp.close()
        photos = make_photos()

        # ══════════ PC ══════════
        ctx = browser.new_context(viewport={"width": 1280, "height": 800}, device_scale_factor=1,
                                  permissions=["clipboard-read", "clipboard-write"])
        page = ctx.new_page()
        errs, perrs = [], []
        page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: perrs.append(str(e)))
        page.goto(URL, wait_until="networkidle")
        page.wait_for_timeout(800)
        R["pc_unlocked"] = unlock(page)

        R["fonts"] = page.evaluate("document.fonts ? document.fonts.status : 'n/a'")
        R["pc_overflow"] = page.evaluate("({sw: document.documentElement.scrollWidth, iw: window.innerWidth, bh: document.body.scrollHeight})")
        R["brand_defaults"] = {k: page.input_value(s) for k, s in
                               [("brand", "#brandName"), ("link", "#ctaLink"), ("cta", "#ctaText")]}

        # 대본 생성
        page.fill("#productName", "온데 끼우는 문풍지")
        page.click("#generateBtn")
        page.wait_for_timeout(450)
        R["kw"] = {k: page.text_content(f"#{k}") for k in ["kwKo", "kwZh", "kwEn", "kwJa"]}
        R["zh_alt"] = page.eval_on_selector_all("#kwZhAlt span", "els=>els.map(e=>e.textContent)")
        R["stages"] = page.eval_on_selector_all(".stage", """els=>els.map(e=>({
            label:e.querySelector('.stage-label').textContent,
            time:e.querySelector('.stage-time').textContent,
            on:e.querySelector('.stage-on span').textContent}))""")
        R["thumb"] = [page.text_content("#thumbL1"), page.text_content("#thumbL2")]
        R["title"] = page.text_content("#outTitle")
        R["tags"] = page.text_content("#outTags")
        R["caption"] = page.text_content("#outCaption")
        R["platforms"] = page.eval_on_selector_all(".pf", "els=>els.map(e=>[e.dataset.pf, e.getAttribute('href')])")
        R["sub_inputs"] = page.eval_on_selector_all("#subInputs input", "els=>els.map(e=>e.value)")

        page.click('.tone[data-tone="value"]')
        page.wait_for_timeout(300)
        R["title_value_tone"] = page.text_content("#outTitle")

        page.click(".preset:nth-child(7)")
        page.wait_for_timeout(400)
        R["preset_name"] = page.input_value("#productName")
        R["preset_title"] = page.text_content("#outTitle")

        page.click('[data-copy-kw="zh"]')
        page.wait_for_timeout(250)
        try:
            R["clipboard"] = page.evaluate("navigator.clipboard.readText()")
        except Exception as e:
            R["clipboard"] = "err:" + str(e)[:50]

        page.evaluate("window.scrollTo(0,0)")
        page.wait_for_timeout(2600)
        page.add_style_tag(content=".toast{display:none!important}")
        page.screenshot(path=os.path.join(SHOTS, "pc_hero.png"))
        page.locator("#step2 .card").screenshot(path=os.path.join(SHOTS, "pc_explorer.png"))
        page.locator("#scriptCard").screenshot(path=os.path.join(SHOTS, "pc_script.png"))
        page.screenshot(path=os.path.join(SHOTS, "pc_full.png"), full_page=True)

        # 사진 3장
        before = sig(page)
        page.set_input_files("#fileInput", photos)
        page.wait_for_timeout(1200)
        R["photo_count"] = page.text_content("#photoCount")
        R["photo_chips"] = page.eval_on_selector_all(".ph-chip", "els=>els.length")
        R["canvas_empty"] = before
        R["canvas_photos"] = sig(page)

        page.evaluate("document.getElementById('step4').scrollIntoView({behavior:'auto'})")
        page.wait_for_timeout(700)
        page.evaluate("document.querySelector('.topbar').style.visibility='hidden'")
        page.locator(".card.studio").screenshot(path=os.path.join(SHOTS, "pc_studio.png"))
        page.evaluate("document.querySelector('.topbar').style.visibility=''")
        page.click("#playBtn")
        page.wait_for_timeout(1800)
        R["play_label_mid"] = page.text_content("#playBtn")
        R["time_mid"] = page.text_content("#timeLabel")
        R["canvas_mid"] = sig(page)
        page.screenshot(path=os.path.join(SHOTS, "pc_studio_view.png"))
        page.wait_for_timeout(1500)
        page.click("#playBtn") if page.text_content("#playBtn").startswith("❚") else None
        page.wait_for_timeout(300)

        # 사진 쇼츠 영상 저장 (16초 내외)
        t0 = time.time()
        os.makedirs(os.path.join(FIX, "downloads"), exist_ok=True)
        with page.expect_download(timeout=40000) as dl:
            page.click("#exportBtn")
        d = dl.value
        saved = os.path.join(FIX, "downloads", d.suggested_filename)
        d.save_as(saved)
        R["export_file"] = {"name": d.suggested_filename, "bytes": os.path.getsize(saved)}
        page.wait_for_timeout(1500)
        R["photo_export_secs"] = round(time.time() - t0, 1)
        R["downloads_after_photo"] = page.eval_on_selector_all("#downloads .dl", "els=>els.map(e=>e.textContent.trim())")
        R["export_note"] = page.text_content("#exportNote")

        # 썸네일 저장
        with page.expect_download(timeout=20000) as dl2:
            page.click("#thumbBtn")
        d2 = dl2.value
        saved2 = os.path.join(FIX, "downloads", d2.suggested_filename)
        d2.save_as(saved2)
        R["thumb_file"] = {"name": d2.suggested_filename, "bytes": os.path.getsize(saved2)}
        page.wait_for_timeout(400)
        R["downloads_after_thumb"] = page.eval_on_selector_all("#downloads .dl", "els=>els.map(e=>e.textContent.trim())")

        # 영상 넣기 (사진은 자동 교체)
        page.set_input_files("#fileInput", video_path)
        page.wait_for_timeout(1200)
        R["video_loaded"] = sig(page)
        R["after_video_count"] = page.text_content("#photoCount")

        R["console_errors_pc"] = errs
        R["page_errors_pc"] = perrs

        # 실제 다운로드 파일 검증
        ctx.close()

        # ══════════ 모바일 ══════════
        m = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                                is_mobile=True, has_touch=True,
                                user_agent="Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36")
        mp = m.new_page()
        merr, mperr = [], []
        mp.on("console", lambda x: merr.append(x.text) if x.type == "error" else None)
        mp.on("pageerror", lambda e: mperr.append(str(e)))
        mp.goto(URL, wait_until="networkidle")
        mp.wait_for_timeout(800)
        R["mobile_unlocked"] = unlock(mp)
        R["mobile_overflow"] = mp.evaluate("({sw: document.documentElement.scrollWidth, iw: window.innerWidth, bh: document.body.scrollHeight})")
        mp.fill("#productName", "겨울 방풍비닐")
        mp.click("#generateBtn")
        mp.wait_for_timeout(500)
        R["mobile_title"] = mp.text_content("#outTitle")
        mp.add_style_tag(content=".toast{display:none!important}")
        mp.screenshot(path=os.path.join(SHOTS, "mobile_top.png"))
        mp.set_input_files("#fileInput", [photos[0], photos[1]])
        mp.wait_for_timeout(1000)
        mp.evaluate("document.querySelector('.card.studio').scrollIntoView({behavior:'auto', block:'start'})")
        mp.wait_for_timeout(2600)
        mp.evaluate("document.querySelector('.topbar').style.visibility='hidden'")
        mp.wait_for_timeout(200)
        mp.screenshot(path=os.path.join(SHOTS, "mobile_studio.png"))
        mp.evaluate("document.querySelector('.topbar').style.visibility=''")
        mp.screenshot(path=os.path.join(SHOTS, "mobile_full.png"), full_page=True)
        R["console_errors_mobile"] = merr
        R["page_errors_mobile"] = mperr
        m.close()
        browser.close()
    httpd.shutdown()
    print(json.dumps(R, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
