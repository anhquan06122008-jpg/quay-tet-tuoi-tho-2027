# PROJECT FINAL REPORT — QUẨY TẾT TUỔI THƠ 2027

## 1. Tổng quan dự án trước khi nâng cấp
- **Repository:** `https://github.com/anhquan06122008-jpg/quay-tet-tuoi-tho-2027` (nhánh `main`, commit gốc `513f677`).
- **Kiến trúc hiện có:** HTML5, CSS3, JavaScript thuần, Canvas 2D, `localStorage`, máy chủ cục bộ `serve.cjs`, game giải đố 2 người `lua-nuoc-ai.html` (5 vùng, 20 màn), xưởng nhân vật `studio.html` (có nền tảng `js/studio-offsets.js` và MediaPipe cục bộ), chế độ đường đua cổ điển `duong-dua-co-dien.html`, và bộ điều khiển webcam Pose tùy chọn `js/tm-controller.js`.
- **Tài liệu tham khảo Canva:** Đã kiểm tra qua Canva MCP (`DAHb1ix047s`, bảng trắng `website_csg`) kết hợp 6 ảnh chụp giao diện tham khảo do người dùng cung cấp. Toàn bộ nhận diện mới được sáng tạo lại hoàn toàn theo chủ đề Tết Việt Nam Đinh Mùi 2027, không sao chép thiết kế tham khảo.

## 2. Những vấn đề đã phát hiện (Giai đoạn 0 & Đánh giá chéo)
1. **Website sự kiện thiếu chiều sâu và mất nội dung thật:** Bản làm việc trước khi nâng cấp bị lược mất 4 trạm hoạt động thật (Bếp Lửa & Tiệm Tạp Hóa, Sân Đình Dân Gian, Phố Ông Đồ & Thiệp 90s, Đấu Trường AI) và lịch trình dự kiến (`08:00–18:00`), thiếu toàn bộ thẻ SEO/Open Graph/Twitter/JSON-LD, `robots.txt` và `sitemap.xml`.
2. **Thiếu hệ thống phần thưởng chuẩn trong game:** `js/tet-journey.js` chưa có 5 Ấn Khai Xuân, chưa dùng 16 ký tự `HAPPY NEW YEAR 2027`, chưa có mốc mở khóa phụ kiện 20/40/60 sao và chưa có màn hình Bộ sưu tập.
3. **Luồng vào game đột ngột:** Mở `lua-nuoc-ai.html` lập tức `location.replace('studio.html')` thay vì mở Sảnh chính.
4. **Lỗi MIME trên `serve.cjs`:** Thiếu `.svg`, `.xml`, `.txt`, `.ico` khiến biểu trưng SVG bị trả về `application/octet-stream`.
5. **Các lỗi QA & Bảo mật phát hiện khi đánh giá chéo:**
   - Nguy cơ giảm sao khi chơi lại bản lưu cũ (`prev.stars` undefined nhưng `prev.gems` = 3).
   - `loadSave()` không ép kiểu an toàn cho `unlocked` và `volume`.
   - `restoreSession()` chưa kiểm tra đủ thuộc tính của `s.room`; `#headerStudioLink` không lưu phiên khi rời màn đang chơi.
   - `studio-integration.js` chưa chặn URL `https://` hoặc `svg+xml` trong `data.face`/`data.props` khi đọc từ `localStorage`.
   - `og:image` dạng SVG không tương thích Facebook/Zalo/X; JSON-LD `FAQPage` chưa khớp 1:1 với mục FAQ hiển thị; thanh điều hướng dính che tiêu đề mục khi cuộn.

