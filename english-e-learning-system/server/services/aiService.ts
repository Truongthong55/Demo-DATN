import { GoogleGenAI, ThinkingLevel, type GenerateContentConfig } from '@google/genai';

const DEFAULT_GEMINI_MODEL = 'gemini-4-hydrogen';

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey: string | null = null;

function getGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
}

export interface ExplainWrongQuizAnswerInput {
  quizTitle?: string;
  questionText: string;
  options: Array<{
    optionText: string;
    isCorrect: boolean;
  }>;
  selectedOptionText: string | null;
  correctOptionText: string;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      'AI_CONFIG: Máy chủ chưa cấu hình GEMINI_API_KEY. Vui lòng thiết lập biến môi trường GEMINI_API_KEY ở backend.'
    );
  }

  if (cachedClient && cachedApiKey === apiKey) {
    return cachedClient;
  }

  cachedApiKey = apiKey;
  cachedClient = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  return cachedClient;
}

function extractReadableErrorReason(error: any): string {
  const raw = String(error?.message || error || '').trim();
  if (!raw) return 'Lỗi không xác định';
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.error?.message) {
      return String(parsed.error.message);
    }
  } catch {
    // Not JSON, use raw message
  }
  return raw.slice(0, 220);
}

function buildExplainPrompts(input: ExplainWrongQuizAnswerInput) {
  const optionsFormatted = input.options
    .map((opt, idx) => `${String.fromCharCode(65 + idx)}. ${opt.optionText}`)
    .join('\n');

  const studentAnswerDescription = input.selectedOptionText
    ? `"${input.selectedOptionText}"`
    : '(Bỏ trống - chưa chọn đáp án)';

  const prompt = [
    `Câu hỏi: ${input.questionText}`,
    optionsFormatted,
    `Chọn: ${studentAnswerDescription} | Đúng: "${input.correctOptionText}"`,
  ].join('\n');

  const systemInstruction = [
    'Bạn là gia sư tiếng Anh cho người Việt. Giải thích câu trắc nghiệm làm sai theo ĐÚNG 1 trong 2 mẫu dưới đây.',
    'Quy tắc bắt buộc:',
    '1. Chỉ chọn 1 mẫu phù hợp nhất (MẪU 1 cho Ngữ pháp hoặc MẪU 2 cho Từ vựng/Giao tiếp).',
    '2. Tuyệt đối KHÔNG viết lời chào, lời kết hay chữ "MẪU 1"/"MẪU 2". Bắt đầu ngay bằng "**Chốt nhanh:**".',
    '3. Toàn bộ câu trả lời KHÔNG vượt quá 80 từ. Dùng ký hiệu ngắn gọn (S, V2/ed, V3/ed, ->).',
    '',
    'MẪU 1 (NGỮ PHÁP - Thì, Câu điều kiện, Bị động, Loại từ...):',
    '**Chốt nhanh:** Trong câu có từ khóa **"[từ dấu hiệu]"** -> Cần dùng **[Tên thì / Cấu trúc ngữ pháp]**.',
    '* **Lỗi sai:** Bạn chọn **"[Đáp án sai]"** (sai vì [lý do ngắn gọn]; nếu bỏ trống ghi: Bạn bỏ trống câu này nên không được điểm).',
    '* **Đáp án đúng:** **"[Đáp án đúng]"** (đúng cấu trúc chuẩn).',
    '* **Công thức:** `[Công thức ngắn gọn dùng S, V2/ed, V3/ed...]`',
    '* **Ví dụ:** *[1 câu ví dụ ngắn, in đậm từ khóa]* ([Dịch nghĩa ngắn gọn]).',
    '',
    'MẪU 2 (TỪ VỰNG / GIAO TIẾP):',
    '**Chốt nhanh:** Ngữ cảnh câu đang nói về **[chủ đề/tình huống của câu]**.',
    '* **Lỗi sai:** Bạn chọn **"[Đáp án sai]"** – từ này nghĩa là *[nghĩa của từ sai]*, không hợp ngữ cảnh (nếu bỏ trống ghi: Bạn bỏ trống câu này nên không được điểm).',
    '* **Đáp án đúng:** **"[Đáp án đúng]"** – cụm này nghĩa là *[nghĩa chuẩn]*, tự nhiên nhất trong tình huống này.',
    '* **Mẹo nhớ:** Ghi nhớ cả cụm **`[Cụm từ cố định/Thành ngữ]`** thay vì học từ lẻ.',
    '* **Ví dụ:** *[1 câu ví dụ ngắn, in đậm từ khóa]* ([Dịch nghĩa ngắn gọn]).',
  ].join('\n');

  return { prompt, systemInstruction };
}

