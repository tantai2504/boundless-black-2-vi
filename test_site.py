import sys, hashlib, zlib, threading, http.server, functools, os
from playwright.sync_api import sync_playwright
ROOT=r'C:\workspace\romtools\site_vi'; ROM=sys.argv[1]; EXPECT_MD5=sys.argv[2]
H=functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
class Q(http.server.ThreadingHTTPServer): pass
srv=Q(('127.0.0.1',8765),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    br=pw.chromium.launch(); ctx=br.new_context(accept_downloads=True, viewport={'width':393,'height':860}, is_mobile=True, has_touch=True)
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: errs.append('console:'+m.text) if m.type=='error' else None)
    pg.goto('http://127.0.0.1:8765/index.html'); pg.wait_for_timeout(500)
    pg.screenshot(path='shot_1.png', full_page=True)
    pg.set_input_files('#rom', ROM)
    pg.wait_for_function("document.getElementById('m1').className.indexOf('ok')>=0 || document.getElementById('m1').className.indexOf('err')>=0", timeout=180000)
    print('m1:', pg.inner_text('#m1'))
    pg.screenshot(path='shot_2.png')
    try:
        with pg.expect_download(timeout=300000) as dl:
            pg.click('#btnGo')
            pg.wait_for_function("document.getElementById('m2').className.indexOf('err')>=0 || document.getElementById('dl').style.display==''", timeout=300000)
            if 'err' in pg.get_attribute('#m2','class'): print('ERR', pg.inner_text('#m2')); raise SystemExit(1)
    except SystemExit: raise
    except Exception as e: print('m2 now:', pg.inner_text('#m2')); raise
    d=dl.value; out=os.path.join(ROOT,'out_test.nds'); d.save_as(out)
    print('m2:', pg.inner_text('#m2')); print('name:', d.suggested_filename)
    pg.screenshot(path='shot_3.png')
    h=hashlib.md5(); c=0
    with open(out,'rb') as f:
        while True:
            b=f.read(1<<22)
            if not b: break
            h.update(b); c=zlib.crc32(b,c)
    print('md5', h.hexdigest(), 'crc %08X'%(c&0xffffffff), 'size', os.path.getsize(out), 'OK' if h.hexdigest()==EXPECT_MD5 else 'MISMATCH')
    os.remove(out); print('errors', errs[:5]); br.close()
