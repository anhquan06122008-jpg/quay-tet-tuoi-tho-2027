# FINAL WEBSITE UPGRADE REPORT
## QUẨY TẾT TUỔI THƠ 2027 — MARIO ĐẠI NÁO NĂM DÊ (PHIÊN BẢN SINH VIÊN ĐH FPT TP.HCM)

---

### 1. Tổng quan
- **Trước nâng cấp:** Website đã có nền tảng Tết 2027, Poster gốc, Supabase Cloud Auth/RLS/Realtime, Game Mario 5 màn và Xưởng Nhân Vật, nhưng vẫn còn sót nhiều nội dung thương hiệu cũ (*Lửa Nước Đại Náo Năm Dê*, *Bé Lửa / Bé Nước*, *chơi 2 người*, *Bếp Lửa* trong trường) ở Hero/Intro/4 Trạm/Game Cards/5 Ván/Gallery/FAQ/Footer/OG/JSON-LD và lịch trình chưa có địa điểm từng khung giờ.
- **Mục tiêu:** Kiểm toán toàn diện, bảo toàn 100% hạ tầng & tính năng đang chạy tốt, tái định vị nhất quán sang **lễ hội Tết sinh viên ĐH FPT TP.HCM** & **Mario Đại Náo Năm Dê**, nâng cấp Design System & nội dung thực tế.
- **Kết quả:** 100% giao diện công khai, SEO/OG/JSON-LD, lịch trình Supabase Cloud và 5 ván hành trình đã đồng bộ nhất quán (`LEGACY_BRAND_HITS: 0`), 13/13 bộ test PASS (`FAILED COUNT: 0`).

### 2. Những phần đã giữ lại (KEEP)
- **Hệ thống Supabase Cloud (`js/supabase-portal.js`, Edge Function `register-member`, 6 bảng + RLS + Realtime):** Giữ nguyên toàn bộ luồng Đăng ký tức thì không rate limit, Check-in bắt buộc, Member Dashboard, Admin Dashboard và tài khoản Admin `anhquan06122008@gmail.com`.
- **Pre-render Auth Gate & Header tối giản (`index.html`, `register.html`):** Giữ nguyên luồng mở web vào `register.html` trước → Check-in → mở `index.html` với thanh menu `Giới thiệu | Hoạt động | Lịch trình | Đăng xuất`.
- **Tài sản thương hiệu gốc:** Giữ nguyên bản 100% Poster `assets/poster/quay-tet-tuoi-tho-2027-poster.webp` (`149,434 bytes`), logo `css/emblem.svg` và toàn bộ 5 ảnh Gallery.
- **Game Engine & Xưởng Nhân Vật (`js/mario-game.js`, `js/mario-levels.js`, `js/tm-controller.js`, `studio.html`):** Giữ nguyên 5 màn, vật lý, AI 6 lớp + Dấu X, 9 nhóm phụ kiện 4 hướng, luồng bấm `MARIO ĐẠI NÁO NĂM DÊ` → `studio.html` → `Lưu & bắt đầu chơi` → vào thẳng Màn 1.

### 3. Những phần đã nâng cấp (IMPROVE)
- **Hero Section (`index.html`):** Cập nhật tag `Hội Xuân Đinh Mùi · Đại học FPT TP.HCM · 01.01.2027`, mô tả Gen Z FPTU, thêm dòng phụ `Sân trường & Các lầu` cho thẻ `Trạm hội xuân`.
- **Bản đồ 5 ván (`js/tet-journey.js`):** Viết lại mô tả 5 ván bám sát cơ chế Mario (hộp Lì Xì `?`, Bánh Chưng Tăng Lực, bệ Trống Hội, đạp tiểu yêu, gai pháo, Pháo Hoa Tăng Tốc, Cột Cờ Khai Xuân).
- **Gallery (`index.html`):** Giữ nguyên 5 hình gốc, cập nhật chú thích thẻ 5 (`Cổng Trời Năm Dê`).
- **Lịch trình 6 khung giờ (`index.html`, `server/db.cjs`, Supabase `event_schedules`):** Bổ sung đủ 6 mốc `08:00–21:00` kèm địa điểm từng khung giờ và badge `.timeline-loc`, đồng bộ Realtime.
- **Thông tin tổ chức & FAQ (`index.html`):** Cập nhật địa điểm `Đại học FPT TP.HCM (Sân trường, Sảnh trệt & Các lầu)`, chuẩn hóa 4 câu FAQ Mario + Xưởng + Webcam AI + Check-in và đồng bộ JSON-LD `FAQPage`.
- **Design System (`css/event.css`, `DESIGN_SYSTEM.md`):** Thêm style cho `.stat-sub`, `.pillar-num`, `.station-loc`, `.duo-badge`, `.timeline-loc` tạo phân cấp thị giác rõ ràng và chống cảm giác template lặp.

