# CLAUDE.md — kho web itchoichung (công khai)

Trả lời bằng tiếng Việt. Web: https://itchoichung.github.io/itchoichung/ (GitHub Pages chạy thẳng từ `main`, không có bước build trên GitHub).
Kho **công khai**: không commit token, mật khẩu, khóa service_role, thông tin cá nhân, thuật toán tín hiệu hay tên nguồn dữ liệu giá.

## Quan hệ với kho công cụ

- HTML ở đây phần lớn **được sinh ra**, không phải bản gốc. Bản gốc (canvas `*.dc.html`, script `build/build.py`, số liệu,
  đặc tả, SQL) nằm ở kho riêng tư `itchoichung/itchoichung-congcu`; kho web được clone bên trong nó ở thư mục `itchoichung/`.
- Sửa chữ/số/bố cục một trang: sửa ở kho công cụ rồi chạy `build.py`, đừng sửa tay HTML (lần dựng sau sẽ ghi đè).
  Ngoại lệ sửa thẳng ở đây: file trong `assets/` không do build chép sang (xem bảng dưới) và `tools/`.
- Nội dung khóa của trang mã (khối 2–6) **không nằm trong HTML**: trang chỉ có khung `data-khoa`, nội dung ở Supabase `noi_dung_ma`.
- Script trên máy nhà commit thẳng vào `main` mỗi tối (khoảng 18:00–21:00, GitHub API): giá và JSON số liệu.
  Luôn `git pull --rebase` trước khi làm và trước khi merge. Không force-push `main`.

## Cấu trúc

| Đường dẫn | Nội dung | Nguồn |
| --- | --- | --- |
| `<mã viết thường>.html` | Trang hồ sơ mã (141 mã) | build |
| `nganh.html`, `nganh-<ten>.html` | Các ngành, trang từng ngành | build |
| `index.html`, `co-phieu.html`, `vnindex.html`, `vi-mo.html`, `loc-co-phieu.html`, `so-sanh.html`, `bieu-do.html`, `video.html`, `tin-tuc.html`, `kien-thuc*.html`, `blog.html`, `san-pham.html`, `gioi-thieu.html`, `chinh-sach-ctv.html` | Trang chung | build |
| `tin-hieu.html`, `thanh-vien.html`, `dang-nhap.html` | Admin / đăng nhập (noindex) | build |
| `watchlist.html` | Trang chuyển hướng (17/12/2026): mở ngăn Watchlist rồi về trang chủ (noindex) | sửa tay |
| `assets/site.css` | Giao diện chung; khối `:root` do build sinh từ bảng màu, không sửa tay | sửa tay + build |
| `assets/site.js` | Ô tìm mã: bảng `PAGES` (mã → trang) | sửa tay |
| `assets/auth.js` | Supabase: đăng nhập (mục 1–2, 5), menu (3), mở khóa nội dung (4, 4b–4d), trang Tín hiệu (6), Thành viên (7), theo dõi (8, 8b) | sửa tay |
| `assets/giamoi.js` | Quy đổi giá, vốn hóa, P/E, P/B theo giá mới nhất | sửa tay |
| `assets/canh-bao.js` | Cảnh báo giá đặt bằng chuột phải trên biểu đồ (chỉ admin; trang mã và trang Tín hiệu dùng chung). Đổi file thì đổi `canh-bao.js?v=` trong `auth.js` và trong `build/bieu_do_ve.js` ở kho công cụ | sửa tay |
| `vnindex.html` | Trang VN-Index: dùng chung khối biểu đồ nến của trang mã (mã `vnindex`), bên dưới là các khối thị trường. Số nến ở `assets/data/vnindex.json` và `assets/data/lich-su/vnindex.json` (script máy nhà ghi, điểm nhân 1.000; không sửa tay). `VNINDEX` có trong `PAGES` của `site.js` nhưng không có trong `symbols.txt` | build |
| `assets/doc-vung.js` | Đọc vùng giá trên biểu đồ trang mã (chọn một khoảng thời gian, bảng thống kê và sự kiện dưới biểu đồ). Đổi file thì đổi `doc-vung.js?v=` trong `build/bieu_do_ve.js` ở kho công cụ rồi dựng lại | sửa tay |
| `assets/kich-ban.js`, `chi-bao.js` | Biểu đồ trang Tín hiệu (chỉ vẽ; số tính ở máy nhà) | sửa tay |
| `assets/trong-phien.js`, `tim-ma.js`, `so-sanh.js`, `loc-ma.js` | Giá trong phiên, gợi ý tìm mã, So sánh, bảng lọc trang Cổ phiếu | sửa tay |
| `assets/thanh-ben.js`, `thanh-ben.css` | Thanh bên phải Watchlist (nhiều danh sách, dòng VN-Index ghim trên đầu, ghi chú từng mã, tín hiệu admin bật tay) + Sự kiện và tin (trang mã) + Nhật ký nhận định (chỉ admin); `build/web_extra.py` gắn vào trang chủ, Cổ phiếu, trang mã, So sánh, Lọc, VN-Index, ngành, Vĩ mô | sửa tay |
| `assets/bieu-do-ve.js`, `loc-co-phieu.js`, `video.js`, `tin-tuc.js`, `co-tuc.js` | Vẽ trên biểu đồ, Lọc cổ phiếu, Video, Tin tức, khối Sắp chốt cổ tức | **build chép từ kho công cụ**: sửa ở đó |
| `assets/data/<mã>.json`, `nganh.json`, `trang-chu.json`, `nhan-dinh.json`, `vi-mo.json`, `loc-co-phieu.json`, `video.json`, `tin-tuc.json`, `tin-ma.json`, `co-tuc.json` (8:00 sáng), `vnindex-khong-vic.json` | Số liệu | **script máy nhà**, không sửa tay |
| `assets/data/symbols.txt`, `nganh-codes.txt` | Danh sách mã/chỉ số script giá phải cập nhật | sửa tay |
| `assets/data/loc-ma.json`, `diem-nhan.json` | Bảng lọc và thẻ trang Cổ phiếu | build |
| `assets/share/*.png`, `sitemap.xml` | Ảnh chia sẻ 1200×630, sitemap | `tools/chia-se/tao_chia_se.py` (build tự chạy) |
| `assets/fonts/`, `vendor/`, `img/` | Font Be Vietnam Pro tự host, thư viện biểu đồ, ảnh | tĩnh |
| `tools/kiem-tra/kiem_tra.js` | Kiểm toàn web: link hỏng, lỗi JS, tràn ngang, mã thiếu trong ô tìm / symbols | — |
| `tools/loc-ma/tao_loc_ma.py` | Sinh `loc-ma.json` từ phần công khai các trang mã (build tự chạy) | — |
| `.github/workflows/kiem-tra.yml` | Chạy `kiem_tra.js` mỗi PR và mỗi commit lên `main` | — |
| `docs/KE-HOACH.md` | Kế hoạch cũ (04/12/2026). Kế hoạch hiện hành ở kho công cụ | — |

