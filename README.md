# Bé Vui Học Giáo Lý – Little Faith Quiz 👼✨

**Cùng học giáo lý – Cùng lớn lên trong tình yêu Chúa!**

Website trò chơi đố vui giáo lý Công giáo dành cho thiếu nhi từ **7–10 tuổi**, được thiết kế chuyên biệt để **Giáo lý viên** tổ chức trò chơi trực quan trên TV, máy chiếu (16:9) hoặc laptop trong lớp giáo lý.

## Thư viện PowerPoint: Đến Bàn Tiệc Thánh

Chạy `npm run import:catechism` sau khi đặt `.pptx` vào `src/doc/ĐẾN_BÀN_TIỆC_THÁNH`.
Script đọc OOXML, ghi bài học vào `data/catechism/lesson-*.json` và báo cáo vào
`data/catechism/import-report.json`. Chạy lại không xử lý tệp chưa đổi và không ghi đè
bài có `reviewStatus: "approved"` hoặc `manuallyEdited: true`. Tệp không rõ số bài,
trùng số bài, lỗi đọc và tên tệp không khớp số bài trên slide đầu được ghi trong báo cáo.
Tệp `.ppt` cũ cần chuyển đổi bằng công cụ thật trước khi import.

PowerPoint gốc nằm ngoài Git và ngoài thư mục public. API `/api/catechism/library`
đọc JSON trên server và yêu cầu cấu hình `AI_ACCESS_CODE` trên máy chủ trước khi mở thư viện.
Giao diện cho giáo lý viên duyệt nội dung từng slide; bản sửa nội dung và đề chưa lưu
được giữ trong trình duyệt của chính họ. Chỉ câu hỏi đã được giáo lý viên lưu mới
vào ngân hàng câu hỏi hiện có. Chạy `npm run test:catechism` để kiểm tra import.

Ảnh trong slide được ghi nhận bằng tên shape và số slide; hiện chưa hiển thị ảnh gốc
vì quyền phân phối tài liệu chưa được xác nhận. Slide chỉ có ảnh được ghi
"Chưa trích xuất được nội dung" và không gửi sang Groq để suy đoán.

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

## 🎬 Tạo video bài học

1. Mở **Thư viện bài học**, chọn đúng **một bài** rồi nhấn **Tạo video bài học**. Có thể mở từ menu thao tác của từng bài.
2. Chọn 3–8 cảnh, phong cách và giọng đọc; nhấn **AI viết kịch bản**. Ứng dụng dùng nội dung bài học, không đưa ghi chú riêng của giáo lý viên vào yêu cầu AI.
3. Đọc, sửa lời kể và phụ đề từng cảnh. Nhấn **AI vẽ tất cả cảnh**, hoặc tải ảnh riêng cho từng cảnh. Kiểm tra câu nguồn rồi nhấn **Đã kiểm tra và duyệt cảnh này**.
4. Để thêm lời đọc vào video, nhấn **Tạo lời đọc tất cả** (cần cấu hình Azure Speech), hoặc tải tệp âm thanh riêng cho từng cảnh. Nút **Nghe thử cảnh** dùng giọng của trình duyệt khi cảnh chưa có tệp âm thanh; giọng thử này không nằm trong video xuất.
5. Duyệt đủ cảnh và nhấn **Xuất video bài học**. Giữ tab mở trong lúc ứng dụng ghi video theo thời gian thực. Tệp tải về là WebM hoặc MP4 tùy trình duyệt; Chrome/Edge thường xuất WebM. Video 1280×720 có cảnh chuyển động nhẹ và phụ đề.

Bản nháp kịch bản, ảnh và âm thanh được tự lưu trong trình duyệt. Để dùng giọng AI tiếng Việt, thêm các biến sau vào `.env` khi chạy cục bộ hoặc vào môi trường Vercel rồi khởi động lại máy chủ:

```env
AZURE_SPEECH_KEY=...
AZURE_SPEECH_REGION=southeastasia
```

`AZURE_SPEECH_REGION` phải trùng vùng của tài nguyên Azure Speech. Khóa được dùng ở máy chủ, không đưa vào mã trình duyệt. Nếu chưa cấu hình Azure Speech, vẫn có thể tạo video có hình và phụ đề, hoặc tải âm thanh riêng cho từng cảnh.
