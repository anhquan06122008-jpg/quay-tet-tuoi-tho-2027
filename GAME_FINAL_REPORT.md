# GAME FINAL REPORT — MARIO ĐẠI NÁO NĂM DÊ
**Sự kiện:** Quẩy Tết Tuổi Thơ 2027 (Đinh Mùi)  
**Repository:** `https://github.com/anhquan06122008-jpg/quay-tet-tuoi-tho-2027`

---

## 1. Tổng quan sản phẩm đã hoàn thành
Trò chơi **Mario Đại Náo Năm Dê** đã được xây dựng hoàn chỉnh theo thể loại **2D Side-Scrolling Platformer** mang bản sắc Tết Việt Nam, thay thế cơ chế 2 nhân vật Lửa–Nước cũ để tương thích tuyệt đối với **Google Teachable Machine Webcam AI** cho 1 người chơi, đồng thời kế thừa trọn vẹn Xưởng tạo hình nhân vật (`studio.html`), hệ thống 5 vùng đất xuân, âm thanh Web Audio và trang sự kiện (`index.html`).

## 2. Kiến trúc game
Mã nguồn được tách module rõ ràng, không dùng backend:
- `js/mario-levels.js` — Định nghĩa 5 màn cuộn ngang (`2880px–3840px`), bảng màu từng vùng đất, hố sâu, nền tảng, khối gạch, hộp Lì Xì `?`, Trống Hội, thang nâng, gai pháo, quái tuần tra, 3 sao/màn, cột mốc checkpoint và Cột Cờ Khai Xuân.
- `js/mario-game.js` — Game Engine chính: vòng lặp `requestAnimationFrame` bước vật lý cố định `1/60s`, trọng lực, coyote time, jump buffer, va chạm tách trục X/Y, camera cuộn ngang + Parallax Scrolling đa lớp, hệ thống 3 vật phẩm hỗ trợ, quái tuần tra, 8 thành tích, quản lý lưu trữ (`localStorage` v2 & `sessionStorage`) và đồng bộ sprite từ Xưởng nhân vật.
- `js/tet-journey.js` — Nguồn dữ liệu tiến trình duy nhất cho 5 vùng, 15 sao, 5 Ấn Khai Xuân, 5 mảnh lời chúc (`XUÂN ĐINH MÙI 2027 AN KHANG`) và 3 mốc phụ kiện (`5★ / 10★ / 15★`).
- `js/tm-controller.js` — Bộ điều khiển Google Teachable Machine hỗ trợ Pose Project (vẽ khung xương 17 điểm khớp) và Image Project, nạp từ Cloud URL / `./my_model/` / 3 tệp tải về, chống nhấp nháy dự đoán 2 khung hình.
- `js/puzzle-audio.js` — Tổng hợp nhạc nền ngũ cung Tết và 13 hiệu ứng âm thanh bằng Web Audio API (`jump`, `gem`, `brick`, `powerup`, `stomp`, `spring`, `flag`, `win`, `death`, `switch`, `gate`, `level`, `interact`).
- `studio.html` + `js/studio-*.js` + `js/tet-face.js` — Xưởng tạo hình nhân vật độc lập với MediaPipe Face Landmarker cục bộ và tinh chỉnh tọa độ X/Y 4 hướng cho 9 nhóm phụ kiện (Undo 50 bước).