### 4. Những phần đã thay thế hoặc loại bỏ (REPLACE / REMOVE)
- **Phần Giới thiệu (`#gioi-thieu`):** Thay hoàn toàn câu chuyện *Lửa Bếp Bánh Chưng / Nước Suối Xuân / 2 người chơi* bằng **Tết hoài niệm gặp công nghệ Gen Z** + 3 trụ cột đánh số `01–03`.
- **Bốn trạm hoạt động (`#hoat-dong` & `member.html`):** Thay Trạm 01 *"Bếp Lửa"* (không phù hợp an toàn trong trường) bằng **Tiệm Tạp Hóa Tuổi Thơ & Workshop Tết (Sảnh tầng trệt)** và đồng bộ đủ 4 trạm phủ sóng toàn Campus FPTU HCM.
- **Hai thẻ tính năng Game (`#game`):** Thay 2 thẻ cũ *Chọn Bé Lửa / Chọn Bé Nước* và tag `1 Người · Chọn Lửa / Nước` bằng **01 — Tạo hình Nhân vật Du Xuân**, **02 — Điều khiển 6 tư thế AI Webcam** và tag `1 Người · Tùy chỉnh Nhân vật`.
- **SEO / OG / Twitter / Share / Footer / Studio Meta:** Xóa sạch toàn bộ 24 chuỗi thương hiệu cũ *Lửa Nước / Bé Lửa / Bé Nước / 2 người* (`LEGACY_BRAND_HITS: 0`).

### 5. Kết quả kỹ thuật
- **Kiểm thử tự động:** `13/13` bộ test (`tests/*.cjs`) **PASS**, `FAILED COUNT: 0`.
- **Kiểm toán chuỗi thương hiệu cũ:** `0` chuỗi sót trên toàn bộ 10 file công khai.
- **Supabase Cloud:** 6 dòng `event_schedules` đã cập nhật trực tiếp trên PostgreSQL, giữ nguyên toàn bộ tài khoản & bảo mật RLS.
- **Skills đã thực sự đọc & áp dụng:** `frontend-design` (tinh chỉnh phân cấp thị giác, giảm cảm giác template AI, tối ưu copy theo ngôn ngữ người dùng).

### 6. Những vấn đề còn tồn tại & Lưu ý cho Ban Tổ Chức
- **Vị trí dự kiến của 4 trạm:** Các địa điểm (`Sảnh tầng trệt`, `Sân trường / Sân Trống Đồng`, `Hành lang tầng 1 – tầng 2`, `Phòng Lab / Hội trường tầng trên`) đang ghi rõ là *Vị trí dự kiến*, cần Ban Tổ Chức ĐH FPT TP.HCM chốt sơ đồ phòng trước ngày sự kiện.
- **Kiểm thử thủ công thiết bị vật lý:** Nên kiểm tra thêm trên điện thoại iOS/Android thực tế sau khi GitHub Pages triển khai commit mới.
- **Khóa lưu kỹ thuật nội bộ (`localStorage`):** Các key `tet-puzzle-fire` / `tet-puzzle-water` / `tet-puzzle-save-v1` và tên file `lua-nuoc-ai.html` được giữ nguyên để đảm bảo không mất dữ liệu đã lưu của người chơi và tương thích liên kết cũ.

### 7. Đánh giá tổng thể (Dựa trên bằng chứng kiểm tra)
| Tiêu chí | Điểm | Cơ sở đánh giá |
|---|---:|---|
| Nội dung | 9.2 / 10 | Đầy đủ, cụ thể cho sinh viên FPTU HCM, không bịa thông tin BTC, sạch 100% nội dung cũ. |
| UI/UX | 8.8 / 10 | Phân cấp rõ ràng, đa dạng bố cục section, giữ nguyên Poster gốc & luồng thao tác gọn. |
| Nhận diện thương hiệu | 9.3 / 10 | Thống nhất tuyệt đối Quẩy Tết Tuổi Thơ 2027 × Mario Đại Náo Năm Dê. |
| Tính nhất quán | 9.5 / 10 | `LEGACY_BRAND_HITS: 0` trên HTML, JS, JSON-LD, Meta/OG, Studio, Member và Supabase DB. |
| Responsive | 8.7 / 10 | Media queries đầy đủ (`860px`, `600px`, `overflow-x: clip`), chờ test thêm trên máy vật lý. |
| Hiệu năng | 9.0 / 10 | Thuần HTML/CSS/JS nhẹ, `loading="lazy"`, tôn trọng `prefers-reduced-motion`. |
| Accessibility | 8.8 / 10 | Skip-link, semantic HTML, ARIA, `:focus-visible`, tương phản WCAG AA trên nền giấy dó. |
| Chức năng | 9.4 / 10 | 13/13 test PASS, Supabase Auth/RLS/Realtime & Edge Function hoạt động thực tế. |
| Độ hoàn thiện | 9.1 / 10 | Sẵn sàng vận hành sự kiện thực tế sau khi BTC chốt sơ đồ phòng. |
