# CLAUDE.md

Hướng dẫn cho Claude khi làm việc trong repo này. Trả lời bằng tiếng Việt.

## Repo này là gì

Website phân tích cổ phiếu itchoichung: https://itchoichung.github.io/itchoichung/

- Web tĩnh trên GitHub Pages. File ở nhánh `main` là web đang chạy; không có bước build tự động.
- Repo **công khai**. Không commit token, mật khẩu hay thông tin cá nhân.
- Nội dung phải khách quan, dẫn nguồn, và không phải khuyến nghị đầu tư.

## Bộ công cụ nằm ở repo riêng tư

Script dựng trang (`build/`, `canvas/`), script cập nhật giá (`itchoichung-capnhat/`) và ghi chú nghiên cứu nằm ở repo **riêng tư** `itchoichung/itchoichung-congcu`, không nằm ở đây. Lý do: repo web này công khai, mà bản gốc canvas chứa nội dung dành cho thành viên (khối 2–7).

- Không chép `canvas/`, `build/data/` hay ghi chú nghiên cứu vào repo này.
- Nội dung khối 2–7 chỉ nằm trên Supabase (bảng `noi_dung_ma`), trang HTML chỉ chứa khung `data-khoa`.

## Cấu trúc

| Đường dẫn | Nội dung |
| --- | --- |
| `*.html` | Các trang web. Trang mã là `<mã viết thường>.html` |
| `assets/site.css`, `assets/site.js` | Giao diện chung; ô tìm mã (bảng `PAGES`) |
| `assets/giamoi.js` | Tự cập nhật giá, vốn hóa, P/E, P/B, % so với giá mục tiêu |
| `assets/data/<mã>.json`, `nganh.json` | Giá và chỉ số ngành (nguồn dữ liệu cuối ngày, script cập nhật giá ghi) |
| `assets/data/symbols.txt`, `nganh-codes.txt` | Danh sách mã và chỉ số cần cập nhật |
| `docs/KE-HOACH.md` | Kế hoạch phát triển |
| `assets/auth.js` | Đăng nhập Supabase, mở khóa khối 2–7, trang Tín hiệu và Thành viên (admin) |
| `assets/share/` | Ảnh chia sẻ 1200x630; tạo bằng `python3 tools/chia-se/tao_chia_se.py` |
| `assets/loc-ma.js`, `assets/data/loc-ma.json` | Bảng lọc mã ở `co-phieu.html`; dữ liệu tạo bằng `tools/loc-ma/tao_loc_ma.py` từ phần đầu công khai của từng trang mã |
| `assets/kich-ban.js`, `assets/chi-bao.js` | Biểu đồ trang Tín hiệu: vẽ kịch bản từ bảng `kich_ban` và các chỉ báo kỹ thuật (MA, EMA, Bollinger, Fibonacci, hỗ trợ/kháng cự, RSI, MACD, Stochastic, ADX, OBV, MFI). `chi-bao.js` chỉ chứa công thức chuẩn; khung phụ là biểu đồ riêng đồng bộ theo chỉ số logic nên mọi khung phải có cùng mốc thời gian |
| `tools/kiem-tra/kiem_tra.js` | Kiểm tra toàn web; GitHub Action `.github/workflows/kiem-tra.yml` chạy khi có PR và commit lên main |

## Supabase (project `itchoichung website`)

