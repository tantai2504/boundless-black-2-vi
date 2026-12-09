'use strict';
/* Vá theo nội dung: dùng cho mọi ROM dựa trên Boundless Black 2 v1.0.9 (bản mod overworld, sprite…),
   miễn là 3 file chữ + font còn y nguyên bản gốc. Chỉ thay đúng 3 file đó, mọi phần khác giữ nguyên.
   Thuật toán đóng gói giống ap_dung.py: file lớn hơn đặt ở cuối vùng NTR, dời vùng DSi (TWL) ra sau. */
(function (root) {
  var CRC_T = (function () { var t = new Uint32Array(256); for (var i = 0; i < 256; i++) { var c = i; for (var k = 0; k < 8; k++) c = c & 1 ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t[i] = c >>> 0; } return t; })();
  function crc32(b) { var c = ~0; for (var i = 0; i < b.length; i++) c = CRC_T[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (~c) >>> 0; }
  function hex8(n) { return ('00000000' + (n >>> 0).toString(16).toUpperCase()).slice(-8); }
  function crc16(b) { var c = 0xFFFF; for (var i = 0; i < b.length; i++) { c ^= b[i]; for (var k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xA001 : c >>> 1; } return c; }
  async function read(file, a, b) { return new Uint8Array(await file.slice(a, b).arrayBuffer()); }
  function u32(b, o) { return (b[o] | b[o + 1] << 8 | b[o + 2] << 16 | b[o + 3] << 24) >>> 0; }
  function u16(b, o) { return b[o] | b[o + 1] << 8; }
  function w32(b, o, v) { b[o] = v & 255; b[o + 1] = v >>> 8 & 255; b[o + 2] = v >>> 16 & 255; b[o + 3] = v >>> 24 & 255; }
  function w16(b, o, v) { b[o] = v & 255; b[o + 1] = v >>> 8 & 255; }
  var HDR = 0x1000;

  /* Kiểm tra ROM: trả về {ok, files:[{fid,s,e}], hdr, fat, fatOff} hoặc {ok:false, reason} */
  async function check(file, man) {
    if (file.size < 0x4000) return { ok: false, reason: 'File quá nhỏ.' };
    var hdr = await read(file, 0, HDR);
    var code = String.fromCharCode.apply(null, hdr.subarray(0, 10));
    if (code !== 'POKEMON B2') return { ok: false, reason: 'Không phải ROM Pokémon Black 2.' };
    var fatOff = u32(hdr, 0x48), fatSz = u32(hdr, 0x4C);
    var fat = await read(file, fatOff, fatOff + fatSz), out = [];
    for (var i = 0; i < man.length; i++) {
      var m = man[i], s = u32(fat, m.fid * 8), e = u32(fat, m.fid * 8 + 4);
      if (e <= s || e > file.size) return { ok: false, reason: 'Cấu trúc ROM không hợp lệ.' };
      if (e - s !== m.srcSize && e - s !== m.size) return { ok: false, reason: 'File ' + m.name + ' khác bản gốc (bản mod có sửa chữ hoặc font).' };
      var c = hex8(crc32(await read(file, s, e)));
      if (c === m.crc) return { ok: false, done: true, reason: 'ROM này đã được Việt hoá.' };
      if (c !== m.srcCrc) return { ok: false, reason: 'File ' + m.name + ' khác bản gốc (bản mod có sửa chữ hoặc font).' };
      out.push({ fid: m.fid, s: s, e: e });
    }
    return { ok: true, files: out, hdr: hdr, fat: fat, fatOff: fatOff };
  }

  /* Tạo ROM mới dạng mảng các phần (Blob/Uint8Array) để ghép thành Blob, không nạp cả ROM vào bộ nhớ. */
  async function build(file, man, bin, chk) {
    var size = file.size, hdr = chk.hdr.slice(), fat = chk.fat.slice(), edits = [];
    for (var i = 0; i < man.length; i++) if (hex8(crc32(bin.subarray(man[i].off, man[i].off + man[i].size))) !== man[i].crc) throw new Error('Dữ liệu Việt hoá tải về bị lỗi, hãy tải lại trang.');
    var used = u32(hdr, 0x80), unit = hdr[0x12], twlStart = u16(hdr, 0x92) * 0x80000, twlTotal = u32(hdr, 0x210);
    var isDsi = (unit & 2) && twlStart && twlTotal > twlStart;
    var end = (used + 0x1FF) & ~0x1FF;
    for (i = 0; i < man.length; i++) {
      var m = man[i], f = chk.files[i], data = bin.subarray(m.off, m.off + m.size), sz = f.e - f.s;
      if (data.length <= sz) {
        var buf = new Uint8Array(sz); buf.fill(0xFF); buf.set(data); edits.push([f.s, buf]);
        w32(fat, m.fid * 8, f.s); w32(fat, m.fid * 8 + 4, f.s + data.length);
      } else {
        edits.push([end, data]); w32(fat, m.fid * 8, end); w32(fat, m.fid * 8 + 4, end + data.length);
        var ne = (end + data.length + 0x1FF) & ~0x1FF;
        if (ne > end + data.length) { var pad = new Uint8Array(ne - end - data.length); pad.fill(0xFF); edits.push([end + data.length, pad]); }
        end = ne;
      }
    }
    if (end > size) throw new Error('ROM không đủ chỗ trống để chứa bản Việt hoá.');
    w32(hdr, 0x80, end);
    var tail = [];   // các phần sau 'end'
    if (isDsi) {
      var ntrEnd = (end + 0x7FFFF) & ~0x7FFFF, delta = ntrEnd - twlStart, twlLen = twlTotal - twlStart;
      if (ntrEnd + twlLen > size) throw new Error('ROM không đủ chỗ trống để dời vùng DSi.');
      w16(hdr, 0x90, ntrEnd / 0x80000); w16(hdr, 0x92, ntrEnd / 0x80000);
      [0x1C0, 0x1D0].forEach(function (o) { w32(hdr, o, u32(hdr, o) + delta); });
      [0x1E8, 0x1F0, 0x1F8].forEach(function (o) { var v = u32(hdr, o); if (v >= twlStart) w32(hdr, o, v + delta); });
      w32(hdr, 0x210, twlTotal + delta);
      tail.push(['fill', end, ntrEnd]); tail.push(['src', twlStart, twlTotal]); tail.push(['fill', ntrEnd + twlLen, size]);
    } else tail.push(['src', end, size]);
    w16(hdr, 0x15E, crc16(hdr.subarray(0, 0x15E)));
    edits.push([0, hdr]); edits.push([chk.fatOff, fat]);
    edits.sort(function (a, b) { return a[0] - b[0]; });
    var parts = [], pos = 0;
    edits.forEach(function (ed) {
      if (ed[0] < pos) throw new Error('Lỗi nội bộ: vùng ghi chồng nhau.');
      if (ed[0] > pos) parts.push(file.slice(pos, ed[0]));
      parts.push(ed[1]); pos = ed[0] + ed[1].length;
    });
    if (pos > end) throw new Error('Lỗi nội bộ: ghi vượt vùng NTR.');
    if (pos < end) parts.push(file.slice(pos, end));
    var FF = null;
    tail.forEach(function (t) {
      if (t[2] <= t[1]) return;
      if (t[0] === 'src') parts.push(file.slice(t[1], t[2]));
      else { var n = t[2] - t[1]; if (!FF) { FF = new Uint8Array(1 << 20); FF.fill(0xFF); } while (n > 0) { var k = Math.min(n, FF.length); parts.push(k === FF.length ? FF : FF.subarray(0, k)); n -= k; } }
    });
    return parts;
  }
  async function gunzip(buf) {
    var ds = new DecompressionStream('gzip'), s = new Blob([buf]).stream().pipeThrough(ds);
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  root.BB2VI_GENERIC = { check: check, build: build, gunzip: gunzip, crc32: crc32, hex8: hex8 };
})(typeof window !== 'undefined' ? window : globalThis);
