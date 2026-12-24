# BÁO CÁO BÀN GIAO – HỆ THỐNG MEMBER & ADMIN MANAGEMENT
## QUẨY TẾT TUỔI THƠ 2027 – ĐINH MÙI

---

## 1. Những chức năng cũ đã được bảo toàn (100%)
- **Trang chủ sự kiện Tết Việt Nam (`index.html`, `css/event.css`, `js/event-home.js`):** Giữ nguyên hệ thống nhận diện thương hiệu Đỏ Tết – Vàng Kim – Kem Giấy Dó, hệ thống 5 Vùng Hành Trình, 15 Sao, 5 Ấn Khai Xuân, mốc thưởng 5★ / 10★ / 15★, SEO/GEO JSON-LD, và toàn bộ hiệu ứng hoa mai/đèn lồng.
- **Game 2D Platformer *Mario Đại Náo Năm Dê* (`lua-nuoc-ai.html`, `js/mario-game.js`, `js/mario-levels.js`, `js/puzzle-audio.js`):** Giữ nguyên toàn bộ 5 màn chơi, vật lý 2D, camera cuộn ngang parallax, hộp lì xì `?`, Bánh Chưng/Pháo Hoa/Sao May Mắn, 8 hiệu ứng âm thanh Web Audio, và hệ thống lưu thành tích `localStorage`.
- **Điều khiển AI Google Teachable Machine (`js/tm-controller.js`, `my_model/`):** Giữ nguyên mô hình Pose 6 lớp (`38L33CO04` + `./my_model/` dự phòng) và nhận diện khoanh tay `Dấu X` chơi lại.
- **Xưởng tạo hình nhân vật (`studio.html`, `js/studio-*.js`):** Giữ nguyên toàn bộ ghép mặt MediaPipe Face Landmarker, 8 kiểu tóc, trang phục, đạo cụ 2 tay và tinh chỉnh vị trí 4 hướng độc lập cho 9 nhóm thành phần.
- **Tất cả 12 bộ test hồi quy cũ (`tests/*.cjs`):** Đều PASS 100% không có lỗi hồi quy.

---

## 2. Những chức năng mới đã triển khai
1. **Đăng ký & Đăng nhập Thành viên (`register.html` – Ảnh 1):** Form đăng ký bắt buộc gồm Họ và tên, MSSV, Email, Mật khẩu, Gói tham dự; kiểm tra hợp lệ phía client + server; chặn trùng Email/MSSV (`409`); tạo mã thành viên định danh `QTTT-2027-XXXX` và chuyển thẳng sang trang Check-in.
2. **Hệ thống Check-in / Check-out (`checkin.html` – Ảnh 6):**
   - Thành viên sau khi đăng ký **bắt buộc phải Check-in** mới được truy cập `member.html` (chặn ở cả Backend API `403 CHECKIN_REQUIRED` lẫn Frontend).
   - Hỗ trợ Check-out 1 lần duy nhất (chặn Check-out trùng `409`), lưu dấu thời gian chính xác và đồng bộ realtime về Admin.
3. **Member Dashboard & Nhật Ký Trải Nghiệm (`member.html` – Ảnh 5):**
   - Chỉ mở cho tài khoản đã đăng nhập và đã Check-in.
   - Khu vực **Nhật Ký Trải Nghiệm Sự Kiện**: hoạt động đã tham gia, trò chơi đã trải nghiệm, khu vực đã ghé thăm, khoảnh khắc đáng nhớ, ghi chú cá nhân, đánh giá 1–5 sao, nút LƯU lên SQLite.
   - Hiển thị Poster sự kiện gốc và Lịch trình trực tiếp.
4. **Admin Dashboard (`admin.html` – Ảnh 4):**
   - Đăng nhập bằng tài khoản Admin (mật khẩu hash `scrypt` + salt ngẫu nhiên, không hardcode mật khẩu thuần trong mã nguồn).
   - Thống kê KPI realtime: Tổng đăng ký, Đã Check-in, Chưa Check-in, Đã Check-out.
   - Quản lý danh sách thành viên, tìm kiếm, lọc trạng thái, xem/sửa hồ sơ chi tiết, hỗ trợ Check-in/Check-out thủ công (ghi nhận vào Audit Log), xuất file CSV, đổi mật khẩu Admin.
5. **Quản lý Lịch trình sự kiện động (`index.html`, `member.html`, `admin.html` – Ảnh 2):**
   - Bảng lịch trình lấy dữ liệu trực tiếp từ bảng `event_schedules` trong SQLite.
   - Admin có thể Thêm, Sửa, Xóa, Sắp xếp thứ tự (Lên/Xuống) và thay đổi đồng bộ ngay lập tức qua SSE đến trang chủ và Member Dashboard.
