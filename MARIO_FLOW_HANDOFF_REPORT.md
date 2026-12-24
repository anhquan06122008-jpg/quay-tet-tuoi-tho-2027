# BÁO CÁO BÀN GIAO — QUY TRÌNH TRẢI NGHIỆM VÀO GAME
## MARIO ĐẠI NÁO NĂM DÊ · QUẨY TẾT TUỔI THƠ 2027

---

### 1. Những thành phần đã kiểm tra trong hệ thống hiện tại
- `index.html`, `lua-nuoc-ai.html`, `studio.html`, `js/mario-game.js`, `js/mario-levels.js`, `js/studio-integration.js`, `js/supabase-portal.js`, `js/tm-controller.js`, `js/puzzle-audio.js` và 13 bộ test hồi quy `tests/*.cjs`.

### 2. Những giao diện đã nâng cấp / bổ sung
- **[css/mario-flow.css](file:///d:/Downloads/QUẨY%20TẾT%20TUỔI%20THƠ%202027/css/mario-flow.css) & [js/mario-flow.js](file:///d:/Downloads/QUẨY%20TẾT%20TUỔI%20THƠ%202027/js/mario-flow.js):** Bộ điều phối toàn bộ luồng vào game và hiệu ứng Retro Mario × Tết 2027.
- **[lua-nuoc-ai.html](file:///d:/Downloads/QUẨY%20TẾT%20TUỔI%20THƠ%202027/lua-nuoc-ai.html):** Màn chuyển cảnh Mario Curtain, Bảng Giới Thiệu 4 phần (I–IV), Sảnh Chờ Chính 3 lựa chọn (`XƯỞNG NHÂN VẬT`, `KỶ LỤC`, `CÀI ĐẶT`), Kỷ Lục Mario (A. Bảng Xếp Hạng + B. Bảng Danh Hiệu Realtime), Bảng Cài Đặt, Lớp Đếm Ngược 5 giây, Màn hình `GAME OVER` cà khịa, Hộp thoại xác nhận `KẾT THÚC`, Bảng Tổng Kết khi dừng giữa chừng và Màn hình Vinh Quang Khai Xuân khi phá đảo 5/5 màn.

### 3. Luồng trải nghiệm mới hoàn chỉnh
`Trang sự kiện (bấm MARIO ĐẠI NÁO NĂM DÊ)` → `Hiệu ứng chuyển cảnh Mario` → `Bảng Giới Thiệu 4 mục (lần đầu)` → `Sảnh Chờ 3 lựa chọn (Xưởng / Kỷ Lục / Cài Đặt)` → `Xưởng Nhân Vật (?fresh=1 đặt mặc định sạch)` → `BẮT ĐẦU HÀNH TRÌNH` → `Đếm ngược 5→4→3→2→1→BẮT ĐẦU! (khóa toàn bộ điều khiển & đồng hồ)` → `Chơi Màn 1–5` → `GAME OVER (32 lời cà khịa) / KẾT THÚC giữa chừng (Bảng Tổng Kết) / PHÁ ĐẢO 5/5 (Vinh Quang Khai Xuân)` → `Cập nhật BXH & Danh Hiệu Realtime`.

### 4. Các tính năng đã triển khai
- **Bảng Giới Thiệu 4 mục** với nút `ĐÃ HIỂU – BẮT ĐẦU KHÁM PHÁ` (lưu `tet-mario-intro-seen-v1`, có nút xem lại trong Sảnh & Cài Đặt).
- **Xưởng Nhân Vật `?fresh=1` ([js/studio-integration.js](file:///d:/Downloads/QUẨY%20TẾT%20TUỔI%20THƠ%202027/js/studio-integration.js)):** Luôn reset nhân vật về mặc định sạch mỗi lần mở từ Sảnh, bảo toàn nguyên vẹn `tet-puzzle-save-v1` (sao, Ấn, kỷ lục), nút `← Về Sảnh Chờ Game` và `BẮT ĐẦU HÀNH TRÌNH`.
- **Đếm ngược 5 giây khóa điều khiển ([js/mario-game.js](file:///d:/Downloads/QUẨY%20TẾT%20TUỔI%20THƠ%202027/js/mario-game.js)):** Chế độ `mode = 'countdown'` khóa 100% bàn phím, cảm ứng, Webcam AI và đồng hồ chơi cho tới khi đếm hết `5 → 4 → 3 → 2 → 1 → BẮT ĐẦU!`.
- **GAME OVER với 32 câu thoại cà khịa** không lặp liên tiếp + nút `CHƠI LẠI` (đếm ngược lại 5 giây, không cộng dồn điểm lượt thua) và `KẾT THÚC` (mở Bảng Tổng Kết).
- **Nút `KẾT THÚC` trên HUD** + Hộp thoại xác nhận cà khịa (`TIẾP TỤC CHIẾN ĐẤU` / `KẾT THÚC THẬT`).
- **Bảng Tổng Kết & Màn hình Vinh Quang Khai Xuân:** Bảng 5 màn đầy đủ (`CHƯA CHƠI` cho màn chưa vào), so sánh kỷ lục cá nhân, lời vinh danh động theo thành tích thực tế, huy hiệu danh hiệu đạt được và 3 nút sau tổng kết (`CHƠI LẠI TỪ ĐẦU`, `XEM BẢNG XẾP HẠNG`, `VỀ SẢNH CHỜ`).

### 5. Backend & Database
- Tái sử dụng 100% bảng `tournament_runs`, `tournament_stage_results` và các RPC chống gian lận trên Supabase Cloud đã triển khai (không tạo bảng thừa, không mất dữ liệu cũ).

### 6. Đồng bộ Bảng Xếp Hạng & Danh Hiệu
- Modal **KỶ LỤC MARIO** dùng `PortalAPI.tournamentGetLeaderboard` + `subscribeRealtime` trên `tournament_runs`; hiển thị thông báo ngay khi có kỷ lục mới hoặc khi bạn vừa vượt hạng, và hiển thị `"CHIẾN BINH TIẾP THEO CÓ THỂ LÀ BẠN!"` cho danh hiệu chưa có người nắm giữ.

### 7. Kết quả kiểm thử
- **14/14 bộ test tự động PASS (`FAILED COUNT: 0`)**, bao gồm bộ test mới [tests/mario-flow-test.cjs](file:///d:/Downloads/QUẨY%20TẾT%20TUỔI%20THƠ%202027/tests/mario-flow-test.cjs) xác minh đầy đủ cấu trúc 4 mục giới thiệu, 32 lời cà khịa, khóa điều khiển & đồng hồ trong 5 giây đếm ngược và cơ chế `?fresh=1` đặt nhân vật mặc định mà giữ nguyên sao/kỷ lục.

### 8. Hạng mục bảo toàn nguyên vẹn
- 100% vật lý 2D, 5 bản đồ, cơ chế hộp `?` / Bánh Chưng / Pháo Hoa / Sao May Mắn, AI Webcam 6 lớp + Dấu X, hệ thống ghép mặt MediaPipe & dịch chuyển 4 hướng phụ kiện và Supabase Cloud Auth/RLS.
