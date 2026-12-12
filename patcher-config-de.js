/* Cấu hình tab "Bản DE": Boundless Black 2 Definitive Edition (rep0mancer) + Việt hoá.
   Dựng bằng romtools/de_10105/dung.py, file vá: xdelta3 -e -S none từ ROM DE gốc. */
window.PATCHER_CONFIG = {
  gameVersion: 'DE v1.0.10.5',
  patchVersion: 'DE-1.0.10.5-vi7',
  updated: '12/12/2026',
  outputName: 'Boundless Black 2 v1.0.10 DE -VH-COMPLETE.nds',
  targetCrc: 'A3BA3746',
  needText: 'Hãy chọn ROM Boundless DE v1.0.10.5 (tiếng Anh), tạo từ trang của tác giả DE.',
  hints: [
    { crc: '244B8704', title: 'Đây là Boundless tiếng Anh, chưa có DE', body: 'Vá ROM này ở <a href="https://rep0mancer.github.io/boundless-black-2-graf-keks-definitive-edition/" target="_blank" rel="noopener">trang của tác giả DE</a> trước, rồi chọn ROM DE vừa tạo ở đây. Muốn bản thường thì <a href="./">quay lại tab Bản thường</a>.' },
    { crc: '7E39A489', title: 'Đây là bản Việt hoá thường', body: 'Tab này cần ROM DE tiếng Anh. Hãy vá Boundless tiếng Anh v1.0.10 ở <a href="https://rep0mancer.github.io/boundless-black-2-graf-keks-definitive-edition/" target="_blank" rel="noopener">trang của tác giả DE</a> trước.' }
  ],
  contact: { label: 'Báo lỗi qua Telegram', url: 'https://t.me/Taanstaif25' },
  gallery: [],
  romTable: [ ['Boundless DE v1.0.10.5 (tiếng Anh)', 'DE-1.0.10.5-vi7'] ],
  patches: [
    { shortName: 'Boundless DE v1.0.10.5', sourceName: 'Boundless Black 2 DE v1.0.10.5 (tiếng Anh)', sourceCrc: '9BE12DE0', note: 'Save cũ dùng tiếp được.', file: 'patches/vi-de-10105.xdelta', sizeMB: '3,6' }
  ],
  changelog: [
    {
      version: 'DE-1.0.10.5-vi7', date: '12/12/2026',
      items: [
        'Bản Việt hoá đầu tiên cho DE v1.0.10.5.',
        'Dịch luôn phần riêng của DE: mô tả chiêu mới, chỉnh EV/IV, đổi tính cách, Đặc Tính, dạng vùng miền, trang phục.',
        'Tên chiêu mới giữ tiếng Anh như các chiêu khác.'
      ],
      author: {
        title: 'DE v1.0.10.5 có gì mới',
        link: 'https://rep0mancer.github.io/boundless-black-2-graf-keks-definitive-edition/',
        items: [
          'Cả 24 kiểu trang phục dùng được khi đi, chạy và đạp xe.',
          'Thêm dáng chạy, đạp xe cho 20 nhân vật, sửa dáng đi của Roxie.',
          'Đổi trang phục ở thợ làm tóc trong Pokémon Center.',
          'Bản trước thêm 24 chiêu (Core Enforcer, Thousand Arrows, Flying Press…).'
        ]
      }
    }
  ]
};
