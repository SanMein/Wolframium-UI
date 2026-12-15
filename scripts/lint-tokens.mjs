import fs from "node:fs";
import path from "node:path";

const FAMILIES_DIR = path.join(process.cwd(), "tokens", "families");
const REQUIRED_KEYS = [
  "bgCanvas",
  "bgSurface",
  "bgElevated",
  "borderSubtle",
  "borderStrong",
  "textPrimary",
  "textSecondary",
  "accentPrimary",
  "accentSecondary"
];

function hexToRgb(hex) {
  const clean = hex.replace("#", "");
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function luminance([r, g, b]) {
  const a = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
}

function contrastRatio(hex1, hex2) {
  const l1 = luminance(hexToRgb(hex1));
  const l2 = luminance(hexToRgb(hex2));
  const brightest = Math.max(l1, l2);
  const darkest = Math.min(l1, l2);
  return (brightest + 0.05) / (darkest + 0.05);
}

let errors = 0;

for (const file of fs.readdirSync(FAMILIES_DIR).filter((f) => f.endsWith(".json"))) {
  const data = JSON.parse(fs.readFileSync(path.join(FAMILIES_DIR, file), "utf8"));
  for (const mode of ["dark", "light"]) {
    const tokens = data.modes?.[mode];
    if (!tokens) {
      console.error(`[Ошибка] ${file}: отсутствует режим ${mode}`);
      errors++;
      continue;
    }
    for (const key of REQUIRED_KEYS) {
      if (!tokens[key]) {
        console.error(`[Ошибка] ${file} (${mode}): отсутствует токен ${key}`);
        errors++;
      }
    }
    for (const bgKey of ["bgCanvas", "bgSurface", "bgElevated"]) {
      const val = tokens[bgKey]?.toUpperCase();
      if (val === "#FFFFFF" || val === "#000000") {
        console.error(`[Ошибка] ${file} (${mode}): запрещённый экстремум ${val} в ${bgKey}`);
        errors++;
      }
    }
    const primaryContrast = contrastRatio(tokens.textPrimary, tokens.bgSurface);
    const secondaryContrast = contrastRatio(tokens.textSecondary, tokens.bgSurface);
    if (primaryContrast < 7.0) {
      console.error(`[Ошибка] ${file} (${mode}): низкий контраст textPrimary (${primaryContrast.toFixed(2)} < 7.0)`);
      errors++;
    }
    if (secondaryContrast < 4.5) {
      console.error(`[Ошибка] ${file} (${mode}): низкий контраст textSecondary (${secondaryContrast.toFixed(2)} < 4.5)`);
      errors++;
    }
  }
}

if (errors > 0) {
  process.exit(1);
}
console.log("Линтер токенов: все проверки пройдены без ошибок.");
