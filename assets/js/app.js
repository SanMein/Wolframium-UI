import { applyTheme, getThemeState, initTheme } from "./theme.js";

const TOKEN_ROWS = [
  { token: "--bg-canvas", group: "Поверхности", role: "Корневой фон окна приложения (слой 0)" },
  { token: "--bg-surface", group: "Поверхности", role: "Основные панели и карточки (слой 1)" },
  { token: "--bg-elevated", group: "Поверхности", role: "Вложенные блоки и поля ввода (слой 2)" },
  { token: "--bg-hover", group: "Состояния", role: "Подсветка строки или кнопки при наведении" },
  { token: "--border-subtle", group: "Границы", role: "Базовый разделитель толщиной 1px" },
  { token: "--border-strong", group: "Границы", role: "Усиленная рамка контролов и таблиц" },
  { token: "--text-primary", group: "Типографика", role: "Основной текст и заголовки" },
  { token: "--text-secondary", group: "Типографика", role: "Подписи, метаданные и пояснения" },
  { token: "--accent-primary", group: "Акценты", role: "Главный акцент семейства (лимит 5% площади)" },
  { token: "--accent-secondary", group: "Акценты", role: "Системный вторичный акцент (часть лимита 10%)" },
  { token: "--status-success", group: "Статусы", role: "Инвариант подтверждения и стабильного состояния" },
  { token: "--status-warning", group: "Статусы", role: "Инвариант предупреждения и ранней версии" },
  { token: "--status-danger", group: "Статусы", role: "Инвариант ошибки и критического сбоя" }
];

let familiesData = [];
let toastTimer = null;

function showToast(message) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove("is-visible");
  }, 2400);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function getComputedTokenValue(tokenName) {
  return getComputedStyle(document.documentElement).getPropertyValue(tokenName).trim() || "—";
}

function renderTokenTable(filterText = "") {
  const tbody = document.getElementById("tokens-tbody");
  if (!tbody) return;

  const query = filterText.trim().toLowerCase();
  const filtered = TOKEN_ROWS.filter(
    (row) =>
      row.token.toLowerCase().includes(query) ||
      row.group.toLowerCase().includes(query) ||
      row.role.toLowerCase().includes(query)
  );

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4">Совпадений не найдено. Очистите строку фильтра для отображения всех токенов.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered
    .map((row) => {
      const val = getComputedTokenValue(row.token);
      return `
        <tr>
          <td class="mono">${escapeHtml(row.token)}</td>
          <td>${escapeHtml(row.group)}</td>
          <td>
            <span class="token-chip">
              <span class="token-color-box" style="background: var(${escapeHtml(row.token)})"></span>
              <span class="mono">${escapeHtml(val)}</span>
            </span>
          </td>
          <td>${escapeHtml(row.role)}</td>
        </tr>
      `;
    })
    .join("");
}

function renderFamilies(data) {
  const grid = document.getElementById("families-grid");
  if (!grid) return;

  grid.innerHTML = data
    .map((item) => {
      const palette = item.dark;
      const isPlanned = item.stage === "planned";
      return `
        <article class="family-card" id="card-${escapeHtml(item.id)}" data-card-family="${escapeHtml(item.id)}">
          <div class="card-top">
            <span class="card-index">${escapeHtml(item.index)} / ${escapeHtml(item.symbol)} (Z=${escapeHtml(item.atomicNumber)})</span>
            <span class="status-pill ${isPlanned ? "is-planned" : "is-stable"}">${escapeHtml(item.stageLabel)}</span>
          </div>
          <h3 class="principle-title">${escapeHtml(item.name)} (${escapeHtml(item.latinName)})</h3>
          <p class="section-desc">${escapeHtml(item.description)}</p>
          <div class="swatch-row" aria-label="Палитра тёмного режима семейства ${escapeHtml(item.name)}">
            <span class="swatch-cell" style="background:${escapeHtml(palette.canvas)}" title="Фон окна"></span>
            <span class="swatch-cell" style="background:${escapeHtml(palette.surface)}" title="Поверхность панели"></span>
            <span class="swatch-cell" style="background:${escapeHtml(palette.elevated)}" title="Вложенный блок"></span>
            <span class="swatch-cell" style="background:${escapeHtml(palette.accentPrimary)}" title="Главный акцент"></span>
            <span class="swatch-cell" style="background:${escapeHtml(palette.accentSecondary)}" title="Системный акцент"></span>
          </div>
          ${item.id === "uranium" ? `<div class="uranium-ticks" aria-hidden="true"></div>` : ""}
          <div class="card-actions">
            ${
              isPlanned
                ? `<a class="secondary-button" href="#roadmap">План в 0.4–0.5</a>`
                : `<button class="primary-button" type="button" data-apply-family="${escapeHtml(item.id)}">Применить профиль</button>
                   <button class="secondary-button" type="button" data-inspect-family="${escapeHtml(item.id)}">Паспорт CSS</button>`
            }
          </div>
        </article>
      `;
    })
    .join("");
}

