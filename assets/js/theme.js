// Контроллер переключения профилей Wolframium UI
const STORAGE_FAMILY_KEY = "wolframium-ui:family";
const STORAGE_MODE_KEY = "wolframium-ui:mode";

const VALID_FAMILIES = new Set(["wolframium", "uranium", "aurum", "argentum", "cuprum"]);
const VALID_MODES = new Set(["light", "dark"]);

const FAMILY_LABELS = {
  wolframium: "Вольфрам",
  uranium: "Уран",
  aurum: "Золото",
  argentum: "Серебро",
  cuprum: "Медь"
};

export function getThemeState() {
  const root = document.documentElement;
  const family = root.getAttribute("data-theme-family") || "wolframium";
  const mode = root.getAttribute("data-theme") || "dark";
  return { family, mode };
}

export function applyTheme(family, mode, persist = true) {
  const safeFamily = VALID_FAMILIES.has(family) ? family : "wolframium";
  const safeMode = VALID_MODES.has(mode) ? mode : "dark";

  const root = document.documentElement;
  root.setAttribute("data-theme-family", safeFamily);
  root.setAttribute("data-theme", safeMode);

  if (persist) {
    try {
      localStorage.setItem(STORAGE_FAMILY_KEY, safeFamily);
      localStorage.setItem(STORAGE_MODE_KEY, safeMode);
    } catch {
      // Игнорирование недоступности хранилища в изолированном режиме
    }
  }

  const familySelect = document.getElementById("family-select");
  if (familySelect && familySelect.value !== safeFamily) {
    familySelect.value = safeFamily;
  }

  const modeToggle = document.getElementById("mode-toggle");
  if (modeToggle) {
    const isDark = safeMode === "dark";
    modeToggle.setAttribute("aria-pressed", String(isDark));
    modeToggle.textContent = isDark ? "Режим: тёмный" : "Режим: светлый";
  }

  const activeBadge = document.getElementById("active-profile-label");
  if (activeBadge) {
    const modeLabel = safeMode === "dark" ? "тёмная тема" : "светлая тема";
    activeBadge.textContent = `Оформление: ${FAMILY_LABELS[safeFamily]} (${modeLabel})`;
  }

  document.querySelectorAll(".jump-tile").forEach((tile) => {
    tile.setAttribute("aria-pressed", String(tile.dataset.family === safeFamily));
  });

  document.dispatchEvent(
    new CustomEvent("wolframium:theme-change", {
      detail: { family: safeFamily, mode: safeMode }
    })
  );
}

export function initTheme() {
  let savedFamily = "wolframium";
  let savedMode = "dark";
  try {
    savedFamily = localStorage.getItem(STORAGE_FAMILY_KEY) || "wolframium";
    savedMode = localStorage.getItem(STORAGE_MODE_KEY) || "dark";
  } catch {
    // Использование значений по умолчанию
  }
  applyTheme(savedFamily, savedMode, false);
}
