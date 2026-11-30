import { Resvg } from "@resvg/resvg-js";

// ── Types ─────────────────────────────────────────────────────────────────────

type OgStyle = "terracotta" | "ivory" | "night";

export interface OgImageOptions {
  style: OgStyle;
  appName: string;
  scriptureRef: string;
  title: string;
  shareLine: string;
}

// ── Cache ─────────────────────────────────────────────────────────────────────

const cache = new Map<string, { buf: Buffer; at: number }>();
const CACHE_TTL = 60 * 60 * 1000; // 1 hour

function cacheKey(opts: OgImageOptions): string {
  return `${opts.style}|${opts.scriptureRef}|${opts.title}|${opts.shareLine}`;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function wrap(text: string, maxChars: number, maxLines: number): string[] {
  if (!text.trim()) return [];
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let cur = "";

  for (const word of words) {
    if (lines.length >= maxLines) break;
    const next = cur ? `${cur} ${word}` : word;
    if (next.length <= maxChars) {
      cur = next;
    } else {
      if (cur) lines.push(cur);
      cur = word.slice(0, maxChars);
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);

  // Ellipsis when truncated
  if (lines.join(" ").replace(/…$/, "").length < text.trim().length) {
    const last = lines[lines.length - 1];
    if (last) lines[lines.length - 1] = last.slice(0, maxChars - 1) + "…";
  }
  return lines;
}

// ── Theme colours ─────────────────────────────────────────────────────────────

const THEMES: Record<OgStyle, { bg: string; textPrimary: string; textMuted: string; accent: string; accentBar: string }> = {
  terracotta: {
    bg: "#C1603A",
    textPrimary: "#FFFFFF",
    textMuted: "#FFE0D0",
    accent: "rgba(255,255,255,0.18)",
    accentBar: "rgba(255,255,255,0.45)",
  },
  ivory: {
    bg: "#FAF5EC",
    textPrimary: "#1A1209",
    textMuted: "#6B5744",
    accent: "rgba(193,96,58,0.08)",
    accentBar: "#C1603A",
  },
  night: {
    bg: "#1A1209",
    textPrimary: "#FAF5EC",
    textMuted: "#9A8775",
    accent: "rgba(193,96,58,0.15)",
    accentBar: "#C1603A",
  },
};

// ── SVG builder ───────────────────────────────────────────────────────────────

function buildSvg(opts: OgImageOptions): string {
  const t = THEMES[opts.style];
  const appLabel = esc(opts.appName.toUpperCase());
  const scriptureRef = esc(opts.scriptureRef);

  // Title: 2 lines max, ~28 chars per line (at 60px Georgia on 1200w with 80px padding each side = 1040px usable)
  const titleLines = wrap(opts.title, 28, 2);
  const shareLines = wrap(opts.shareLine || opts.title, 58, 2);

  const TITLE_Y = 230;
  const TITLE_LH = 76;
  const afterTitle = TITLE_Y + titleLines.length * TITLE_LH;
  const SHARE_Y = Math.max(afterTitle + 48, 390);
  const SHARE_LH = 38;

  const titleSvg = titleLines
    .map((line, i) =>
      `  <text x="80" y="${TITLE_Y + i * TITLE_LH}" font-family="Georgia, 'Times New Roman', serif" font-size="60" font-weight="600" fill="${t.textPrimary}">${esc(line)}</text>`,
    )
    .join("\n");

  const shareSvg = shareLines
    .map((line, i) =>
      `  <text x="80" y="${SHARE_Y + i * SHARE_LH}" font-family="Arial, Helvetica, sans-serif" font-size="26" fill="${t.textMuted}">${esc(line)}</text>`,
    )
    .join("\n");

  return `<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <!-- Background -->
  <rect width="1200" height="630" fill="${t.bg}"/>

  <!-- Decorative circles -->
  <circle cx="1130" cy="80" r="200" fill="${t.accent}"/>
  <circle cx="1130" cy="80" r="140" fill="${t.accent}"/>

  <!-- Top accent bar -->
  <rect x="80" y="68" width="72" height="4" rx="2" fill="${t.accentBar}"/>

  <!-- App name -->
  <text x="80" y="108" font-family="Arial, Helvetica, sans-serif" font-size="18" font-weight="600" letter-spacing="5" fill="${t.textMuted}">${appLabel}</text>

  <!-- Scripture reference -->
  <text x="80" y="160" font-family="Arial, Helvetica, sans-serif" font-size="24" fill="${t.textMuted}">${scriptureRef}</text>

  <!-- Title -->
${titleSvg}

  <!-- Share line -->
${shareSvg}

  <!-- Bottom domain -->
  <text x="80" y="578" font-family="Arial, Helvetica, sans-serif" font-size="18" letter-spacing="1" fill="${t.textMuted}">daily-word.app</text>
</svg>`;
}

// ── Public API ────────────────────────────────────────────────────────────────

export async function generateOgImage(opts: OgImageOptions): Promise<Buffer> {
  const key = cacheKey(opts);
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < CACHE_TTL) return cached.buf;

  const svg = buildSvg(opts);

  const resvg = new Resvg(svg, {
    font: {
      loadSystemFonts: true,
      defaultFontFamily: "Arial",
      serifFamily: "Georgia",
      sansSerifFamily: "Arial",
    },
    fitTo: { mode: "original" },
  });

  const rendered = resvg.render();
  const buf = Buffer.from(rendered.asPng());

  cache.set(key, { buf, at: Date.now() });
  return buf;
}
