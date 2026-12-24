# FULL SYSTEM AUDIT REPORT — QUẨY TẾT TUỔI THƠ 2027
## KIỂM TOÁN TOÀN DIỆN WEBSITE SỰ KIỆN & GAME MARIO ĐẠI NÁO NĂM DÊ

**Ngày kiểm toán:** 24/12/2026  
**Phạm vi:** Toàn bộ mã nguồn, CSS, JS, 5 màn Mario, Xưởng Nhân Vật, Supabase Cloud (Auth, RLS, Realtime, Edge Function `register-member`, Leaderboard RPCs) và 14 bộ kiểm thử tự động.

---

## A. Tổng quan hệ thống đã kiểm toán
- **Số trang HTML đã kiểm tra:** `10` trang (`index.html`, `register.html`, `checkin.html`, `member.html`, `admin.html`, `leaderboard.html`, `lua-nuoc-ai.html`, `studio.html`, `duong-dua-co-dien.html`, `Xưởng_Tạo_Nhân_Vật_Lửa___Nước___Tết_Tuổi_Thơ.html`).
- **Liên kết & tài nguyên nội bộ:** `BROKEN_LOCAL_REFS: 0` (0 liên kết/ảnh hỏng trên toàn bộ 10 trang).
- **Bảo mật mã nguồn:** `SECRET_LEAKS: 0` (không có `service_role`, mật khẩu thuần hay private key trong source code).
- **Màn hình game Mario đã kiểm tra:** Đủ `5` màn chơi (`Làng Tết Khởi Đầu`, `Hang Động Ngọc Xuân`, `Rừng Mai Bí Ẩn`, `Núi Dê Đại Náo`, `Cung Điện Xuân Vàng`) + 7 màn hình/modal luồng trải nghiệm (`Curtain`, `Intro 4 mục`, `Sảnh Chờ 3 nút`, `Đếm ngược 5s`, `Game Over 32 lời cà khịa`, `Xác nhận Kết thúc`, `Tổng Kết`, `Vinh Quang Khai Xuân`, `Kỷ Lục Realtime`, `Cài Đặt`).
- **Bộ kiểm thử tự động đã chạy:** `14/14` suites (`tests/*.cjs`) — **FAILED COUNT: 0**.

---

## B. Danh sách lỗi phát hiện & C. Những lỗi đã sửa

| Mã lỗi | Khu vực | Mô tả lỗi | Mức độ | Nguyên nhân | Cách xử lý & File đã sửa | Trạng thái |
|---|---|---|---|---|---|---|
| **BUG-001** | Game Mario (`lua-nuoc-ai.html`) | Các popup trong game (`Intro`, `Cài đặt`, `Bảng Tổng Kết`) dùng nền trắng/kem `#fbf5e6` & `#fffdf7` gây chói và lệch tông với giao diện đêm Tết `#14192d` của game Mario. | **HIGH** | `.flow-card` và `.intro-box` dùng bảng màu sáng mặc định thay vì bảng màu Mario Night Cabinet. | Chuyển toàn bộ `.flow-card`, `.intro-box`, `.flow-kpi`, `#settingsModal`, `#summaryModal` sang nền xanh đêm `#1d2547 → #14192d`, viền vàng `#f5c542`, chữ sáng `#fff7e6` (`css/mario-flow.css`, `lua-nuoc-ai.html`). | **HOÀN THÀNH** |
| **BUG-002** | Game Mario (`js/mario-game.js`) | Bấm nút `Chơi ngay · Màn 1`, `Sang Màn 2–5` hoặc `Chơi lại` từ `#continueButton` bỏ qua màn hình đếm ngược 5 giây. | **HIGH** | `continueButton.onclick` gọi `loadLevel(..., true)` thay vì `startCountdownLevel(...)`. | Cập nhật `continueButton.onclick` gọi `startCountdownLevel(...)` cho mọi trạng thái `menu`, `lost`, `won`, `allclear` (`js/mario-game.js`). | **HOÀN THÀNH** |
| **BUG-003** | Game Mario (`js/mario-game.js`) | Nếu nhấn `Tạm dừng` hoặc `Sảnh chờ` ngay trong lúc đang đếm ngược 5 giây, lớp phủ `#countdownOverlay` có thể còn hiện. | **MEDIUM** | `pauseGame()`, `openLobby()` và `loadLevel(..., false)` chưa gọi `updateCountdownUI('')`. | Gọi `updateCountdownUI('')` ở `loadLevel`, `pauseGame` và `openLobby`, đồng thời cho phép `pauseGame()` xử lý cả `mode === 'countdown'` (`js/mario-game.js`). | **HOÀN THÀNH** |
| **BUG-004** | Game Mario (`js/mario-game.js`) | Khi phá đảo Màn 5 (`allclear`), `#gameOverlay` cũ vẫn hiện phía dưới `#victoryModal`. | **MEDIUM** | `completeStage()` gọi `showOverlay()` trước khi `MarioFlow` mở `#victoryModal`. | Gọi `hideOverlay()` khi `window.MarioFlow` xử lý `allclear` (`js/mario-game.js`). | **HOÀN THÀNH** |
| **BUG-005** | CSS Game (`css/puzzle.css`) | Dòng comment đầu file còn nhắc tên game cũ `Lửa Nước Đại Náo Năm Dê`. | **COSMETIC** | Chưa cập nhật comment sau khi chuyển thương hiệu. | Cập nhật comment sang `Mario Đại Náo Năm Dê` (`css/puzzle.css`). | **HOÀN THÀNH** |
| **BUG-006** *(đã sửa trước đó trong phiên)* | `member.html`, `checkin.html`, `studio.html` | Thẻ lịch trình bị ép chữ chồng nhau; Email nằm chung dòng với MSSV; các hộp `.bg-white` trong Xưởng bị chữ kem trên nền trắng khó đọc. | **HIGH** | Grid 3 cột bị badge dài ép cột giữa; CSS theme tối quên ghi đè `.bg-white`. | Đổi `.sched-item` sang flex dọc (`css/portal.css`), tách dòng Email (`checkin.html`), phủ nền tối tương phản cao cho `.bg-white` (`css/studio-theme.css`). | **HOÀN THÀNH** |

