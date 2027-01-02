'use strict';
/* Vá ROM GBA (.bps) ngay trên trình duyệt. Thêm game mới: thêm một mục vào GAME. */
(function () {
  var GAME = [
    { ten: 'Ghost Grey v1.0.5', ban: 'v0.3', ra: 'Pokemon Ghost Grey v1.0.5 - Viet hoa v0.3.gba', crcRa: '5B241D8D',
      goc: { '919BF820': 'gba/ghost-grey-vh-v0.3.bps' }, cu: ['152C5F3A'] },
    { ten: 'Unbound Mega ZA v1.2', ban: 'v0.2', ra: 'Pokemon Unbound Mega ZA v1.2 - Viet hoa v0.2.gba', crcRa: 'CF3E10D3',
      goc: { '4B3D4957': 'gba/unbound-mega-za-vh-v0.2.bps', '226B16AE': 'gba/unbound-mega-za-vh-v0.2-tu-ban-mod.bps' }, cu: ['32024BCA', 'D635C32D'] }
  ];
  var FIRERED = ['DD88761C', '84EE4776'];
  var $ = function (i) { return document.getElementById(i); }, rom = null, chon = null, url = null, luot = 0;
  var T = new Uint32Array(256);
  for (var i = 0; i < 256; i++) { var c = i; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; T[i] = c >>> 0; }
  function crc(b) { var c = -1; for (var i = 0, n = b.length; i < n; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return ('0000000' + ((c ^ -1) >>> 0).toString(16).toUpperCase()).slice(-8); }
  function u32(b, o) { return (b[o] | b[o + 1] << 8 | b[o + 2] << 16 | b[o + 3] << 24) >>> 0; }
  function u16(b, o) { return b[o] | b[o + 1] << 8; }
  function hex(n) { return ('0000000' + n.toString(16).toUpperCase()).slice(-8); }

  function va(s, f) {
    var loi = function (m) { throw new Error(m); };
    if (f.length < 19 || String.fromCharCode(f[0], f[1], f[2], f[3]) !== 'BPS1' || crc(f.subarray(0, f.length - 4)) !== hex(u32(f, f.length - 4))) loi('File vá tải về bị hỏng. Hãy tải lại trang rồi thử lại.');
    var p = 4, het = f.length - 12;
    function so() { var v = 0, h = 1; for (;;) { var x = f[p++]; v += (x & 127) * h; if (x & 128) return v; h *= 128; v += h; } }
    var ls = so(), lt = so(), m = so(); p += m;
    if (ls !== s.length) loi('ROM không khớp với file vá.');
    var t = new Uint8Array(lt), o = 0, r = 0, q = 0;
    while (p < het) {
      var x = so(), kieu = x % 4, n = Math.floor(x / 4) + 1, e;
      if (kieu === 0) { t.set(s.subarray(o, o + n), o); o += n; }
      else if (kieu === 1) { t.set(f.subarray(p, p + n), o); p += n; o += n; }
      else {
        e = so(); e = e % 2 ? -Math.floor(e / 2) : e / 2;
        if (kieu === 2) { r += e; t.set(s.subarray(r, r + n), o); r += n; o += n; }
        else { q += e; while (n--) t[o++] = t[q++]; }
      }
    }
    if (crc(t) !== hex(u32(f, f.length - 8))) loi('ROM vá ra không đúng. Hãy thử lại.');
    return t;
  }

  /* Lấy file .gba đầu tiên trong .zip */
  async function giaiNen(b) {
    var e = b.length - 22; while (e >= 0 && u32(b, e) !== 0x06054b50) e--;
    if (e < 0) throw new Error('File .zip bị hỏng.');
    for (var n = u16(b, e + 10), p = u32(b, e + 16); n--;) {
      var kieu = u16(b, p + 10), nen = u32(b, p + 20), d = u32(b, p + 42), lt = u16(b, p + 28);
      var ten = new TextDecoder().decode(b.subarray(p + 46, p + 46 + lt));
      if (/\.gba$/i.test(ten) && !/^__MACOSX/.test(ten)) {
        var a = d + 30 + u16(b, d + 26) + u16(b, d + 28), x = b.slice(a, a + nen);
        if (!kieu) return x;
        if (kieu !== 8 || typeof DecompressionStream === 'undefined') throw new Error('Hãy giải nén .zip rồi chọn file .gba.');
        return new Uint8Array(await new Response(new Blob([x]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
      }
      p += 46 + lt + u16(b, p + 30) + u16(b, p + 32);
    }
    throw new Error('Trong .zip không có file .gba.');
  }

  function bao(id, loai, td, nd) {
    var h = $(id), d = document.createElement('div'), a = document.createElement('p'), b = document.createElement('p');
    h.className = 'status ' + loai; h.textContent = ''; a.className = 's-title'; a.textContent = td; d.appendChild(a);
    if (nd) { b.className = 's-body'; if (typeof nd === 'string') b.textContent = nd; else nd.forEach(function (x) { b.append(x); }); d.appendChild(b); }
    h.appendChild(d); h.hidden = false;
  }
  function lk(h, t) { var a = document.createElement('a'); a.href = h; a.textContent = t; return a; }
  function buoc(n) { document.querySelectorAll('#stepper li').forEach(function (l, i) { l.className = i + 1 < n ? 'done' : i + 1 === n ? 'active' : ''; }); }
  function nghi() { return new Promise(function (r) { setTimeout(r, 40); }); }

  async function nhan(file) {
    var toi = ++luot; rom = chon = null; $('apply-btn').disabled = true; $('result-box').hidden = $('error-box').hidden = true; buoc(1);
    if (url) { URL.revokeObjectURL(url); url = null; }
    $('dz-main').textContent = file.name; $('dz-sub').textContent = 'Bấm để đổi file';
    if (/\.nds$/i.test(file.name)) return bao('rom-status', 'info', 'Đây là ROM Nintendo DS', ['Boundless Black 2 vá ở ', lk('boundless.html', 'trang Boundless'), ' hoặc ', lk('de.html', 'trang Boundless DE'), '.']);
    if (/\.(7z|rar)$/i.test(file.name)) return bao('rom-status', 'error', 'Chưa đọc được file nén này', 'Hãy giải nén rồi chọn file .gba.');
    if (file.size > 70e6) return bao('rom-status', 'error', 'File quá lớn so với ROM GBA');
    bao('rom-status', 'loading', 'Đang kiểm tra ROM…'); await nghi();
    try {
      var b = new Uint8Array(await file.arrayBuffer());
      if (b[0] === 0x50 && b[1] === 0x4B && b[2] === 3) b = await giaiNen(b);
      var c = crc(b); if (toi !== luot) return;
      for (var i = 0; i < GAME.length; i++) {
        var g = GAME[i];
        if (g.goc[c]) { rom = b; chon = { g: g, f: g.goc[c] }; bao('rom-status', 'ok', g.ten, 'Sẽ lên bản Việt hoá ' + g.ban + '.'); $('apply-btn').disabled = false; return buoc(2); }
        if (g.crcRa === c) return bao('rom-status', 'ok', 'ROM này đã là bản mới nhất', g.ten + ', Việt hoá ' + g.ban + '.');
        if (g.cu.indexOf(c) >= 0) return bao('rom-status', 'info', 'Đây là bản Việt hoá cũ', 'Hãy chọn ROM ' + g.ten + ' tiếng Anh để lên ' + g.ban + '.');
      }
      if (FIRERED.indexOf(c) >= 0) return bao('rom-status', 'info', 'Đây là Pokémon FireRed gốc', ['Hãy tạo ROM game bằng bản vá tiếng Anh của tác giả trước. ', lk('#game', 'Xem trang tác giả')]);
      bao('rom-status', 'error', 'Chưa nhận ra ROM này', ['Mã CRC32: ' + c + '. ', lk('#game', 'Xem ROM cần có')]);
    } catch (e) { if (toi === luot) bao('rom-status', 'error', 'Không đọc được file', e.message); }
  }

  async function chay() {
    if (!chon) return;
    var toi = luot, g = chon.g, s = rom; $('apply-btn').disabled = true; $('error-box').hidden = true; $('progress-box').hidden = false;
    try {
      var r = await fetch(chon.f); if (!r.ok) throw new Error('Không tải được file vá. Hãy kiểm tra mạng rồi thử lại.');
      var f = new Uint8Array(await r.arrayBuffer()); await nghi();
      var t = va(s, f); if (toi !== luot) return;
      if (crc(t) !== g.crcRa) throw new Error('ROM vá ra không đúng. Hãy tải lại trang rồi thử lại.');
      url = URL.createObjectURL(new Blob([t], { type: 'application/octet-stream' }));
      var a = $('download-link'); a.href = url; a.download = g.ra; $('download-meta').textContent = g.ra; $('ex-sav').textContent = g.ra.replace(/gba$/, 'sav');
      $('result-box').hidden = false; buoc(4); a.click();
    } catch (e) { if (toi === luot) { bao('error-box', 'error', 'Chưa vá được', e instanceof TypeError ? 'Không tải được file vá. Hãy kiểm tra mạng rồi thử lại.' : e.message); $('apply-btn').disabled = false; } }
    finally { $('progress-box').hidden = true; }
  }

  var dz = $('drop-zone'), vao = $('rom-file');
  vao.addEventListener('change', function () { if (vao.files[0]) nhan(vao.files[0]); vao.value = ''; });
  ['dragover', 'drop'].forEach(function (e) { window.addEventListener(e, function (v) { v.preventDefault(); }); });
  dz.addEventListener('dragover', function () { dz.classList.add('dragover'); });
  dz.addEventListener('dragleave', function () { dz.classList.remove('dragover'); });
  dz.addEventListener('drop', function (e) { dz.classList.remove('dragover'); if (e.dataTransfer.files[0]) nhan(e.dataTransfer.files[0]); });
  $('apply-btn').addEventListener('click', chay);
  $('coffee-btn').addEventListener('click', function () { var q = $('coffee-qr'), m = q.hidden; q.hidden = !m; this.setAttribute('aria-expanded', m); this.textContent = m ? 'Ẩn mã QR' : 'Hiện mã QR'; });
})();
