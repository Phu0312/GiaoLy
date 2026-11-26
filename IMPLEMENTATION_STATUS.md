# Bé Vui Học Giáo Lý 2.1 — tình trạng triển khai

Cập nhật ngày 26/11/2026. Phiên bản **2.1 — Classic Catholic Storybook UI/UX & Premium AI PowerPoint**.
Phạm vi kiến trúc: **local-first**, dữ liệu ứng dụng nằm hoàn toàn trong IndexedDB (Dexie v5) của trình duyệt, bản nháp bài học/câu hỏi AI/phiên đang chơi nằm trong `localStorage`. Không sử dụng tài khoản, backend database hay đồng bộ cloud. Chưa push GitHub hoặc deploy.

## Đã triển khai trong phiên bản 2.1

### 1. Hệ thống thiết kế Classic Catholic Storybook & Tách biệt hai môi trường
- **Bảng màu thống nhất:** Cream (`#FFF9EE`), Warm Paper (`#F5E9D5`), Soft Brown (`#5B4636`), Deep Ink (`#3D2C1E`), Muted Gold (`#C7A46A`), Pastel Blue (`#B9DDEB`), Sage Green (`#C7D9B7`), Dusty Pink (`#EFCBD1`), Butter Yellow (`#F5DE9B`) với độ tương phản rõ nét cho cả biểu mẫu và màn hình chiếu.
- **Hệ thống chữ (2 font chính hỗ trợ tiếng Việt):** `Lora` (serif sách truyện cổ điển cho Display, H1, H2) và `Be Vietnam Pro` (sans-serif hiện đại, dễ đọc cho nội dung, biểu mẫu, nút bấm, câu hỏi và đáp án trò chơi).
- **Khu vực Giáo lý viên:** Nền kem và giấy ấm, chữ nâu đậm, viền mảnh, không dùng đồ họa 3D gây rối trong biểu mẫu quản lý; gom các thao tác phụ vào `PopoverMenu` gọn gàng.
- **Khu vực Trò chơi ABCD:** Không gian sách truyện thiếu nhi ấm áp với mây và sao dịu nhẹ ở rìa sân khấu (không bao giờ che chữ), linh vật `LittleAngelMascot` vẽ vector phong cách đất sét 3D mềm mại (không dùng Three.js/WebGL), câu hỏi lớn trung tâm, 4 thẻ đáp án pastel (`A/B/C/D`) tương phản cao, nút điều khiển chính chuyển đổi trực quan từ **“Hiện đáp án”** sang **“Câu tiếp theo”** cùng các nút phụ (Tạm dừng, Đặt lại giờ, Câu trước, Toàn màn hình, Thoát).

### 2. Tối ưu giao diện trên toàn bộ màn hình
- **Trang chủ (`DashboardPage`):** Cực kỳ tinh gọn với tiêu đề *“Bé Vui Học Giáo Lý”*, lời chào *“Cùng chuẩn bị những giờ học giáo lý thật vui!”*, hai hành động chính (**Thư viện bài học**, **Tạo bộ câu hỏi**), danh sách **Bài học gần đây**, thẻ **Truy cập nhanh AI tạo PowerPoint**, **Bộ câu hỏi gần đây** và thông báo khôi phục phiên chơi dang dở (khi có). Đã loại bỏ hoàn toàn KPI thống kê, thẻ lặp chức năng và mô tả dài.
- **Thư viện bài học & Trình soạn thảo 8 phần (`LessonsPage`):** Danh sách rõ ràng, thanh tìm kiếm/lọc nổi bật, menu gom thao tác phụ (JSON mẫu, nhập/xuất JSON, bản nháp PowerPoint). Trình soạn thảo chia cột trái (8 phần có tiến độ) và cột phải (biểu mẫu phần đang chọn), tự lưu ngầm hiển thị **“Đã lưu”**, nút **“Xem bài học”** trình bày như trang sách giáo lý in và nút **“Thư viện”**.
- **AI tạo câu hỏi (`LessonAiQuizPage`, `Step3ReviewAndSave`, `SourceEvidenceModal`):** Luồng 2 bước rõ ràng (*Chọn số câu & độ khó → Duyệt & Lưu*), thanh tiến độ tạo câu hỏi trực quan, giữ nguyên thuật toán Groq `openai/gpt-oss-120b`, chia batch 3–5 câu, `reasoning_effort: 'low'`, xử lý 429, giữ câu hỏi từng phần và đối chiếu nguồn bài học.
- **Bộ câu hỏi, Trình soạn thảo thủ công & Sao lưu dữ liệu (`QuizzesPage`, `QuizEditorPage`, `BackupPage`):** Đồng bộ toàn bộ màu sắc, chữ và modal; trang Sao lưu tách rõ hai khối **Xuất bản sao lưu** và **Khôi phục dữ liệu** kèm cảnh báo nổi bật khi chọn chế độ thay thế toàn bộ.

