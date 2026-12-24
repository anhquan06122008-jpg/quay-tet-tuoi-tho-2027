# WEBSITE AUDIT REPORT — QUẨY TẾT TUỔI THƠ 2027 (FPTU TP.HCM)

**Ngày kiểm toán:** 24/12/2026  
**Phạm vi:** Toàn bộ mã nguồn công khai (`index.html`, `css/event.css`, `js/event-home.js`, `js/tet-journey.js`, `register.html`, `checkin.html`, `member.html`, `admin.html`, `studio.html`, `js/studio-integration.js`, `lua-nuoc-ai.html`, `server/db.cjs`, Supabase Cloud `event_schedules`).

---

## 1. Cấu trúc website hiện tại
- **Cổng truy cập có xác thực:** `index.html` khóa pre-render → chuyển sang `register.html` (Đăng ký/Đăng nhập qua Supabase Edge Function `register-member` không giới hạn tốc độ) → `checkin.html` (Check-in bắt buộc) → mở `index.html` & `member.html`.
- **Quản trị & Dữ liệu Cloud:** Supabase PostgreSQL (`xnaelreumzrveabvsemq.supabase.co`, Singapore) với 6 bảng, RLS chặt, Realtime 2 chiều; Admin `anhquan06122008@gmail.com` đã hoạt động.
- **Trải nghiệm Game & Xưởng:** `studio.html` (ghép mặt MediaPipe cục bộ, 8 kiểu tóc, trang phục, đạo cụ 2 tay, dịch chuyển 4 hướng 9 nhóm phụ kiện) → bấm `Lưu & bắt đầu chơi` vào thẳng Màn 1 `lua-nuoc-ai.html` (*Mario Đại Náo Năm Dê*, 5 màn, 15 sao, 5 Ấn Khai Xuân, Google Teachable Machine 6 lớp + Dấu X).

## 2. Bảng đánh giá từng thành phần (KEEP / IMPROVE / REPLACE / REMOVE)

