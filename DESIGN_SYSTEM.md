# DESIGN SYSTEM — QUẨY TẾT TUỔI THƠ 2027 (RETRO TET × GEN Z CAMPUS)

## 1. Hệ thống màu sắc (Color Tokens — `css/event.css`)
- **Đỏ Tết chủ đạo (`--red`):** `#B91C1C` (đậm `--red-deep: #7F1D1D`, hover `--red-hover: #991B1B`) — tiêu đề H1, nút CTA chính, điểm nhấn lễ hội.
- **Vàng Kim Xuân (`--gold`):** `#F5C542` (chữ trên nền sáng `--gold-ink: #B45309`) — nhấn năm `2027`, huy hiệu Sao/Ấn, CTA trên nền tối Đấu Trường AI.
- **Ngọc Bích Xuân (`--jade`):** `#0F766E` (`--jade-bright: #14B8A6`) — kicker, badge vị trí campus, trạng thái hoàn thành & focus ring.
- **Giấy Dó Kem (`--paper`):** `#FBF5E6` (`--paper-card: #FFFDF7`, `--paper-warm: #F5EBD4`, viền `--line: #E4D1AD`) — nền chính ấm áp gợi giấy Tết xưa.
- **Đêm Hội Đấu Trường (`--night`):** `#14192D` (`--night-card: #1D2440`, viền `--night-line: #364166`) — tương phản mạnh cho khu vực Game Mario AI & Footer.
- **Chữ chính / phụ:** `--ink: #231915`, `--muted: #5C4B42` (đạt tương phản WCAG AA trên nền giấy dó).

## 2. Typography
- **Display / Tiêu đề (`--font-display`):** `Playfair Display` (700–900, fallback Georgia) — tạo sắc thái áp phích lễ hội cổ điển nhưng sắc nét.
- **Nội dung & UI (`--font-sans`):** `Be Vietnam Pro` (400–900) — hiển thị dấu tiếng Việt rõ ràng, hiện đại, thân thiện Gen Z.
- **Độ dài dòng:** Giới hạn `52ch–56ch` cho đoạn mô tả (`hero-lead`, `section-desc`) giúp đọc thoáng mắt.

## 3. Bố cục & Phân cấp thị giác (Anti-Template Diversity)
- **Hero:** 2 cột bất đối xứng (`1.04fr / 0.96fr`) đặt Poster chính thức nguyên bản làm điểm nhấn trung tâm bên phải.
- **Câu chuyện:** Chia cột trái (tuyên ngôn) + 3 thẻ trụ cột đánh số thực `01 / 02 / 03` có viền trái sắc Tết.
- **4 Trạm Campus:** Lưới thẻ có **badge vị trí dự kiến** (`Sảnh tầng trệt`, `Sân trường / Sân Trống Đồng`, `Hành lang tầng 1 – tầng 2`, `Phòng Lab / Hội trường tầng trên`) và thẻ Trạm 04 nổi bật nền tối Đấu Trường AI.
- **Đấu Trường Mario:** Nền tối `#14192D` tạo nhịp nghỉ thị giác rõ rệt, kết hợp 2 thẻ tính năng Mario (Tạo hình Du Xuân & 6 tư thế AI), khung preview + tiến trình 15★ trực tiếp và dải bản đồ 5 ván.
- **Lịch trình + Thông tin + FAQ:** Cột trái Timeline dọc 6 mốc có thẻ địa điểm từng khung giờ; cột phải tách biệt Thông tin tổ chức & FAQ dạng `<details>` gọn gàng.

## 4. Responsive & Motion
- **Breakpoints:** Desktop (`> 980px`), Tablet (`<= 980px` chuyển 1 cột / lưới 2 cột), Mobile (`<= 640px` menu trượt, nút chạm rộng, không tràn ngang `overflow-x: clip`).
- **Accessibility & Motion:** Cánh mai rơi nhẹ (`opacity: 0.38`), tắt hoàn toàn khi bật `prefers-reduced-motion: reduce`; mọi liên kết/nút/summary đều có `:focus-visible` rõ nét.
