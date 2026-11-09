# Bé Vui Học Giáo Lý – Little Faith Quiz 👼✨

**Cùng học giáo lý – Cùng lớn lên trong tình yêu Chúa!**

Website trò chơi đố vui giáo lý Công giáo dành cho thiếu nhi từ **7–10 tuổi**, được thiết kế chuyên biệt để **Giáo lý viên** tổ chức trò chơi trực quan trên TV, máy chiếu (16:9) hoặc laptop trong lớp giáo lý.

---

## 🌟 Điểm nổi bật

1. **Thiết kế chủ đề "Little Faith – Hành trình khám phá đức tin"**:
   - Bảng màu Pastel dịu mắt (`#BDE7FF`, `#FFD6E7`, `#FFF1B8`, `#CFF5D2`, `#E5D5FF`, `#FFFDF7`).
   - 4 chủ đề giao diện tùy chọn: *Thiên thần nhỏ*, *Vườn địa đàng*, *Cầu vồng yêu thương*, *Ngôi sao đức tin*.
   - Hình minh họa SVG nội tuyến (Chúa Giêsu Mục Tử, Kinh Thánh, Thánh lễ, Ngôi sao Bêlem, Chim bồ câu Chúa Thánh Thần) hoạt động **100% ngoại tuyến (offline)**.

2. **Quy tắc sư phạm Giáo lý viên làm chủ hoàn toàn**:
   - Thiếu nhi quan sát màn hình, xung phong giơ tay trả lời miệng (không cần điện thoại hay đăng nhập).
   - Giáo lý viên có thể đánh dấu tạm đáp án em chọn mà **không làm lộ đáp án đúng**.
   - **Khi hết giờ: Không tự động tiết lộ đáp án đúng.** Chỉ khi Giáo lý viên chủ động bấm **"HIỆN ĐÁP ÁN ĐÚNG"** (hoặc phím `Enter`) thì đáp án mới được công bố kèm lời giải thích và trích dẫn Kinh Thánh / Giáo lý.

3. **Thư viện 3 bộ câu hỏi Giáo lý Công giáo mẫu (30 câu hỏi chuẩn)**:
   - *Bé tìm hiểu về Chúa Giêsu* (10 câu)
   - *Bé khám phá Kinh Thánh* (10 câu)
   - *Bé học về Thánh lễ* (10 câu)

4. **Quản lý & Trình soạn thảo câu hỏi đầy đủ**:
   - Thêm, sửa, xóa (có xác nhận), nhân bản, kéo thả đổi thứ tự câu hỏi (`@dnd-kit`), xem trước màn hình chiếu, lưu tự động (`IndexedDB` + `Dexie.js`).
   - Nhập & xuất dữ liệu **Excel (`.xlsx`)** và **JSON (`.json`)**, kèm tải file Excel mẫu và kiểm tra báo lỗi chi tiết theo từng dòng.
   - Tự động lưu và khôi phục tiến trình phiên chơi nếu vô tình tải lại trang.

---

## ⌨️ Phím tắt trình chiếu cho Giáo lý viên

| Phím tắt | Chức năng |
| :--- | :--- |
| `Space` | Bắt đầu / Tạm dừng đồng hồ đếm ngược |
| `Enter` | Công bố đáp án đúng (`HIỆN ĐÁP ÁN ĐÚNG`) |
| `→` (`ArrowRight`) | Chuyển sang câu tiếp theo |
| `←` (`ArrowLeft`) | Quay lại câu trước |
| `R` | Đặt lại thời gian đồng hồ |
| `F` | Bật / Tắt chế độ Toàn màn hình |
| `Esc` | Thoát chế độ Toàn màn hình |

---

## 🚀 Hướng dẫn cài đặt và chạy dự án

```bash
# Cài đặt dependencies
npm install

# Chạy máy chủ phát triển (Development Server)
npm run dev

# Kiểm tra kiểu dữ liệu & Build Production
npm run build

# Chạy bộ kiểm thử Unit Tests & Integration Tests
npm test
```
