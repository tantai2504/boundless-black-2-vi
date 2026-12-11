/* Cấu hình trang vá. Khi có bản dịch mới chỉ cần đổi ở đây (và thêm một mục vào changelog). */
window.PATCHER_CONFIG = {
  gameVersion: 'v1.0.9',
  patchVersion: 'v1.0.9-vi6',
  updated: '09/12/2026',
  outputName: 'Boundless Black 2 v1.0.9 -VH-COMPLETE.nds',
  targetCrc: 'AF481FED',
  /* ROM Việt hoá bản cũ: trang nhận ra và hướng dẫn vá lại từ ROM gốc. */
  oldVersions: [ { version: 'v1.0.9-vi5', crc: '11142D8B' }, { version: 'v1.0.9-vi1', crc: 'FA0A69E2' } ],
  contact: { label: 'Báo lỗi qua Telegram', url: 'https://t.me/Taanstaif25' },
  /* Ảnh minh hoạ: đặt file vào thư mục img/ rồi liệt kê ở đây. Để trống thì mục Hình ảnh tự ẩn. */
  gallery: [],
  patches: [
    { sourceName: 'Boundless Black 2 v1.0.9 (tiếng Anh)', sourceCrc: '362B6CC1', file: 'patches/vi-from-en-1.0.9.xdelta', sizeMB: '3,7' },
    { sourceName: 'Pokémon Black 2 (USA, Europe) gốc', sourceCrc: 'D4427FD1', file: 'patches/vi-from-clean-1.0.9.xdelta', sizeMB: '80' }
  ],
  /* Vá theo nội dung cho mọi ROM dựa trên Boundless v1.0.9 (không cần đúng CRC cả ROM): bản mod,
     ROM Việt hoá bản cũ, ROM đã cắt. 3 file chữ + font chỉ cần cùng cấu trúc (số mục NARC = count).
     oldCrcs: CRC của file đó trong các bản Việt hoá cũ (vi1, vi5). */
  generic: {
    file: 'patches/vi-files-1.0.9b.bin.gz', sizeMB: '7,2',
    files: [
      { name: 'a/0/0/2', fid: 349, srcSize: 6005676, deCrc: '2843F45C', srcCrc: '8A3F8F5B', count: 496, oldCrcs: ['112CCDF2', '971A8113', '28DA2757', '1629B1D9'], size: 6008532, crc: 'F75F505C', off: 0 },
      { name: 'a/0/0/3', fid: 350, srcSize: 3084088, deCrc: '18A4A2DD', srcCrc: '6C8F4CE3', count: 941, oldCrcs: ['64D39ACD', '0A1748C5', 'C8FD8292'], size: 3138308, crc: '8A1EAB35', off: 6008532 },
      { name: 'a/0/2/3', fid: 370, srcSize: 650120, srcCrc: 'C680FC91', count: 8, oldCrcs: [], size: 650120, crc: '2E49CFCD', off: 9146840 }
    ]
  },
  /* Nhật ký cập nhật: bản mới nhất đặt trên cùng. */
  changelog: [
    {
      version: 'v1.0.9-vi6', date: '09/12/2026',
      summary: 'Sửa tên 3 Thủ lĩnh bị lỗi chữ.',
      items: [
        'Tên Blaine, Roark, Volkner không còn hiện ký tự rác.',
        'Dùng tiếp được save và savestate của bản vi5.',
        '11/12: bản mod có chỉnh EV/IV (bản DE) không còn bị mất chữ ở menu và NPC. Ai đã vá bản mod trước đó: chọn lại chính ROM đó để vá lại, vào bằng save trong game (không dùng savestate).'
      ]
    },
    {
      version: 'v1.0.9-vi5', date: '09/12/2026',
      summary: 'Sửa khoảng 3.700 câu.',
      items: [
        'Hết chữ bị lẹm, tràn khung.',
        'Mô tả ngắt dòng gọn, đầy dòng.',
        'Tên chiêu, vật phẩm đúng với game.',
        'Sửa câu mất chữ, ký tự rác, tên nhân vật/địa điểm hiện sai.',
        'Vá được bản mod của Boundless (ví dụ bản Overworld).',
        'Dùng tiếp file save cũ.'
      ]
    },
    {
      version: 'v1.0.9-vi1', date: '09/12/2026',
      summary: 'Bản đầu tiên.',
      items: [
        'Việt hoá khoảng 28.000 câu dựa trên bản dịch của AowVN.',
        'Vá trực tiếp trên trình duyệt.'
      ]
    }
  ]
};
