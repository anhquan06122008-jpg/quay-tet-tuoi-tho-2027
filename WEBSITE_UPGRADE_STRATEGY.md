# WEBSITE UPGRADE STRATEGY — QUẨY TẾT TUỔI THƠ 2027

## 1. Định vị thương hiệu
- **Sự kiện:** Quẩy Tết Tuổi Thơ 2027 — Đại học FPT TP.HCM (`01.01.2027`, `08:00 – 21:00`).
- **Trò chơi chính thức:** **Mario Đại Náo Năm Dê** (2D Platformer 1 người chơi, 5 màn, 15 sao, 5 Ấn Khai Xuân, điều khiển Webcam Google Teachable Machine 6 tư thế + Dấu X hoặc bàn phím).
- **Tinh thần sáng tạo:** Giao thoa 4 trụ cột **Nostalgia (Tết 90s–2000s) × Gen Z FPTU × Interactive AI Technology × Campus Festival**.

## 2. Hành trình người tham gia (User Journey)
1. **Truy cập web (`/`):** Tự động đưa vào [register.html](file:///d:/Downloads/QUẨY%20TẾT%20TUỔI%20THƠ%202027/register.html) đăng ký / đăng nhập tức thì (Edge Function không rate limit).
2. **Check-in ([checkin.html](file:///d:/Downloads/QUẨY%20TẾT%20TUỔI%20THƠ%202027/checkin.html)):** Xác nhận Check-in bắt buộc để mở khóa trang sự kiện & Member Dashboard.
3. **Trang chủ sự kiện ([index.html](file:///d:/Downloads/QUẨY%20TẾT%20TUỔI%20THƠ%202027/index.html)):**
   - Thanh menu tối giản: `Giới thiệu` · `Hoạt động` · `Lịch trình` + `Đăng xuất` (và `Admin` nếu là Ban Điều Phối).
   - **Hero:** Nắm ngay thời gian, địa điểm FPTU HCM, Poster chính thức, 4 con số cốt lõi, nút vào Nhật Ký Thành Viên & nút `MARIO ĐẠI NÁO NĂM DÊ` (dẫn tới Xưởng nhân vật trước).
   - **Câu chuyện (01–03) → 4 Trạm phủ sóng Campus → Đấu Trường Mario & Bản đồ 5 ván → Gallery → Lịch trình 6 khung giờ Realtime + Thông tin tổ chức + FAQ → Footer.**
4. **Trải nghiệm Game:** Bấm `MARIO ĐẠI NÁO NĂM DÊ` → [studio.html](file:///d:/Downloads/QUẨY%20TẾT%20TUỔI%20THƠ%202027/studio.html) (tạo hình, ghép mặt, tinh chỉnh 4 hướng) → `Lưu & bắt đầu chơi` → vào thẳng **Màn 1** [lua-nuoc-ai.html](file:///d:/Downloads/QUẨY%20TẾT%20TUỔI%20THƠ%202027/lua-nuoc-ai.html).

## 3. Kế hoạch bảo toàn & nâng cấp
- **Giữ nguyên 100%:** Supabase Cloud Auth/RLS/Realtime, Edge Function `register-member`, Poster gốc, Game Engine Mario 5 màn, Character Studio 9-part offsets, 13 bộ test tự động.
- **Nâng cấp tập trung:** Toàn bộ nội dung FPTU HCM 2027, xóa sạch 100% nội dung cũ *Lửa Nước / Bé Lửa / Bé Nước / 2 người chơi*, tinh chỉnh phân cấp thị giác (campus location badges, numbered story pillars, timeline location pills, updated Mario FAQ) và đồng bộ 6 khung giờ trên Supabase Cloud.
