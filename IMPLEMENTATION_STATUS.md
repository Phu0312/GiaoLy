# Bé Vui Học Giáo Lý 2.0 — tình trạng triển khai

Cập nhật ngày 26/11/2026. Phạm vi chính thức: **local first, bốn chức năng** gồm Thư viện bài học, AI tạo câu hỏi ABCD từ bài học, chơi ABCD và AI tạo PowerPoint. Dữ liệu ứng dụng nằm trong IndexedDB của trình duyệt, bản nháp bài học/phiên đang chơi có phần trong localStorage. Không có tài khoản, backend database hay đồng bộ cloud. Chưa push GitHub hoặc deploy.

## Đã triển khai

- **Thư viện bài học:** Dexie v4 thêm bảng `lessons` mà không xóa bảng cũ; editor tám phần, tự lưu, bản nháp khôi phục được, kiểm tra xung đột bản lưu, tìm/lọc, xem trước, nhân bản/xóa có xác nhận, nhập/xuất JSON. Số thứ tự cặp hỏi đáp được giữ nguyên văn; ảnh JPG/PNG/WebP tối đa 2 MB lưu cùng bài học.
- **AI câu hỏi:** chọn nhiều bài đã lưu, xem đúng nguồn gửi AI, chọn số câu và phân bổ độ khó, gọi Groq (`openai/gpt-oss-120b` với `max_completion_tokens` động theo số câu + `reasoning_effort: 'low'`) qua serverless API, chia batch cân bằng 3–5 câu/lượt khi yêu cầu trên 5 câu, giữ lại các câu đã tạo hợp lệ nếu một batch lỗi để thử lại phần còn thiếu, sửa/duyệt từng câu trước khi đưa vào bộ câu hỏi; có thể chơi ngay sau khi lưu. Phân biệt rõ lỗi kiểm tra trước request, `context_length_exceeded`, `json_validate_failed` (tự động nâng `max_completion_tokens` và thử lại), 429 TPM/RPM và thiếu nội dung nguồn. Bản nháp AI tách khỏi ngân hàng câu hỏi. Tạo câu hỏi thủ công vẫn dùng được. Nút AI ở Trang chủ và Bộ câu hỏi dẫn tới chọn bài học; giao diện OCR ảnh sách và kho PowerPoint có sẵn không còn trong điều hướng.
- **Chơi ABCD:** màn hình bắt đầu mới chỉ chọn ABCD; bốn đáp án, đồng hồ, công bố thủ công, chuyển câu, toàn màn hình, âm thanh và hiệu ứng chúc mừng nhẹ. Phiên mới luôn dùng chế độ giáo lý viên, không bật điểm đội hoặc hộp quà. Dữ liệu và schema phiên cũ được giữ. Ba chế độ cũ không còn lựa chọn để bắt đầu nhưng phiên đã lưu của cả ba vẫn mở bằng renderer 2D.
- **PowerPoint:** Dexie v5 thêm `slideDecks`; chọn một/nhiều bài, số slide 3–15, phong cách, AI tạo dàn ý, giáo lý viên sửa/duyệt, AI tạo nội dung slide, sửa chữ/chọn ảnh bài học, xem trước và tải PPTX 16:9. Văn bản trong PPTX sửa được. Endpoint kiểm tra ID nguồn và đoạn trích nguyên văn trước khi trả về; dữ liệu không lưu ở server. Bản nháp tự lưu, xếp hàng ghi để tránh bản cũ ghi đè bản mới, và flush trước khi rời editor hoặc xuất file. Sửa dàn ý sau khi tạo slide yêu cầu xác nhận vì sẽ xóa slide trong bản nháp.
- **Sao lưu dữ liệu:** xuất toàn bộ bảng IndexedDB (bài học, câu hỏi, danh mục, cấu hình, phiên chơi cũ, bản nháp AI/slide) và bản nháp/phiên trong localStorage thành JSON, gồm ảnh data URL. Có xem trước số bản ghi, trùng ID, kiểm tra định dạng/schema v5, nhập gộp giữ dữ liệu hiện có hoặc thay thế sau xác nhận. IndexedDB nhập trong transaction; nếu ghi bản nháp lỗi thì hoàn nguyên localStorage và không sửa IndexedDB. Bản thay thế xóa các bản nháp cục bộ không có trong file. Sau nhập, danh sách câu hỏi được tải lại mà không tự thêm bộ mẫu vào bản sao lưu trống.
- **Bảo vệ AI:** `GROQ_API_KEY` chỉ đọc ở serverless API; production từ chối nếu thiếu `AI_ACCESS_CODE`; dùng mã truy cập, rate limit và giới hạn kích thước nguồn. Không đưa key vào frontend hoặc log kiểm thử.
- **Hiệu năng:** các màn hình lớn, thư viện XLSX và `pptxgenjs` tải khi cần. Đã bỏ scene 3D và các dependency Three.js/React Three; renderer phiên cũ còn ở chunk tách. Tách tiện ích xử lý văn bản PDF khỏi module AI đang dùng nên PDF worker không còn trong production build. `dist` hiện khoảng 1,6 MB; entry JS khoảng 482 KB raw / 146 KB gzip.

