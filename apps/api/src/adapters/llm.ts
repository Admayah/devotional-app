export interface TranslationRequest {
  sourceText: string;
  sourceLang: string;
  targetLang: string;
  section: "title" | "reflection" | "prayer" | "share_line";
}

export interface LlmAdapter {
  translate(req: TranslationRequest): Promise<string>;
}

export class FakeLlmAdapter implements LlmAdapter {
  async translate(req: TranslationRequest): Promise<string> {
    console.log(`[FAKE LLM] Translating ${req.section} from ${req.sourceLang} → ${req.targetLang}`);
    return `[${req.targetLang.toUpperCase()} DRAFT] ${req.sourceText}`;
  }
}

export function createLlmAdapter(): LlmAdapter {
  const provider = process.env["LLM_PROVIDER"] ?? "fake";
  if (provider === "fake") return new FakeLlmAdapter();
  throw new Error(`Unknown LLM provider: ${provider}`);
}
