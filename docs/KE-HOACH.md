# Kế hoạch phát triển itchoichung

Viết ngày 04/12/2026. Người duyệt: Hưng.

## 1. Đánh giá: quy mô dưới 100 người xem

Cách làm hiện tại (web tĩnh trên GitHub Pages, cộng Supabase cho đăng nhập và nội dung thành viên) là **vừa đúng cỡ**. Không cần máy chủ riêng, không cần viết lại bằng React hay Next.js, không tốn tiền.

| Hạng mục | Giới hạn miễn phí | Ước tính dùng với 100 người |
| --- | --- | --- |
| GitHub Pages | 1 GB dung lượng web, khoảng 100 GB tải mỗi tháng | Web 3,6 MB. 100 người × 30 trang × 0,5 MB ≈ 1,5 GB/tháng, tức khoảng 1,5% |
| Supabase Free | 50.000 người dùng/tháng, 500 MB dữ liệu | Dưới 1% |
| Chi phí | 0 đ | 0 đ |

Không nên làm ở quy mô này: máy chủ riêng, app điện thoại, giá realtime theo từng giây, thanh toán online. Mỗi thứ đều tốn công bảo trì mà 100 người xem chưa cần.

## 2. Đã làm đêm 04/12 (nhánh `claude/sweet-wozniak-0irutr`, chờ duyệt)

1. **Trang Thành viên** (`thanh-vien.html`, chỉ admin thấy trên menu): duyệt, từ chối, khóa, mở lại tài khoản; duyệt trước email của khách; bấm gọi hoặc mở Zalo của khách. Trang dùng phân quyền Supabase đã có sẵn, không đổi cơ sở dữ liệu. Đã thử với dữ liệu giả, và thử trên cơ sở dữ liệu thật trong giao dịch hủy ngay sau đó (người không phải admin không đọc hay ghi được).
2. **Link chia sẻ có ảnh**: gửi link trang mã qua Zalo hoặc Facebook sẽ hiện ảnh có mã, tên công ty, ngành và sàn. Mỗi trang mã có mô tả riêng cho Google. Thêm `sitemap.xml` và trang 404 (tự sửa `HPG.html` thành `hpg.html`).
3. **Kiểm tra tự động** (`tools/kiem-tra/kiem_tra.js` và GitHub Action): mỗi PR hoặc commit lên `main` sẽ kiểm tra lỗi JS, link hỏng, tràn ngang trên điện thoại, mã thiếu trong ô tìm, file giá thiếu hoặc cũ. Khi lỗi, GitHub gửi email cho chủ repo, nên nếu script nguon-eod ghi hỏng file giá thì Hưng biết ngay.

## 3. Việc cần Hưng quyết

### 3.1 Nội dung thành viên đang lộ trên GitHub (quan trọng)
Repo để **công khai**, nên khối 2–7 (luận điểm, rủi ro, định giá) vẫn đọc được bằng 3 đường:
- lịch sử git của `main` trước ngày 03/12/2026 (lúc chưa khóa);
- `tools/canvas/` và `tools/build/data/` trong lịch sử nhánh này (đã bỏ khỏi nhánh ngày 05/12; khi gộp hãy chọn **Squash and merge** để chúng không vào lịch sử `main`, rồi xóa nhánh);
- người biết dùng GitHub có thể tìm ra.

Các lựa chọn:
- **A. Chấp nhận** vì khách khó tìm ra. Cách này 0 đồng.
- **B. (Đã làm 05/12)** Bộ công cụ nằm ở repo riêng tư `itchoichung-congcu`; đã bỏ `tools/build`, `tools/canvas`, `tools/nguon-eod-sync`, `docs/notes` khỏi nhánh này. Khi gộp PR, chọn **Squash and merge** rồi xóa nhánh.
- **C. Kín hoàn toàn**: đổi repo web sang riêng tư và chuyển web sang Cloudflare Pages (miễn phí, có thể giữ link cũ bằng chuyển hướng). Cách này làm sạch được lịch sử, nhưng tốn khoảng nửa ngày và Hưng phải đăng nhập Cloudflare.

### 3.2 Giá cập nhật phụ thuộc máy PC
Script nguon-eod chạy trên máy Windows lúc 18:00–21:00. Máy tắt thì giá không cập nhật. Phương án dự phòng: GitHub Action tự lấy giá đóng cửa từ nguồn công khai mỗi tối, chỉ chạy khi nguon-eod chưa cập nhật. Cần Hưng chọn nguồn giá được phép dùng.

**Gia hạn token:** script nguon-eod dùng token GitHub `itchoichung-nguon-eod` (chỉ mở cho repo này, quyền đọc và ghi code). Token **hết hạn ngày 05/12/2027**. Trước ngày đó, vào GitHub → Settings → Developer settings → Fine-grained tokens, bấm **Regenerate token**, rồi chạy `capnhat-bieudo.ps1 -Setup` trên máy để dán token mới. Token được lưu mã hóa trong `token.txt` trên máy, không nằm trong repo.

### 3.3 Nhỏ, có thể làm luôn nếu đồng ý
- ✅ Đã làm 05/12: tin Telegram báo đăng ký mới kèm link mở thẳng trang Thành viên (hàm `tao_member_moi` trên Supabase; SQL lưu ở repo công cụ `supabase/`).
- Gắn công cụ đếm lượt xem không dùng cookie (ví dụ GoatCounter, miễn phí) để biết trang nào được đọc nhiều.
- Khai báo `sitemap.xml` với Google Search Console. Hưng đăng nhập Google, việc này mất 5 phút.

## 4. Lộ trình đề xuất (theo thứ tự)

| # | Việc | Lợi ích | Công |
| --- | --- | --- | --- |
| 1 | Gộp nhánh này sau khi Hưng xem | Dùng ngay trang Thành viên, link chia sẻ đẹp | Hưng duyệt |
| 2 | Quyết 3.1 | Giữ giá trị nội dung thành viên | 15 phút đến nửa ngày |
| 3 | Đủ 10 mã cho nhóm Hot: thép–vật liệu (đang có HPG, HSG), thêm NKG và các mã thép, vật liệu xây dựng vốn hóa lớn chưa làm, theo skill tạo trang mã | Phủ ngành | 2–3 đợt |
| 4 | ✅ Đã làm 05/12: bảng lọc mã trên `co-phieu.html` (ngành, P/E, P/B, vốn hóa, tìm không dấu). Chưa có % so giá mục tiêu vì giá mục tiêu nằm trong khối dành cho thành viên | Khách tự tìm mã | xong |
| 5 | ✅ Đã làm 05/12: danh mục theo dõi (nút sao trên trang mã, lọc "Đang theo dõi" ở bảng lọc mã; bảng `theo_doi` trên Supabase) | Khách quay lại web | xong |
| 6 | Dự phòng cập nhật giá (3.2) | Không phụ thuộc máy PC | 1 buổi |
| 7 | ~~Gom phần đầu trang và chân trang về một file chung~~ **Không cần**: `build.py` đã sinh menu từ `build/web_extra.py` (`nav_moi`) và chân trang từ `build/footer_lienhe.py` cho cả 59 trang. Sửa ở đó rồi chạy `build.py`. Nạp menu bằng JavaScript sẽ làm trang nháy và Google đọc kém hơn | — | bỏ |