---

## D. Những lỗi / hạng mục chưa kiểm thử trên phần cứng vật lý
- **Kiểm thử cảm ứng & camera vật lý trên điện thoại iOS Safari / Android Chrome:** Đã kiểm tra responsive CSS, touch-pad và logic AI Webcam trong môi trường phần mềm; chưa test bằng camera/màn hình cảm ứng điện thoại vật lý (trạng thái: `NOT TESTED` trên phần cứng thật — khuyến nghị BTC test nhanh 1 lượt trên điện thoại thật trước giờ G).

---

## E. Kết quả kiểm thử (Phân loại theo bằng chứng)
- **PASS (14/14 bộ test tự động + Live Supabase Cloud):**
  - `tests/mario-flow-test.cjs` — PASS (Intro 4 mục, 3 lựa chọn Sảnh, Studio `?fresh=1`, khóa điều khiển & đồng hồ 5s đếm ngược, 32 lời cà khịa, Quit Confirm, Summary & Victory).
  - `tests/mario-game-test.cjs` — PASS (5 màn, parallax/camera, hộp `?`, khiên Bánh Chưng, đạp quái, AI 6 lớp, cột cờ, không cộng trùng sao, pause).
  - `tests/event-portal-test.cjs` — PASS (13/13 kịch bản Auth, Check-in gate, RBAC, đồng bộ 2 chiều, conflict `409`, Check-out 1 lần, Schedule CRUD, khóa nguyên vẹn Poster `149,434 bytes`).
  - `tests/event-and-rewards-test.cjs` — PASS (5 ván, 15 sao, 5 Ấn, mốc 5/10/15, SEO/JSON-LD, local assets).
  - 6 bộ test Xưởng nhân vật (`studio-flow`, `studio-hair`, `studio-offsets`, `studio-turntable`, `studio-wardrobe`, `face-scene`) — **6/6 PASS**.
  - 4 bộ test hệ thống cũ (`puzzle-audio`, `puzzle-game`, `puzzle-layout`, `game-test`) — **4/4 PASS**.
  - Kiểm thử trực tiếp Supabase Cloud (Edge Function `register-member` 3x liên tiếp, 11 kịch bản Bảng Xếp Hạng + đồng hạng + chống gian lận, cập nhật 6 địa điểm `event_schedules`) — **PASS**.
- **FAIL:** `0`.
- **BLOCKED:** `0`.
- **NOT TESTED:** Test thực địa trên điện thoại iOS/Android vật lý với webcam thật (xem Mục D).

---

## F. Đánh giá giao diện & G. Đánh giá Game Mario
- **Nền & Độ tương phản:** Đã loại bỏ hoàn toàn các popup nền trắng chói trong game Mario (`lua-nuoc-ai.html`) và lỗi chữ mờ trên nền trắng trong Xưởng (`studio.html`). Cả 5 màn Mario đều có bảng màu trời Tết riêng (`village`, `cave`, `forest`, `mountain`, `palace`), tương phản rõ giữa nhân vật, sao vàng, hộp `?`, gai pháo và tiểu yêu.
- **5 Màn chơi:** Đã xác minh toán học toàn bộ 5 màn: `maxGap` từ `0px` (Màn 1) tăng dần đến `128px` (Màn 5), nằm gọn trong tầm nhảy chuẩn (`~157.8px` cao, nhảy ngang `>200px`), đủ `3` sao/màn (`starIssues: 0`), `flagOK: true` ở cả 5 màn, mở khóa tuần tự nghiêm ngặt `1 → 2 → 3 → 4 → 5`.
- **Hệ thống Điểm & BXH:** `S_chuẩn = 8.000` được tính từ đúng mã nguồn (`1450+1450+1500+1650+1950`), tính điểm 100% phía server PostgreSQL, có hàng đợi offline và kiểm duyệt Admin.

---

## H. Kết luận mức độ sẵn sàng vận hành
Dựa trên kết quả kiểm toán thực tế (`14/14` test PASS, `0` liên kết hỏng, `0` lộ bí mật, `0` lỗi console/logic còn tồn đọng, Supabase Cloud Auth/RLS/Realtime/Leaderboard hoạt động chuẩn), hệ thống **SẴN SÀNG VẬN HÀNH SỰ KIỆN THỰC TẾ** tại Đại học FPT TP.HCM sau một lượt kiểm tra nhanh cuối cùng trên điện thoại thật của Ban Tổ Chức.
