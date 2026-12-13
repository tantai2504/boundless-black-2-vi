/* Cấu hình trang vá. Khi có bản dịch mới chỉ cần đổi ở đây (và thêm một mục vào changelog). */
window.PATCHER_CONFIG = {
  gameVersion: 'v1.0.10',
  patchVersion: 'v1.0.10-vi7',
  updated: '11/12/2026',
  outputName: 'Boundless Black 2 v1.0.10 -VH-COMPLETE.nds',
  targetCrc: '7E39A489',
  /* ROM Việt hoá bản cũ: trang nhận ra và hướng dẫn vá lại từ ROM gốc. */
  oldVersions: [ { version: 'v1.0.9-vi5', crc: '11142D8B' }, { version: 'v1.0.9-vi1', crc: 'FA0A69E2' } ],
  /* ROM phải vá ở trang khác: trang báo và chỉ đường. */
  hints: [ { crc: '9BE12DE0', title: 'Đây là bản DE (Definitive Edition)', body: 'Bản DE vá ở tab riêng để giữ chiêu mới của DE. <a href="de.html">Mở tab Bản DE</a>' } ],
  /* Trang tải của tác giả: trang này tự đọc để báo khi Boundless có bản mới hơn gameVersion. */
  upstream: { page: 'https://magickappy.github.io/boundless-black-2/download/', pattern: 'boundless-black-2-v(\\d+\\.\\d+\\.\\d+)\\.xdelta' },
  contact: { label: 'Báo lỗi qua Telegram', url: 'https://t.me/Taanstaif25' },
  /* Ảnh minh hoạ: đặt file vào thư mục img/ rồi liệt kê ở đây. Để trống thì mục Hình ảnh tự ẩn. */
  gallery: [],
  /* Bảng "ROM dùng được" trên trang: [loại ROM, bản sẽ lên]. */
  romTable: [
    ['Boundless tiếng Anh', 'v1.0.10-vi7'],
    ['Boundless Việt hoá (vi6)', 'v1.0.10-vi7'],
    ['Black 2 gốc (USA, Europe)', 'v1.0.10-vi7'],
    ['Bản mod Overworld, DE', 'v1.0.9-vi6']
  ],
  /* Bản "Pokémon đi trên map": vá chồng lên đúng ROM targetCrc. Tạo bằng goi_chung/ghep_map.py rồi tao_mod_map.py. */
  mapMod: { file: 'patches/mod-map-1.0.10-vi7.bin.gz', crc: '87CFEBF0', outputName: 'Boundless Black 2 v1.0.10 (Pokemon tren map) -VH-COMPLETE.nds' },
  patches: [
    { shortName: 'Boundless tiếng Anh', sourceName: 'Boundless Black 2 v1.0.10 (tiếng Anh)', sourceCrc: '244B8704', note: 'Save cũ dùng tiếp được.', file: 'patches/vi-from-en-1.0.10.xdelta', sizeMB: '3,7' },
    { shortName: 'Boundless Việt hoá (vi6)', sourceName: 'Bản Việt hoá v1.0.9-vi6 (sẽ lên game v1.0.10)', sourceCrc: 'AF481FED', note: 'Save cũ dùng tiếp được.', file: 'patches/vi7-from-vi6.xdelta', sizeMB: '1,9' },
    { shortName: 'Boundless tiếng Anh', sourceName: 'Boundless Black 2 v1.0.9 tiếng Anh (sẽ lên game v1.0.10)', sourceCrc: '362B6CC1', note: 'Save cũ dùng tiếp được.', file: 'patches/vi-from-en-1.0.9.xdelta', sizeMB: '5,5' },
    { shortName: 'Boundless Việt hoá (vi1)', sourceName: 'Bản Việt hoá v1.0.9-vi1 (sẽ lên game v1.0.10)', sourceCrc: 'FA0A69E2', note: 'Save cũ dùng tiếp được.', file: 'patches/vi7-from-vi1.xdelta', sizeMB: '2,3' },
    { shortName: 'Black 2 gốc (USA, Europe)', sourceName: 'Pokémon Black 2 (USA, Europe) gốc', sourceCrc: 'D4427FD1', note: 'Bản vá khá nặng, nên dùng Wi-Fi.', file: 'patches/vi-from-clean-1.0.10.xdelta', sizeMB: '80' }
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
      items: [
        'Lên theo Boundless v1.0.10.',
        'Đang chơi bản vi6: chọn luôn ROM đó, chỉ tải 1,9 MB.',
        'Thêm lựa chọn "Pokémon đi trên map" (thử nghiệm).',
        'Bản mod Overworld, DE vẫn ở v1.0.9.'
      ],
      author: {
        title: 'Boundless v1.0.10 có gì mới',
        link: 'https://magickappy.github.io/boundless-black-2/download/',
        items: [
          'Trứng của Pokémon đời mới nở đúng dạng đầu tiên (Kingambit ra Pawniard, Sneasler ra Hisuian Sneasel).',
          'Pokémon đi theo không còn kẹt trên tảng đá Strength và chặn đường.',
          'Xoá cỏ mọc trên tường ở một số bản đồ Johto.',
          'Một số Ability mới không còn chạy như Ability cũ khi đi ngoài bản đồ.',
          'AI ở Challenge Mode khá hơn một chút (bỏ Baton Pass).',
          'Cheren: sửa lời khuyên về hệ Fairy và lời thoại về Ability.',
          'Juniper: sửa gợi ý tiến hoá cho Pokémon đời mới và dạng vùng miền.',
          'Sửa hình đi theo của Deerling/Sawsbuck theo mùa, Unown, Burmy, Shellos/Gastrodon East Sea và Poltchageist.',
          'Sửa hình Latios bị hiện thành Pokémon khác ở Dreamyard.',
          'Thêm mã nhận 999 Shards ở máy Wii.',
          'Bộ chiêu vẫn đang được cập nhật.'
        ]
      }
    },
    {
      version: 'v1.0.9-vi6', date: '09/12/2026',
      items: [
        'Sửa tên Blaine, Roark, Volkner bị lỗi chữ.',
        'Ngày 11/12: sửa bản mod DE bị mất chữ ở menu EV/IV và vài NPC. Ai đã vá trước đó thì chọn lại ROM đó để vá lại.'
      ]
    },
    {
      version: 'v1.0.9-vi5', date: '09/12/2026',
      items: [
        'Sửa khoảng 3.700 câu: chữ tràn khung, mất chữ, ngắt dòng, sai tên.',
        'Vá được bản mod của Boundless.'
      ]
    },
    {
      version: 'v1.0.9-vi1', date: '09/12/2026',
      items: ['Bản đầu tiên, khoảng 28.000 câu dựa trên bản dịch của AowVN.']
    }
  ]
};
