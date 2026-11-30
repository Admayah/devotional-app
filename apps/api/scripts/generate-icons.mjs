import { Resvg } from "@resvg/resvg-js";
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const OUT_DIR = join(process.cwd(), "../pwa/public/icons");
mkdirSync(OUT_DIR, { recursive: true });

function makeSvg(size, maskable) {
  const r = maskable ? 0 : Math.round(size * 0.2);
  const bg = "#C1603A";

  return `<svg width="${size}" height="${size}" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <rect width="100" height="100" rx="${r}" fill="${bg}"/>
  <!-- Flame (outer) -->
  <path fill="white" opacity="0.95" d="M 50 12 C 50 12 82 32 82 56 C 82 74 67 88 50 88 C 33 88 18 74 18 56 C 18 32 50 12 50 12 Z"/>
  <!-- Flame (inner depth) -->
  <path fill="${bg}" opacity="0.45" d="M 50 32 C 50 32 66 46 66 58 C 66 68 59 75 50 75 C 41 75 34 68 34 58 C 34 46 50 32 50 32 Z"/>
</svg>`;
}

for (const [name, size, maskable] of [
  ["icon-192", 192, false],
  ["icon-512", 512, false],
  ["icon-512-maskable", 512, true],
]) {
  const svg = makeSvg(size, maskable);
  const resvg = new Resvg(svg, { fitTo: { mode: "width", value: size } });
  const png = resvg.render().asPng();
  writeFileSync(join(OUT_DIR, `${name}.png`), Buffer.from(png));
  console.log(`✓ ${name}.png  (${size}x${size}${maskable ? ", maskable" : ""})`);
}

console.log(`\nIcons written to: ${OUT_DIR}`);