## Kiểm thử đã chạy

- Groq bằng cấu hình server-side `.env.local`: kiểm tra model trước đó HTTP 200; gọi thật endpoint `/api/ai/slides` cho dàn ý và nội dung đều HTTP 200, mỗi phản hồi đủ 3 mục/slide và tham chiếu bài nguồn hợp lệ. Không in key. Kiểm thử tạo câu hỏi E2E dùng phản hồi mô phỏng để ổn định và không tiêu tốn request AI lặp lại.
- `npm run lint` (TypeScript app + API) qua; `npm test` **43/43** (8 test files cốt lõi sau khi xóa bộ test OCR/catechism-library cũ) qua; `npm run build` qua; `git diff --check` qua.
- Chrome E2E trên Vite dev: tạo bài, tự lưu, refresh/khôi phục, chọn hai bài, AI tạo/sửa/duyệt/lưu câu hỏi, ABCD/công bố đáp án, xử lý 429, tạo dàn ý/slide, sửa và khôi phục bản nháp, tải và đọc XML PPTX, xuất/nhập backup, khôi phục cả ba kiểu phiên cũ qua 2D. Tất cả qua.
- Chrome E2E trên Vite preview của production build: các luồng cốt lõi, PowerPoint, backup, 429 đều qua. Lệnh: `npm run test:e2e` và `npm run test:e2e:preview` (cần Chrome/Chromium hoặc `CHROME_PATH`).
- Kiểm tra render PPTX 16:9 thực tế bằng macOS Quick Look (`qlmanage -t`) và kiểm tra XML `ppt/presentation.xml` (`12192000 x 6858000` EMU = 16:9), tiếng Việt có dấu và bố cục chữ/ảnh hiển thị rõ ràng, không chồng lấn.
- Rà soát bảo mật endpoint (`api/ai/*.ts`, `api/catechism/library.ts`) và kiểm tra bundle `dist/`: không chứa API key hay worker `pdfjs`/`tesseract`.

## Giới hạn đã biết

- Máy hiện tại không cài Microsoft PowerPoint hoặc LibreOffice (`soffice`), đã thay bằng render kiểm chứng qua macOS Quick Look (`qlmanage`) và kiểm tra XML ZIP/PPTX.
- Định dạng sao lưu toàn bộ hiện yêu cầu schema v5 đúng phiên bản; file từ phiên bản khác bị từ chối có thông báo. Nên giữ bản sao lưu JSON ngoài trình duyệt vì dữ liệu local có thể mất khi xóa dữ liệu trình duyệt.
- Đã dọn sạch toàn bộ thư mục và mã nguồn không sử dụng (`src/doc/`, `data/catechism/`, `api/catechism/`, `api/ai/extract.ts`, `api/ai/compare-ocr.ts`, `api/_lib/documentReader/`, `src/features/catechism-library/`, `src/features/three-scene/`, các file wizard OCR ảnh sách cũ và UI component dư thừa), đồng thời tối ưu popup (`PopoverMenu`, `QuizCard`, `SourceEvidenceModal`), loại bỏ nút/thẻ trùng lặp và tối ưu giao diện responsive cho mobile.

## Sẵn sàng deploy Vercel

- Cấu hình [vercel.json](file:///Users/hoangphu/Documents/Projects/GiaoLy/vercel.json) đã sẵn sàng (`buildCommand: npm run build`, `outputDirectory: dist`, `api/**/*.ts` `maxDuration: 60`, rewrite `/api/*` và SPA fallback).
- Khi deploy production trên Vercel, cần cấu hình tối thiểu `GROQ_API_KEY` và `AI_ACCESS_CODE` (production API sẽ từ chối với HTTP 503 nếu thiếu `AI_ACCESS_CODE`); có thể bổ sung `ALLOWED_ORIGINS` và `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` cho rate limit phân tán.
- Chưa push GitHub hoặc deploy theo yêu cầu giữ nguyên trạng thái local.