6. **Tích hợp Poster sự kiện gốc (`assets/poster/quay-tet-tuoi-tho-2027-poster.webp` – Ảnh 3):**
   - Tuân thủ tuyệt đối **Image Fidelity Lock**: giữ nguyên file ảnh gốc `149,434 bytes`, không AI redraw, không crop mất nội dung (`object-fit: contain`), hiển thị nổi bật tại Hero trang chủ (`index.html`) và `member.html`.

---

## 3. Cấu trúc hệ thống và Database
- **Backend (`serve.cjs`, `server/db.cjs`, `server/auth.cjs`, `server/api.cjs`):** Node.js thuần sử dụng `node:http` và `node:sqlite` (`DatabaseSync`, không cần cài thêm thư viện ngoài).
- **Database tập trung (`data/event.db`, 1 nguồn dữ liệu duy nhất cho cả Member & Admin):**
  1. `users`: Tài khoản `ADMIN` và `MEMBER`, `member_code`, `email`, `student_id`, `password_hash`, `salt`, `package_type`, `status`.
  2. `member_profiles`: Thông tin bổ sung, ghi chú nội bộ, `version`, `updated_at`, `updated_by`.
  3. `attendance_records`: Trạng thái `REGISTERED` / `CHECKED_IN` / `CHECKED_OUT`, `check_in_at`, `check_out_at`.
  4. `experience_logs`: Nhật ký trải nghiệm JSON (`activities`, `games_played`, `areas_visited`, `memorable_moments`, `personal_notes`, `rating`) + cột `version` phục vụ phát hiện xung đột ghi đồng thời.
  5. `event_schedules`: Lịch trình sự kiện (`start_time`, `end_time`, `title`, `description`, `category`, `sort_order`).
  6. `audit_logs`: Lưu vết mọi thao tác đăng ký, Check-in/Check-out (tự thực hiện & Admin hỗ trợ), chỉnh sửa hồ sơ, quản lý lịch trình, đổi mật khẩu.

---

## 4. Luồng hoạt động giữa Admin và Member
- **Luồng Member:** `index.html` → `register.html` (Đăng ký / Đăng nhập) → `checkin.html` (Bắt buộc Check-in) → `member.html` (Xem lịch trình, poster, ghi Nhật ký trải nghiệm & Check-out khi ra về) ↔ Chơi game `lua-nuoc-ai.html` / `studio.html`.
- **Luồng Admin:** `admin.html` (Đăng nhập Admin) → Theo dõi KPI realtime → Quản lý/Sửa hồ sơ thành viên & Check-in/Check-out thủ công → Quản lý Lịch trình sự kiện → Xem Audit Logs & Xuất CSV.

---

## 5. Cách đồng bộ dữ liệu hai chiều (Realtime + Conflict Control)
- Cả `member.html`, `checkin.html`, `admin.html` và `index.html` kết nối **Server-Sent Events (`GET /api/events`)** tới cùng một nguồn dữ liệu SQLite.
- Khi Member lưu trải nghiệm (`PUT /api/member/experience`), server phát sự kiện `member_updated` tới Admin Dashboard (tự động cập nhật bảng).
- Khi Admin chỉnh sửa thành viên (`PUT /api/admin/members/:id`) hoặc cập nhật lịch trình (`/api/admin/schedule`), server phát sự kiện `member_updated` / `schedule_updated` tới Member Dashboard và trang chủ.
- **Chống ghi đè đồng thời (Optimistic Locking):** Mỗi yêu cầu lưu gửi kèm `expectedVersion`. Nếu dữ liệu đã bị bên kia cập nhật trước, server trả về `409 Conflict` kèm bản ghi mới nhất (`latest`) và giao diện hiển thị banner cảnh báo cho phép tải lại dữ liệu mới nhất trước khi lưu.

---

## 6. Cơ chế bảo mật và phân quyền (RBAC)
- **Mật khẩu:** Hash bằng `crypto.scryptSync` + salt ngẫu nhiên 16 byte mỗi tài khoản, so sánh bằng `crypto.timingSafeEqual`. Tuyệt đối không trả `password_hash`/`salt` ra API và không lưu mật khẩu thuần trong source code hay GitHub.
- **Session Cookie:** Token ký HMAC-SHA256 đặt trong cookie `HttpOnly; SameSite=Lax; Path=/` (`qttt_session`), secret tự sinh và lưu trong `data/.session_secret` (được ignore trong `.gitignore`).
- **Phân quyền ở Backend:**
  - `/api/admin/*` yêu cầu `user.role === 'ADMIN'`, nếu là Member trả `403 Forbidden`.
  - `/api/member/*` chỉ trả và sửa dữ liệu của chính `user.id` đang đăng nhập, đồng thời yêu cầu trạng thái khác `REGISTERED` (`403 CHECKIN_REQUIRED`).
  - `serve.cjs` chặn truy cập HTTP trực tiếp vào `/server/`, `/data/`, `/.git/`, `/.env` (`403 Forbidden`).