## 3. Những thay đổi ở website (`index.html`, `css/event.css`, `js/event-home.js`)
- Tái thiết kế toàn diện 7 khu vực theo cấu trúc kể chuyện sự kiện Tết Việt Nam:
  1. **Hero Section:** Tiêu đề *Quẩy Tết Tuổi Thơ 2027 — Lửa Nước Đại Náo Năm Dê*, thẻ du xuân Đinh Mùi tích hợp linh vật Dê Vàng, 4 chỉ số nổi bật (`04 Trạm`, `05 Vùng`, `20 Màn`, `60★ · 5 Ấn`), micro-copy miễn phí không cần cài đặt, huy hiệu tiến trình người chơi đọc trực tiếp từ `localStorage`.
  2. **Giới thiệu sự kiện (`#gioi-thieu`):** Câu chuyện Lửa Bếp Bánh Chưng & Nước Suối Xuân cùng 3 trụ cột giá trị (Hoài niệm 90s–2000s, Đoàn viên hợp tác, Sáng tạo công nghệ).
  3. **Khám phá 4 trạm hoạt động (`#hoat-dong`):** Khôi phục đầy đủ 4 trạm đã xác nhận kèm minh họa SVG và liên kết trực tiếp tới Game & Xưởng nhân vật.
  4. **Khu vực Game Lửa Nước (`#game`):** Nền đêm đèn lồng đồng bộ với game, giới thiệu Bé Lửa (WASD) & Bé Nước (Mũi tên), bảng tiến trình trực tiếp (`X/60 ★`, 16 ký tự `HAPPY NEW YEAR 2027`, 5 Ấn Khai Xuân) và bản đồ 5 vùng có thể bấm vào chơi ngay.
  5. **Hình ảnh & Không khí Tết (`#khong-khi-tet`):** Bộ sưu tập trực quan sử dụng tài sản đồ họa thực của dự án (`journey-landscape.svg`, `goat_medallion.webp`, `apricot_blossom_branch.webp`, `tet_lantern_idle.webp`, `lotus_gate.webp`).
  6. **Thông tin sự kiện & Lịch trình dự kiến (`#thong-tin`):** Giữ đúng dữ liệu thật (`08:00`, `10:00`, `15:00`, `18:00`), ghi rõ các mục đang chờ Ban Tổ Chức cập nhật, bổ sung nút Chia sẻ sự kiện và FAQ.
  7. **Footer:** Logo nền tối, điều hướng đầy đủ, liên kết Game/Studio/Đường đua cổ điển/GitHub và nút lên đầu trang hoạt động ổn định (`id="top"` đặt trên `<body>`).
- Responsive hoàn chỉnh từ mobile nhỏ (`<600px`) đến desktop lớn (`1280px+`), menu di động hỗ trợ phím `Escape` và nhấn ra ngoài để đóng, tôn trọng `prefers-reduced-motion`.

## 4. Những thay đổi về nhận diện thương hiệu
- Bảng màu thống nhất: Đỏ Son Tết (`#B91C1C`), Vàng Kim Đinh Mùi (`#F5C542`), Cam Ấm (`#EA580C`), Xanh Ngọc Xuân (`#0F766E`), Kem Giấy Dó (`#FBF5E6`), Xanh Đêm Đèn Lồng (`#14192D`).
- Bộ tài sản thương hiệu mới:
  - `css/emblem.svg` (biểu trưng & favicon linh vật Dê Vàng 2027 + ấn triện đỏ + nét Lửa/Nước).
  - `assets/brand/logo-horizontal-light.svg` & `assets/brand/logo-horizontal-dark.svg`.
  - `assets/brand/og-cover.svg` & `assets/brand/og-cover.png` (1200×630 PNG cho mạng xã hội).

## 5. Những thay đổi trong game (`lua-nuoc-ai.html`, `css/puzzle.css`, `js/puzzle-game.js`, `js/tet-journey.js`)
- Bảo toàn 100% luật chơi cốt lõi: HTML5/CSS3/JS thuần, Canvas 2D, `localStorage`, 2 nhân vật, 5 vùng, 20 màn, 3 sao/màn = 60 sao.
- Nâng cấp `js/tet-journey.js` với đầy đủ: **5 Ấn Khai Xuân**, **16 ký tự `HAPPY NEW YEAR 2027`**, **3 mốc mở khóa phụ kiện tại 20 / 40 / 60 sao**, và các hàm tính toán chuẩn hóa chống cộng trùng.
- Xây dựng **Sảnh chính (Lobby)** đầy đủ tại `lua-nuoc-ai.html`, hộp thoại **Bộ sưu tập & Phần thưởng 2027**, nâng cấp HUD hiển thị tổng sao `/60 ★`, và cho phép quay về Sảnh chính từ mọi trạng thái (đang chơi, tạm dừng, thắng, thua, phá đảo).

