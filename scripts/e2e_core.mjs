import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import JSZip from 'jszip';

const port = Number(process.env.E2E_PORT || 4177);
const base = `http://127.0.0.1:${port}`;
const candidates = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
const executablePath = candidates.find((path) => path && existsSync(path));
if (!executablePath) throw new Error('Không tìm thấy Chrome. Đặt CHROME_PATH để chạy E2E.');

const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', ...(process.env.E2E_PREVIEW === '1' ? ['preview'] : []), '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
  cwd: process.cwd(), stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, NODE_ENV: 'test' },
});
let serverOutput = '';
server.stdout.on('data', (part) => { serverOutput += String(part); });
server.stderr.on('data', (part) => { serverOutput += String(part); });
let browser;
try {
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    if (server.exitCode !== null) throw new Error(`Vite dừng sớm: ${serverOutput.slice(-800)}`);
    try { const response = await fetch(base, { signal: AbortSignal.timeout(1000) }); if (response.ok) { ready = true; break; } } catch { /* wait */ }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  if (!ready) throw new Error(`Vite không khởi động: ${serverOutput.slice(-800)}`);

  browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox'] });
  const context = await browser.newContext({ viewport: { width: 1365, height: 900 } });
  const page = await context.newPage();
  page.on('dialog', (dialog) => void dialog.accept());
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.goto(base);
  await page.getByTestId('nav-lessons').click();

  // Create a full lesson; switch sections before autosave, then verify persistence.
  await page.getByRole('button', { name: 'Tạo bài học' }).click();
  await page.getByLabel('Số bài *').fill('21');
  await page.getByLabel('Tên bài *').fill('Tôn kính Danh Thiên Chúa');
  await page.getByRole('button', { name: /Lời Chúa/ }).click();
  await page.getByLabel('Nội dung Lời Chúa').fill('Ngươi không được dùng Danh Đức Chúa, Thiên Chúa của ngươi, một cách bất xứng. Thiên Chúa dạy chúng ta kính trọng Danh Người.');
  await page.getByLabel('Trích dẫn Kinh Thánh').fill('Xh 20,7');
  await page.getByRole('button', { name: /Bài học/ }).click();
  await page.getByRole('button', { name: /Thêm câu hỏi/ }).click();
  await page.getByLabel('Số câu').fill('078');
  await page.getByLabel('H. Câu hỏi').fill('Ta phải tôn kính Danh Thiên Chúa thế nào?');
  await page.getByLabel('T. Trả lời').fill('Ta phải tôn kính Danh Thiên Chúa bằng lời nói và việc làm.');
  await page.getByRole('status').filter({ hasText: 'Đã lưu' }).waitFor();
  await page.getByRole('button', { name: /Xem bài học/ }).click();
  assert.equal(await page.getByText('Xh 20,7').count(), 1);
  await page.getByRole('button', { name: 'Thư viện', exact: true }).click();

  // A second saved lesson plus a partial draft exercise list and recovery paths.
  await page.getByRole('button', { name: 'Tạo bài học' }).click();
  await page.getByLabel('Số bài *').fill('22');
  await page.getByLabel('Tên bài *').fill('Yêu mến Thiên Chúa');
  await page.getByRole('button', { name: /Ý chính/ }).click();
  await page.getByRole('button', { name: /Thêm ý/ }).click();
  await page.getByLabel('Ý chính 1').fill('Thiên Chúa yêu thương chúng ta và mời gọi chúng ta đáp lại bằng lời cầu nguyện và việc làm tốt mỗi ngày.');
  await page.getByRole('status').filter({ hasText: 'Đã lưu' }).waitFor();
  await page.getByRole('button', { name: 'Thư viện', exact: true }).click();
  await page.getByRole('button', { name: 'Tạo bài học' }).click();
  await page.getByLabel('Số bài *').fill('23');
  await page.reload();
  await page.getByTestId('nav-lessons').click();
  await page.getByText('Bản nháp chưa lưu').waitFor();
  await page.getByRole('button', { name: 'Bài 23' }).click();
  assert.equal(await page.getByLabel('Số bài *').inputValue(), '23');
  await page.getByLabel('Tên bài *').fill('Bài khôi phục');
  await page.getByRole('status').filter({ hasText: 'Đã lưu' }).waitFor();
  await page.getByRole('button', { name: 'Thư viện', exact: true }).click();
  await page.reload();
  await page.getByTestId('nav-lessons').click();
  await page.getByRole('checkbox', { name: 'Chọn bài 21' }).check();
  await page.getByRole('checkbox', { name: 'Chọn bài 22' }).check();

  let generateCalls = 0;
  await page.route('**/api/ai/generate', async (route) => {
    generateCalls++;
    const request = route.request().postDataJSON();
    assert.equal(request.extractedPages.length, 2);
    assert.equal(request.config.totalQuestions, 10);
    assert.equal(request.config.easyCount, 5);
    assert.equal(request.config.mediumCount, 3);
    assert.equal(request.config.hardCount, 2);
    const source = request.extractedPages[0].blocks[0];
    const diffs = ['Dễ', 'Dễ', 'Dễ', 'Dễ', 'Dễ', 'Trung bình', 'Trung bình', 'Trung bình', 'Khó', 'Khó'];
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({
      sufficientContent: true, insufficientReason: '', suggestedMaxQuestions: 10,
      questions: diffs.map((difficulty, idx) => ({
        content: idx === 0 ? 'Ta phải tôn kính Danh Thiên Chúa bằng cách nào?' : `Câu hỏi Bài 21 số ${idx + 1} (${difficulty})?`,
        optionA: 'Bằng lời nói và việc làm',
        optionB: 'Chỉ trong nhà thờ', optionC: 'Không cần quan tâm', optionD: 'Chỉ trong ngày lễ', correctAnswer: 'A',
        explanation: 'Bài học dạy tôn kính Danh Thiên Chúa bằng lời nói và việc làm.', difficulty, sourcePage: 1,
        sourceBlockId: source.id, sourceExcerpt: source.text.slice(0, 100), reviewStatus: idx === 0 ? 'needs_review' : 'verified', evidenceVerified: idx !== 0,
      })),
    }) });
  });
  await page.getByRole('button', { name: /Tạo câu hỏi bằng AI \(2\)/ }).click();
  await page.getByRole('button', { name: 'Tạo câu hỏi bằng AI' }).click();
  await page.getByTestId('ai-question-card-0').waitFor();
  await page.getByTestId('ai-question-card-9').waitFor();
  await page.getByTestId('view-source-btn-0').click();
  await page.getByTestId('source-evidence-modal').waitFor();
  await page.getByRole('button', { name: 'Đóng xem nguồn' }).click();
  await page.getByTestId('ai-question-card-0').getByRole('button', { name: 'Cần kiểm tra' }).click();
  await page.getByTestId('ai-q-content-0').fill('Theo bài học, ta tôn kính Danh Thiên Chúa thế nào?');
  await page.reload();
  await page.getByTestId('nav-lessons').click();
  await page.getByRole('checkbox', { name: 'Chọn bài 21' }).check();
  await page.getByRole('checkbox', { name: 'Chọn bài 22' }).check();
  await page.getByRole('button', { name: /Tạo câu hỏi bằng AI \(2\)/ }).click();
  await page.getByTestId('ai-question-card-0').waitFor();
  assert.equal(await page.getByTestId('ai-q-content-0').inputValue(), 'Theo bài học, ta tôn kính Danh Thiên Chúa thế nào?');
  await page.getByTestId('ai-save-and-play-btn').click();
  await page.getByRole('dialog', { name: 'Cài đặt trò chơi ABCD' }).waitFor();
  await page.getByRole('button', { name: 'Bắt đầu' }).click();
  await page.getByTestId('presentation-question-content').waitFor();
  assert.equal(await page.getByTestId('correct-indicator-A').count(), 0);
  await page.getByTestId('btn-reveal-answer-main').click();
  await page.getByTestId('correct-indicator-A').waitFor();
  assert.equal(generateCalls, 1);
  assert.deepEqual(pageErrors, []);
  console.log('E2E: tạo bài, autosave, khôi phục, chọn nhiều bài, AI review/save, chơi ABCD: PASS');

  await page.reload();
  await page.getByTestId('nav-lessons').click();
  await page.getByRole('checkbox', { name: 'Chọn bài 21' }).check();
  await page.getByRole('checkbox', { name: 'Chọn bài 22' }).check();
  let slideCalls = 0;
  await page.route('**/api/ai/slides', async (route) => {
    slideCalls++;
    const request = route.request().postDataJSON();
    assert.equal(request.lessons.length, 2);
    const outline = [0, 1, 2].map((index) => ({ title: `Slide ${index + 1}`, purpose: 'Giúp thiếu nhi hiểu bài', sourceLessonId: request.lessons[index % 2].id }));
    const slides = outline.map((item, index) => ({ title: item.title, body: 'Thiên Chúa yêu thương chúng ta và mời gọi việc làm tốt.',
      sourceLessonId: item.sourceLessonId, sourceExcerpt: request.lessons[index % 2].text.slice(0, 60) }));
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(request.action === 'outline' ? { outline } : { slides }) });
  });
  await page.route('**/api/ai/illustration', async (route) => {
    const request = route.request().postDataJSON();
    const svgB64 = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" width="640" height="480"><rect width="640" height="480" fill="#EFF6FF"/><circle cx="320" cy="240" r="90" fill="#2563EB"/></svg>', 'utf8').toString('base64');
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        illustrations: (request.items || []).map((item) => ({
          id: item.id,
          imageDataUrl: `data:image/svg+xml;base64,${svgB64}`,
          altText: `Minh họa ${item.title}`,
        })),
      }),
    });
  });
  await page.getByRole('button', { name: 'Tạo PowerPoint (2)' }).click();
  await page.getByRole('button', { name: 'Tạo từ 2 bài đã chọn' }).click();
  await page.getByLabel('Số slide').fill('3');
  await page.getByRole('button', { name: 'AI tạo dàn ý' }).click();
  await page.getByRole('heading', { name: 'Duyệt dàn ý' }).waitFor();
  await page.getByLabel('Tiêu đề').first().fill('Lời Chúa và tình yêu');
  await page.getByRole('button', { name: 'Duyệt dàn ý' }).click();
  await page.getByRole('button', { name: 'AI tạo nội dung slide' }).click();
  await page.getByRole('button', { name: 'Slide 1' }).waitFor();
  await page.getByLabel('Nội dung').fill('Thiên Chúa yêu thương chúng ta.');
  await page.getByRole('button', { name: 'Xem trước' }).click();
  const pptxDownloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Tải PowerPoint (.pptx)' }).click();
  const pptxDownload = await pptxDownloadPromise;
  assert.match(pptxDownload.suggestedFilename(), /\.pptx$/);
  const pptxZip = await JSZip.loadAsync(readFileSync(await pptxDownload.path()));
  const pptxXml = await pptxZip.file('ppt/slides/slide1.xml').async('string');
  assert.match(pptxXml, /Thiên Chúa yêu thương chúng ta/);
  assert.equal(slideCalls, 2);
  await page.getByRole('button', { name: 'Chỉnh sửa' }).click();
  await page.getByLabel('Nội dung').fill('Thiên Chúa mời gọi chúng ta yêu thương.');
  await page.getByRole('button', { name: /Danh sách bản nháp/ }).click();
  await page.getByRole('button', { name: 'Mở' }).first().click();
  assert.equal(await page.getByLabel('Nội dung').inputValue(), 'Thiên Chúa mời gọi chúng ta yêu thương.');
  console.log('E2E: dàn ý AI → duyệt → sửa slide → xem trước → tải PPTX: PASS');

  await page.reload();
  await page.getByRole('button', { name: 'Sao lưu dữ liệu' }).click();
  const backupDownloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Tải bản sao lưu JSON' }).click();
  const backupDownload = await backupDownloadPromise;
  const backupPath = await backupDownload.path();
  const backupPayload = JSON.parse(readFileSync(backupPath, 'utf8'));
  assert.ok(backupPayload.collections.lessons.length >= 3);
  assert.ok(backupPayload.collections.quizzes.length >= 1);
  assert.ok(backupPayload.collections.slideDecks.length >= 1);
  await page.getByLabel('Chọn file sao lưu').setInputFiles(backupPath);
  await page.getByText(/trùng ID/).first().waitFor();
  await page.getByRole('button', { name: 'Nhập dữ liệu' }).click();
  await page.getByTestId('nav-lessons').click();
  await page.getByRole('checkbox', { name: 'Chọn bài 21' }).waitFor();
  console.log('E2E: xuất toàn bộ JSON, xem trước trùng ID, nhập gộp: PASS');

  const errorContext = await browser.newContext({ viewport: { width: 1365, height: 900 } });
  const errorPage = await errorContext.newPage();
  await errorPage.goto(base);
  await errorPage.getByTestId('nav-lessons').click();
  await errorPage.getByRole('button', { name: 'Tạo bài học' }).click();
  await errorPage.getByLabel('Số bài *').fill('1');
  await errorPage.getByLabel('Tên bài *').fill('Bài kiểm tra lỗi mạng');
  await errorPage.getByRole('button', { name: /Ý chính/ }).click();
  await errorPage.getByRole('button', { name: /Thêm ý/ }).click();
  await errorPage.getByLabel('Ý chính 1').fill('Thiên Chúa yêu thương con người và mời gọi mọi người yêu thương nhau qua những việc làm tốt trong đời sống hằng ngày.');
  await errorPage.getByRole('status').filter({ hasText: 'Đã lưu' }).waitFor();
  await errorPage.getByRole('button', { name: 'Thư viện', exact: true }).click();
  await errorPage.getByRole('checkbox', { name: 'Chọn bài 1' }).check();
  await errorPage.route('**/api/ai/generate', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    await route.fulfill({ status: 429, contentType: 'application/json', body: JSON.stringify({ code: 'RATE_LIMIT_EXCEEDED', error: 'Vui lòng thử lại sau.' }) });
  });
  await errorPage.getByRole('button', { name: /Tạo câu hỏi bằng AI \(1\)/ }).click();
  await errorPage.getByLabel('Số câu hỏi').fill('1');
  await errorPage.getByRole('button', { name: 'Tạo câu hỏi bằng AI' }).click();
  await errorPage.getByRole('button', { name: 'Đang tạo…' }).waitFor();
  await errorPage.getByRole('alert').filter({ hasText: 'Vui lòng thử lại sau.' }).waitFor();
  assert.equal(await errorPage.getByTestId('ai-question-card-0').count(), 0);
  await errorContext.close();
  console.log('E2E: API chậm/429 giữ dữ liệu bài học và báo lỗi rõ ràng: PASS');

  // Sessions created by older versions retain their records and open in the 2D renderers.
  if (process.env.E2E_PREVIEW !== '1') {
    for (const [mode, viewId] of [['mystery-tiles', 'mystery-tiles-view'], ['lucky-wheel', 'lucky-wheel-view'], ['mount-sinai', 'mount-sinai-view']]) {
      const legacyContext = await browser.newContext({ viewport: { width: 1365, height: 900 } });
      const legacyPage = await legacyContext.newPage();
      await legacyPage.goto(base);
      await legacyPage.getByText('Bé tìm hiểu về Chúa Giêsu').first().waitFor();
      await legacyPage.evaluate(async (gameMode) => {
        const { db } = await import('/src/database/db.ts');
        const { useGameStore } = await import('/src/stores/gameStore.ts');
        const quiz = await db.quizzes.toCollection().first();
        if (!quiz) throw new Error('Thiếu bộ câu hỏi mẫu');
        const questions = await db.questions.where('quizId').equals(quiz.id).toArray();
        useGameStore.getState().startGame({ ...quiz, questions }, { ...useGameStore.getState().settings,
          gameMode, timePerQuestion: 0, surpriseGift: { ...useGameStore.getState().settings.surpriseGift, enabled: false } });
      }, mode);
      await legacyPage.reload();
      await legacyPage.getByRole('button', { name: 'Tiếp tục chơi' }).click();
      await legacyPage.getByTestId(viewId).waitFor();
      await legacyContext.close();
    }
    console.log('E2E: khôi phục ba kiểu phiên trò chơi cũ bằng renderer 2D: PASS');
  }
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
