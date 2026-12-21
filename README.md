# Quẩy Tết Tuổi Thơ 2027

Sự kiện giải trí ngoài trời lấy cảm hứng từ Tết Việt và trò chơi tuổi thơ. Trang sự kiện kết nối với game Canvas Lửa Nước Đại Náo và xưởng tạo hình nhân vật.

## Chạy tại máy

Cài Node.js nếu máy chưa có. Trong thư mục dự án chạy `node serve.cjs`, sau đó mở `http://localhost:8765`. Webcam cần localhost hoặc HTTPS. Trang xưởng gốc dùng Tailwind CDN và Google Fonts, vì vậy cần kết nối Internet để hiển thị đầy đủ.

## Chơi thử

1. Mở trang sự kiện rồi chọn Chơi Lửa Nước.
2. Mở Xưởng nhân vật. Chọn trang phục, mặt và đạo cụ. Bấm Dùng hình Bé Lửa hoặc Dùng hình Bé Nước để chuyển hình đang tạo vào game.
3. Bắt đầu chơi. A/D hoặc ←/→ để đi, W/↑/Space để nhảy, Tab để đổi bạn. Có nút cảm ứng bên dưới sân chơi.
4. Cả hai nhân vật phải tới cổng trong 90 giây mỗi màn. Thu thập lì xì để ghi điểm. Hồ cùng hệ đi qua được. Hồ sai hệ, bùn và vực gây thua.

## Huấn luyện và kết nối AI

1. Mở https://teachablemachine.withgoogle.com/train/pose và tạo Pose Project.
2. Đặt năm lớp `Nen_Trong`, `Trai`, `Phai`, `Nhay`, `Doi_Nguoi`. Thu khoảng 150–200 mẫu mỗi lớp từ webcam với sự đồng ý của người tham gia. Giữ cả vai và tay trong khung, thay đổi nhẹ vị trí và ánh sáng.
3. Thả tay cho lớp nền, giơ tay trái/phải ngang cho hai hướng, giơ cả hai tay cho nhảy, bắt chéo tay trước ngực cho đổi bạn. Kiểm tra nhãn trong Preview, đặc biệt chiều trái/phải khi ảnh gương.
4. Train Model, thử với tư thế và người chưa dùng để thu mẫu. Xuất TensorFlow.js và chọn Upload my model nếu người tham gia đồng ý chia sẻ mô hình. Sao chép URL dạng `https://teachablemachine.withgoogle.com/models/ID/`.
5. Dán URL vào trang game và chọn Bật webcam. Cho phép camera khi trình duyệt hỏi. Mô hình chỉ gửi lệnh khi độ tin cậy đạt 75%. Đổi bạn có thời gian hồi 1,5 giây.
6. Ghi kết quả kiểm thử thực tế, gồm số lần đúng trên tổng số lần thử cho từng lớp. Tắt webcam khi xong.

Chưa có mô hình đã huấn luyện hoặc URL xuất trong bộ đầu vào. Game nhận URL do người dùng cung cấp. Chế độ bàn phím hoạt động độc lập để kiểm thử.

## Cấu trúc

- `index.html` là trang sự kiện.
- `lua-nuoc-ai.html` là sân chơi và bảng webcam.
- `studio.html` là bản tích hợp xưởng tạo hình từ HTML gốc.
- `css/site.css` chứa màu sắc và bố cục.
- `js/levels.js`, `js/game-engine.js`, `js/tm-controller.js` chứa màn chơi, vật lý và kết nối Pose.
- `docs/` chứa báo cáo, thiết kế, kế hoạch và slide.

## Triển khai

Đưa các tệp lên repository GitHub của bạn. Trong Settings → Pages, chọn nhánh và thư mục gốc. Mở URL HTTPS do GitHub Pages cung cấp, kiểm tra liên kết hai chiều, tải CDN và quyền webcam. Đường dẫn trong dự án đều tương đối để hỗ trợ Pages ở thư mục con. Gửi đường dẫn sau khi đã kiểm tra và xác nhận quyền chia sẻ nội dung.

## Giới hạn kiểm thử

Đã kiểm tra cú pháp JavaScript và mô phỏng đường đi qua cả hai màn bằng `node tests/game-test.cjs`. Cần kiểm thử trực tiếp bố cục trên điện thoại và webcam với mô hình đã huấn luyện trước khi nộp. Thời gian, địa điểm và khách mời của sự kiện vẫn là dự kiến.

Xưởng có ảnh mẫu nhúng từ HTML được cung cấp. Trước khi đưa lên kho công khai, hãy kiểm tra quyền sử dụng ảnh và thay ảnh mẫu nếu cần. Không đưa ảnh mặt của người chơi lên kho khi chưa có sự đồng ý.

Tài liệu API Pose tham khảo nằm tại https://github.com/googlecreativelab/teachablemachine-community/tree/master/libraries/pose .