## 6. Tính năng tùy chỉnh nhân vật đã hoàn thiện (`studio.html`, `js/studio-offsets.js`, `js/studio-integration.js`)
- Hỗ trợ chỉnh tọa độ X/Y độc lập 4 hướng (`↑ ↓ ← →` + nhập số X/Y + mức dịch chuyển Nhỏ 1 / Vừa 3 / Lớn 8 + hoàn tác 50 bước + đặt lại từng món / tất cả) cho đầy đủ 9 nhóm thành phần: Tóc, Mũ/vương miện/khăn đội đầu, Kính, Khuyên tai, Dây chuyền, Khăn choàng, Vòng tay, Đồ cầm tay trái, Đồ cầm tay phải.
- Bổ sung điều khiển mũi tên bàn phím trong bảng chỉnh vị trí, hiển thị tọa độ `(X, Y)` trực tiếp trên nhãn trạng thái, hiển thị tiến trình sao 20★/40★/60★ đồng bộ từ game, và liên kết quay về Trang sự kiện.
- Không can thiệp hitbox/vật lý gameplay (được xác minh tự động bằng `tests/studio-offsets-test.cjs`).

## 7. Những kỹ năng đã áp dụng
- `frontend-design`: Thiết kế hệ thống thị giác Tết Việt Nam có bản sắc, tránh mẫu AI chung chung.
- `seo-geo`: Tối ưu cấu trúc trả lời trực tiếp, thẻ meta, Open Graph PNG, JSON-LD khớp nội dung thật, `robots.txt` cho crawler tìm kiếm & AI, `sitemap.xml`.
- `verification-before-completion` & `systematic-debugging`: Xác minh toàn bộ bằng 11 bộ kiểm thử Node + kiểm tra HTTP thực tế + đánh giá chéo độc lập.
- *Ghi chú trung thực:* Các nhóm kỹ năng tùy biến mang tên `marketing-social`, `seo-geo-suite`, `docs-video-research`, `design-ui-ux-3d`, `ai-agent-context`, `dev-web-architecture`, `core-default` không tồn tại dưới dạng tên file skill rời trong môi trường mà được ánh xạ trực tiếp qua các skill cài sẵn tương ứng (`frontend-design`, `seo-geo`, `verification-before-completion`, `systematic-debugging`, subagent `research`, Canva MCP).

## 8. Những module và file đã chỉnh sửa / tạo mới
- **Tạo mới:** `assets/brand/logo-horizontal-light.svg`, `assets/brand/logo-horizontal-dark.svg`, `assets/brand/og-cover.svg`, `assets/brand/og-cover.png`, `robots.txt`, `sitemap.xml`, `tests/event-and-rewards-test.cjs`, `PROJECT_FINAL_REPORT.md`, `PROJECT_HANDOFF.md`.
- **Chỉnh sửa:** `index.html`, `css/event.css`, `css/emblem.svg`, `js/event-home.js`, `js/tet-journey.js`, `lua-nuoc-ai.html`, `css/puzzle.css`, `js/puzzle-game.js`, `studio.html`, `js/studio-integration.js`, `css/studio-theme.css`, `duong-dua-co-dien.html`, `serve.cjs`.

## 9. Kết quả kiểm thử
- **11/11 bộ kiểm thử tự động (`tests/*.cjs`) ĐẠT (0 lỗi):**
  - `event-and-rewards-test.cjs`, `face-scene-test.cjs`, `game-test.cjs`, `puzzle-audio-test.cjs`, `puzzle-game-test.cjs`, `puzzle-layout-test.cjs`, `studio-flow-test.cjs`, `studio-hair-test.cjs`, `studio-offsets-test.cjs`, `studio-turntable-test.cjs`, `studio-wardrobe-test.cjs`.
