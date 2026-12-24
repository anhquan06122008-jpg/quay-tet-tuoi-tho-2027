# BÁO CÁO TRIỂN KHAI — MARIO TOURNAMENT LEADERBOARD
## CHIẾN THẦN KHAI XUÂN 2027

---

### 1. Xác định `S_chuẩn = 8.000` từ mã nguồn thực tế (`js/mario-game.js` & `js/mario-levels.js`)
Không sử dụng giá trị giả định — toàn bộ mức điểm tối đa từng ván được tính trực tiếp từ cấu hình thực tế của 5 màn chơi:
- **Nguồn điểm:** Gạch vỡ (`+50`), Hộp lì xì xu (`+100`), Hộp vật phẩm (`+150`), Sao xuân (`+200 × 3`), Đạp tiểu yêu (`+150`), Kéo Cột Cờ Khai Xuân (`+300`).
- **Mức trần từng ván (`STAGE_MAX_SCORE`):**
  - Màn 1: `600 + 50 + 200 + 300 + 0 + 300 = 1.450`
  - Màn 2: `600 + 0 + 100 + 450 + 0 + 300 = 1.450`
  - Màn 3: `600 + 0 + 0 + 600 + 0 + 300 = 1.500`
  - Màn 4: `600 + 0 + 0 + 600 + 150 + 300 = 1.650`
  - Màn 5: `600 + 0 + 0 + 750 + 300 + 300 = 1.950`
- **Tổng `S_chuẩn`:** **`8.000` điểm** (mốc thời gian chuẩn `900 giây = 15 phút`).

### 2. Kiến trúc mở rộng an toàn trên Supabase Cloud hiện tại
- Không xây database mới, mở rộng trực tiếp trên PostgreSQL `xnaelreumzrveabvsemq.supabase.co` với 2 bảng mới:
  - `public.tournament_runs`: lưu mã lượt chơi (`RUN-2027-XXXX`), nhân vật Du Xuân, trạng thái (`IN_PROGRESS`, `COMPLETED`, `ABANDONED`, `FLAGGED`, `HIDDEN`), điểm thành phần `P / T / V`, `total_score`, cờ `is_published` & `needs_verification`.
  - `public.tournament_stage_results`: lưu kết quả từng ván `0..4` với khóa duy nhất `(run_id, stage_index)` và `submission_token` chống gửi trùng.
- **Bảo mật & Chống gian lận phía Server (RLS + `SECURITY DEFINER` RPCs):**
  - Chặn hoàn toàn quyền ghi trực tiếp từ client vào bảng xếp hạng.
  - Công thức `P = min(7000, S/8000 × 7000)`, `T = (sao/15) × 1500`, `V = min(1500, 900/t × 1500)`, `TOTAL = P + T + V` chỉ được tính trong PostgreSQL sau khi hoàn thành đủ **5/5 ván**.
  - Tự động gắn cờ `FLAGGED` nếu điểm ván vượt `STAGE_MAX_SCORE` hoặc thời gian ván `< 4.0s`.
  - Xếp hạng bằng SQL `RANK()` theo thứ tự ưu tiên: `Tổng điểm → Nhiều sao hơn → Thời gian thấp hơn → Điểm game gốc cao hơn → Đồng hạng`.
  - Tính độc lập 4 danh hiệu: **Đại Cát Vương**, **Chiến Thần Tốc Độ**, **Thợ Săn Sao Xuân**, **Vua Điểm Số**.

### 3. Giao diện, Đồng bộ Realtime & Chịu lỗi Offline
- **Trang Bảng Xếp Hạng ([leaderboard.html](file:///d:/Downloads/QUẨY%20TẾT%20TUỔI%20THƠ%202027/leaderboard.html), [css/leaderboard.css](file:///d:/Downloads/QUẨY%20TẾT%20TUỔI%20THƠ%202027/css/leaderboard.css)):** Phong cách *Retro Arcade × Mario Pixel Art × Tết Đinh Mùi 2027*, gồm 4 thẻ Danh hiệu độc lập, Top 3 Podium nổi bật, thẻ Thành tích cá nhân so với Top 10, bộ lọc (`Toàn bộ`, `Top 10`, `Top 20`, `Top 50`, `Thành tích của tôi`), tìm kiếm theo tên/MSSV, Modal xem chi tiết 5 ván và cập nhật **Supabase Realtime**.
- **Tích hợp Game & Hàng đợi Offline ([js/mario-game.js](file:///d:/Downloads/QUẨY%20TẾT%20TUỔI%20THƠ%202027/js/mario-game.js), [js/supabase-portal.js](file:///d:/Downloads/QUẨY%20TẾT%20TUỔI%20THƠ%202027/js/supabase-portal.js)):** Tự động ghi nhận từng ván không làm gián đoạn gameplay; nếu mất mạng giữa chừng, lưu hàng đợi trong `localStorage` kèm `submission_token` và tự đồng bộ lại khi có mạng (không cộng trùng).
- **Kiểm duyệt phía Admin ([admin.html](file:///d:/Downloads/QUẨY%20TẾT%20TUỔI%20THƠ%202027/admin.html)):** Tab **Bảng Xếp Hạng Mario** xem toàn bộ lượt chơi (kể cả bỏ dở/cần xác minh/đã ẩn), hỗ trợ nút **Xác nhận & Công bố**, **Cần xác minh**, **Ẩn**, mọi thao tác ghi vết vào `audit_logs`.

### 4. Kết quả kiểm thử thực tế
- **11/11 kịch bản Bảng Xếp Hạng trực tiếp trên Supabase Cloud: PASS** (đủ 5 ván `10.000`đ, thiếu 1 ván không xếp hạng, 15 sao, 0 sao, đồng hạng `#1`/`#1`/`#3`, danh hiệu `Chiến Thần Tốc Độ` độc lập, thoát giữa chừng `ABANDONED`, gửi trùng `duplicate: true`, bất thường tự `FLAGGED`, phân quyền Member `403` / Admin kiểm duyệt, xem chi tiết 5 ván). Đã dọn sạch dữ liệu test (`remaining_runs: 0`).
- **13/13 bộ test hồi quy cũ: PASS (`LOCAL FAILED COUNT: 0`).**
