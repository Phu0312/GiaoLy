import fs from 'node:fs/promises';
import path from 'node:path';
import { ApiRequest, ApiResponse, sendJson } from '../_lib/http.js';
import { verifyAccessGuard } from '../_lib/security.js';

const DATA_DIR = path.join(process.cwd(), 'data', 'catechism');

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Phương thức không được hỗ trợ.' });
    return;
  }
  if (!process.env.AI_ACCESS_CODE?.trim()) {
    sendJson(res, 503, { error: 'Máy chủ chưa cấu hình AI_ACCESS_CODE để bảo vệ thư viện giáo lý.' });
    return;
  }
  const access = verifyAccessGuard(req);
  if (!access.ok) {
    sendJson(res, access.status ?? 401, { code: access.code, error: access.error });
    return;
  }
  try {
    const url = new URL(req.url || '/api/catechism/library', 'http://localhost');
    const report = JSON.parse(await fs.readFile(path.join(DATA_DIR, 'import-report.json'), 'utf8'));
    const warnings: Array<{ file: string; reason: string }> = report.warnings || [];
    const lessonId = url.searchParams.get('lesson');
    if (lessonId && !/^dbtt-\d{2}$/.test(lessonId)) {
      sendJson(res, 400, { error: 'Mã bài học không hợp lệ.' });
      return;
    }
    if (lessonId) {
      const number = lessonId.slice(-2);
      const lesson = JSON.parse(await fs.readFile(path.join(DATA_DIR, `lesson-${number}.json`), 'utf8'));
      sendJson(res, 200, { ...lesson, reviewWarnings: warnings.filter(w => w.file === lesson.sourceFile).map(w => w.reason) });
      return;
    }
    const files = (await fs.readdir(DATA_DIR)).filter((name) => /^lesson-\d{2}\.json$/.test(name));
    const lessons = await Promise.all(files.map(async (name) => {
      const lesson = JSON.parse(await fs.readFile(path.join(DATA_DIR, name), 'utf8'));
      return { id: lesson.id, bookId: lesson.bookId, lessonNumber: lesson.lessonNumber,
        title: lesson.title, slideCount: lesson.slides.length, reviewStatus: lesson.reviewStatus,
        contentVersion: lesson.contentVersion, reviewWarnings: warnings.filter(w => w.file === lesson.sourceFile).map(w => w.reason) };
    }));
    lessons.sort((a, b) => a.lessonNumber - b.lessonNumber);
    sendJson(res, 200, { books: [{ id: 'den-ban-tiec-thanh', title: 'Đến Bàn Tiệc Thánh' }], lessons });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      sendJson(res, 404, { error: 'Chưa có dữ liệu bài học. Hãy chạy npm run import:catechism.' });
    } else {
      sendJson(res, 500, { error: 'Không thể đọc thư viện giáo lý.' });
    }
  }
}
