import fs from "node:fs";
import path from "node:path";

const REQUIRED_FILES = [
  "index.html",
  "404.html",
  "manifest.webmanifest",
  "service-worker.js",
  "assets/css/theme.css",
  "assets/css/style.css",
  "assets/js/theme.js",
  "assets/js/app.js",
  "assets/data/families.json",
  "docs/SPECIFICATION.md",
  "docs/ROADMAP.md",
  "docs/GOVERNANCE.md"
];

let missing = 0;
for (const rel of REQUIRED_FILES) {
  if (!fs.existsSync(path.join(process.cwd(), rel))) {
    console.error(`[Ошибка] Отсутствует обязательный файл: ${rel}`);
    missing++;
  }
}

const families = JSON.parse(fs.readFileSync("assets/data/families.json", "utf8"));
if (!Array.isArray(families.families) || families.families.length < 5) {
  console.error("[Ошибка] Реестр families.json содержит менее 5 семейств.");
  missing++;
}

if (missing > 0) {
  process.exit(1);
}
console.log("Статический аудит проекта: структура и реестры в норме.");
