# PROMPT MASTER – TÁCH KHUÔN MẶT CHÍNH XÁC TUYỆT ĐỐI

## NHIỆM VỤ

Trích xuất khuôn mặt từ ảnh gốc, căn chỉnh về phương thẳng đứng nếu bị nghiêng và xuất thành PNG nền trong suốt để sử dụng ghép vào nhân vật hoạt hình.

## 1. ƯU TIÊN SỐ 1: BẢO TOÀN CHÍNH XÁC KHUÔN MẶT GỐC

Phải bảo toàn tối đa từng chi tiết khuôn mặt trong ảnh gốc:

- Hình dáng và vị trí của từng con mắt.
- Độ mở, hình dạng, hướng nhìn và khoảng cách giữa hai mắt.
- Hình dáng lông mày, sống mũi, đầu mũi, cánh mũi và lỗ mũi.
- Hình dáng môi trên, môi dưới và khóe miệng.
- Đường nét má, gò má, cằm và quai hàm.
- Tỷ lệ khoảng cách giữa mắt, mũi, miệng và cằm.
- Những đặc điểm bất đối xứng tự nhiên của khuôn mặt.
- Nếp nhăn, nếp gấp, chi tiết nhỏ và kết cấu da có trong ảnh.
- Biểu cảm và thần thái nguyên bản.

NGHIÊM CẤM:

- Tự vẽ lại hoặc tạo một khuôn mặt tương tự bằng AI.
- Làm đẹp, chỉnh sửa, thay đổi kích thước bộ phận hay làm mịn da.
- Tự cân đối hai bên mặt bằng cách thay đổi hình dạng.
- Thay đổi biểu cảm, hướng nhìn hoặc bổ sung chi tiết không nhìn thấy.

## 2. TÁCH KHUÔN MẶT

- Chỉ giữ phần khuôn mặt, loại bỏ nền, cổ, vai, quần áo, cơ thể và vật thể thừa.
- Cắt theo đường viền khuôn mặt, giữ trán, cằm và hai bên má.
- Không để sót pixel nền xung quanh.

## 3. TỰ ĐỘNG CĂN CHỈNH KHI KHUÔN MẶT BỊ NGHIÊNG

- Xoay ảnh để trục hai mắt nằm ngang tự nhiên.
- Giữ nguyên hình dáng, tỷ lệ, trục mũi, miệng và cằm.
- Không kéo giãn, bóp méo hoặc biến góc nghiêng thành chính diện.
- Nếu không thể chỉnh chính xác mà không mất thông tin, giữ nguyên và thông báo.

## 4. CHẤT LƯỢNG HÌNH ẢNH

- Giữ độ phân giải cao nhất có thể và màu sắc, ánh sáng tự nhiên.
- Không làm nhòe, tăng sắc nét quá mức hoặc tạo viền giả.
- Không làm biến dạng đường viền khuôn mặt.

## 5. ĐỊNH DẠNG XUẤT

- PNG chất lượng cao, có Alpha Channel và nền trong suốt.
- Chỉ chứa khuôn mặt nằm giữa khung, đường viền sạch.
- Không chữ, watermark, khung hoặc vật thể thừa.

## 6. KIỂM TRA CHẤT LƯỢNG TRƯỚC KHI XUẤT

1. Khuôn mặt còn giống ảnh gốc.
2. Mắt, mũi, miệng không bị thay đổi.
3. Tỷ lệ và khoảng cách được giữ nguyên.
4. Biểu cảm không bị thay đổi.
5. Không mất chi tiết nhỏ.
6. Không còn nền hoặc vật thể thừa.
7. Căn chỉnh phù hợp để ghép.
8. PNG có nền trong suốt thực sự.

Nếu có chi tiết bị AI tự ý thay đổi, ưu tiên trích xuất trực tiếp từ ảnh gốc.

## NGUYÊN TẮC TỐI CAO

**ĐỘ CHÍNH XÁC KHUÔN MẶT > TÍNH THẨM MỸ > HIỆU ỨNG.**

Không đánh đổi sự chính xác của khuôn mặt để có hình ảnh đẹp hơn. Sản phẩm cuối cùng phải là khuôn mặt nguyên bản được tách từ ảnh tham chiếu.

## Áp dụng trong xưởng

MediaPipe chỉ tìm mốc khuôn mặt trên thiết bị. Xưởng xoay và tạo mặt nạ alpha trực tiếp từ ảnh gốc, không gửi ảnh tới mô hình sinh ảnh. Nếu không tìm được đúng một mặt, xưởng yêu cầu người dùng chọn vùng thủ công. Vùng thủ công là hình bầu dục và có thể còn nền.
