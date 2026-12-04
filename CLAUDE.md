# CLAUDE.md

Hướng dẫn cho Claude khi làm việc trong repo này. Trả lời bằng tiếng Việt.

## Repo này là gì

Website phân tích cổ phiếu itchoichung: https://itchoichung.github.io/itchoichung/

- Web tĩnh trên GitHub Pages. File ở nhánh `main` là web đang chạy; không có bước build tự động.
- Repo **công khai**. Không commit token, mật khẩu hay thông tin cá nhân.
- Nội dung phải khách quan, dẫn nguồn, và không phải khuyến nghị đầu tư.

## CẢNH BÁO: đừng chạy `tools/build/build.py` để ghi đè web

Bộ công cụ trong `tools/` là bản sao lưu sáng 02/12/2026. Sau đó web đã được sửa tiếp, nên bộ công cụ **cũ hơn web**:

| Phần | Nếu chạy `build.py` vào thư mục gốc |
| --- | --- |
| `index.html` | Trang chủ mới bị thay bằng trang chủ cũ (`Home.dc.html`) |
| `nganh.html`, `nganh-ngan-hang.html`, `nganh-bat-dong-san.html` | Mất các cập nhật sau bản sao lưu |
| Các trang khác có trong `PAGES` | Mất menu chung thêm sau đó |
| `co-phieu.html`, `san-pham.html`, 19 trang mã mới | Không có bản gốc canvas, nên không dựng lại được |

19 mã mới: POW, GMD, DGC, DPM, GVR, DBC, VHC, BVH, BID, VPB, HDB, VIB, STB, VRE, NVL, DXG, NLG, PDR, DIG.

Hiện tại hãy sửa thẳng file `.html` ở thư mục gốc. Nếu cần chạy công cụ, hãy xuất ra thư mục tạm rồi so sánh từng file.

## Cấu trúc

| Đường dẫn | Nội dung |
| --- | --- |
| `*.html` | Các trang web. Trang mã là `<mã viết thường>.html` |
| `assets/site.css`, `assets/site.js` | Giao diện chung; ô tìm mã (bảng `PAGES`) |
| `assets/giamoi.js` | Tự cập nhật giá, vốn hóa, P/E, P/B, % so với giá mục tiêu |
| `assets/data/<mã>.json`, `nganh.json` | Giá và chỉ số ngành từ fdata |
| `assets/data/symbols.txt`, `nganh-codes.txt` | Danh sách mã và chỉ số cần cập nhật |
| `tools/canvas/` | Bản gốc các trang (`.dc.html`) |
| `tools/build/` | Script dựng trang và số liệu gốc (`data/`) |
| `tools/fdata-sync/` | Script đẩy giá hằng ngày lên GitHub |
| `docs/` | Hướng dẫn gốc, ghi chú nghiên cứu (`notes/`), kế hoạch (`KE-HOACH.md`) |
| `assets/auth.js` | Đăng nhập Supabase, mở khóa khối 2–7, trang Tín hiệu và Thành viên (admin) |
| `assets/share/` | Ảnh chia sẻ 1200x630; tạo bằng `python3 tools/chia-se/tao_chia_se.py` |
| `tools/kiem-tra/kiem_tra.js` | Kiểm tra toàn web; GitHub Action `.github/workflows/kiem-tra.yml` chạy khi có PR và commit lên main |

## Supabase (project `itchoichung website`)

- Bảng: `members` (role: cho_duyet, thanh_vien, admin, khoa), `danh_sach_duyet` (email được duyệt; trigger `dong_bo_quyen` đồng bộ role sang `members`), `noi_dung_ma` (khối 2–7 theo mã), `tin_hieu`, `vi_the`, `backtest`, `chi_so_khong_vic`.
- Mọi bảng bật RLS. Khóa `sb_publishable_...` trong `auth.js` là khóa công khai, được phép nằm trong repo.
- Duyệt thành viên = ghi vào `danh_sach_duyet`; khóa = xóa khỏi đó (và đặt role `khoa`).

## Dữ liệu giá

- Script fdata chạy trên máy chủ repo (Windows), lịch 18:00–21:00 mỗi ngày, và commit thẳng vào `main`. Vì vậy luôn `git fetch` trước khi làm, và không force-push `main`.
- Bản đang chạy nằm ở `FDATA\itchoichung-capnhat` trên máy đó. Sửa `tools/fdata-sync/` **không** đổi bản đang chạy.
- Không sửa tay file JSON giá.
- `giamoi.js` nhân số trong HTML theo tỷ lệ giá mới / giá ngày gốc. Nó đọc ngày gốc từ chữ trên trang (ví dụ `Giá (dd/mm)`, `P/E, P/B ngày dd/mm/yyyy`) hoặc `data-base`. Khi sửa số phụ thuộc giá, phải sửa cả ngày đi kèm.

## Thêm một mã mới

1. Tạo `<mã>.html`, dựa trên một trang mã cùng ngành.
2. Thêm mã vào `PAGES` trong `assets/site.js`.
3. Thêm mã vào `assets/data/symbols.txt` để fdata cập nhật giá.
4. Thêm liên kết ở `co-phieu.html` và trang ngành liên quan.
5. Chạy `python3 tools/chia-se/tao_chia_se.py` (ảnh chia sẻ, thẻ meta, sitemap) rồi `node tools/kiem-tra/kiem_tra.js`.

## Dùng công cụ trong `tools/`

- Cần Python 3 và Pillow; `check.py`, `check2.py` cần thêm Playwright.
- Code ghi sẵn đường dẫn máy cũ (`/home/claude/...`, `/mnt/user-data/...`). Phải đổi trước khi chạy; không chỉ ở dòng 3 của `build.py`.
- `build.py` cần ảnh gốc không có trong `tools/`. Ảnh đã nén nằm ở `assets/img/`.
- Không chạy lại `patch_home.py` và `rebrand.py`: đây là script sửa một lần.
- Một phần số liệu trong `tools/build/data/dot2.py` lấy từ 24HMoney và cần đối chiếu lại với WiData (xem ghi chú đầu file).

## Quy ước

- Commit message viết tiếng Việt. Làm trên nhánh riêng, chủ repo duyệt rồi mới đưa vào `main`.
- Số kiểu Việt Nam: `1.234,5`. Ngày: `dd/mm/yyyy`. File UTF-8.
- Quy tắc chi tiết cho trang mã ở tài liệu "quy-tac-trang-ho-so-ma" trong Project Claude (không có trong repo).