function buildGenerateConfig(model: string, systemInstruction: string): GenerateContentConfig {
  const config: GenerateContentConfig = {
    systemInstruction,
  };

  if (model.startsWith('gemini-4-') || model.startsWith('gemini-3')) {
    config.thinkingConfig = {
      thinkingLevel: ThinkingLevel.LOW,
    };
  }

  return config;
}

function isTransientError(error: any): boolean {
  const status = error?.status || error?.statusCode;
  const rawMessage = String(error?.message || error || '');
  return (
    status === 500 ||
    status === 503 ||
    rawMessage.includes('UNAVAILABLE') ||
    rawMessage.includes('fetch failed') ||
    rawMessage.includes('ECONNRESET') ||
    rawMessage.includes('ETIMEDOUT')
  );
}

function mapGeminiError(error: any, model: string): Error {
  const rawMessage = String(error?.message || error || '');
  if (rawMessage.startsWith('AI_CONFIG:') || rawMessage.startsWith('AI_ERROR:')) {
    return error instanceof Error ? error : new Error(rawMessage);
  }

  const status = error?.status || error?.statusCode;
  if (
    status === 400 ||
    status === 403 ||
    rawMessage.includes('API_KEY_INVALID') ||
    rawMessage.includes('PERMISSION_DENIED')
  ) {
    return new Error(
      'AI_CONFIG: GEMINI_API_KEY không hợp lệ hoặc không có quyền truy cập model. Vui lòng kiểm tra lại cấu hình key trên máy chủ.'
    );
  }

  if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return new Error(
      'AI_QUOTA: Hệ thống AI đang quá tải hoặc vượt giới hạn miễn phí tạm thời. Vui lòng thử lại sau ít phút.'
    );
  }

  if (status === 404 || rawMessage.includes('NOT_FOUND')) {
    return new Error(
      `AI_ERROR: Model "${model}" không khả dụng với API key hiện tại (${extractReadableErrorReason(error)}).`
    );
  }

  console.error('Gemini AI explain error:', error);
  return new Error(
    `AI_ERROR: Không thể kết nối dịch vụ Gemini AI lúc này (${extractReadableErrorReason(error)}). Vui lòng thử lại sau.`
  );
}

export const aiService = {
  async explainWrongQuizAnswer(input: ExplainWrongQuizAnswerInput): Promise<string> {
    const ai = getGeminiClient();
    const model = getGeminiModel();
    const { prompt, systemInstruction } = buildExplainPrompts(input);
    const config = buildGenerateConfig(model, systemInstruction);

    const maxAttempts = 2;
    let lastError: any = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config,
        });

        const explanation = response.text?.trim();
        if (!explanation) {
          throw new Error('AI_ERROR: AI không trả về nội dung giải thích. Vui lòng thử lại.');
        }

        return explanation;
      } catch (error: any) {
        lastError = error;
        if (isTransientError(error) && attempt < maxAttempts) {
          await new Promise((resolve) => setTimeout(resolve, 600));
          continue;
        }
        break;
      }
    }

    throw mapGeminiError(lastError, model);
  },

  async explainWrongQuizAnswerStream(
    input: ExplainWrongQuizAnswerInput,
    onChunk: (chunkText: string) => void
  ): Promise<string> {
    const ai = getGeminiClient();
    const model = getGeminiModel();
    const { prompt, systemInstruction } = buildExplainPrompts(input);
    const config = buildGenerateConfig(model, systemInstruction);

    const maxAttempts = 2;
    let lastError: any = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      let fullText = '';
      try {
        const stream = await ai.models.generateContentStream({
          model,
          contents: prompt,
          config,
        });

        for await (const chunk of stream) {
          const text = chunk.text;
          if (text) {
            fullText += text;
            onChunk(text);
          }
        }

        const trimmed = fullText.trim();
        if (!trimmed) {
          throw new Error('AI_ERROR: AI không trả về nội dung giải thích. Vui lòng thử lại.');
        }

        return trimmed;
      } catch (error: any) {
        lastError = error;
        if (!fullText && isTransientError(error) && attempt < maxAttempts) {
          await new Promise((resolve) => setTimeout(resolve, 600));
          continue;
        }
        break;
      }
    }

    throw mapGeminiError(lastError, model);
  },
};