- Bảng: `members` (role: cho_duyet, thanh_vien, admin, khoa), `danh_sach_duyet` (email được duyệt; trigger `dong_bo_quyen` đồng bộ role sang `members`), `noi_dung_ma` (khối 2–7 theo mã), `tin_hieu`, `vi_the`, `backtest`, `chi_so_khong_vic`.
- Mọi bảng bật RLS. Khóa `sb_publishable_...` trong `auth.js` là khóa công khai, được phép nằm trong repo.
- `theo_doi` (user_id, ma): danh mục theo dõi, chỉ chính chủ đọc/thêm/xóa, tối đa 100 mã. Nút sao trên trang mã và lọc "Đang theo dõi" ở bảng lọc mã (`auth.js` mục 8, `loc-ma.js`). SQL lưu ở repo công cụ `supabase/`.
- `kich_ban` (ma, phuong_phap BOT/GCMA/MR/SW/MA/NEN/FIBO/RSI, mã mới bất kỳ 2–12 ký tự; các phương pháp ngoài BOT không có cột nến — nến lấy ở dòng BOT; cột `them` jsonb chứa số riêng của phương pháp). Trang Tín hiệu: dropdown phương pháp + bảng lọc mã có tín hiệu theo nhóm (Mua sớm, Mua gia tăng, Chờ giao cắt, Bán sớm, Bán với GCMA); phương pháp mới tự hiện, tên/nhóm/giải thích khai báo ở `PP`, `NHOM_PP`, `MO_PP`, `TT` đầu `kich-ban.js`. Bảng có mọi mã HOSE (bảng lọc ẩn mã giá dưới 10.000 đ, `GIA_MIN`); chọn phương pháp trong `CB_GON` thì chỉ bật đường của phương pháp đó: kịch bản Mua 1, Mua 2, Chốt lời, Cắt lỗ và ~250 nến gần nhất; chỉ admin đọc. Script trên máy nhà tính và ghi mỗi tối; `assets/kich-ban.js` chỉ vẽ (trang Tín hiệu). Thuật toán không nằm ở repo này.
- Vị thế đang giữ (trang Tín hiệu, `auth.js` đối tượng `ViThe`, 09/12/2026): đọc các dòng `kich_ban` có `them.vt` (giá vốn bình quân, tỷ trọng, ngày mua, số phiên, lãi/lỗ, `td` = thuộc 99 mã theo dõi) của mọi phương pháp (BOT, GCMA, MR, SW = Sideway tách khỏi BOT từ 10/12/2026); khối "Cần xử lý hôm nay" (tín hiệu bán, cảnh báo dưới MA20, cách cắt lỗ < 3%), cột Đồng thuận, lọc theo phương pháp và "Chỉ 99 mã theo dõi" (lưu `localStorage` `itcc_vithe`). Lệnh đã đóng ở bảng `lenh_dong` (chỉ admin đọc), hiện theo tháng để so với backtest. Bảng `vi_the` cũ (chỉ BOT) vẫn được ghi nhưng trang không còn đọc.
- Duyệt thành viên = ghi vào `danh_sach_duyet`; khóa = xóa khỏi đó (và đặt role `khoa`).

## Dữ liệu giá

- Script cập nhật giá chạy trên máy chủ repo (Windows), lịch 18:00–21:00 mỗi ngày, và commit thẳng vào `main`. Vì vậy luôn `git fetch` trước khi làm, và không force-push `main` (ngoại lệ duy nhất: 10/12/2026 Hưng cho viết lại lịch sử để xóa `tools/`, `docs/notes/` và tên nguồn dữ liệu; mọi bản clone cũ phải clone lại).
- Bản đang chạy nằm trên máy đó; mã nguồn ở repo riêng tư `itchoichung-congcu`.
- Không sửa tay file JSON giá.
- `giamoi.js` nhân số trong HTML theo tỷ lệ giá mới / giá ngày gốc. Nó đọc ngày gốc từ chữ trên trang (ví dụ `Giá (dd/mm)`, `P/E, P/B ngày dd/mm/yyyy`) hoặc `data-base`. Khi sửa số phụ thuộc giá, phải sửa cả ngày đi kèm.

## Thêm một mã mới

1. Tạo `<mã>.html`, dựa trên một trang mã cùng ngành.
2. Thêm mã vào `PAGES` trong `assets/site.js`.
3. Thêm mã vào `assets/data/symbols.txt` để script cập nhật giá.
4. Thêm liên kết ở `co-phieu.html` và trang ngành liên quan.
5. Chạy `python3 tools/chia-se/tao_chia_se.py` (ảnh chia sẻ, thẻ meta, sitemap), `python3 tools/loc-ma/tao_loc_ma.py` (bảng lọc mã) rồi `node tools/kiem-tra/kiem_tra.js`. Nếu dựng bằng `build.py` của repo công cụ thì hai script đầu tự chạy.

## Quy ước

- Commit message viết tiếng Việt. Làm trên nhánh riêng, chủ repo duyệt rồi mới đưa vào `main`.
- Số kiểu Việt Nam: `1.234,5`. Ngày: `dd/mm/yyyy`. File UTF-8.
- Quy tắc chi tiết cho trang mã ở tài liệu "quy-tac-trang-ho-so-ma" trong Project Claude (không có trong repo).