- **Kiểm tra máy chủ cục bộ `serve.cjs`:** 10/10 tuyến đường quan trọng trả về `200 OK` đúng MIME type (`text/html`, `image/svg+xml`, `image/webp`, `text/plain`, `application/xml`).

## 10. Các lỗi đã sửa
- Sửa lỗi MIME type thiếu `.svg`/`.xml`/`.txt` trong `serve.cjs`.
- Sửa lỗi giảm sao bản lưu cũ khi chơi lại trong `js/puzzle-game.js`.
- Sửa lỗi schema `localStorage` không hợp lệ và siết kiểm tra data-URL ảnh (`png/jpeg/webp`) chống taint canvas.
- Sửa lỗi mất phiên khi bấm liên kết Xưởng trên thanh tiêu đề và lỗi kẹt màn hình thắng/thua không về được Sảnh chính.
- Sửa lỗi `og:image` dạng SVG, lệch JSON-LD FAQ, che tiêu đề bởi sticky header, tương phản focus-visible nền tối và tương phản thanh công cụ Studio.

## 11. Những hạn chế còn tồn tại
- Các mốc 20★ / 40★ / 60★ hiện đã hiển thị và đồng bộ trạng thái mở khóa giữa Game và Xưởng nhân vật, nhưng chưa khóa cứng (gate) các nút phụ kiện hiện có trong Xưởng để tránh ảnh hưởng trải nghiệm thử đồ tự do của người chơi mới.
- Thời gian, địa điểm chính thức và danh sách Ban Tổ Chức / khách mời đang ở trạng thái chờ cập nhật từ Ban Tổ Chức (không tự bịa).
- Chế độ Webcam Pose yêu cầu người dùng cung cấp URL mô hình Teachable Machine Pose và chạy trên HTTPS hoặc `localhost`.

## 12. Đánh giá chất lượng (Thang 100 điểm — dựa trên kiểm tra thực tế)
| Tiêu chí | Điểm | Ghi chú kiểm chứng |
|---|---:|---|
| Nhận diện thương hiệu | 9/10 | Logo, favicon, bảng màu Tết Việt, OG PNG đồng nhất |
| Giao diện website | 14/15 | 7 khu vực đầy đủ, responsive, mỹ thuật Tết rõ bản sắc |
| UI/UX | 14/15 | Menu di động A11y, focus contrast đạt chuẩn, đồng bộ tiến trình |
| Nội dung và marketing | 9/10 | Trung thực dữ liệu thật, CTA rõ, nút chia sẻ sự kiện |
| SEO và GEO | 9/10 | Meta, OG PNG, JSON-LD khớp 1:1, robots.txt, sitemap.xml |
| Chất lượng game | 14/15 | 5 vùng, 20 màn, 60 sao, 5 Ấn, 16 ký tự, Bộ sưu tập, tùy chỉnh 4 hướng |
| Tính ổn định và bảo toàn dữ liệu | 9/10 | Sanitize save/session, data-URL guard, 11/11 test pass |
| Responsive và hiệu năng | 9/10 | Không dùng thư viện nặng cho trang chủ, ảnh WebP/SVG nhẹ |
| Chất lượng mã nguồn | 5/5 | Tách module rõ, không có bí mật lộ lọt |
| **Tổng cộng** | **92/100** | Đạt đầy đủ tiêu chí phát hành, không có lỗi nghiêm trọng |

## 13. Thông tin commit & đề xuất phát triển tiếp theo
- **GitHub:** Đã commit trên nhánh `main` và đẩy lên `origin/main` (chi tiết hash được xác nhận ngay trong phản hồi phát hành).
- **Đề xuất tiếp theo:**
  1. Cập nhật ngày, địa điểm và danh sách khách mời chính thức khi Ban Tổ Chức công bố.
  2. Bổ sung gói phụ kiện thưởng độc quyền gắn chặt với trạng thái mở khóa 20★ / 40★ / 60★ trong Xưởng nhân vật.
  3. Kiểm thử cảm ứng đa điểm trực tiếp trên thiết bị di động iOS/Android thật.
