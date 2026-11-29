import os, threading, functools, http.server, socketserver, json, time
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
ROOT=os.path.dirname(HERE); PORT=8861
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
h=socketserver.ThreadingTCPServer(('127.0.0.1',0), functools.partial(Q,directory=ROOT)); h.daemon_threads=True
PORT=h.server_address[1]
threading.Thread(target=h.serve_forever,daemon=True).start()
FIX=os.path.join(HERE,'fixtures')
photos=[os.path.join(FIX,f'photo{i}.jpg') for i in (1,2,3)]
R={}
with sync_playwright() as pw:
    b=pw.chromium.launch()
    ctx=b.new_context(viewport={'width':1280,'height':800},permissions=['clipboard-read','clipboard-write'])
    p=ctx.new_page(); errs=[]; p.on('pageerror',lambda e:errs.append(str(e)))
    p.on('console',lambda m: errs.append('console:'+m.text) if m.type=='error' else None)
    p.goto(f'http://127.0.0.1:{PORT}/index.html',wait_until='networkidle'); p.wait_for_timeout(700)
    p.fill('#pinInput','1124'); p.wait_for_timeout(900)

    # 리뷰 한 줄 반영
    p.fill('#productName','풀리오 목어깨 마사지기 V3')
    p.fill('#reviewLine','목이 아침에 덜 뻐근해요')
    p.click('#generateBtn'); p.wait_for_timeout(400)
    R['solve_say'] = p.eval_on_selector_all('.stage-say','e=>e.map(x=>x.textContent)')[2]
    R['review_in_script'] = '덜 뻐근' in R['solve_say']

    # 브랜드 변경 → CTA 문구 자동
    p.fill('#brandName','테스트샵'); p.dispatch_event('#brandName','change'); p.wait_for_timeout(300)
    R['cta_after_brand'] = p.input_value('#ctaText')
    R['thumb_brand'] = p.text_content('#thumbBrand')
    R['stage_cta_on'] = p.eval_on_selector_all('.stage-on span','e=>e.map(x=>x.textContent)')[3]

    # 쌈둥하우스 복원
    p.click('#loadSsamdung'); p.wait_for_timeout(300)
    R['restored'] = [p.input_value('#brandName'), p.input_value('#ctaText')]

    # 사진 5장 제한
    p.set_input_files('#fileInput', photos); p.wait_for_timeout(700)
    p.set_input_files('#fileInput', photos); p.wait_for_timeout(700)
    R['photo_limit'] = p.text_content('#photoCount')

    # 삭제 / 순서 변경
    p.locator('.ph-chip').first.locator('[data-del]').click(); p.wait_for_timeout(200)
    R['after_delete'] = p.text_content('#photoCount')
    p.locator('.ph-chip').first.locator('[data-move="1"]').click(); p.wait_for_timeout(200)
    R['after_move'] = p.eval_on_selector_all('.ph-no','e=>e.map(x=>x.textContent)')

    # 전체 비우기
    p.click('#clearMedia'); p.wait_for_timeout(300)
    R['after_clear'] = p.text_content('#photoCount')
    R['veil_back'] = p.evaluate("!document.getElementById('dropVeil').classList.contains('hide')")

    # step5 복사 버튼 + 설명문 클립보드
    p.click('[data-copy-all="caption"]'); p.wait_for_timeout(300)
    try: R['caption_clip_len'] = len(p.evaluate('navigator.clipboard.readText()'))
    except Exception as e: R['caption_clip_len'] = 'err'
    p.locator('#step5').screenshot(path='shots/pc_export.png')

    # 브랜드 설정 저장 (localStorage)
    R['store'] = p.evaluate("!!localStorage.getItem('shorts-studio-settings-v1')")

    R['errors']=errs
    ctx.close(); b.close()
h.shutdown()
print(json.dumps(R,ensure_ascii=False,indent=1))