---

## 7. Kết quả kiểm thử thực tế
Đã chạy toàn bộ **13/13 bộ test tự động (`tests/*.cjs`)** — **FAILED COUNT: 0**:
- `tests/event-portal-test.cjs` (**PASS – 13/13 kịch bản E2E HTTP thật**): Đăng ký, chặn trùng Email/MSSV, chặn truy cập chưa đăng nhập (`401`) và chưa Check-in (`403 CHECKIN_REQUIRED`), Check-in, cách ly dữ liệu Member B với Member A, chặn Member vào Admin (`403`), đồng bộ 2 chiều Member → Admin và Admin → Member, phát hiện xung đột ghi đồng thời (`409 Conflict`), chặn Check-out 2 lần (`409`), CRUD + Reorder Lịch trình, Audit Logs, xuất CSV, đổi mật khẩu Admin, khóa toàn vẹn file Poster gốc (`149,434 bytes`), chặn truy cập `/server/` & `/data/`.
- 12 bộ test hồi quy cũ (`event-and-rewards-test`, `face-scene-test`, `game-test`, `mario-game-test`, `puzzle-audio-test`, `puzzle-game-test`, `puzzle-layout-test`, `studio-flow-test`, `studio-hair-test`, `studio-offsets-test`, `studio-turntable-test`, `studio-wardrobe-test`): **12/12 PASS**.

---

## 8. Các lỗi đã phát hiện và cách xử lý
- **Lỗi SQLite `500` khi đăng ký/Check-in/Check-out:** Phát hiện khi chạy `tests/event-portal-test.cjs` — `node:sqlite` trên Node v26 không cho phép chuỗi ký tự dùng dấu nháy kép `"..."` trong câu lệnh SQL. Đã sửa toàn bộ sang nháy đơn `'...'` trong `server/db.cjs` và xác minh lại 13/13 PASS.

---

## 9. Phân loại trạng thái hoàn thiện
- **Đã hoàn thành & đã kiểm chứng:** Toàn bộ Backend SQLite + Auth + RBAC + SSE (`serve.cjs`, `server/*.cjs`), 4 cổng giao diện (`register.html`, `checkin.html`, `member.html`, `admin.html`, `css/portal.css`), tích hợp Poster gốc & Lịch trình động trên `index.html`, và 13/13 bộ test tự động.
- **Lưu ý hạ tầng triển khai (quan trọng):** GitHub Pages chỉ host **file tĩnh** (nên trang chủ, Game Mario AI và Xưởng nhân vật chạy trực tiếp trên GitHub Pages, còn các API `/api/*` dùng SQLite cần chạy máy chủ Node.js `node serve.cjs` ở máy nội bộ hoặc deploy lên host hỗ trợ Node như Render, Railway, Fly.io hoặc VPS).
- **Chưa kiểm thử thủ công trên trình duyệt mobile vật lý:** Đã thiết kế CSS responsive (`css/portal.css`) nhưng cần người vận hành kiểm tra trực quan thêm trên điện thoại thật khi triển khai sự kiện.

---

## 10. Hướng dẫn vận hành website
1. **Khởi chạy máy chủ Full-Stack (yêu cầu Node.js ≥ 22.5 có sẵn `node:sqlite`):**
   ```powershell
   # Tùy chọn đặt tài khoản Admin ban đầu qua biến môi trường (khuyến nghị):
   $env:ADMIN_EMAIL="admin@quaytet2027.vn"
   $env:ADMIN_PASSWORD="MatKhauManhCuaBan2027!"
   node serve.cjs
   ```
   *(Nếu không đặt `ADMIN_PASSWORD`, lần chạy đầu tiên server sẽ tự sinh mật khẩu ngẫu nhiên an toàn và in ra terminal đúng 1 lần.)*
2. **Các đường dẫn chính khi chạy local (`http://localhost:8765`):**
   - Trang chủ sự kiện: `http://localhost:8765/`
   - Đăng ký / Đăng nhập thành viên: `http://localhost:8765/register.html`
   - Check-in / Check-out: `http://localhost:8765/checkin.html`
   - Member Dashboard: `http://localhost:8765/member.html`
   - Admin Dashboard: `http://localhost:8765/admin.html`
   - Game Mario AI: `http://localhost:8765/lua-nuoc-ai.html`
   - Xưởng nhân vật: `http://localhost:8765/studio.html`
3. **Chạy toàn bộ kiểm thử tự động:**
   ```powershell
   Get-ChildItem tests\*.cjs | ForEach-Object { node $_.FullName }
   ```
