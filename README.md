# Pokémon Boundless Black 2 · Việt hoá

Trang vá ROM trên trình duyệt cho bản dịch tiếng Việt của hack **Pokémon Boundless Black 2** (tác giả magickappy).
ROM không bao giờ rời khỏi máy của bạn: toàn bộ việc giải mã xdelta chạy bằng JavaScript, đọc ROM theo từng đoạn nhỏ nên dùng được trên điện thoại.

- Trang vá: https://tantai2504.github.io/boundless-black-2-vi/
- Hack gốc: https://magickappy.github.io/boundless-black-2/

## Dùng thế nào
1. Mở trang vá, chọn ROM `.nds` (Boundless Black 2 v1.0.9 tiếng Anh, hoặc Pokémon Black 2 USA/EUR gốc 512 MB).
2. Bấm **Vá sang tiếng Việt**.
3. Tải file `Boundless Black 2 v1.0.9 -VH-COMPLETE.nds` về và chép vào giả lập.

Save dùng chung với bản tiếng Anh cùng phiên bản, chỉ cần đặt tên file save khớp tên ROM.

## File trong kho
| File | Nội dung |
|---|---|
| `index.html`, `style.css` | Giao diện trang |
| `patcher.js` | Bộ giải mã VCDIFF/xdelta3 (không nén phụ) + kiểm tra CRC32 |
| `patcher-config.js` | Phiên bản, CRC32 nguồn/đích, tên file vá |
| `patches/vi-from-en-1.0.9.xdelta` | Vá từ Boundless 1.0.9 tiếng Anh (3,7 MB) |
| `patches/vi-from-clean-1.0.9.xdelta` | Vá thẳng từ ROM Black 2 gốc (80 MB) |

## Cập nhật khi có bản Boundless mới
Tạo lại hai file vá bằng xdelta3 (tắt nén phụ để trình duyệt giải mã được):
```
xdelta3 -e -f -S none -B 536870912 -s "Boundless Black 2 vX.nds" "Boundless Black 2 vX -VH-COMPLETE.nds" patches/vi-from-en-X.xdelta
xdelta3 -e -f -S none -B 536870912 -s "Pokemon - Black Version 2 (USA Europe).nds" "Boundless Black 2 vX -VH-COMPLETE.nds" patches/vi-from-clean-X.xdelta
```
rồi sửa `patcher-config.js` (phiên bản, CRC32, tên file). Kiểm tra lại bằng `python test_site.py <ROM nguồn> <md5 ROM đích>` (cần Playwright).

## Ghi công
- Hack Pokémon Boundless Black 2: magickappy.
- Font tiếng Việt và phần lớn văn bản Black 2: nhóm AowVN.
- Bản dịch cộng đồng, không liên quan tới Nintendo / Creatures / GAME FREAK. Không bán hoặc đăng lại ROM đã vá.
