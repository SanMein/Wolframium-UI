import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const CORE_PATH = path.join(ROOT, "tokens", "core.json");
const FAMILIES_DIR = path.join(ROOT, "tokens", "families");
const OUT_CSS = path.join(ROOT, "assets", "css", "theme.css");

function build() {
  const core = JSON.parse(fs.readFileSync(CORE_PATH, "utf8"));
  const familyFiles = fs.readdirSync(FAMILIES_DIR).filter((f) => f.endsWith(".json")).sort();
  const families = familyFiles.map((f) => JSON.parse(fs.readFileSync(path.join(FAMILIES_DIR, f), "utf8")));

  const lines = [
    `/* Автоматически сгенерировано из манифестов tokens/ (версия ${core.version}) */`,
    `:root {`,
    `  --radius-none: ${core.radii.none};`,
    `  --radius-xs: ${core.radii.xs};`,
    `  --radius-sm: ${core.radii.sm};`,
    `  --radius-md: ${core.radii.md};`,
    `  --radius-lg: ${core.radii.lg};`,
    `  --ease-mechanical: ${core.motion.easeMechanical};`,
    `  --duration-fast: ${core.motion.durationFast};`,
    `  --duration-normal: ${core.motion.durationNormal};`,
    `  --duration-slow: ${core.motion.durationSlow};`,
    `  --font-ui: ${core.typography.fontUi};`,
    `  --font-data: ${core.typography.fontData};`,
    `  --font-display: ${core.typography.fontDisplay};`,
    `}`,
    ``
  ];

  for (const fam of families) {
    for (const modeName of ["dark", "light"]) {
      const m = fam.modes[modeName];
      const selector =
        fam.id === "wolframium" && modeName === "dark"
          ? `:root,
:root[data-theme-family="${fam.id}"][data-theme="${modeName}"]`
          : `:root[data-theme-family="${fam.id}"][data-theme="${modeName}"]`;

      lines.push(`${selector} {`);
      lines.push(`  color-scheme: ${m.colorScheme};`);
      lines.push(`  --bg-canvas: ${m.bgCanvas};`);
      lines.push(`  --bg-surface: ${m.bgSurface};`);
      lines.push(`  --bg-elevated: ${m.bgElevated};`);
      lines.push(`  --bg-hover: ${m.bgHover};`);
      lines.push(`  --bg-active: ${m.bgActive};`);
      lines.push(`  --border-subtle: ${m.borderSubtle};`);
      lines.push(`  --border-strong: ${m.borderStrong};`);
      lines.push(`  --specular-top: ${m.specularTop};`);
      lines.push(`  --text-primary: ${m.textPrimary};`);
      lines.push(`  --text-secondary: ${m.textSecondary};`);
      lines.push(`  --text-disabled: ${m.textDisabled};`);
      lines.push(`  --status-success: ${m.statusSuccess};`);
      lines.push(`  --status-warning: ${m.statusWarning};`);
      lines.push(`  --status-danger: ${m.statusDanger};`);
      lines.push(`  --accent-primary: ${m.accentPrimary};`);
      lines.push(`  --accent-secondary: ${m.accentSecondary};`);
      lines.push(`}`);
      lines.push(``);
    }
  }

  console.log(`Собрано семейств: ${families.length}. Манифесты проверены.`);
  if (process.argv.includes("--write")) {
    fs.writeFileSync(OUT_CSS, lines.join("\n"), "utf8");
    console.log(`Файл записан: ${OUT_CSS}`);
  }
}

build();