## Quy ước

- Tên trang mã: mã viết thường + `.html` (`hpg.html`). Trang ngành: `nganh-<ten-khong-dau>.html`. Kiến thức: `kien-thuc-<ten-bai>.html`.
- `<body data-ma="HPG">` trên trang mã; khung khóa `<section class="card khoa" data-khoa="b2|b37">`.
- Script/CSS dùng chung gắn `?v=<8 ký tự md5>`: sửa `site.js`/`auth.js` mà không đổi `?v=` thì trình duyệt giữ bản cũ.
  Sửa `kich-ban.js` thì đổi `kich-ban.js?v=` nằm trong `auth.js`.
- `localStorage` dùng tiền tố `itcc_`.
- Số `1.234,5`, ngày `dd/mm/yyyy`, UTF-8. Nội dung khách quan, có câu "không phải khuyến nghị đầu tư".
- Commit tiếng Việt, nhánh riêng → PR → squash merge (chủ kho cho Claude tự merge sau khi kiểm).

## Supabase

Project `jbsvjwcjbeoeqzdzrlbt`. Trình duyệt gọi REST bằng khóa `sb_publishable_…` trong `auth.js` (được phép công khai); mọi bảng bật RLS,
quyền anon/authenticated đã thu hẹp tới mức web dùng. SQL và khóa ghi nằm ở kho công cụ / máy nhà.

- Khách đọc được: `gia_khach`, `trang_chu_goi` (gói `khach`), `chi_so_khong_vic`.
- Thành viên: `noi_dung_ma`, `trang_chu_goi` (gói `song`, Realtime kênh `trang-chu-song`), `gia_hien_tai`, `nen_ngay`, `loc_co_phieu`.
- Chính chủ: `watchlist` (nhiều danh sách; mặc định "Theo dõi" = nút ☆), `theo_doi` (cột `ds_id`), `bo_cuc_trang_chu` (hàm `luu_bo_cuc`), `bo_loc_da_luu`, `hinh_ve` (chỉ admin lưu hình).
- Admin: `nhan_dinh` (nhật ký nhận định, sửa/xóa ≤ 24 giờ), `members`, `danh_sach_duyet` (duyệt thành viên; trigger `dong_bo_quyen` đổi role), `kich_ban`, `lenh_dong` (lệnh mô phỏng lại), `lenh_that` (sổ lệnh thật),
  `backtest`, `backtest_ma`, `canh_bao_phien`, `tin_hieu`.

## Thêm một mã mới (làm từ kho công cụ)

Dựng trang bằng `build.py` (từ `build/data/dotN.py`), rồi ở kho này: thêm mã vào `PAGES` trong `assets/site.js` và vào
`assets/data/symbols.txt`; đẩy nội dung khóa lên `noi_dung_ma`; chạy `kiem_tra.js`. Ảnh chia sẻ, sitemap, `loc-ma.json` do build tự làm.

## Kiểm tra trước khi merge

```
git pull --rebase origin main
node tools/kiem-tra/kiem_tra.js      # cần Playwright (NODE_PATH trỏ node_modules có playwright)
git diff --stat                      # chỉ commit trang định sửa
```

## Lỗi hay gặp

- Dựng lại toàn bộ làm đổi `site.js?v=` trên ~230 trang (hash cũ tính trên CRLF), JS/CSS chỉ khác xuống dòng, ảnh share khác nét chữ:
  không commit những thay đổi đó nếu không định sửa.
- Sửa tay HTML hay `assets/bieu-do-ve.js`, `loc-co-phieu.js`, `video.js`, `tin-tuc.js` ở đây: lần build sau mất. Sửa ở kho công cụ.
- Sửa số P/E, P/B, vốn hóa mà không sửa ngày đi kèm ("Giá (dd/mm)", "P/E, P/B ngày dd/mm/yyyy", `data-base`): `giamoi.js` quy đổi sai.
- Mã mới không mở được từ ô tìm hoặc không có giá: thiếu trong `site.js` `PAGES` hoặc `symbols.txt`.
- Push bị từ chối: script máy nhà vừa commit giá; `git pull --rebase` rồi thử lại. Không force-push.
- Clone làm trước 10/12/2026 (trước khi viết lại lịch sử kho): không push từ đó, clone lại.
- Tên nguồn dữ liệu hay link ra trang tổng hợp lọt vào HTML: build lọc bằng `an_nguon.py`; sửa tay thì tự kiểm.
