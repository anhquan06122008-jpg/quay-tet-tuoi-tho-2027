# Lửa Nước Đại Náo Năm Dê

Trò chơi giải đố 1 người chọn hệ Lửa hoặc Nước trong sự kiện **Quẩy Tết Tuổi Thơ 2027**. Trang sự kiện giới thiệu 4 trạm trải nghiệm. Game Canvas có **5 ván** tương ứng 5 vùng hành trình (15 sao, 5 Ấn Khai Xuân), chọn Bé Lửa ở Xưởng vào game chỉ có Bé Lửa, chọn Bé Nước vào game chỉ có Bé Nước, điều khiển bằng **Google Teachable Machine** (Pose hoặc Image) hoặc bàn phím/cảm ứng.

## Chạy

Cài Node.js, mở thư mục dự án và chạy `node serve.cjs`. Mở http://localhost:8765. Vào game tại http://localhost:8765/lua-nuoc-ai.html. Webcam cần localhost hoặc HTTPS và quyền camera.

## Chơi

- Chọn **Bé Lửa** hoặc **Bé Nước** trong Xưởng nhân vật (`studio.html`): chọn hệ nào vào game sẽ chỉ có nhân vật hệ đó.
- Điều khiển bằng **Google Teachable Machine** ngay ở bảng AI bên phải màn hình game: hỗ trợ cả **Pose Project** (vẽ khung xương trực tiếp) và **Image Project** (tự nhận diện), chấp nhận URL Cloud (`https://teachablemachine.withgoogle.com/models/ID/`), thư mục cục bộ `./my_model/`, hoặc chọn trực tiếp 3 tệp `model.json`, `metadata.json`, `weights.bin`.
- 4 lớp huấn luyện chuẩn: `Nen_Trong` (đứng yên), `Trai` (đi trái), `Phai` (đi phải), `Nhay` (nhảy; hỗ trợ nhảy chéo theo quán tính 0,4 giây).
- Điều khiển bàn phím: `A/D` hoặc `←/→` đi, `W/↑/Space` nhảy, `S/↓` cúi/rơi nhanh, `Esc` mở sảnh chờ.
- Bé Lửa đi an toàn trên hồ Lửa (tránh hồ Nước & bùn), Bé Nước đi an toàn trên hồ Nước (tránh hồ Lửa & bùn). Kích hoạt công tắc mở cổng và vào cửa đích để qua ván.
- Bản đường đua cũ ở `duong-dua-co-dien.html` vẫn có thể mở riêng.

## Xưởng nhân vật và AI Face Magic

Mở Xưởng nhân vật từ game, chọn hệ, dáng, trang phục, phụ kiện và đạo cụ. Tải JPG, PNG hoặc WebP tối đa 8 MB để dùng ảnh mặt. Trình duyệt hỗ trợ FaceDetector sẽ thử căn vùng mặt trên máy. Khi không có hoặc không phát hiện được, ảnh được cắt ở giữa và có thể chỉnh phóng to, vị trí bằng thanh trượt. Chọn **Lưu nhân vật** hoặc **Lưu & bắt đầu chơi**. Lưu riêng cho Lửa và Nước. Có thể tải lại hoặc xóa bản lưu ngay trong xưởng.

Xưởng dùng MediaPipe Face Landmarker 0.10.32 và mô hình tải kèm trong `vendor/mediapipe/`. Khi tải ảnh, mô hình căn theo hai mắt, cắt theo đường viền mặt và xuất PNG nền trong suốt để ghép lên nhân vật. Ảnh chỉ được xử lý tại thiết bị. Nếu không phát hiện đúng một mặt hoặc mô hình không tải được, xưởng mở công cụ chỉnh vùng cắt thủ công. Có thể xem ảnh gốc và PNG đã cắt. Ảnh và sprite được lưu trong localStorage khi bấm lưu. Không cần API key. Chưa có dịch vụ tạo ảnh minh họa bằng AI. Xưởng dùng Tailwind và Google Fonts qua CDN để hiển thị đầy đủ.

## Giao diện Playground

Thư mục `playground/` chứa bản xuất mã và tài nguyên của [bản nháp Playground](https://playground.google/create/3042480492721546349). Bộ dựng `js/playground-scene.js` sử dụng ảnh nền hang, gạch, đèn lồng, hoa mai, linh vật, sprite nhân vật, cửa và kim cương từ bản xuất. Bộ dựng được nối vào game 20 màn hiện tại. Nhân vật đã lưu trong xưởng được ưu tiên khi chơi. Mã TypeScript gốc được giữ để tham khảo, không cần chạy môi trường Playground.

## Webcam Pose tùy chọn

Trong phần điều khiển webcam của game, dán URL mô hình Teachable Machine Pose đã xuất dạng `https://teachablemachine.withgoogle.com/models/ID/`, sau đó bật webcam và cấp quyền. Các lớp dự kiến là `Nen_Trong`, `Trai`, `Phai`, `Nhay`, `Doi_Nguoi`. Lệnh được dùng khi độ tin cậy đạt 75%. Chưa có mô hình huấn luyện kèm theo. Tắt webcam khi không dùng.

## Kiểm thử

```sh
node tests/game-test.cjs
node tests/puzzle-game-test.cjs
node tests/puzzle-audio-test.cjs
node tests/puzzle-layout-test.cjs
node tests/face-scene-test.cjs
```

Các kiểm thử Node mô phỏng logic và âm thanh. Hướng dẫn bàn giao cùng các giới hạn nằm trong `docs/bao-cao-nang-cap.md`. GitHub Pages có thể phục vụ các trang tĩnh qua HTTPS.
