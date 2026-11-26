import { z } from 'zod';
import { ApiRequest, ApiResponse, parseJsonBody, sendJson, verifyRequestMethodAndOrigin } from '../_lib/http.js';
import { getHashedClientIdentity, RateLimiter, sharedRateLimiter, verifyAccessGuard } from '../_lib/security.js';

const requestSchema = z.object({
  text: z.string().trim().min(2).max(800),
  voice: z.enum(['vi-VN-HoaiMyNeural', 'vi-VN-NamMinhNeural']),
});
function escapeXml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}
interface Deps { rateLimiter?: RateLimiter; accessCodeOverride?: string; fetchImpl?: typeof fetch; key?: string; region?: string }
export function createNarrationHandler(deps: Deps = {}) {
  const limiter = deps.rateLimiter ?? sharedRateLimiter;
  return async (req: ApiRequest, res: ApiResponse): Promise<void> => {
    if (!verifyRequestMethodAndOrigin(req, res)) return;
    const access = verifyAccessGuard(req, deps.accessCodeOverride);
    if (!access.ok) { sendJson(res, access.status ?? 401, { code: access.code, error: access.error }); return; }
    const key = deps.key ?? process.env.AZURE_SPEECH_KEY;
    const region = deps.region ?? process.env.AZURE_SPEECH_REGION;
    if (!key || !region) { sendJson(res, 503, { code: 'SPEECH_NOT_CONFIGURED', error: 'Chưa cấu hình giọng đọc AI. Thêm AZURE_SPEECH_KEY và AZURE_SPEECH_REGION trên máy chủ, hoặc tải tệp âm thanh riêng cho từng cảnh.' }); return; }
    if (!/^[a-z0-9-]{2,32}$/.test(region)) { sendJson(res, 500, { code: 'SPEECH_REGION_INVALID', error: 'Vùng Azure Speech không hợp lệ.' }); return; }
    const identity = getHashedClientIdentity(req);
    const allowed = await limiter.checkAndAcquire(identity);
    if (!allowed.allowed) { sendJson(res, 429, { code: 'RATE_LIMIT_EXCEEDED', error: 'Đã vượt hạn mức giọng đọc. Vui lòng thử lại sau.' }); return; }
    try {
      const body = await parseJsonBody(req, 3000);
      if (!body.ok) { sendJson(res, body.status, { code: body.code, error: body.error }); return; }
      const parsed = requestSchema.safeParse(body.data);
      if (!parsed.success) { sendJson(res, 400, { code: 'VALIDATION_ERROR', error: 'Lời đọc hoặc giọng đọc không hợp lệ.' }); return; }
      const { text, voice } = parsed.data;
      const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="vi-VN"><voice name="${voice}">${escapeXml(text)}</voice></speak>`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 45000);
      try {
        const response = await (deps.fetchImpl ?? fetch)(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
          method: 'POST', signal: controller.signal,
          headers: { 'Ocp-Apim-Subscription-Key': key, 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'audio-16khz-128kbitrate-mono-mp3', 'User-Agent': 'LittleFaithVideo' },
          body: ssml,
        });
        if (!response.ok) { sendJson(res, 502, { code: 'SPEECH_UPSTREAM_ERROR', error: `Dịch vụ giọng đọc không phản hồi (HTTP ${response.status}).` }); return; }
        const bytes = Buffer.from(await response.arrayBuffer());
        if (!bytes.length || bytes.length > 2_500_000) { sendJson(res, 502, { code: 'SPEECH_OUTPUT_INVALID', error: 'Âm thanh trả về không hợp lệ hoặc quá lớn.' }); return; }
        sendJson(res, 200, { audioDataUrl: `data:audio/mpeg;base64,${bytes.toString('base64')}` });
      } finally { clearTimeout(timeout); }
    } catch {
      sendJson(res, 502, { code: 'SPEECH_CONNECTION_ERROR', error: 'Không kết nối được dịch vụ giọng đọc.' });
    } finally { limiter.release(identity); }
  };
}
export default createNarrationHandler();
