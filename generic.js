'use strict';
/* Vá theo nội dung: dùng cho mọi ROM dựa trên Boundless Black 2 (bản mod overworld, sprite…),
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
  function isDsiRaw(h) { return (h[0x12] & 2) && u16(h, 0x92) && u32(h, 0x210) > u16(h, 0x92) * 0x80000; }

  /* Kiểm tra ROM: trả về {ok, files:[{fid,s,e,kind}], hdr, fat, fatOff, kinds} hoặc {ok:false, reason}.
     kind: 'goc' (chữ gốc tiếng Anh), 'cu' (Việt hoá bản cũ), 'moi' (đã là bản mới), 'khac' (chữ đã bị sửa
     nhưng cùng cấu trúc: vẫn vá được, phần chữ riêng của bản mod sẽ bị thay). */
  async function check(file, man) {
    if (file.size < 0x4000) return { ok: false, reason: 'File quá nhỏ.' };
    var hdr = await read(file, 0, HDR);
    var code = String.fromCharCode.apply(null, hdr.subarray(0, 10));
    if (code !== 'POKEMON B2') return { ok: false, reason: 'Không phải ROM Pokémon Black 2.' };
    var fatOff = u32(hdr, 0x48), fatSz = u32(hdr, 0x4C);
    if (!fatSz || fatOff + fatSz > file.size) return { ok: false, reason: 'Cấu trúc ROM không hợp lệ (ROM bị cắt hỏng?).' };
    var fat = await read(file, fatOff, fatOff + fatSz), out = [], kinds = {};
    for (var i = 0; i < man.length; i++) {
      var m = man[i], s = u32(fat, m.fid * 8), e = u32(fat, m.fid * 8 + 4);
      if (e <= s || e > file.size) return { ok: false, reason: 'Cấu trúc ROM không hợp lệ.' };
      var d = await read(file, s, e), c = hex8(crc32(d)), kind;
      if (c === m.srcCrc || c === m.deCrc) kind = 'goc';   // deCrc: chữ gốc của bản DE (có thêm dòng riêng, gói chữ đã gồm đủ)
      else if (c === m.crc) kind = 'moi';
      else if ((m.oldCrcs || []).indexOf(c) >= 0) kind = 'cu';
      else {
        var magic = String.fromCharCode(d[0], d[1], d[2], d[3]);
        if (magic !== 'NARC' || (m.count && u16(d, 0x18) !== m.count))
          return { ok: false, reason: 'File ' + m.name + ' có cấu trúc khác Boundless (bản mod thêm/bớt lời thoại hoặc là game khác).' };
        kind = 'khac';
      }
      kinds[kind] = (kinds[kind] || 0) + 1;
      out.push({ fid: m.fid, s: s, e: e, kind: kind });
    }
    if (kinds.moi === man.length) return { ok: false, done: true, reason: 'ROM này đã được Việt hoá bản mới nhất.' };
    return { ok: true, files: out, hdr: hdr, fat: fat, fatOff: fatOff, kinds: kinds };
  }

  /* Chọn gói chữ đúng phiên bản game: đếm overlay khớp 'probes'; hoà thì lấy gói cuối (bản cũ nhất). */
  async function pick(file, gens) {
    var best = gens[gens.length - 1], top = 0;
    if (file.size < 0x4000) return best;
    var hdr = await read(file, 0, HDR), fo = u32(hdr, 0x48), fz = u32(hdr, 0x4C);
    if (!fz || fo + fz > file.size) return best;
    var fat = await read(file, fo, fo + fz);
    for (var i = 0; i < gens.length; i++) {
      var n = 0, pr = gens[i].probes;
      for (var k in pr) { var s = u32(fat, k * 8), e = u32(fat, k * 8 + 4); if (e > s && e <= file.size && e - s < 0x100000 && hex8(crc32(await read(file, s, e))) === pr[k]) n++; }
      if (n > top) { top = n; best = gens[i]; }
    }
    return best;
  }

  /* Tạo ROM mới dạng mảng các phần (Blob/Uint8Array) để ghép thành Blob, không nạp cả ROM vào bộ nhớ. */
  async function build(file, man, bin, chk) {
    var size = file.size, hdr = chk.hdr.slice(), fat = chk.fat.slice(), edits = [];
    for (var i = 0; i < man.length; i++) if (hex8(crc32(bin.subarray(man[i].off, man[i].off + man[i].size))) !== man[i].crc) throw new Error('Dữ liệu Việt hoá tải về bị lỗi, hãy tải lại trang.');
    var used = u32(hdr, 0x80), unit = hdr[0x12], twlStart = u16(hdr, 0x92) * 0x80000, twlTotal = u32(hdr, 0x210);
    var isDsi = (unit & 2) && twlStart && twlTotal > twlStart;
    /* Một số công cụ mod ghi sai kích thước dùng ở header: lấy thêm điểm cuối lớn nhất trong FAT cho chắc. */
    for (var fi = 0; fi < fat.length; fi += 8) { var fe = u32(fat, fi + 4); if (fe > used && (!isDsiRaw(hdr) || fe <= u16(hdr, 0x92) * 0x80000)) used = fe; }
    var end = (used + 0x1FF) & ~0x1FF;
    for (i = 0; i < man.length; i++) {
      var m = man[i], f = chk.files[i], data = bin.subarray(m.off, m.off + m.size), sz = f.e - f.s;
      if (f.kind === 'moi') continue;   // file này đã là bản mới, giữ nguyên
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
    w32(hdr, 0x80, end);
    var outSize = size;
    var tail = [];   // các phần sau 'end'
    if (isDsi) {
      var ntrEnd = Math.max((end + 0x7FFFF) & ~0x7FFFF, twlStart), delta = ntrEnd - twlStart, twlLen = twlTotal - twlStart;
      if (ntrEnd + twlLen > outSize) outSize = ntrEnd + twlLen;
      w16(hdr, 0x90, ntrEnd / 0x80000); w16(hdr, 0x92, ntrEnd / 0x80000);
      [0x1C0, 0x1D0].forEach(function (o) { w32(hdr, o, u32(hdr, o) + delta); });
      [0x1E8, 0x1F0, 0x1F8].forEach(function (o) { var v = u32(hdr, o); if (v >= twlStart) w32(hdr, o, v + delta); });
      w32(hdr, 0x210, twlTotal + delta);
      tail.push(['fill', end, ntrEnd]); tail.push(['src', twlStart, twlTotal]); tail.push(['fill', ntrEnd + twlLen, outSize]);
    } else { if (end > outSize) outSize = end; tail.push(['src', end, Math.min(size, outSize)]); }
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
    parts.outSize = outSize;
    return parts;
  }
  async function gunzip(buf) {
    var ds = new DecompressionStream('gzip'), s = new Blob([buf]).stream().pipeThrough(ds);
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  root.BB2VI_GENERIC = { pick: pick, check: check, build: build, gunzip: gunzip, crc32: crc32, hex8: hex8 };
})(typeof window !== 'undefined' ? window : globalThis);
