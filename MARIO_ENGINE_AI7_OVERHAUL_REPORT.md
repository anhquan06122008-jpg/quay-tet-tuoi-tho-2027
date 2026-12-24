# BÁO CÁO ĐẠI TU TOÀN DIỆN GAME MARIO & AI WEBCAM 7 LỚP
## MARIO ĐẠI NÁO NĂM DÊ — QUẨY TẾT TUỔI THƠ 2027

---

### 1. Các nguyên nhân gây lag, khựng & điều khiển sai đã phát hiện (Giai đoạn 1)
1. **AI Inference chạy 60 lần/giây ngay trên `requestAnimationFrame` (`js/tm-controller.js`):** Khi bật Webcam AI, TF.js PoseNet chiếm dụng luồng chính mỗi frame làm tụt FPS nghiêm trọng.
2. **Ghi DOM HUD 360 lần/giây (`js/mario-game.js`):** `syncHud()` cập nhật 6 phần tử DOM mỗi frame ngay cả khi số điểm/sao/giờ chưa đổi.
3. **Cấp phát bộ nhớ lặp lại mỗi frame (`js/mario-game.js`):** Tạo mới `LinearGradient` bầu trời và mảng va chạm (`collectSolids`/`collectOneWayPlatforms`) 60 lần/giây.
4. **Mario khựng giữa chừng khi dùng AI:** Chỉ cần 1 frame confidence rớt dưới 75% là bộ điều khiển cũ lập tức gửi lệnh dừng `''`; gia tốc đảo chiều bằng gia tốc thường khiến đổi hướng trái ↔ phải bị ì.
5. **Class 7 (Chơi lại / Chuyển màn) có thể kích hoạt nhầm giữa lúc đang chơi:** Trước đó `restart` chạy cả khi `mode === 'playing'`.
6. **Rơi xuống hố sâu chưa gọi màn hình Game Over cà khịa:** Chỉ gọi `showOverlay` cũ thay vì `MarioFlow.onGameOver`.

