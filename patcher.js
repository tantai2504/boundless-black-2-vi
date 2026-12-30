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
  var FILE = null, CRC = null, PICK = null, BUSY = false, TOKEN = 0, LAST_URL = null;
  function cfg() { return window.PATCHER_CONFIG; }
  function esc(s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function setStep(n) { document.querySelectorAll('#stepper li').forEach(function (li) { var k = +li.dataset.step; li.classList.toggle('active', k === n); li.classList.toggle('done', k < n); }); }
  function status(id, kind, title, body) {
    var el = $(id); if (!kind) { el.hidden = true; el.innerHTML = ''; return; }
    el.className = 'status ' + kind; el.innerHTML = (ICONS[kind] || ICONS.info) + '<div><p class="s-title">' + title + '</p>' + (body ? '<p class="s-body">' + body + '</p>' : '') + '</div>'; el.hidden = false;
  }
  function progress(show, pct, text, t0) {
    $('progress-box').hidden = !show; if (!show) return;
    $('status-text').textContent = text; var f = $('bar-fill');
    if (pct == null) { f.classList.add('indeterminate'); $('percent-text').textContent = ''; } else { f.classList.remove('indeterminate'); f.style.width = Math.round(pct * 100) + '%'; $('percent-text').textContent = Math.round(pct * 100) + '%'; }
    if (t0) elapsed();
  }
  /* ROM dùng được: hiện tên loại ROM, nút vá ghi luôn bản sẽ lên. */
  function ready(kind, title, body, ver, canMap, onlyMap) {
    var k = $('kieu'); k.hidden = !(canMap && !onlyMap && cfg().mapMod); k.querySelector('[value=""]').checked = true;
    status('rom-status', kind, title, body); $('apply-label').textContent = onlyMap ? 'Thêm Pokémon đi trên map' : 'Vá lên ' + ver; $('apply-btn').disabled = false; setStep(2);
  }
  function elapsed() { $('elapsed-text').textContent = 'Đừng đóng tab này'; }
  function done(url, name, title, body) {
    if (LAST_URL && LAST_URL !== url) try { URL.revokeObjectURL(LAST_URL); } catch (e) {}
    LAST_URL = url; var a = $('download-link'); a.href = url; a.download = name; $('ex-sav').textContent = name.replace(/\.nds$/i, '.sav');
    $('result-box').hidden = false; setStep(3); status('verify-status', 'ok', title, body); progress(false);
    try { a.click(); } catch (e) {}
    $('result-box').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function newer(a, b) { a = a.replace(/^[^\d]*/, '').split('.').map(Number); b = b.replace(/^[^\d]*/, '').split('.').map(Number); for (var i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0); return false; }
  /* Đọc trang tải của tác giả; không đọc được thì im lặng, không ảnh hưởng việc vá. */
  async function checkUpstream() {
    var c = cfg(), up = c.upstream, box = $('upstream'); if (!up || !box) return;
    try {
      var res = await fetch(up.page, { cache: 'no-cache' }); if (!res.ok) return;
      var re = new RegExp(up.pattern, 'g'), html = await res.text(), m, top = null;
      while ((m = re.exec(html))) if (!top || newer(m[1], top)) top = m[1];
      if (!top) return;
      var link = '<a href="' + esc(up.link || up.page) + '" target="_blank" rel="noopener">Xem bản mới</a>';
      if (newer(top, c.gameVersion)) status('upstream', 'info', (up.label || 'Boundless') + ' đã có v' + top, 'Bản Việt hoá cho v' + top + ' đang được làm. Bạn vẫn vá và chơi ' + c.gameVersion + ' bình thường. ' + link);
    } catch (e) {}
  }
  async function onFile(f) {
    if (BUSY) return;
    var tk = ++TOKEN; FILE = f; CRC = null; PICK = null; setStep(1); $('apply-btn').disabled = true; $('result-box').hidden = true; status('error-box'); status('verify-status');
    $('dz-main').textContent = f.name; $('dz-sub').textContent = 'Bấm để đổi file';
    if (f.size < 0x4000 || f.size > 1073741824) { status('rom-status', 'error', 'Đây không phải file ROM', 'Hãy chọn file .nds. File .zip, .7z phải giải nén trước.'); return; }
    if (window.innerWidth < 900) document.querySelector('.console').scrollIntoView({ block: 'start' });
    status('rom-status', 'loading', 'Đang kiểm tra ROM…');
    try { CRC = await fileCrc(f, function (p) { if (tk === TOKEN) status('rom-status', 'loading', 'Đang kiểm tra ROM… ' + Math.round(p * 100) + '%'); }); }
    catch (e) { if (tk === TOKEN) status('rom-status', 'error', 'Không đọc được file này', 'Hãy chép ROM vào bộ nhớ máy (không mở trực tiếp từ Drive, Zalo hay file nén) rồi chọn lại.'); return; }
    if (tk !== TOKEN) return;
    var c = cfg(), h = hex8(CRC), hit = c.patches.filter(function (p) { return p.sourceCrc === h; })[0],
      need = (c.needText || 'Hãy chọn ROM Boundless v1.0.10, ' + c.gameVersion + ' hoặc Black 2 gốc (USA, Europe).') + ' Mã ROM: ' + h + '.';
    /* ROM nhận ra được nhưng phải vá ở trang/tab khác (vd. bản DE). */
    var hint = (c.hints || []).filter(function (x) { return x.crc === h; })[0];
    if (!hit && hint) { status('rom-status', hint.kind || 'info', esc(hint.title), hint.body); return; }
    if (!hit) {
      if (h === c.targetCrc && c.mapMod) { PICK = { self: true }; ready('ok', 'ROM này đã là bản mới nhất', 'Bạn có thể thêm Pokémon đi trên map (thử nghiệm). Save cũ dùng tiếp được.', '', true, true); return; }
      if (h === c.targetCrc || (c.mapMod && h === c.mapMod.crc)) { status('rom-status', 'info', 'ROM này đã là bản mới nhất', 'Không cần vá lại.'); return; }
      if (!(c.generics && c.generics.length && window.BB2VI_GENERIC)) { status('rom-status', 'error', 'Không vá được ROM này', need); return; }
      var old = (c.oldVersions || []).filter(function (o) { return o.crc === h; })[0];
      if (old) { status('rom-status', 'info', 'Bản ' + old.version + ' không vá tiếp được', 'Hãy chọn ROM Boundless tiếng Anh hoặc Black 2 gốc (USA, Europe). Save cũ vẫn dùng được.'); return; }
      status('rom-status', 'loading', 'Đang kiểm tra ROM…');
      var g = await window.BB2VI_GENERIC.pick(f, c.generics), gc = await window.BB2VI_GENERIC.check(f, g.files);
      if (tk !== TOKEN) return;
      if (!gc.ok) {
        if (gc.done) status('rom-status', 'info', 'ROM này đã là bản mới nhất (' + g.textVersion + ')', 'Không cần vá lại.');
        else status('rom-status', 'error', 'Không vá được ROM này', esc(gc.reason) + ' ' + need);
        return;
      }
      var k = gc.kinds, base = f.name.replace(/\.nds$/i, '').replace(/\s*-VH-COMPLETE.*$/i, '').replace(/\s*-vi\d+$/i, '');
      var oldMod = g.gameVersion !== c.gameVersion, title = oldMod ? 'Bản mod Boundless' : 'Boundless';
      var body = k.khac ? 'Lời thoại riêng của bản mod sẽ được thay bằng bản Việt hoá.' : 'Save cũ dùng tiếp được.';
      PICK = { generic: true, gen: g, chk: gc, sizeMB: g.sizeMB, file: g.file, outName: base + ' -VH-COMPLETE.nds' };
      ready(k.khac ? 'info' : 'ok', title, body, g.textVersion); return;
    }
    PICK = hit; ready('ok', hit.shortName || hit.sourceName, hit.note || '', hit.patchVersion || c.patchVersion, !hit.targetCrc);
  }
  async function go() {
    if (!FILE || !PICK || BUSY) return;
    BUSY = true; $('apply-btn').disabled = true; $('drop-zone').classList.add('disabled'); status('error-box'); $('result-box').hidden = true;
    var t0 = Date.now();
    try {
      if (PICK.generic) { await goGeneric(t0); return; }
      if (PICK.self) { await addMap(FILE, t0); return; }
      var wantMap = !$('kieu').hidden && document.querySelector('input[name=kieu]:checked').value === 'map';
      /* steps: vá nối tiếp nhiều file (ROM Việt hoá cũ -> bản kế tiếp -> ... -> bản mới nhất) */
      var steps = PICK.steps || [PICK.file], src = FILE, parts, r, c = cfg();
      for (var si = 0; si < steps.length; si++) {
        var lab = steps.length > 1 ? ' (' + (si + 1) + '/' + steps.length + ')' : '';
        progress(true, null, 'Đang tải bản vá' + lab + '…', t0);
        var res = await fetch(steps[si] + '?v=' + encodeURIComponent(PICK.patchVersion || c.patchVersion), { cache: 'no-cache' }); if (!res.ok) throw new Error('Không tải được bản vá (HTTP ' + res.status + '). Kiểm tra mạng rồi thử lại.');
        var patch;
        if (res.body && res.headers.get('content-length')) {
          var tot = +res.headers.get('content-length'), got = 0, rd = res.body.getReader(), chunks = [];
          while (true) { var r0 = await rd.read(); if (r0.done) break; chunks.push(r0.value); got += r0.value.length; progress(true, got / tot, 'Đang tải bản vá' + lab + '…'); }
          patch = new Uint8Array(got); var o = 0; chunks.forEach(function (ch) { patch.set(ch, o); o += ch.length; });
        } else patch = new Uint8Array(await res.arrayBuffer());
        progress(true, 0, 'Đang vá ROM' + lab + '…');
        parts = []; var pend = [], pendN = 0;
        var flush = function () { if (pend.length) { parts.push(new Blob(pend)); pend = []; pendN = 0; } };
        r = await vcdiffDecode(patch, src, function (chunk) { pend.push(chunk); pendN += chunk.length; if (pendN >= (32 << 20)) flush(); }, function (p) { progress(true, p, 'Đang vá ROM' + lab + '…'); });
        flush(); patch = null;
        if (si < steps.length - 1) { src = new Blob(parts, { type: 'application/octet-stream' }); parts = null; }
      }
      progress(true, 1, 'Đang kiểm tra…');
      if (hex8(r.crc) !== (PICK.targetCrc || c.targetCrc)) throw new Error('ROM tạo ra bị sai (mã ' + hex8(r.crc) + '). Hãy tải lại trang rồi thử lại.');
      var blob = new Blob(parts, { type: 'application/octet-stream' }), url;
      if (wantMap) { parts = null; await addMap(blob, t0); return; }
      url = URL.createObjectURL(blob);
      done(url, PICK.outputName || c.outputName, 'Đã kiểm tra, ROM không lỗi');
    } catch (e) {
      progress(false); var msg = String(e && e.message || e);
      if (e instanceof RangeError || /memory|allocation|bộ nhớ/i.test(msg)) msg = 'Máy không đủ bộ nhớ. Đóng bớt tab và ứng dụng khác, tải lại trang rồi thử lại. Điện thoại yếu nên vá trên máy tính.';
      else if (e instanceof TypeError && /fetch|network|Failed/i.test(msg)) msg = 'Mất mạng khi tải bản vá. Kiểm tra mạng rồi bấm vá lại.';
      else if (/NotReadable|could not be read/i.test(msg)) msg = 'Không đọc được ROM nữa (file bị di chuyển hoặc mất quyền). Chọn lại ROM rồi vá lại.';
      status('error-box', 'error', 'Vá thất bại', esc(msg)); $('apply-btn').disabled = false;
    } finally { BUSY = false; $('drop-zone').classList.remove('disabled'); }
  }
  async function fetchBytes(url, label) {
    var res = await fetch(url + (url.indexOf('?') < 0 ? '?' : '&') + 'v=' + encodeURIComponent(cfg().patchVersion), { cache: 'no-cache' }); if (!res.ok) throw new Error('Không tải được bản vá (HTTP ' + res.status + '). Kiểm tra mạng rồi thử lại.');
    if (res.body && res.headers.get('content-length')) {
      var tot = +res.headers.get('content-length'), got = 0, rd = res.body.getReader(), chunks = [];
      while (true) { var r0 = await rd.read(); if (r0.done) break; chunks.push(r0.value); got += r0.value.length; progress(true, got / tot, label + '…'); }
      var b = new Uint8Array(got), o = 0; chunks.forEach(function (ch) { b.set(ch, o); o += ch.length; }); return b;
    }
    return new Uint8Array(await res.arrayBuffer());
  }
  /* Thay các vùng byte trong file mod lên ROM Việt hoá (src: File/Blob đúng targetCrc), rồi kiểm tra CRC cả ROM. */
  async function addMap(src, t0) {
    var md = cfg().mapMod;
    progress(true, null, 'Đang thêm Pokémon trên map…', t0);
    var b = await window.BB2VI_GENERIC.gunzip(await fetchBytes(md.file, 'Đang tải bản vá')), dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
    if (dv.getUint32(0, false) !== 0x42424531) throw new Error('Bản vá tải về bị lỗi. Hãy tải lại trang rồi thử lại.');
    var n = dv.getUint32(4, true), dp = 8 + n * 8, pos = 0, out = [];
    for (var i = 0; i < n; i++) { var off = dv.getUint32(8 + i * 8, true), len = dv.getUint32(12 + i * 8, true); if (off > pos) out.push(src.slice(pos, off)); out.push(b.subarray(dp, dp + len)); dp += len; pos = off + len; }
    out.push(src.slice(pos, src.size));
    var blob = new Blob(out, { type: 'application/octet-stream' });
    var crc = hex8(await fileCrc(blob, function (p) { progress(true, p, 'Đang kiểm tra…'); }));
    if (crc !== md.crc) throw new Error('ROM tạo ra bị sai (mã ' + crc + '). Hãy tải lại trang rồi thử lại.');
    done(URL.createObjectURL(blob), md.outputName, 'Đã kiểm tra, ROM không lỗi');
  }
  async function goGeneric(t0) {
    var c = cfg(), G = window.BB2VI_GENERIC;
    progress(true, null, 'Đang tải bản vá…', t0);
    var gz = await fetchBytes(PICK.file, 'Đang tải bản vá');
    progress(true, null, 'Đang vá ROM…');
    var bin = await G.gunzip(gz); gz = null;
    progress(true, null, 'Đang vá ROM…');
    var parts = await G.build(FILE, PICK.gen.files, bin, PICK.chk); bin = null;
    var blob = new Blob(parts, { type: 'application/octet-stream' });
    if (blob.size !== (parts.outSize || FILE.size)) throw new Error('ROM tạo ra bị sai (' + blob.size + ' byte). Hãy tải lại trang rồi thử lại.');
    done(URL.createObjectURL(blob), PICK.outName, 'Đã kiểm tra, bản vá không lỗi');
  }
  document.addEventListener('DOMContentLoaded', function () {
    var c = cfg(), inp = $('rom-file'), drop = $('drop-zone');
    inp.addEventListener('change', function () { var f = inp.files[0]; if (f && !BUSY) { onFile(f); inp.value = ''; } });
    window.addEventListener('beforeunload', function (e) { if (BUSY) { e.preventDefault(); e.returnValue = ''; } });
    ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('dragover'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('dragover'); }); });
    drop.addEventListener('drop', function (e) { var f = e.dataTransfer.files[0]; if (f) onFile(f); });
    $('apply-btn').addEventListener('click', go);
    checkUpstream();
    $('badgeVer').textContent = c.patchVersion; $('badgeSub').textContent = '(' + c.updated + ')';
    if (window.matchMedia && matchMedia('(hover: none)').matches) $('dz-sub').textContent = 'File .zip phải giải nén trước';
    var tb = document.querySelector('#roms tbody'), rows = c.romTable || [];
    rows.forEach(function (r) { tb.insertAdjacentHTML('beforeend', '<tr><th scope="row">' + esc(r[0]) + '</th><td><b>' + esc(r[1]) + '</b></td></tr>'); });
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
          if (v.author.link) { var lp = document.createElement('p'), la = document.createElement('a'); la.href = v.author.link; la.target = '_blank'; la.rel = 'noopener'; la.textContent = 'Xem trang của tác giả'; lp.appendChild(la); ad.appendChild(lp); }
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
