export interface TtsLine {
  text: string;
  spokenText?: string;
  soundsLike?: string;
}

export interface TtsResult {
  audioBuffer: Buffer;
  durationMs: number;
}

export interface TtsAdapter {
  synthesize(lines: TtsLine[], lang: string, voiceId: string): Promise<TtsResult>;
}

export class FakeTtsAdapter implements TtsAdapter {
  async synthesize(lines: TtsLine[]): Promise<TtsResult> {
    const wordCount = lines.reduce((acc, l) => acc + l.text.split(" ").length, 0);
    const durationMs = wordCount * 300;
    console.log(`[FAKE TTS] Synthesizing ${lines.length} lines (~${durationMs}ms audio)`);
    return { audioBuffer: Buffer.alloc(1024), durationMs };
  }
}

export function createTtsAdapter(): TtsAdapter {
  const provider = process.env["TTS_PROVIDER"] ?? "fake";
  if (provider === "fake") return new FakeTtsAdapter();
  throw new Error(`Unknown TTS provider: ${provider}`);
}
