# Bàn giao Lửa Nước Đại Náo Năm Dê

## Kiến trúc

Trước đây, trang game dùng đường đua hai màn trong `js/game-engine.js` và `js/levels.js`. Xưởng gửi hình qua iframe. Bản nâng cấp giữ đường đua tại `duong-dua-co-dien.html` và bổ sung game Canvas giải đố tại `lua-nuoc-ai.html`.

- `js/puzzle-levels.js` mô tả 20 bố cục thuộc 5 thế giới.
- `js/tet-physics.js` xử lý chuyển động theo bước cố định và va chạm.
- `js/puzzle-game.js` quản lý điều khiển, công tắc, cổng, kim cương, tiến trình và hiển thị.
- `js/puzzle-audio.js` tạo nhạc và hiệu ứng bằng Web Audio.
- `studio.html` giữ công cụ vẽ nhân vật gốc. `js/studio-integration.js` lưu cấu hình và sprite riêng cho hai hệ.
- `js/tet-face.js` xử lý ảnh tại máy. `js/tm-controller.js` hỗ trợ mô hình Pose tùy chọn.

## Phân công

Gemini hỗ trợ ý tưởng và tên màn. ChatGPT hỗ trợ mô-đun vật lý. Claude hỗ trợ quy trình cắt ảnh cục bộ. Playground tạo bản nháp trực quan riêng và gợi ý chủ đề đồ họa. Antigravity triển khai âm thanh, phần vòng chơi và kiểm thử tự động. Người tích hợp rà soát giao diện, nối xưởng với game và kiểm tra các mô-đun trong workspace.

## Kết quả và giới hạn

Game có chế độ một người và hai người, nút cảm ứng, phím tùy chỉnh, thang máy, cần gạt, nút đạp, cổng và cửa theo hệ. Tiến trình, thời gian và số kim cương lưu tại trình duyệt. Nút đạp ghi nhận khi được kích hoạt và giữ trạng thái đến khi qua màn.

Kiểm thử Node đã chạy các tệp `tests/game-test.cjs`, `tests/puzzle-game-test.cjs`, `tests/puzzle-audio-test.cjs` và `tests/puzzle-layout-test.cjs`. Các bài kiểm thử kiểm tra mô phỏng, cấu trúc 20 bố cục, va chạm, nhảy, công tắc, cổng, lưu và âm thanh. Chưa xác nhận bằng cách chơi thủ công trọn cả 20 màn hoặc kiểm tra trên điện thoại. Môi trường điều khiển Edge không kết nối được máy chủ localhost.

Chưa có hành lang bí mật hay cơ chế cầu nâng điều khiển riêng. Các màn dùng bệ di động và cổng chung. FaceDetector phụ thuộc trình duyệt. Khi thiếu tính năng, xưởng cắt giữa ảnh và cho phép điều chỉnh bằng thanh trượt. Chưa tích hợp dịch vụ AI tạo tranh, tách nền hay mô hình nhận diện mốc mặt. Không cần API key để chơi. Chế độ Pose cần URL mô hình do người dùng cung cấp và quyền camera.

## Chạy và tạo nhân vật

Chạy `node serve.cjs` rồi mở http://localhost:8765. Vào game, chọn Xưởng nhân vật, chọn hệ, tải ảnh nếu muốn và chỉnh trực tiếp. Bấm lưu cho từng hệ. Ảnh và sprite chỉ được lưu khi bấm lưu, trong bộ nhớ của trình duyệt. Có thể xóa bản lưu trong xưởng. Tránh tải ảnh người khác khi chưa được đồng ý.

Hướng phát triển gồm kiểm thử chơi từng màn, bổ sung hành lang bí mật và cầu điều khiển, kiểm thử cảm ứng trên thiết bị thật và nghiên cứu dịch vụ tạo minh họa khi có hạ tầng phù hợp.
