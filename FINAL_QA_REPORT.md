# FINAL QA REPORT — QUẨY TẾT TUỔI THƠ 2027 (FPTU TP.HCM)

**Ngày kiểm thử:** 24/12/2026

## 1. Kiểm toán thương hiệu & nội dung cũ
- Quét toàn bộ 10 file giao diện công khai (`index.html`, `register.html`, `checkin.html`, `member.html`, `admin.html`, `studio.html`, `lua-nuoc-ai.html`, `js/event-home.js`, `js/tet-journey.js`, `js/studio-integration.js`) với mẫu `Lửa Nước|Bé Lửa|Bé Nước|2 người|hai người|Lửa & Nước|Bếp Lửa`:
  - **Kết quả:** `LEGACY_BRAND_HITS: 0` (sạch 100%).

## 2. Kết quả chạy 13/13 bộ test tự động (`tests/*.cjs`)
- `event-and-rewards-test.cjs`: **PASS** (5 ván, 15 sao, 5 Ấn, mốc 5/10/15, Teachable Machine UI, SEO/JSON-LD, local assets).
- `event-portal-test.cjs`: **PASS** (13/13 kịch bản E2E Auth, Check-in gate, RBAC, đồng bộ 2 chiều, conflict `409`, Check-out 1 lần, Schedule CRUD, Poster lock `149,434 bytes`).
- `mario-game-test.cjs`: **PASS** (5 màn, parallax/camera, hộp `?`, khiên Bánh Chưng, đạp quái, AI 6 lớp, cột cờ, lưu không cộng trùng, pause).
- `studio-flow-test.cjs`, `studio-hair-test.cjs`, `studio-offsets-test.cjs`, `studio-turntable-test.cjs`, `studio-wardrobe-test.cjs`, `face-scene-test.cjs`: **6/6 PASS**.
- `puzzle-audio-test.cjs`, `puzzle-game-test.cjs`, `puzzle-layout-test.cjs`, `game-test.cjs`: **4/4 PASS**.
- **Tổng kết:** **13/13 PASS — `FAILED COUNT: 0`.**

## 3. Kiểm chứng Supabase Cloud
- Project `quay-tet-tuoi-tho-2027` (`xnaelreumzrveabvsemq.supabase.co`, Singapore):
  - 6 dòng `event_schedules` đã cập nhật đúng 6 khung giờ FPTU HCM (`08:00–21:00`) kèm địa điểm từng khung giờ.
  - Edge Function `register-member` (`ACTIVE`): đã xác minh đăng ký nhanh 3 lần liên tiếp không dính rate limit.
  - Dữ liệu test đã được dọn sạch (`remaining_members: 0`), giữ nguyên tài khoản Admin `anhquan06122008@gmail.com`.

## 4. Các hạng mục cần kiểm tra trực quan thêm
- Kiểm tra trực quan trên điện thoại vật lý thực tế (iOS Safari & Android Chrome) sau khi GitHub Pages cập nhật commit mới nhất.
- Xác nhận cuối cùng từ Ban Tổ Chức ĐH FPT TP.HCM về sơ đồ vị trí thực tế của 4 trạm (Sảnh tầng trệt, Sân trường, Hành lang tầng 1–2, Phòng Lab/Hội trường).
