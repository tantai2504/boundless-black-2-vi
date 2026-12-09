/* Cấu hình trang vá. Khi có bản dịch mới chỉ cần đổi ở đây (và thêm một mục vào changelog). */
window.PATCHER_CONFIG = {
  gameVersion: 'v1.0.9',
  patchVersion: 'v1.0.9-vi5',
  updated: '09/12/2026',
  outputName: 'Boundless Black 2 v1.0.9 -VH-COMPLETE.nds',
  targetCrc: '11142D8B',
  /* ROM Việt hoá bản cũ: trang nhận ra và hướng dẫn vá lại từ ROM gốc. */
  oldVersions: [ { version: 'v1.0.9-vi1', crc: 'FA0A69E2' } ],
  contact: { label: 'Báo lỗi qua Telegram', url: 'https://t.me/Taanstaif25' },
  /* Ảnh minh hoạ: đặt file vào thư mục img/ rồi liệt kê ở đây. Để trống thì mục Hình ảnh tự ẩn. */
  gallery: [],
  patches: [
    { sourceName: 'Boundless Black 2 v1.0.9 (tiếng Anh)', sourceCrc: '362B6CC1', file: 'patches/vi-from-en-1.0.9.xdelta', sizeMB: '3,7' },
    { sourceName: 'Pokémon Black 2 (USA, Europe) gốc', sourceCrc: 'D4427FD1', file: 'patches/vi-from-clean-1.0.9.xdelta', sizeMB: '80' }
  ],
  /* Vá theo nội dung cho mọi bản mod dựa trên Boundless v1.0.9 (không cần đúng CRC cả ROM),
     miễn là 3 file chữ + font còn nguyên bản gốc. Tạo bằng script, đừng sửa tay. */
  generic: {
    file: 'patches/vi-files-1.0.9.bin.gz', sizeMB: '7,2',
    files: [
      { name: 'a/0/0/2', fid: 349, srcSize: 6005676, srcCrc: '8A3F8F5B', size: 5997572, crc: '112CCDF2', off: 0 },
      { name: 'a/0/0/3', fid: 350, srcSize: 3084088, srcCrc: '6C8F4CE3', size: 3133428, crc: '0A1748C5', off: 5997572 },
      { name: 'a/0/2/3', fid: 370, srcSize: 650120, srcCrc: 'C680FC91', size: 650120, crc: '2E49CFCD', off: 9131000 }
    ]
  },
  /* Nhật ký cập nhật: bản mới nhất đặt trên cùng. */
  changelog: [
    {
      version: 'v1.0.9-vi5', date: '09/12/2026',
      summary: 'Sửa khoảng 3.700 câu so với vi1: hết chữ bị lẹm, tên chiêu đúng với game, mô tả ngắt dòng gọn.',
      items: [
        'Chữ bị lẹm, tràn khung: đo lại toàn bộ bằng độ rộng chữ thật của font trong game. Số dòng vượt khung giảm từ 879 xuống gần như không còn (ví dụ mô tả TM21 Frustration bị cắt mất chữ).',
        'Câu bị mất dòng cuối vì dài hơn số dòng của khung (hộp thư, ô nhập từ, tường di chuyển, con tàu bay về Opelucid) nay hiện đủ.',
        'Khoảng 2.100 mô tả vật phẩm, chiêu, đặc tính, Pokédex được ngắt lại cho chữ chạy đầy dòng, không còn dòng ngắn lởm chởm (ví dụ Great Ball, TM48).',
        'Tên chiêu, vật phẩm đúng với game và tài liệu của tác giả: vi1 có 56 tên chiêu sai (TM48 hiện "Disarming Voice" thay vì Round, Comet Punch hiện "Power-Up Punch"…). Đã đối chiếu từng tên với tài liệu chính thức của Boundless.',
        'Sửa tên vật phẩm Oval Stone, Blue Scarf, Pink Scarf, tên Gigalith. Đoạn tặng đồ theo Pokémon khởi đầu nay đúng Snivy / Oshawott / Tepig.',
        '11 TM hiện sai mô tả chiêu nay đã đúng.',
        'Khoảng 100 câu có tên nhân vật, Pokémon, địa điểm bị hiện sai hoặc trống đã được sửa.',
        'Khoảng 75 câu bị mất chữ hoặc hiện ký tự rác được viết lại (Key System, Xtransceiver, mô tả vật phẩm…). Thêm ký tự còn thiếu trong font (⑮, ♪).',
        'Sửa nghĩa: Normal Gem (trước ghi nhầm "hệ Tốc độ"), cuộc gọi Xtransceiver của Yancy.',
        'File save dùng chung với vi1 và bản tiếng Anh, không cần chơi lại.',
        'Vá được cả các bản mod dựa trên Boundless v1.0.9 (ví dụ bản Overworld) mà không cần đúng tên file: trang kiểm tra phần chữ và font, chỉ thay đúng phần đó bằng tiếng Việt, mọi phần mod khác giữ nguyên.'
      ]
    },
    {
      version: 'v1.0.9-vi1', date: '09/12/2026',
      summary: 'Bản phát hành đầu tiên trên trang này.',
      items: [
        'Ghép bản dịch của AowVN vào Boundless Black 2 v1.0.9: khoảng 28.000 câu thoại, menu, mô tả đã Việt hoá.',
        'Font tiếng Việt có đủ dấu.',
        'Vá thẳng trong trình duyệt từ ROM Boundless tiếng Anh hoặc ROM Pokémon Black 2 gốc.'
      ]
    }
  ]
};