## 3. Danh sách tính năng đã triển khai
- **Đã hoàn thành và kiểm thử tự động:**
  - 5 màn đi cảnh 2D cuộn ngang riêng biệt: *Khai Xuân Nhập Môn*, *Hang Đèn Lồng*, *Rừng Mai Đầu Xuân*, *Đỉnh Dê Vàng*, *Đại Náo Cổng Trời Năm Dê*.
  - Camera cuộn ngang mượt + Parallax Scrolling theo từng bối cảnh Tết Việt Nam.
  - Khối gạch thường (rung & vỡ khi có giáp/sao) và Hộp Lì Xì `?`.
  - 3 vật phẩm hỗ trợ: **Bánh Chưng Tăng Lực** (giáp 1 lần chạm), **Pháo Hoa Tăng Tốc** (8s), **Sao May Mắn** (miễn nhiễm 8s).
  - 3 loại quái tuần tra Tết (*Tiểu Niên Thú*, *Lân Nghịch Ngợm*, *Tiểu Yêu Canh Cổng*) với cơ chế nhảy đạp đầu (+150 điểm) và va chạm ngang.
  - Bệ bật nhảy **Trống Hội**, thang nâng chuyển động, **Gai Pháo**, đèn lồng **Cột Mốc (Checkpoint)** và **Cột Cờ Khai Xuân** kèm pháo hoa chiến thắng.
  - Hệ thống 15 sao (không cộng trùng khi chơi lại), 5 Ấn Khai Xuân, 5 mảnh lời chúc, 3 mốc phụ kiện (`5★/10★/15★`) và 8 Thành tích.
  - Google Teachable Machine AI 6 lớp (`Nen_Trong`, `Trai`, `Phai`, `Nhay_Thang`, `Nhay_Trai`, `Nhay_Phai`) cài sẵn cả Cloud (`efUmmm5Rj`) và cục bộ (`./my_model/`).
  - Bảng AI đặt bên phải tách biệt hoàn toàn với khung Sảnh chờ/Tạm dừng bên trong màn hình game; khung webcam đặt trên cùng.
  - Xưởng nhân vật 9 nhóm phụ kiện 4 hướng, Undo 50 bước, ghép mặt cục bộ MediaPipe, xuất 4 khung hoạt ảnh (`idle`, `run`, `jump`, `win`) đồng bộ vào game không đổi hitbox.

## 4. Danh sách file đã tạo và chỉnh sửa
- **Tạo mới:** `js/mario-levels.js`, `js/mario-game.js`, `tests/mario-game-test.cjs`, `my_model/{model.json,metadata.json,weights.bin}`, `GAME_FINAL_REPORT.md`.
- **Chỉnh sửa:** `lua-nuoc-ai.html`, `css/puzzle.css`, `js/puzzle-audio.js`, `js/tm-controller.js`, `index.html`.
- **Giữ nguyên ổn định:** `studio.html`, `js/studio-*.js`, `js/tet-face.js`, `js/tet-journey.js`, `duong-dua-co-dien.html`, `serve.cjs`, `robots.txt`, `sitemap.xml`.

## 5. Cách hoạt động của hệ thống Webcam AI
- Mặc định nạp mô hình Pose 6 lớp (2.347 mẫu webcam thật) từ `https://teachablemachine.withgoogle.com/models/38L33CO04/` (có thể gõ `./my_model/` để chạy bản cục bộ hoặc tải lên 3 tệp từ máy tính).
- Tự động đọc `metadata.json` phân biệt Pose Project / Image Project.
- Vẽ khung hình webcam + 17 điểm khớp và khung xương (`tmPose.drawKeypoints`, `tmPose.drawSkeleton(pose.keypoints, ...)`), lọc nhiễu 2 khung liên tiếp, ngưỡng tin cậy chỉnh được từ 50%–95% (mặc định 75%).
- Chống kích hoạt nhảy lặp (`poseJumpLatched`) và cho phép chọn nguồn điều khiển ưu tiên trong Cài đặt (`Tự động`, `Chỉ Bàn phím`, `Ưu tiên Webcam`).

## 6. Cách đồng bộ Xưởng nhân vật
- Xưởng lưu cấu hình và 4 khung hình PNG (`idle`, `run`, `jump`, `win`) vào `localStorage` (`tet-puzzle-fire` / `tet-puzzle-water`, ưu tiên hệ lưu gần nhất tại `tet-puzzle-active-element`).
- Game đọc ảnh đã dựng sẵn (chỉ chấp nhận `data:image/(png|jpeg|webp);base64,`) và vẽ đè lên khung nhân vật chuẩn `30×48` nên phụ kiện không bao giờ ảnh hưởng hitbox hay vật lý.

## 7. Cách lưu và khôi phục dữ liệu
- `localStorage['tet-puzzle-save-v1']` (schema v2): lưu màn đã mở, kỷ lục sao từng màn, thời gian tốt nhất, kỷ lục điểm, phím tùy chỉnh, âm lượng, chế độ ưu tiên điều khiển. Có kiểm tra kiểu dữ liệu và khôi phục an toàn nếu dữ liệu lỗi.
- `sessionStorage['tet-mario-session-v1']`: lưu vị trí nhân vật, checkpoint, sao, điểm, camera và thời gian khi chuyển **Game → Xưởng nhân vật → Lưu và về sảnh → Tiếp tục**.

