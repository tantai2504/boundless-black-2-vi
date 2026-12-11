'use strict';
/* Web patcher Boundless Black 2 Việt hoá: giải mã VCDIFF (xdelta3, không nén phụ) ngay trong trình duyệt.
   Đọc ROM nguồn theo từng cửa sổ bằng File.slice nên không cần nạp cả 512 MB vào bộ nhớ một lúc. */
(function () {
  // ---------- CRC32 ----------
  var CRC_T = (function () { var t = new Uint32Array(256); for (var i = 0; i < 256; i++) { var c = i; for (var k = 0; k < 8; k++) c = c & 1 ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t[i] = c >>> 0; } return t; })();
  function crcUpdate(crc, buf) { crc = ~crc; for (var i = 0; i < buf.length; i++) crc = CRC_T[(crc ^ buf[i]) & 0xFF] ^ (crc >>> 8); return (~crc) >>> 0; }
  async function fileCrc(file, onProg) {
    var crc = 0, off = 0, CH = 8 << 20;
    while (off < file.size) { var b = new Uint8Array(await file.slice(off, Math.min(file.size, off + CH)).arrayBuffer()); crc = crcUpdate(crc, b); off += b.length; if (onProg) onProg(off / file.size); }
    return crc >>> 0;
  }
  function hex8(n) { return ('00000000' + (n >>> 0).toString(16).toUpperCase()).slice(-8); }

  // ---------- VCDIFF ----------
  var RUN = 0, ADD = 1, COPY = 2, NOOP = 3, S_NEAR = 4, S_SAME = 3;
  var CODE = (function () {
    var t = [], push = function (a, b, c, d, e, f) { t.push([a, b, c, d, e, f]); };
    push(RUN, 0, 0, NOOP, 0, 0);
    for (var s = 0; s <= 17; s++) push(ADD, s, 0, NOOP, 0, 0);
    for (var m = 0; m < 9; m++) { push(COPY, 0, m, NOOP, 0, 0); for (s = 4; s <= 18; s++) push(COPY, s, m, NOOP, 0, 0); }
    for (m = 0; m < 6; m++) for (var a = 1; a <= 4; a++) for (var c = 4; c <= 6; c++) push(ADD, a, 0, COPY, c, m);
    for (m = 6; m < 9; m++) for (a = 1; a <= 4; a++) push(ADD, a, 0, COPY, 4, m);
    for (m = 0; m < 9; m++) push(COPY, 4, m, ADD, 1, 0);
    return t;
  })();
  function Reader(b, pos) { this.b = b; this.pos = pos; }
  Reader.prototype.u8 = function () { return this.b[this.pos++]; };
  Reader.prototype.varint = function () { var v = 0, c; do { c = this.u8(); v = v * 128 + (c & 0x7F); } while (c & 0x80); return v; };

  /* Nguồn được đọc theo trang 64 KB, mỗi đợt tối đa BUDGET byte, nên bộ nhớ không phụ thuộc kích thước ROM. */
  var PSH = 16, PAGE = 1 << PSH, BUDGET = 24 << 20;
  async function loadPages(file, pages) { // pages: mảng chỉ số trang đã sắp xếp tăng dần, không trùng
    var m = new Map(), i = 0;
    while (i < pages.length) {
      var j = i; while (j + 1 < pages.length && pages[j + 1] - pages[i] < 64) j++;
      var a = pages[i], b = pages[j], buf = new Uint8Array(await file.slice(a * PAGE, Math.min(file.size, (b + 1) * PAGE)).arrayBuffer());
      for (var k = i; k <= j; k++) m.set(pages[k], buf.subarray((pages[k] - a) * PAGE, (pages[k] - a + 1) * PAGE));
      i = j + 1;
    }
    return m;
  }
  function copyFrom(m, pos, size, dst, dp) {
    while (size > 0) { var p = pos >>> PSH, o = pos & (PAGE - 1), n = Math.min(size, PAGE - o); dst.set(m.get(p).subarray(o, o + n), dp); dp += n; pos += n; size -= n; }
  }

  /* patch: Uint8Array; src: File; out(chunk Uint8Array) nhận từng cửa sổ; onProg(0..1) */
  async function vcdiffDecode(patch, src, out, onProg) {
    var r = new Reader(patch, 0);
    if (r.u8() !== 0xD6 || r.u8() !== 0xC3 || r.u8() !== 0xC4 || r.u8() !== 0x00) throw new Error('File vá không phải xdelta/VCDIFF.');
    var hdr = r.u8();
    if (hdr & 1) throw new Error('File vá dùng nén phụ, không hỗ trợ.');
    if (hdr & 2) throw new Error('File vá dùng bảng mã riêng, không hỗ trợ.');
    if (hdr & 4) { var n = r.varint(); r.pos += n; }
    var near = new Array(S_NEAR), same = new Array(S_SAME * 256), total = patch.length, crcOut = 0, outLen = 0;
    while (r.pos < total) {
      var win = r.u8(), segLen = 0, segPos = 0;
      if (win & 3) { segLen = r.varint(); segPos = r.varint(); }
      r.varint();
      var tlen = r.varint(), di = r.u8(); if (di !== 0) throw new Error('Cửa sổ xdelta có nén phụ.');
      var dataLen = r.varint(), instLen = r.varint(), addrLen = r.varint(), adler = 0;
      if (win & 4) adler = ((r.u8() << 24) >>> 0) + (r.u8() << 16) + (r.u8() << 8) + r.u8();
      var data = new Reader(patch, r.pos), inst = new Reader(patch, r.pos + dataLen), addr = new Reader(patch, r.pos + dataLen + instLen);
      r.pos += dataLen + instLen + addrLen;
      if (win & 2) throw new Error('Cửa sổ tham chiếu đích chưa hỗ trợ.');
      for (var i = 0; i < S_NEAR; i++) near[i] = 0; for (i = 0; i < same.length; i++) same[i] = 0; var nextSlot = 0;
      var target = new Uint8Array(tlen), tp = 0, sc = [], tc = [];
      /* Lượt 1: ADD/RUN ghi ngay; COPY từ nguồn gom lại (sc), COPY từ chính đích gom theo thứ tự (tc). */
      while (tp < tlen) {
        var code = CODE[inst.u8()];
        for (var k = 0; k < 6; k += 3) {
          var type = code[k]; if (type === NOOP) continue;
          var size = code[k + 1]; if (size === 0) size = inst.varint();
          if (type === ADD) { target.set(patch.subarray(data.pos, data.pos + size), tp); data.pos += size; }
          else if (type === RUN) { target.fill(data.u8(), tp, tp + size); }
          else {
            var mode = code[k + 2], here = segLen + tp, a;
            if (mode === 0) a = addr.varint(); else if (mode === 1) a = here - addr.varint();
            else if (mode < 2 + S_NEAR) a = near[mode - 2] + addr.varint(); else a = same[(mode - 2 - S_NEAR) * 256 + addr.u8()];
            near[nextSlot] = a; nextSlot = (nextSlot + 1) % S_NEAR; same[a % (S_SAME * 256)] = a;
            if (a < segLen) { if (a + size > segLen) throw new Error('COPY vượt biên nguồn.'); sc.push([segPos + a, size, tp]); }
            else tc.push(a - segLen, size, tp);
          }
          tp += size;
        }
      }
      /* Lượt 2: COPY từ nguồn, sắp theo địa chỉ, nạp theo từng đợt trong ngân sách bộ nhớ. */
      sc.sort(function (x, y) { return x[0] - y[0]; });
      i = 0;
      while (i < sc.length) {
        var pages = [], last = -1, j = i;
        while (j < sc.length) {
          var p0 = sc[j][0] >>> PSH, p1 = (sc[j][0] + sc[j][1] - 1) >>> PSH, add = 0;
          for (var p = Math.max(p0, last + 1); p <= p1; p++) add++;
          if (pages.length + add > (BUDGET >>> PSH) && pages.length) break;
          for (p = Math.max(p0, last + 1); p <= p1; p++) pages.push(p);
          if (p1 > last) last = p1; j++;
        }
        var m = await loadPages(src, pages);
        for (; i < j; i++) copyFrom(m, sc[i][0], sc[i][1], target, sc[i][2]);
        m = null;
      }
      /* Lượt 3: COPY từ chính đích theo đúng thứ tự (vùng đọc luôn đã hoàn tất). */
      for (i = 0; i < tc.length; i += 3) { var s0 = tc[i], sz = tc[i + 1], d0 = tc[i + 2]; for (var q = 0; q < sz; q++) target[d0 + q] = target[s0 + q]; }
      if (win & 4) { var ad = adler32(target); if (ad !== adler) throw new Error('Sai checksum cửa sổ (file vá tải lỗi?).'); }
      crcOut = crcUpdate(crcOut, target); outLen += tlen; out(target);
      if (onProg) { onProg(r.pos / total); await new Promise(function (res) { setTimeout(res, 0); }); }
    }
    return { crc: crcOut >>> 0, len: outLen };
  }
  function adler32(b) { var a = 1, c = 0; for (var i = 0; i < b.length; i++) { a = (a + b[i]) % 65521; c = (c + a) % 65521; } return ((c << 16) >>> 0) + a; }

  // ---------- UI ----------
  var $ = function (id) { return document.getElementById(id); };
  var ICONS = {
    ok: '<svg class="s-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m8 12 3 3 5-6"/></svg>',
    error: '<svg class="s-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>',
    info: '<svg class="s-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>',
    loading: '<svg class="s-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>'
  };
  var FILE = null, CRC = null, PICK = null, BUSY = false;
  function cfg() { return window.PATCHER_CONFIG; }
  function esc(s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function setStep(n) { document.querySelectorAll('#stepper li').forEach(function (li) { var k = +li.dataset.step; li.classList.toggle('active', k === n); li.classList.toggle('done', k < n); }); }
  function status(id, kind, title, body) {
    var el = $(id); if (!kind) { el.hidden = true; el.innerHTML = ''; return; }
    el.className = 'status ' + kind; el.innerHTML = (ICONS[kind] || ICONS.info) + '<div><p class="s-title">' + title + '</p>' + (body ? '<p class="s-body">' + body + '</p>' : '') + '</div>'; el.hidden = false;
  }
  function fmtMB(n) { return (n / 1048576).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' MB'; }
  function fmtSec(ms) { var s = Math.round(ms / 1000); return s >= 60 ? Math.floor(s / 60) + ' phút ' + (s % 60) + ' giây' : s + ' giây'; }
  function progress(show, pct, text, t0) {
    $('progress-box').hidden = !show; if (!show) return;
    $('status-text').textContent = text; var f = $('bar-fill');
    if (pct == null) { f.classList.add('indeterminate'); $('percent-text').textContent = ''; } else { f.classList.remove('indeterminate'); f.style.width = Math.round(pct * 100) + '%'; $('percent-text').textContent = Math.round(pct * 100) + '%'; }
    if (t0) $('elapsed-text').textContent = 'Đã chạy ' + fmtSec(Date.now() - t0);
  }
  /* Ô phiên bản: mỗi loại ROM chỉ có đúng một bản phù hợp, trang tự chọn (null = về bản mới nhất). */
  function versions() {
    var c = cfg(), a = [{ v: c.patchVersion, t: c.patchVersion + ' (' + c.updated + ')' }];
    (c.generics || []).forEach(function (g) { if (g.textVersion !== c.patchVersion) a.push({ v: g.textVersion, t: g.textVersion + ' (chỉ cho bản mod Overworld, DE)' }); });
    return a;
  }
  function setVersion(v) {
    var sel = $('patch-version'); sel.innerHTML = '';
    versions().forEach(function (o) { if (v && o.v !== v) return; var op = document.createElement('option'); op.value = o.v; op.textContent = o.t; sel.appendChild(op); });
    sel.disabled = true;
  }
  function newer(a, b) { a = a.replace(/^v/, '').split('.').map(Number); b = b.replace(/^v/, '').split('.').map(Number); for (var i = 0; i < 3; i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0); return false; }
  /* Đọc trang tải của tác giả; không đọc được thì im lặng, không ảnh hưởng việc vá. */
  async function checkUpstream() {
    var c = cfg(), up = c.upstream, box = $('upstream'); if (!up || !box) return;
    try {
      var res = await fetch(up.page, { cache: 'no-cache' }); if (!res.ok) return;
      var re = new RegExp(up.pattern, 'g'), html = await res.text(), m, top = null;
      while ((m = re.exec(html))) if (!top || newer(m[1], top)) top = m[1];
      if (!top) return;
      var link = '<a href="' + esc(up.page) + '" target="_blank" rel="noopener">Xem trang của tác giả</a>';
      if (newer(top, c.gameVersion)) status('upstream', 'info', 'Boundless đã có bản mới v' + top, 'Bản Việt hoá hiện theo ' + c.gameVersion + ', chưa hỗ trợ v' + top + '. Bạn vẫn vá và chơi ' + c.gameVersion + ' bình thường, hoặc chờ bản Việt hoá mới. ' + link);
    } catch (e) {}
  }
  async function onFile(f) {
    if (BUSY) return;
    FILE = f; CRC = null; PICK = null; setVersion(null); setStep(1); $('apply-btn').disabled = true; $('result-box').hidden = true; status('error-box'); status('verify-status');
    $('dz-main').textContent = 'Đã chọn file'; $('dz-sub').textContent = 'Bấm để đổi file khác'; $('dz-file').textContent = f.name + ' · ' + fmtMB(f.size); $('dz-file').hidden = false;
    if (f.size < 0x4000 || f.size > 1073741824) { status('rom-status', 'error', 'File không phải ROM .nds', 'File này ' + f.size.toLocaleString('vi-VN') + ' byte. Nếu là .zip/.7z thì giải nén trước rồi chọn file .nds bên trong.'); return; }
    if (window.innerWidth < 900) document.querySelector('.console').scrollIntoView({ block: 'start' });
    status('rom-status', 'loading', 'Đang kiểm tra ROM…', 'Đọc file để tính CRC32, mất vài giây.');
    var t0 = Date.now();
    CRC = await fileCrc(f, function (p) { status('rom-status', 'loading', 'Đang kiểm tra ROM… ' + Math.round(p * 100) + '%', 'Đọc file để tính CRC32, mất vài giây.'); });
    var c = cfg(), h = hex8(CRC), hit = c.patches.filter(function (p) { return p.sourceCrc === h; })[0];
    if (!hit) {
      if (h === c.targetCrc) { status('rom-status', 'info', 'ROM này đã là bản Việt hoá ' + c.patchVersion, 'Không cần vá lại, cứ dùng file này.'); return; }
      if (!(c.generics && window.BB2VI_GENERIC)) { status('rom-status', 'error', 'Không nhận ra ROM này (CRC32 ' + h + ')', 'Cần ROM Boundless Black 2 ' + c.gameVersion + ' hoặc ROM Pokémon Black 2 (USA, Europe) gốc.'); return; }
      var old = (c.oldVersions || []).filter(function (o) { return o.crc === h; })[0];
      if (old) { status('rom-status', 'info', 'Đây là bản Việt hoá cũ ' + old.version, 'Để lên ' + c.patchVersion + ' (game ' + c.gameVersion + '), hãy chọn ROM Pokémon Black 2 (USA, Europe) gốc hoặc ROM Boundless tiếng Anh v1.0.9 / ' + c.gameVersion + '. Save trong game dùng tiếp được.'); return; }
      status('rom-status', 'loading', 'Đang kiểm tra phần chữ của ROM…', 'Xem ROM có dựa trên Boundless không.');
      var g = await window.BB2VI_GENERIC.pick(f, c.generics), gc = await window.BB2VI_GENERIC.check(f, g.files);
      if (!gc.ok) {
        if (gc.done) status('rom-status', 'info', 'ROM này đã là bản Việt hoá mới nhất', 'ROM dựa trên Boundless ' + g.gameVersion + ', phần chữ đã là ' + g.textVersion + ', không cần vá lại.');
        else status('rom-status', 'error', 'Không vá được ROM này (CRC32 ' + h + ')', esc(gc.reason) + ' Cần ROM Boundless Black 2 ' + c.gameVersion + ' (bản tiếng Anh, bản mod, hoặc bản Việt hoá cũ), hoặc ROM Pokémon Black 2 (USA, Europe) gốc.');
        return;
      }
      var k = gc.kinds, title, body, base = f.name.replace(/\.nds$/i, '').replace(/\s*-VH-COMPLETE.*$/i, '').replace(/\s*-vi\d+$/i, '');
      var ver = g.textVersion, oldMod = g.gameVersion !== c.gameVersion, label = oldMod ? 'bản mod dựa trên Boundless ' + g.gameVersion : 'Boundless ' + g.gameVersion;
      if (k.cu && !k.khac) { title = 'Nhận ra: ' + label + ', đã Việt hoá'; body = 'Sẽ cập nhật phần chữ lên ' + ver + ', phần khác giữ nguyên. Save cũ dùng tiếp được.'; }
      else if (k.khac) { title = 'Nhận ra: ' + label + ', có sửa phần chữ'; body = 'Sẽ thay toàn bộ chữ và font bằng ' + ver + '. Lời thoại riêng của bản mod, nếu có, sẽ bị thay theo.'; }
      else { title = 'Nhận ra: ' + label; body = 'Sẽ thay phần chữ và font bằng tiếng Việt ' + ver + ', phần khác giữ nguyên.'; }
      if (oldMod) body += ' Bản mod này chưa lên ' + c.gameVersion + ' được, phải chờ tác giả bản mod cập nhật.';
      PICK = { generic: true, gen: g, chk: gc, sizeMB: g.sizeMB, file: g.file, outName: base + ' -VH-COMPLETE.nds' };
      status('rom-status', k.khac ? 'info' : 'ok', title, body);
      $('version-note').textContent = 'Tải ' + g.sizeMB + ' MB · CRC32 ' + h; $('version-note').hidden = false;
      setVersion(g.textVersion); $('apply-btn').disabled = false; setStep(2); return;
    }
    PICK = hit; setVersion(cfg().patchVersion);
    status('rom-status', 'ok', 'Nhận ra: ' + (hit.shortName || hit.sourceName), 'Sẽ tạo bản Việt hoá ' + cfg().patchVersion + '. Save trong game dùng tiếp được.');
    $('version-note').textContent = 'Tải ' + hit.sizeMB + ' MB · CRC32 ' + h; $('version-note').hidden = false;
    $('apply-btn').disabled = false; setStep(2);
  }
  async function go() {
    if (!FILE || !PICK || BUSY) return;
    BUSY = true; $('apply-btn').disabled = true; $('drop-zone').classList.add('disabled'); status('error-box'); $('result-box').hidden = true;
    var t0 = Date.now(), tick = setInterval(function () { $('elapsed-text').textContent = 'Đã chạy ' + fmtSec(Date.now() - t0); }, 1000);
    try {
      if (PICK.generic) { await goGeneric(t0); return; }
      progress(true, null, 'Đang tải file vá (' + PICK.sizeMB + ' MB)…', t0);
      var res = await fetch(PICK.file + '?v=' + encodeURIComponent(cfg().patchVersion), { cache: 'no-cache' }); if (!res.ok) throw new Error('Không tải được file vá (HTTP ' + res.status + '). Kiểm tra mạng rồi thử lại.');
      var patch;
      if (res.body && res.headers.get('content-length')) {
        var tot = +res.headers.get('content-length'), got = 0, rd = res.body.getReader(), chunks = [];
        while (true) { var r0 = await rd.read(); if (r0.done) break; chunks.push(r0.value); got += r0.value.length; progress(true, got / tot, 'Đang tải file vá (' + fmtMB(got) + ' / ' + fmtMB(tot) + ')…'); }
        patch = new Uint8Array(got); var o = 0; chunks.forEach(function (ch) { patch.set(ch, o); o += ch.length; });
      } else patch = new Uint8Array(await res.arrayBuffer());
      progress(true, 0, 'Đang vá ROM…');
      var parts = [], pend = [], pendN = 0;
      var flush = function () { if (pend.length) { parts.push(new Blob(pend)); pend = []; pendN = 0; } };
      var r = await vcdiffDecode(patch, FILE, function (chunk) { pend.push(chunk); pendN += chunk.length; if (pendN >= (32 << 20)) flush(); }, function (p) { progress(true, p, 'Đang vá ROM…'); });
      flush(); patch = null; progress(true, 1, 'Đang kiểm tra kết quả…');
      var c = cfg();
      if (hex8(r.crc) !== c.targetCrc) throw new Error('ROM tạo ra có CRC32 ' + hex8(r.crc) + ', khác dự kiến ' + c.targetCrc + '. Hãy kiểm tra lại ROM nguồn hoặc tải lại trang rồi thử lại.');
      var blob = new Blob(parts, { type: 'application/octet-stream' }), url = URL.createObjectURL(blob);
      var a = $('download-link'); a.href = url; a.download = c.outputName; $('download-meta').textContent = c.outputName + '. Nếu trình duyệt không tự tải, hãy bấm nút ở trên.';
      $('ex-rom').textContent = c.outputName; $('ex-sav').textContent = c.outputName.replace(/\.nds$/i, '.sav');
      $('result-box').hidden = false; setStep(3);
      status('verify-status', 'ok', 'Đã kiểm tra: CRC32 ' + hex8(r.crc) + ' khớp', 'Vá xong trong ' + fmtSec(Date.now() - t0) + ' · ' + fmtMB(r.len) + '.');
      progress(false);
      try { a.click(); } catch (e) {}
      $('result-box').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (e) {
      progress(false); status('error-box', 'error', 'Vá thất bại', esc(e && e.message || e)); $('apply-btn').disabled = false;
    } finally { clearInterval(tick); BUSY = false; $('drop-zone').classList.remove('disabled'); }
  }
  async function fetchBytes(url, label) {
    var res = await fetch(url + (url.indexOf('?') < 0 ? '?' : '&') + 'v=' + encodeURIComponent(cfg().patchVersion), { cache: 'no-cache' }); if (!res.ok) throw new Error('Không tải được file (HTTP ' + res.status + '). Kiểm tra mạng rồi thử lại.');
    if (res.body && res.headers.get('content-length')) {
      var tot = +res.headers.get('content-length'), got = 0, rd = res.body.getReader(), chunks = [];
      while (true) { var r0 = await rd.read(); if (r0.done) break; chunks.push(r0.value); got += r0.value.length; progress(true, got / tot, label + ' (' + fmtMB(got) + ' / ' + fmtMB(tot) + ')…'); }
      var b = new Uint8Array(got), o = 0; chunks.forEach(function (ch) { b.set(ch, o); o += ch.length; }); return b;
    }
    return new Uint8Array(await res.arrayBuffer());
  }
  async function goGeneric(t0) {
    var c = cfg(), G = window.BB2VI_GENERIC;
    progress(true, null, 'Đang tải dữ liệu Việt hoá (' + PICK.sizeMB + ' MB)…', t0);
    var gz = await fetchBytes(PICK.file, 'Đang tải dữ liệu Việt hoá');
    progress(true, null, 'Đang giải nén…');
    var bin = await G.gunzip(gz); gz = null;
    progress(true, null, 'Đang ghép ROM…');
    var parts = await G.build(FILE, PICK.gen.files, bin, PICK.chk); bin = null;
    var blob = new Blob(parts, { type: 'application/octet-stream' });
    if (blob.size !== (parts.outSize || FILE.size)) throw new Error('ROM tạo ra sai kích thước (' + blob.size + ' byte).');
    var url = URL.createObjectURL(blob), a = $('download-link'), name = PICK.outName;
    a.href = url; a.download = name; $('download-meta').textContent = name + '. Nếu trình duyệt không tự tải, hãy bấm nút ở trên.';
    $('ex-rom').textContent = name; $('ex-sav').textContent = name.replace(/\.nds$/i, '.sav');
    $('result-box').hidden = false; setStep(3);
    status('verify-status', 'ok', 'Đã kiểm tra dữ liệu Việt hoá (CRC32 từng file khớp)', 'Vá xong trong ' + fmtSec(Date.now() - t0) + ' · ' + fmtMB(blob.size) + '. Chỉ phần chữ và font được thay, phần mod giữ nguyên.');
    progress(false);
    try { a.click(); } catch (e) {}
    $('result-box').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  document.addEventListener('DOMContentLoaded', function () {
    var c = cfg(), inp = $('rom-file'), drop = $('drop-zone');
    inp.addEventListener('change', function () { if (inp.files[0]) onFile(inp.files[0]); });
    ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('dragover'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('dragover'); }); });
    drop.addEventListener('drop', function (e) { var f = e.dataTransfer.files[0]; if (f) onFile(f); });
    $('apply-btn').addEventListener('click', go);
    setVersion(null); checkUpstream();
    $('badgeVer').textContent = c.patchVersion; $('badgeSub').textContent = 'ra ngày ' + c.updated + '.';
    if (window.matchMedia && matchMedia('(hover: none)').matches) $('dz-sub').textContent = 'Bấm vào đây để mở thư mục trên máy';
    var tb = document.querySelector('#roms tbody'), rows = c.patches.map(function (p) { return [p.shortName || p.sourceName, c.patchVersion, p.sizeMB]; });
    (c.generics || []).forEach(function (g) { if (g.modName) rows.push([g.modName, g.textVersion, g.sizeMB]); });
    rows.forEach(function (r) { tb.insertAdjacentHTML('beforeend', '<tr><th scope="row">' + esc(r[0]) + '</th><td><b>' + esc(r[1]) + '</b></td><td>' + esc(r[2]) + ' MB</td></tr>'); });
    if (c.contact && c.contact.url) { $('contact-btn').href = c.contact.url; $('contact-label').textContent = c.contact.label || 'Liên hệ'; }
    document.querySelectorAll('[data-cfg]').forEach(function (el) { el.textContent = c[el.dataset.cfg] || ''; });
    var cb = $('coffee-btn'); if (cb) cb.addEventListener('click', function () { var q = $('coffee-qr'); q.hidden = !q.hidden; cb.textContent = q.hidden ? 'Hiện mã QR' : 'Ẩn mã QR'; cb.setAttribute('aria-expanded', String(!q.hidden)); if (!q.hidden) q.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); });
    if (c.changelog && c.changelog.length) {
      var box = $('changelog-list');
      c.changelog.forEach(function (v, i) {
        var d = document.createElement('details'); d.className = 'acc changelog'; if (i === 0) d.open = true;
        var sm = document.createElement('summary'); sm.textContent = v.version; var tm = document.createElement('time'); tm.textContent = v.date; sm.appendChild(tm); d.appendChild(sm);
        var body = document.createElement('div'); body.className = 'acc-body';
        if (v.summary) { var p = document.createElement('p'); p.textContent = v.summary; body.appendChild(p); }
        var ul = document.createElement('ul'); ul.className = 'notes';
        (v.items || []).forEach(function (t) { var li = document.createElement('li'); li.textContent = t; ul.appendChild(li); });
        body.appendChild(ul);
        if (v.author) {
          var ad = document.createElement('details'), as = document.createElement('summary'); ad.className = 'author'; ad.open = !!(window.matchMedia && matchMedia('(min-width: 900px)').matches);
          as.textContent = v.author.title; ad.appendChild(as); body.appendChild(ad);
          var au = document.createElement('ul'); au.className = 'notes';
          v.author.items.forEach(function (t) { var li = document.createElement('li'); li.textContent = t; au.appendChild(li); });
          ad.appendChild(au);
          if (v.author.link) { var lp = document.createElement('p'), la = document.createElement('a'); la.href = v.author.link; la.target = '_blank'; la.rel = 'noopener'; la.textContent = 'Trang Boundless Black 2 của tác giả magickappy'; lp.appendChild(la); ad.appendChild(lp); }
        }
        d.appendChild(body); box.appendChild(d);
      });
    }
    if (c.gallery && c.gallery.length) {
      var g = $('gallery-grid'); c.gallery.forEach(function (it) {
        var fig = document.createElement('figure'); fig.className = 'shot';
        fig.innerHTML = '<a href="' + esc(it.src) + '" target="_blank" rel="noopener"><img src="' + esc(it.src) + '" alt="' + esc(it.caption || '') + '" loading="lazy"></a>' + (it.caption ? '<figcaption>' + esc(it.caption) + '</figcaption>' : '');
        g.appendChild(fig);
      });
      $('gallery').hidden = false; $('navGallery').hidden = false;
    }
  });
  window.BB2VI = { fileCrc: fileCrc, vcdiffDecode: vcdiffDecode, hex8: hex8 };
})();