| Thành phần | Hiện trạng | Quyết định | Lý do |
|---|---|---|---|
| **Header & Auth Gate** | Gọn 3 mục (`Giới thiệu`, `Hoạt động`, `Lịch trình`) + nút `Đăng xuất` khi là Member; pre-render auth gate hoạt động chuẩn. | **KEEP** | Đúng yêu cầu luồng người dùng, sạch và dễ thao tác trên desktop & mobile. |
| **Hero Section** | Đã có poster gốc `quay-tet-tuoi-tho-2027-poster.webp` (149,434 bytes, untouched) và 4 thẻ số liệu, nhưng tag/mô tả chưa nêu rõ sinh viên ĐH FPT TP.HCM và thẻ `Trạm hội xuân` thiếu dòng phụ `Sân trường & Các lầu`. | **IMPROVE** | Giữ nguyên Poster & CTA (`Nhật Ký Thành Viên & Check-out`, `MARIO ĐẠI NÁO NĂM DÊ` → `studio.html`), cập nhật copy chuẩn sinh viên FPTU HCM. |
| **Giới thiệu sự kiện** | Vẫn nói về *"Lửa Bếp Bánh Chưng / Nước Suối Xuân / hai người cùng bàn phím"*. | **REPLACE** | Sai thương hiệu cũ Lửa Nước & chế độ 2 người; thay bằng câu chuyện **Tết hoài niệm gặp công nghệ Gen Z** + 3 trụ cột đánh số 01–03. |
| **4 Trạm hoạt động** | Trạm 1 vẫn ghi *"Bếp Lửa"* (không phù hợp an toàn cháy nổ trong trường) và Trạm 4 vẫn nhắc *"Bé Lửa hoặc Bé Nước / Lửa Nước Đại Náo Năm Dê"*. | **REPLACE** | Cập nhật trọn bộ 4 trạm phủ sóng toàn Campus FPTU HCM (Sảnh tầng trệt, Sân trường, Hành lang tầng 1–2, Phòng Lab/Hội trường) và bỏ yếu tố lửa. |
| **Game Mario Showcase** | Đã có phần lead Mario, tiến trình 15★, nhưng 2 thẻ tính năng vẫn là *"Chọn Bé Lửa / Chọn Bé Nước"* và tag preview là `1 Người · Chọn Lửa / Nước`. | **IMPROVE** | Thay 2 thẻ bằng **Tạo hình Nhân vật Du Xuân** & **Điều khiển 6 tư thế AI Webcam**, đổi tag preview thành `1 Người · Tùy chỉnh Nhân vật`, giữ nguyên tiến trình 15★ & nút chơi. |
| **Bản đồ 5 ván (`js/tet-journey.js`)** | Mô tả ván 1–5 vẫn nhắc *"nhảy qua hồ bẫy, hồ khắc hệ, công tắc"* của game giải đố cũ. | **IMPROVE** | Cập nhật mô tả đúng gameplay Mario (hộp Lì Xì `?`, Bánh Chưng Tăng Lực, bệ Trống Hội, đạp tiểu yêu, gai pháo, Pháo Hoa Tăng Tốc, Cột Cờ Khai Xuân). |
| **Gallery (5 ảnh)** | 5 ảnh rõ nét, đúng nhận diện Tết, chỉ chú thích ảnh 5 (`Cổng Trời Năm Dê`) còn ghi *"khi hai bạn đồng lòng"*. | **IMPROVE** | Giữ nguyên 5 ảnh gốc, chỉ cập nhật chú thích thẻ 5 thành *"Đích đến tối thượng của hành trình chinh phục 5 Ấn Khai Xuân."* |
| **Lịch trình (`index.html`, Supabase DB, `server/db.cjs`)** | Đã đồng bộ Realtime 2 chiều, nhưng tên khung giờ và địa điểm còn sơ lược (chưa có địa điểm từng khung giờ và khung 17:30–18:00 ở fallback HTML). | **IMPROVE** | Cập nhật đủ 6 khung giờ chuẩn FPTU HCM (kèm địa điểm cụ thể) trên cả HTML, Supabase `event_schedules` và `server/db.cjs`. |
| **Thông tin tổ chức** | Có đầy đủ thông tin, nhưng địa điểm chưa ghi rõ `(Sân trường, Sảnh trệt & Các lầu)`. | **IMPROVE** | Cập nhật địa điểm rõ ràng, không bịa thêm nhà tài trợ hay liên hệ chưa xác thực. |
| **FAQ** | Đã bị gỡ tạm ở lần sửa trước do còn nhắc Lửa Nước; JSON-LD `FAQPage` trong `<head>` vẫn còn chuỗi *"Chơi game Lửa Nước"* & *"Bé Lửa và Bé Nước"*. | **IMPROVE** | Khôi phục khung FAQ chuẩn **Mario Đại Náo Năm Dê** (câu hỏi sát nhu cầu sinh viên FPTU: không cần cài đặt, tùy chỉnh nhân vật, Webcam AI vs Bàn phím, Check-in & Sổ Thông Hành) và đồng bộ JSON-LD. |
| **Footer & Meta/OG/Share** | `og:image:alt`, `twitter:title`, `twitter:description`, `WebSite` JSON-LD, Footer link `Game Lửa Nước`, copyright và `js/event-home.js` share text vẫn còn *"Lửa Nước Đại Náo Năm Dê"*. | **REPLACE** | Đồng bộ 100% sang **Quẩy Tết Tuổi Thơ 2027 · Mario Đại Náo Năm Dê – FPTU HCM**. |
| **Cổng Member / Studio** | `member.html` còn checkbox `"Bếp Lửa & Tiệm Tạp Hóa"`; `studio.html` meta description và `js/studio-integration.js` vẫn nhắc *"Lửa Nước Đại Náo Năm Dê"*. | **IMPROVE** | Làm sạch copy công khai mà giữ nguyên 100% khóa lưu `localStorage` (`tet-puzzle-fire`/`water`/`save-v1`) và các hàm test. |

## 3. Lỗi kỹ thuật & Rủi ro cần kiểm soát
- **Rủi ro hồi quy 13 bộ test tự động (`tests/*.cjs`):** Một số test kiểm tra cấu trúc `TetJourney.worlds`, các liên kết local và `studio-integration.js` → giữ nguyên API/keys, chỉ thay đổi text hiển thị và kiểm chứng lại toàn bộ 13/13 test sau khi sửa.
- **Rủi ro dữ liệu người tham gia trên Supabase:** Không `DROP` bảng hay xóa `users`; chỉ `UPDATE` 6 dòng mặc định trong `event_schedules` theo `sort_order`.
- **Khóa toàn vẹn tài sản:** Không chỉnh sửa `assets/poster/quay-tet-tuoi-tho-2027-poster.webp`, `css/emblem.svg` và các ảnh trong `playground/assets/images/`.
