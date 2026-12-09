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
  var FILE = null, CRC = null, PICK = null;
  function setStep(n) { for (var i = 1; i <= 3; i++) { var el = $('st' + i); if (el) el.classList.toggle('on', i <= n); } }
  function msg(id, html, cls) { var el = $(id); if (!el) return; el.innerHTML = html; el.className = 'msg ' + (cls || ''); el.style.display = html ? '' : 'none'; }
  async function onFile(f) {
    FILE = f; CRC = null; PICK = null; setStep(1); msg('m1', 'Đang kiểm tra ROM (' + (f.size / 1048576).toFixed(0) + ' MB)…');
    $('btnGo').disabled = true; $('dl').style.display = 'none';
    if (f.size !== 536870912) { msg('m1', 'File không đúng 512 MB (' + f.size.toLocaleString('vi-VN') + ' byte). Cần ROM .nds chưa nén.', 'err'); return; }
    CRC = await fileCrc(f, function (p) { $('p1').style.width = Math.round(p * 100) + '%'; });
    var cfg = window.PATCHER_CONFIG, hit = cfg.patches.filter(function (p) { return p.sourceCrc === hex8(CRC); })[0];
    if (!hit) {
      var already = cfg.patches.some(function (p) { return p.targetCrc === hex8(CRC); });
      msg('m1', already ? 'ROM này đã là bản Việt hoá mới nhất, không cần vá.' : 'Không nhận ra ROM này (CRC32 ' + hex8(CRC) + ').<br>Cần ROM Boundless Black 2 <b>v' + cfg.gameVersion + ' tiếng Anh</b> (CRC32 ' + cfg.patches[0].sourceCrc + ') hoặc ROM Pokémon Black 2 (USA/EUR) gốc (CRC32 ' + cfg.patches[1].sourceCrc + ').', 'err'); return;
    }
    PICK = hit; msg('m1', 'Nhận ra: <b>' + hit.sourceName + '</b> (CRC32 ' + hex8(CRC) + '). Sẽ tạo <b>' + hit.outputName + '</b> bằng file vá ' + hit.sizeMB + ' MB.', 'ok');
    $('btnGo').disabled = false; setStep(2);
  }
  async function go() {
    if (!FILE || !PICK) return;
    $('btnGo').disabled = true; msg('m2', 'Đang tải file vá (' + PICK.sizeMB + ' MB)…');
    try {
      var res = await fetch(PICK.file); if (!res.ok) throw new Error('Không tải được file vá (' + res.status + ').');
      var patch = new Uint8Array(await res.arrayBuffer());
      msg('m2', 'Đang vá… đừng đóng tab này.'); $('p2').style.width = '0%';
      var parts = [], pend = [], pendN = 0, t0 = Date.now();
      var flush = function () { if (pend.length) { parts.push(new Blob(pend)); pend = []; pendN = 0; } };
      var r = await vcdiffDecode(patch, FILE, function (chunk) { pend.push(chunk); pendN += chunk.length; if (pendN >= (32 << 20)) flush(); }, function (p) { $('p2').style.width = Math.round(p * 100) + '%'; });
      flush(); $('p2').style.width = '100%';
      if (hex8(r.crc) !== PICK.targetCrc) throw new Error('ROM tạo ra có CRC32 ' + hex8(r.crc) + ', khác dự kiến ' + PICK.targetCrc + '. Hãy kiểm tra lại ROM nguồn.');
      var blob = new Blob(parts, { type: 'application/octet-stream' }), url = URL.createObjectURL(blob);
      var a = $('dlA'); a.href = url; a.download = PICK.outputName; a.textContent = 'Tải ' + PICK.outputName;
      $('dl').style.display = ''; setStep(3);
      msg('m2', 'Xong trong ' + ((Date.now() - t0) / 1000).toFixed(0) + ' giây · CRC32 ' + hex8(r.crc) + ' khớp.', 'ok');
      try { a.click(); } catch (e) {}
    } catch (e) { msg('m2', 'Lỗi: ' + (e && e.message || e), 'err'); $('btnGo').disabled = false; }
  }
  document.addEventListener('DOMContentLoaded', function () {
    var inp = $('rom'), drop = $('drop');
    inp.addEventListener('change', function () { if (inp.files[0]) onFile(inp.files[0]); });
    ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); }); });
    drop.addEventListener('drop', function (e) { var f = e.dataTransfer.files[0]; if (f) onFile(f); });
    $('btnGo').addEventListener('click', go);
    var cfg = window.PATCHER_CONFIG; $('verTag').textContent = 'bản dịch ' + cfg.patchVersion + ' · cho Boundless v' + cfg.gameVersion;
    document.querySelectorAll('[data-cfg]').forEach(function (el) { el.textContent = cfg[el.dataset.cfg] || ''; });
  });
  window.BB2VI = { fileCrc: fileCrc, vcdiffDecode: vcdiffDecode, hex8: hex8 };
})();