function openFamilyModal(familyId) {
  const item = familiesData.find((f) => f.id === familyId);
  const modal = document.getElementById("spec-modal");
  if (!item || !modal) return;

  document.getElementById("modal-title").textContent = `Паспорт семейства «${item.name}» (${item.latinName}, Z=${item.atomicNumber})`;
  document.getElementById("modal-feature").textContent = `Конструктивная особенность: ${item.feature}`;
  document.getElementById("modal-code").textContent = `:root[data-theme-family="${item.id}"][data-theme="dark"] {
  --bg-canvas: ${item.dark.canvas};
  --bg-surface: ${item.dark.surface};
  --bg-elevated: ${item.dark.elevated};
  --border-subtle: ${item.dark.borderSubtle};
  --border-strong: ${item.dark.borderStrong};
  --text-primary: ${item.dark.textPrimary};
  --text-secondary: ${item.dark.textSecondary};
  --accent-primary: ${item.dark.accentPrimary};
  --accent-secondary: ${item.dark.accentSecondary};
}`;

  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function closeFamilyModal() {
  const modal = document.getElementById("spec-modal");
  if (!modal) return;
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

async function loadFamilies() {
  try {
    const response = await fetch("assets/data/families.json");
    if (!response.ok) throw new Error("HTTP error");
    const json = await response.json();
    familiesData = json.families || [];
    renderFamilies(familiesData);
  } catch {
    const grid = document.getElementById("families-grid");
    if (grid) {
      grid.innerHTML = `<p>Не удалось загрузить реестр семейств. Запустите проект через локальный HTTP-сервер для чтения JSON-файлов.</p>`;
    }
  }
}

function bindEvents() {
  const familySelect = document.getElementById("family-select");
  if (familySelect) {
    familySelect.addEventListener("change", (event) => {
      const { mode } = getThemeState();
      applyTheme(event.target.value, mode);
    });
  }

  const modeToggle = document.getElementById("mode-toggle");
  if (modeToggle) {
    modeToggle.addEventListener("click", () => {
      const { family, mode } = getThemeState();
      applyTheme(family, mode === "dark" ? "light" : "dark");
    });
  }

  document.querySelectorAll(".jump-tile").forEach((tile) => {
    tile.addEventListener("click", () => {
      const targetFamily = tile.dataset.family;
      const { mode } = getThemeState();
      applyTheme(targetFamily, mode);

      const card = document.getElementById(`card-${targetFamily}`);
      if (card) {
        card.scrollIntoView({ behavior: "smooth", block: "nearest" });
        card.classList.add("is-highlighted");
        setTimeout(() => card.classList.remove("is-highlighted"), 1200);
      }
    });
  });

  document.addEventListener("click", (event) => {
    const applyBtn = event.target.closest("[data-apply-family]");
    if (applyBtn) {
      const { mode } = getThemeState();
      applyTheme(applyBtn.dataset.applyFamily, mode);
      showToast("Профиль оформления применён к текущей странице.");
      return;
    }

    const inspectBtn = event.target.closest("[data-inspect-family]");
    if (inspectBtn) {
      openFamilyModal(inspectBtn.dataset.inspectFamily);
    }
  });

  const tokenSearch = document.getElementById("token-filter");
  if (tokenSearch) {
    tokenSearch.addEventListener("input", (event) => {
      renderTokenTable(event.target.value);
    });
  }

  const globalSearch = document.getElementById("global-search-input");
  if (globalSearch) {
    globalSearch.addEventListener("input", (event) => {
      if (tokenSearch) {
        tokenSearch.value = event.target.value;
      }
      renderTokenTable(event.target.value);
    });
  }

  const copyCssBtn = document.getElementById("copy-modal-css");
  if (copyCssBtn) {
    copyCssBtn.addEventListener("click", async () => {
      const code = document.getElementById("modal-code")?.textContent || "";
      try {
        await navigator.clipboard.writeText(code);
        showToast("Фрагмент CSS-токенов скопирован в буфер обмена.");
      } catch {
        showToast("Не удалось скопировать текст. Выделите блок кода вручную.");
      }
    });
  }

  const copyLinkBtn = document.getElementById("copy-share-link");
  if (copyLinkBtn) {
    copyLinkBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(window.location.href);
        showToast("Ссылка на спецификацию скопирована в буфер обмена.");
      } catch {
        showToast("Не удалось обратиться к буферу обмена. Скопируйте адрес из строки браузера.");
      }
    });
  }

  const copyLinkBtn2 = document.getElementById("copy-share-link-2");
  if (copyLinkBtn2) {
    copyLinkBtn2.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(window.location.href);
        showToast("Ссылка на спецификацию скопирована в буфер обмена.");
      } catch {
        showToast("Не удалось обратиться к буферу обмена. Скопируйте адрес из строки браузера.");
      }
    });
  }

  const closeModalBtn = document.getElementById("close-modal");
  if (closeModalBtn) {
    closeModalBtn.addEventListener("click", closeFamilyModal);
  }

  const modalOverlay = document.getElementById("spec-modal");
  if (modalOverlay) {
    modalOverlay.addEventListener("click", (event) => {
      if (event.target === modalOverlay) {
        closeFamilyModal();
      }
    });
  }

  const mobileMenuBtn = document.getElementById("mobile-menu-btn");
  const mainNav = document.getElementById("main-nav");
  if (mobileMenuBtn && mainNav) {
    mobileMenuBtn.addEventListener("click", () => {
      const expanded = mobileMenuBtn.getAttribute("aria-expanded") === "true";
      mobileMenuBtn.setAttribute("aria-expanded", String(!expanded));
      mainNav.classList.toggle("is-open", !expanded);
    });
  }

  document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      globalSearch?.focus();
    } else if (event.key === "/" && document.activeElement?.tagName !== "INPUT") {
      event.preventDefault();
      tokenSearch?.focus();
    } else if (event.key === "Escape") {
      closeFamilyModal();
    }
  });

  document.addEventListener("wolframium:theme-change", () => {
    renderTokenTable(tokenSearch?.value || "");
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  initTheme();
  bindEvents();
  await loadFamilies();
  renderTokenTable();

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("service-worker.js").catch(() => {});
  }
});
