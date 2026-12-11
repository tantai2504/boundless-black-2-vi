/* Cấu hình trang vá. Khi có bản dịch mới chỉ cần đổi ở đây (và thêm một mục vào changelog). */
window.PATCHER_CONFIG = {
  gameVersion: 'v1.0.10',
  patchVersion: 'v1.0.10-vi7',
  updated: '11/12/2026',
  outputName: 'Boundless Black 2 v1.0.10 -VH-COMPLETE.nds',
  targetCrc: '7E39A489',
  /* ROM Việt hoá bản cũ: trang nhận ra và hướng dẫn vá lại từ ROM gốc. */
  oldVersions: [ { version: 'v1.0.9-vi5', crc: '11142D8B' }, { version: 'v1.0.9-vi1', crc: 'FA0A69E2' } ],
  /* Trang tải của tác giả: trang này tự đọc để báo khi Boundless có bản mới hơn gameVersion. */
  upstream: { page: 'https://magickappy.github.io/boundless-black-2/download/', pattern: 'boundless-black-2-v(\\d+\\.\\d+\\.\\d+)\\.xdelta' },
  contact: { label: 'Báo lỗi qua Telegram', url: 'https://t.me/Taanstaif25' },
  /* Ảnh minh hoạ: đặt file vào thư mục img/ rồi liệt kê ở đây. Để trống thì mục Hình ảnh tự ẩn. */
  gallery: [],
  patches: [
    { shortName: 'Boundless v1.0.10 tiếng Anh', sourceName: 'Boundless Black 2 v1.0.10 (tiếng Anh)', sourceCrc: '244B8704', file: 'patches/vi-from-en-1.0.10.xdelta', sizeMB: '3,7' },
    { shortName: 'Boundless Việt hoá vi6', sourceName: 'Bản Việt hoá v1.0.9-vi6 (sẽ lên game v1.0.10)', sourceCrc: 'AF481FED', file: 'patches/vi7-from-vi6.xdelta', sizeMB: '1,9' },
    { shortName: 'Boundless v1.0.9 tiếng Anh', sourceName: 'Boundless Black 2 v1.0.9 tiếng Anh (sẽ lên game v1.0.10)', sourceCrc: '362B6CC1', file: 'patches/vi-from-en-1.0.9.xdelta', sizeMB: '5,5' },
    { shortName: 'Pokémon Black 2 gốc (USA, Europe)', sourceName: 'Pokémon Black 2 (USA, Europe) gốc', sourceCrc: 'D4427FD1', file: 'patches/vi-from-clean-1.0.10.xdelta', sizeMB: '80' }
  ],
  /* Vá theo nội dung cho mọi ROM dựa trên Boundless (không cần đúng CRC cả ROM): bản mod, ROM Việt hoá cũ, ROM đã cắt.
     Mỗi phiên bản game một gói chữ (tạo bằng goi_chung/tao_goi.py, gồm cả dòng riêng của bản DE). Trang chọn gói theo
     'probes': các overlay code khác nhau giữa hai phiên bản game mà bản mod thường không đụng tới. */
  generics: [
    { gameVersion: 'v1.0.10', textVersion: 'v1.0.10-vi7', file: 'patches/vi-files-1.0.10.bin.gz', sizeMB: '7,3',
      probes: { 33: 'C2B3B587', 35: '8B91A06B', 55: 'D6FEDFC7', 86: 'C9B2367A', 134: 'BE6CBDD2' },
      files: [
        { name: 'a/0/0/2', fid: 349, srcSize: 6088788, srcCrc: 'D5BFCF57', count: 496, oldCrcs: ['6145BAAC'], size: 6091644, crc: '553132B8', off: 0 },
        { name: 'a/0/0/3', fid: 350, srcSize: 3084228, srcCrc: '71EDF606', count: 941, oldCrcs: ['1E65BFC3'], size: 3138440, crc: '7EA38D36', off: 6091644 },
        { name: 'a/0/2/3', fid: 370, srcSize: 650120, srcCrc: 'C680FC91', count: 8, oldCrcs: [], size: 650120, crc: '2E49CFCD', off: 9230084 }
      ] },
    { modName: 'Bản mod Overworld, DE', gameVersion: 'v1.0.9', textVersion: 'v1.0.9-vi6', file: 'patches/vi-files-1.0.9b.bin.gz', sizeMB: '7,2',
      probes: { 33: 'E56A91FA', 35: '7AC3B680', 55: '85FE387C', 86: 'D053A696', 134: 'F5F8EA56' },
      files: [
        { name: 'a/0/0/2', fid: 349, srcSize: 6005676, deCrc: '2843F45C', srcCrc: '8A3F8F5B', count: 496, oldCrcs: ['112CCDF2', '971A8113', '28DA2757', '1629B1D9'], size: 6008532, crc: 'F75F505C', off: 0 },
        { name: 'a/0/0/3', fid: 350, srcSize: 3084088, deCrc: '18A4A2DD', srcCrc: '6C8F4CE3', count: 941, oldCrcs: ['64D39ACD', '0A1748C5', 'C8FD8292'], size: 3138308, crc: '8A1EAB35', off: 6008532 },
        { name: 'a/0/2/3', fid: 370, srcSize: 650120, srcCrc: 'C680FC91', count: 8, oldCrcs: [], size: 650120, crc: '2E49CFCD', off: 9146840 }
      ] }
  ],
  /* Nhật ký cập nhật: bản mới nhất đặt trên cùng. */
  changelog: [
    {
      version: 'v1.0.10-vi7', date: '11/12/2026',
      summary: 'Việt hoá theo Boundless v1.0.10.',
      items: [
        'ROM Boundless (tiếng Anh hoặc đã Việt hoá) lên thẳng v1.0.10. Có bản v1.0.9-vi6 rồi thì chọn luôn ROM đó, chỉ tải 1,9 MB.',
        'Bản mod Overworld vẫn dùng v1.0.9, vì bản mod đó chưa có v1.0.10.',
        'Đổi tên save theo ROM mới và vào bằng save trong game, không dùng savestate cũ.'
      ],
      author: {
        title: 'Tác giả sửa gì trong Boundless v1.0.10',
        link: 'https://magickappy.github.io/boundless-black-2/download/',
        items: [
          'Sửa lai tạo Pokémon đời mới: trứng nở ra đúng dạng đầu tiên (Kingambit → Pawniard, Sneasler → Hisuian Sneasel).',
          'Sửa lỗi Pokémon đi theo đứng trên tảng đá Strength chặn đường người chơi, trước đây phải bay, dùng Escape Rope hoặc đi xe đạp mới thoát.',
          'Xoá cỏ mọc trên tường ở một số bản đồ Johto.',
          'Sửa một số Ability mới hoạt động như Ability cũ khi đi ngoài bản đồ.',
          'AI ở Challenge Mode khá hơn một chút (bỏ Baton Pass).',
          'Sửa lời khuyên về hệ của Cheren cho Pokémon hệ Fairy.',
          'Sửa lời thoại về Ability của Cheren.',
          'Sửa gợi ý tiến hoá của Juniper cho Pokémon đời mới và dạng vùng miền.',
          'Sửa hình đi theo của Deerling/Sawsbuck theo mùa, các dạng Unown, Burmy, Shellos/Gastrodon East Sea và Poltchageist.',
          'Sửa hình Latios hiện thành Pokémon khác trong cảnh ở Dreamyard sau Team Skull.',
          'Thêm mã 999 Shards ở máy Wii (tác giả dự định sau này làm cách kiếm Shard thú vị hơn).',
          'Phần cập nhật bộ chiêu vẫn đang làm.'
        ]
      }
    },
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