### 3. Nâng cấp Premium AI PowerPoint
- **4 mẫu thiết kế chuyên biệt (không tự động áp dụng theo ngày):**
  1. **Thiên thần nhỏ (`little-angel`):** Nền kem `#FFF9EE`, dải trời xanh pastel `#DCEFF8`, mây trắng & sao vàng dịu nhẹ.
  2. **Cuốn sách Kinh Thánh (`bible-storybook`):** Nền giấy ấm `#F5E9D5`, khung viền đôi mạ vàng cổ điển `#C7A46A` và dải lụa đỏ đánh dấu trang.
  3. **Mùa Vọng (`advent`):** Nền tím lavender `#F3EEFA`, dải tím phụng vụ `#5E4382` và 4 ngọn nến Mùa Vọng lung linh.
  4. **Phục Sinh (`easter`):** Nền trắng kem sáng `#FFFCF4`, dải vàng bình minh `#F5DE9B`, sắc xanh lá lộc mới `#C7D9B7` và vầng sáng Phục Sinh.
  *(Tương thích ngược 100% với trường `style` cũ trong IndexedDB v5 và file sao lưu).*
- **6 loại bố cục slide (`SlideLayoutId`):** `title` (*Trang mở đầu*), `scripture` (*Lời Chúa*), `key-points` (*Ý chính*), `qa` (*Hỏi đáp giáo lý* tách khung `H.` và `T.`), `illustration` (*Hình minh họa* lớn kèm lời dẫn), `summary` (*Tổng kết & thực hành*). AI tự gợi ý bố cục phù hợp khi tạo nội dung và giáo lý viên có thể đổi từng slide bất kỳ lúc nào.
- **15 cảnh minh họa phong cách đất sét 3D (`api/_lib/catechismScenes.ts`):** Nâng cấp đổ bóng mềm, chuyển sắc khối nổi 3D nhẹ nhàng (không dùng WebGL), đảm bảo mỗi slide trong cùng bộ trình chiếu nhận một hình minh họa riêng biệt và đi qua bộ lọc an toàn `sanitizeSvgIllustration`.
- **Trình chỉnh sửa & Xuất `.pptx` lazy-load (`SlidesPage`, `pptxService`):** Hỗ trợ chọn mẫu trực quan, đổi bố cục từng slide, sắp xếp lên/xuống, nhân bản slide, xóa slide, đổi/tạo lại/gỡ ảnh, xem trước trực tiếp 16:9 khớp với bản xuất `.pptx` (văn bản tiếng Việt sửa được trong PowerPoint/Keynote/Google Slides). Thư viện `pptxgenjs` được lazy-load riêng khi bấm xuất file, giảm dung lượng chunk `SlidesPage` từ ~421 KB xuống **47.34 KB** (13.62 KB gzip).

## Kiểm thử đã chạy

- `npm run lint` (TypeScript app + serverless API): **PASS**.
- `npm test` (Vitest): **8/8 file kiểm thử, 44/44 bài test PASS** (bao gồm kiểm thử xuất XML `.pptx` 16:9 cho cả 4 mẫu × 6 bố cục, 15 cảnh minh họa SVG, migration Dexie, sao lưu/khôi phục schema v5, tạo câu hỏi AI và luồng chơi ABCD).
- `npm run build`: **PASS** (1.58s, không cảnh báo vượt ngưỡng 500 KB; entry JS `496.19 KB` / `150.22 KB` gzip; `SlidesPage` `47.34 KB` / `13.62 KB` gzip; `pptxgen.es` tách riêng `385.04 KB`; `xlsx` tách riêng `424.22 KB`; CSS `69.64 KB` / `12.55 KB` gzip).
- `npm run test:e2e` & `npm run test:e2e:preview` (Playwright + headless Chrome trên cả Vite dev và bản build production): **PASS toàn bộ kịch bản** (tạo bài học 8 phần, tự lưu, khôi phục bản nháp, chọn nhiều bài tạo câu hỏi AI, duyệt/lưu & chơi ABCD, tạo dàn ý/slide PowerPoint & xuất `.pptx`, sao lưu/khôi phục JSON, xử lý 429 và tương thích ngược phiên chơi cũ).
- Kiểm tra hiển thị thực tế qua ảnh chụp màn hình desktop (`1365×900`), mobile (`390×844`) và render cả 4 tệp `.pptx` mẫu ra ảnh PNG bằng macOS Quick Look (`qlmanage -t`): chữ tiếng Việt sắc nét, không tràn khung, không chồng lấn.
- Kiểm tra bảo mật gói build `dist/`: **0 thông tin nhạy cảm** (`GROQ_API_KEY`, `AI_ACCESS_CODE`).

## Giới hạn đã biết

- Máy hiện tại không cài đặt Microsoft PowerPoint hoặc LibreOffice (`soffice`), việc kiểm chứng hiển thị `.pptx` được thực hiện qua macOS Quick Look (`qlmanage -t`) kết hợp kiểm tra cấu trúc XML bên trong gói nén `.pptx`.
- Định dạng sao lưu toàn bộ yêu cầu đúng `schemaVersion: 5`; dữ liệu lưu cục bộ trên trình duyệt nên giáo lý viên vẫn nên tải bản sao lưu JSON định kỳ.
- Chưa thực hiện `git push` hoặc deploy Vercel theo đúng nguyên tắc giữ nguyên trạng thái local.
