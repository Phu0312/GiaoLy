import { GroqApiError } from '../groqClient.js';
import { GeminiVisionAdapter } from './geminiVisionAdapter.js';
import { MistralOcrAdapter } from './mistralOcrAdapter.js';
import {
  ConcreteOcrProvider,
  DocumentAdapterCallOptions,
  DocumentPageImageInput,
  DocumentReaderAdapter,
  DocumentReadMetrics,
  DocumentReadResult,
  ExtractedPage,
  OcrProviderPreference,
} from './types.js';

export interface ProviderComparisonEntry {
  provider: ConcreteOcrProvider;
  configured: boolean;
  ok: boolean;
  page?: ExtractedPage;
  metrics?: DocumentReadMetrics;
  error?: string;
}

export interface ProviderComparisonResponse {
  pageNumber: number;
  mistral: ProviderComparisonEntry;
  gemini: ProviderComparisonEntry;
  recommendedProvider: ConcreteOcrProvider | null;
  summaryVi: string;
}

export class DocumentReaderProvider {
  private readonly mistral: DocumentReaderAdapter;
  private readonly gemini: DocumentReaderAdapter;
  private readonly defaultPreference: OcrProviderPreference;

  constructor(deps?: {
    mistralAdapter?: DocumentReaderAdapter;
    geminiAdapter?: DocumentReaderAdapter;
    env?: NodeJS.ProcessEnv;
  }) {
    const env = deps?.env ?? process.env;
    this.mistral = deps?.mistralAdapter ?? new MistralOcrAdapter(env);
    this.gemini = deps?.geminiAdapter ?? new GeminiVisionAdapter(env);
    const rawPref = (env.DOCUMENT_OCR_PROVIDER || 'auto').trim().toLowerCase();
    this.defaultPreference =
      rawPref === 'mistral' || rawPref === 'gemini' ? rawPref : 'auto';
  }

  hasAnyConfiguredProvider(): boolean {
    return this.mistral.isConfigured() || this.gemini.isConfigured();
  }

  async readPage(
    input: DocumentPageImageInput,
    preference?: OcrProviderPreference,
    options?: DocumentAdapterCallOptions
  ): Promise<DocumentReadResult | null> {
    const mode = preference ?? this.defaultPreference;

    if (mode === 'mistral') {
      return this.mistral.readPage(input, options);
    }
    if (mode === 'gemini') {
      return this.gemini.readPage(input, options);
    }

    const mistralReady = this.mistral.isConfigured();
    const geminiReady = this.gemini.isConfigured();

    if (!mistralReady && !geminiReady) {
      return null;
    }

    if (mistralReady && !geminiReady) {
      return this.mistral.readPage(input, options);
    }

    if (!mistralReady && geminiReady) {
      return this.gemini.readPage(input, options);
    }

    // Both configured in 'auto': try Mistral OCR first, verify Vietnamese quality >= 60.
    // Never settle for significantly lower Vietnamese quality if the backup adapter reads better.
    let firstResult: DocumentReadResult | null = null;
    let firstError: unknown = null;

    try {
      firstResult = await this.mistral.readPage(input, options);
      if (firstResult.metrics.vietnameseQualityScore >= 60) {
        return firstResult;
      }
    } catch (err) {
      firstError = err;
    }

    try {
      const secondResult = await this.gemini.readPage(input, options);
      if (!firstResult) return secondResult;

      return secondResult.metrics.vietnameseQualityScore >=
        firstResult.metrics.vietnameseQualityScore
        ? secondResult
        : firstResult;
    } catch (secondErr) {
      if (firstResult) return firstResult;
      throw firstError ?? secondErr;
    }
  }

  async compareProviders(
    input: DocumentPageImageInput,
    options?: DocumentAdapterCallOptions
  ): Promise<ProviderComparisonResponse> {
    const runAdapter = async (
      adapter: DocumentReaderAdapter
    ): Promise<ProviderComparisonEntry> => {
      if (!adapter.isConfigured()) {
        return {
          provider: adapter.id,
          configured: false,
          ok: false,
          error:
            adapter.id === 'mistral'
              ? 'Chưa cấu hình MISTRAL_API_KEY.'
              : 'Chưa cấu hình GEMINI_API_KEY.',
        };
      }
      try {
        const res = await adapter.readPage(input, options);
        return {
          provider: adapter.id,
          configured: true,
          ok: true,
          page: res.page,
          metrics: res.metrics,
        };
      } catch (err) {
        const msg =
          err instanceof GroqApiError
            ? err.userMessageVi
            : 'Không thể đọc trang bằng dịch vụ này.';
        return {
          provider: adapter.id,
          configured: true,
          ok: false,
          error: msg,
        };
      }
    };

    const [mistral, gemini] = await Promise.all([
      runAdapter(this.mistral),
      runAdapter(this.gemini),
    ]);

    let recommendedProvider: ConcreteOcrProvider | null = null;
    let summaryVi = 'Chưa có dịch vụ OCR chuyên dụng nào được cấu hình hoặc đọc thành công.';

    if (mistral.ok && gemini.ok && mistral.metrics && gemini.metrics) {
      const qM = mistral.metrics.vietnameseQualityScore;
      const qG = gemini.metrics.vietnameseQualityScore;
      // Accuracy-first rule: never pick the faster service if quality is noticeably lower (> 5 points)
      if (Math.abs(qM - qG) > 5) {
        recommendedProvider = qM > qG ? 'mistral' : 'gemini';
        summaryVi = `${recommendedProvider === 'mistral' ? 'Mistral OCR' : 'Gemini Vision'} đọc tiếng Việt có dấu chính xác hơn (${Math.max(qM, qG)}% so với ${Math.min(qM, qG)}%).`;
      } else {
        recommendedProvider =
          mistral.metrics.durationMs <= gemini.metrics.durationMs
            ? 'mistral'
            : 'gemini';
        summaryVi = `Hai dịch vụ cho độ chính xác tương đương (~${qM}% vs ~${qG}%), ${recommendedProvider === 'mistral' ? 'Mistral OCR' : 'Gemini Vision'} phản hồi nhanh hơn.`;
      }
    } else if (mistral.ok) {
      recommendedProvider = 'mistral';
      summaryVi = 'Chỉ Mistral OCR đọc thành công trang thử nghiệm.';
    } else if (gemini.ok) {
      recommendedProvider = 'gemini';
      summaryVi = 'Chỉ Gemini Vision đọc thành công trang thử nghiệm.';
    }

    return {
      pageNumber: input.pageNumber,
      mistral,
      gemini,
      recommendedProvider,
      summaryVi,
    };
  }
}