### 2. Những tối ưu Game Engine, Render & Vật lý đã triển khai (Giai đoạn 2)
- **Game Loop & Render ([js/mario-game.js](file:///d:/Downloads/QUẨY%20TẾT%20TUỔI%20THƠ%202027/js/mario-game.js)):**
  - Fixed Timestep `1/60s` với giới hạn `dt <= 0.05s`, chạy tốc độ đồng nhất trên cả màn hình 60Hz và 120Hz+.
  - Camera mượt độc lập tần số quét: `1 - Math.exp(-9.5 * dt)`.
  - Dirty-check `syncHud()` (`hudCache`) cắt giảm ~98% thao tác ghi DOM mỗi giây.
  - Cache `LinearGradient` bầu trời theo từng màn, tái sử dụng mảng `solidsBuf`/`oneWaysBuf`, giới hạn số hạt theo chế độ `Cao (90)` / `Tiết kiệm (28)`.
- **Vật lý & Va chạm ([js/mario-game.js](file:///d:/Downloads/QUẨY%20TẾT%20TUỔI%20THƠ%202027/js/mario-game.js)):**
  - Tách riêng gia tốc khởi chạy (`2600` đất / `1650` không trung), ma sát dừng dứt khoát (`3100` — không trượt lố) và tăng tốc đổi hướng tức thì (`4400` đất / `2200` không trung).
  - **Swept vertical sub-stepping** (chia nhỏ bước dọc khi `|vy × dt| > 12px`) chống xuyên nền tuyệt đối kể cả khi rơi tốc độ tối đa `920 px/s`.
  - Coyote Time (`0.10s` bàn phím / `0.16s` Webcam AI) + Jump Buffering (`0.12s–0.18s`).

### 3. Thiết kế lại toàn bộ Google Teachable Machine 7 lớp & Tách luồng (Giai đoạn 3–4)
- **Chuẩn hóa đủ 7 lớp tiếng Việt ([js/tm-controller.js](file:///d:/Downloads/QUẨY%20TẾT%20TUỔI%20THƠ%202027/js/tm-controller.js), [lua-nuoc-ai.html](file:///d:/Downloads/QUẨY%20TẾT%20TUỔI%20THƠ%202027/lua-nuoc-ai.html)):**
  1. `idle` — **Đứng Yên**
  2. `right` — **Phải**
  3. `left` — **Trái**
  4. `jump` — **Nhảy**
  5. `jump_right` — **Nhảy Phải**
  6. `jump_left` — **Nhảy Trái**
  7. `transition` — **Chuyển màn / Chơi lại**
- **Tách hoàn toàn khỏi Game Loop 60 FPS:** Chạy inference bằng `setTimeout` thích ứng theo cấu hình máy (`~85–180ms`, tương đương `6–12 Hz`) với độ phân giải webcam `192×192` (giảm ~36% điểm ảnh xử lý cho PoseNet).
- **Bộ lọc tín hiệu `createSignalProcessor`:**
  - **EMA Smoothing (`alpha = 0.58`)** + **Hysteresis** (vào `72%`, giữ/thoát `58%`) + **Hold Grace (`240ms`)** loại bỏ hiện tượng khựng giữa chừng mà vẫn dừng an toàn về `Đứng Yên` khi mất tín hiệu.
  - **Edge-Triggered Jump Lock:** `Nhảy`, `Nhảy Phải`, `Nhảy Trái` chỉ kích hoạt nhảy 1 lần duy nhất khi chuyển trạng thái — giữ tư thế không bao giờ gây nhảy liên tục.
  - **Cổng xác nhận giữ 1 giây cho Class 7 (`Chuyển màn / Chơi lại`):** Phải giữ đủ `1.000ms` (hiện thanh tiến độ xác nhận), cooldown `2.500ms`, và **bị khóa 100% trong lúc đang chơi (`playing` / `countdown`)** — chỉ kích hoạt ở màn hình qua màn (`won`), `Game Over` (`lost`) hoặc `allclear`.
- **Giao diện AI & Dev Performance Monitor (`F3` / nút `FPS`):**
  - Hiển thị trực tiếp bảng 7 lớp, trạng thái AI ↔ trạng thái nhân vật, tốc độ suy luận (`ms/lần`), nút **Kiểm tra tư thế**, **Hiệu chỉnh**, **Dùng phím** (fallback tức thì khi camera lỗi).
  - Bảng theo dõi hiệu năng (`#perfOverlay`) đo FPS thực tế, FPS trung bình, Frame time / Max frame time, Physics ms, Render ms, AI ms/Hz, số lần Frame Drop và trạng thái Webcam.

### 4. Kết quả kiểm thử & Đo hiệu năng thực tế (Giai đoạn 5)
- **Benchmark vật lý 5 màn chơi (`tests/mario-engine-ai7-test.cjs`):**
  - `6.000` bước mô phỏng vật lý liên tục qua đủ 5 màn mất **`23.5 ms`** → trung bình **`3.9 µs/bước`** (`0.0039 ms`, chỉ chiếm `0.023%` ngân sách khung hình 60 FPS `16.67 ms`).
- **Kiểm thử tự động:** **15/15 bộ test (`tests/*.cjs`) PASS — `FAILED COUNT: 0`**, bao gồm xác minh toàn bộ 7 lớp AI, EMA/Hysteresis, chống nhảy lặp, cổng giữ 1 giây Class 7, chặn Class 7 lúc đang chơi, đảo chiều mượt, dừng dứt khoát và chống xuyên nền tốc độ tối đa.

### 5. Những hạng mục trung thực ghi nhận chưa đo trên phần cứng vật lý
- **FPS thực tế trên trình duyệt khi mở Webcam vật lý:** Đã tích hợp sẵn công cụ đo `#perfOverlay` (bấm nút **`FPS`** hoặc phím **`F3`** ngay trong game) để người dùng/BTC đo trực tiếp trên từng máy laptop thực tế; chưa thể tự báo cáo con số FPS cố định cho từng cấu hình máy khi chưa mở camera vật lý.
- **Mô hình Cloud mặc định `38L33CO04`:** Mô hình đã train sẵn 6 lớp tư thế (`Nen_Trong`, `Trai`, `Phai`, `Nhay`, `Nhay phai`, `Nhay trai`), còn Lớp 7 (`Chuyển màn / Chơi lại`) được hệ thống tự động nối từ thuật toán nhận diện khoanh tay hình chữ `X` trên 17 khớp PoseNet; nếu muốn train riêng Lớp 7 bằng dữ liệu mẫu trong Teachable Machine rồi dán URL mới vào ô cài đặt, hệ thống đã sẵn sàng nhận diện tự động ngay lập tức.