## 8. Kết quả kiểm thử từng màn & tự động
- **12/12 bộ kiểm thử Node (`tests/*.cjs`) ĐẠT 100% (0 lỗi):**
  - `mario-game-test.cjs`: xác minh đủ 5 màn cuộn ngang riêng biệt, camera scroll, húc hộp `?`, sinh vật phẩm Bánh Chưng, đạp quái, giáp chắn đòn, 6 lớp AI (`wd`), kéo cờ thắng màn, không cộng trùng sao khi chơi lại, tạm dừng đứng đồng hồ.
  - Các bộ hồi quy cũ (`puzzle-audio-test.cjs`, `studio-offsets-test.cjs`, `studio-flow-test.cjs`, `studio-hair-test.cjs`, `studio-wardrobe-test.cjs`, `studio-turntable-test.cjs`, `face-scene-test.cjs`, `event-and-rewards-test.cjs`, `game-test.cjs`, `puzzle-game-test.cjs`, `puzzle-layout-test.cjs`) đều ĐẠT.
- **Kiểm thử Chrome thực tế cho Teachable Machine:** Xác nhận mô hình Cloud & `./my_model/` tải thành công 6 lớp, chạy trọn vòng `estimatePose` → `predict` → `drawKeypoints` → `drawSkeleton` không lỗi.

## 9. Kết quả kiểm thử trên các thiết bị
- **Đã kiểm thử thực tế:** Máy tính Windows (Node.js + Chrome headless + kiểm tra giao diện trực tiếp cùng người dùng).
- **Đã triển khai nhưng chưa kiểm thử trên máy thật:** Điện thoại Android và iOS (đã có bố cục responsive 1 cột dưới `1080px` và bộ nút cảm ứng `pointerdown`/`setPointerCapture`, cần kiểm thử chạm thực tế trên thiết bị di động thật).

## 10. Lỗi đã phát hiện và cách khắc phục
1. **Teachable Machine từ chối ảnh `.webp`:** Đã chuyển toàn bộ 24 ảnh mẫu sang `.jpg`, huấn luyện và xuất thành công mô hình 6 lớp.
2. **Lỗi `Cannot read properties of undefined (reading '11')`:** Do truyền `pose.skeleton` thay vì `pose.keypoints` vào `tmPose.drawSkeleton` — đã sửa và xác minh trên Chrome.
3. **Lỗi `Cannot read properties of null` ở khung webcam đầu:** Đã thêm kiểm tra `webcam.webcam.readyState >= 2` và `res.posenetOutput` trước khi gọi `model.predict`.
4. **Sảnh chờ che bảng Webcam AI:** Đã đổi `.puzzle-overlay` sang `position: absolute` gọn trong `.puzzle-board` và đưa khung webcam lên trên cùng bảng AI.

## 11. Những tính năng chưa hoàn thành / Giới hạn
- Kiểm thử thực tế trên thiết bị iOS/Android thật và kiểm thử chơi tay toàn bộ từ đầu đến cuối cả 5 màn bằng webcam trong phòng có ánh sáng khác nhau (cần người chơi thực hiện trực tiếp trước camera).

## 12. Hướng dẫn chạy dự án cục bộ
1. Cài Node.js, mở terminal tại thư mục dự án.
2. Chạy `node serve.cjs`.
3. Mở `http://localhost:8765` (Trang sự kiện) hoặc `http://localhost:8765/lua-nuoc-ai.html` (Game Mario Đại Náo Năm Dê).
4. Bấm **Bật Webcam AI** và cấp quyền camera để điều khiển bằng tư thế, hoặc chơi ngay bằng bàn phím (`A/D/W/S` hoặc phím mũi tên + `Space`).

## 13. Hướng dẫn triển khai GitHub Pages
1. Vào **Settings → Pages** của repository `anhquan06122008-jpg/quay-tet-tuoi-tho-2027`.
2. Chọn **Branch: `main`**, thư mục **`/ (root)`** → bấm **Save**.
3. Truy cập `https://anhquan06122008-jpg.github.io/quay-tet-tuoi-tho-2027/` (HTTPS tự động hỗ trợ webcam Teachable Machine).
