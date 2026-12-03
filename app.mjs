import { calculateAccount, parseWon, summarizeMonths } from "./calculator.mjs";
import { browserLanguage, durationFormatter, localizeDocument, messages } from "./i18n.mjs";

const rows = document.querySelector("#account-rows");
const template = document.querySelector("#account-template");
const breakdownTemplate = document.querySelector("#breakdown-template");
const emptyState = document.querySelector("#empty-state");
const addButton = document.querySelector("#add-account");
const storageStatus = document.querySelector("#storage-status");
const storageKey = "savings-calculator.accounts.v1";
const committedAccounts = new WeakMap();
const accountDetails = new WeakMap();
const estimates = new WeakMap();
const won = new Intl.NumberFormat("ko-KR", { style: "currency", currency: "KRW" });
const wholeNumber = new Intl.NumberFormat("ko-KR");
const fieldLabels = { contribution: "contributionLabel", rate: "rateLabel", taxRate: "taxRateLabel" };
const monthsPerPage = 120;
const combinedBreakdown = createBreakdown(document.querySelector("#combined-breakdown"));
let copy;
let formatDuration;
let formatMonth;
let storageState = "saved";
let edit = null;
let nextAccountId = 0;
let combinedBreakdownQueued = false;

function accountRows() {
  return Array.from(rows.querySelectorAll(":scope > .account-row"));
}

function readAccount(row) {
  return Object.fromEntries(Array.from(row.querySelectorAll("[name]"), field => [field.name, field.value]));
}

function showStorageState(state) {
  storageState = state;
  const message = state === "saved" ? "" : copy[state];
  if (storageStatus.textContent !== message) storageStatus.textContent = message;
}

function saveAccounts() {
  try {
    const accounts = accountRows().map(row => committedAccounts.get(row));
    localStorage.setItem(storageKey, JSON.stringify(accounts));
    showStorageState("saved");
  } catch {
    showStorageState("temporary");
  }
}

function loadAccounts() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved)) return saved;
  } catch (error) {
    showStorageState(error instanceof SyntaxError ? "unreadable" : "temporary");
  }
  return [{}];
}

function formatContribution(field) {
  const amount = parseWon(field.value);
  if (amount !== null) field.value = wholeNumber.format(amount);
}

function ungroupContribution(field) {
  const value = field.value;
  if (!value.includes(",") || parseWon(value) === null) return;
  const start = value.slice(0, field.selectionStart).replaceAll(",", "").length;
  const end = value.slice(0, field.selectionEnd).replaceAll(",", "").length;
  const direction = field.selectionDirection;
  field.value = value.replaceAll(",", "");
  field.setSelectionRange(start, end, direction);
}

function saveField(field) {
  const account = committedAccounts.get(field.closest("tr"));
  if (account[field.name] === field.value && storageState === "saved") return;
  account[field.name] = field.value;
  saveAccounts();
}

function finishEdit(field, cancel = false) {
  if (edit?.field !== field) return;
  if (cancel) field.value = edit.original;
  else field.dataset.visited = "true";
  edit = null;
  if (field.name === "contribution") formatContribution(field);
  if (field.name !== "name") updateRow(field.closest("tr"));
  saveField(field);
}

function labelRow(row, index) {
  const number = index + 1;
  for (const field of row.querySelectorAll("[name]")) {
    const label = copy[fieldLabels[field.name] || field.name];
    field.setAttribute("aria-label", copy.fieldLabel(label, number));
    const feedback = field.closest("td").querySelector(".field-error");
    if (feedback) {
      feedback.id = field.name + "-error-" + number;
      field.setAttribute("aria-describedby", feedback.id);
    }
  }
  for (const output of row.querySelectorAll("output[data-result]")) {
    output.setAttribute("aria-label", copy.fieldLabel(copy[output.dataset.result], number));
  }
  const toggle = row.querySelector(".account-toggle");
  const breakdownLabel = copy.fieldLabel(copy.breakdown, number);
  toggle.title = breakdownLabel;
  toggle.setAttribute("aria-label", breakdownLabel);
  accountDetails.get(row).panel.firstElementChild.textContent = breakdownLabel;
  const remove = row.querySelector(".remove-account");
  remove.title = copy.removeAccount(number);
  remove.setAttribute("aria-label", remove.title);
}

function showFeedback(element, message) {
  element.textContent = message || "";
  element.hidden = !message;
}

function createBreakdown(panel, { idPrefix = "", paginate = false } = {}) {
  const content = breakdownTemplate.content.cloneNode(true);
  const view = {
    empty: content.querySelector("#breakdown-empty"),
    scroll: content.querySelector("#breakdown-scroll"),
    rows: content.querySelector("#breakdown-rows"),
  };
  const pages = content.querySelector("#breakdown-pages");
  if (paginate) {
    const pagination = {
      pages,
      pageLabel: pages.querySelector("#breakdown-page"),
      previous: pages.querySelector("#breakdown-previous"),
      next: pages.querySelector("#breakdown-next"),
      page: 0,
    };
    view.pagination = pagination;
    for (const [button, offset] of [[pagination.previous, -1], [pagination.next, 1]]) {
      button.addEventListener("click", () => {
        pagination.page += offset;
        view.scroll.scrollTop = 0;
        renderBreakdown(view);
      });
    }
  } else {
    pages.remove();
  }
  if (idPrefix) {
    for (const element of content.querySelectorAll("[id]")) {
      element.id = idPrefix + "-" + element.id;
    }
  }
  view.scroll.setAttribute("aria-labelledby", panel.firstElementChild.id);
  panel.append(content);
  return view;
}

function renderBreakdown(view) {
  const { months, firstMonth, lastMonth } = view.summary;
  const { pagination } = view;
  const paginated = Boolean(pagination) && lastMonth - firstMonth >= monthsPerPage;
  view.empty.hidden = months.size > 0;
  view.scroll.hidden = months.size === 0;
  view.scroll.classList.toggle("paginated", paginated);
  view.scroll.tabIndex = paginated ? 0 : -1;
  if (pagination) pagination.pages.hidden = !paginated;
  if (!months.size) {
    view.rows.replaceChildren();
    return;
  }

  const from = paginated ? firstMonth + pagination.page * monthsPerPage : firstMonth;
  const through = paginated ? Math.min(lastMonth, from + monthsPerPage - 1) : lastMonth;
  const fragment = document.createDocumentFragment();
  const date = new Date(0);
  for (let month = from; month <= through; month += 1) {
    date.setUTCFullYear(Math.floor(month / 12), month % 12, 1);
    const values = months.get(month);
    const row = document.createElement("tr");
    row.setAttribute("role", "row");
    const heading = document.createElement("th");
    heading.setAttribute("role", "rowheader");
    heading.scope = "row";
    const monthLabel = document.createElement("span");
    monthLabel.className = "breakdown-month";
    monthLabel.textContent = formatMonth.format(date);
    heading.append(monthLabel);
    for (const label of [copy.cumulative, copy.cumulativeTax, copy.cumulativeBalance]) {
      const cumulativeLabel = document.createElement("span");
      cumulativeLabel.className = "breakdown-cumulative-label";
      cumulativeLabel.setAttribute("aria-hidden", "true");
      cumulativeLabel.textContent = label;
      heading.append(cumulativeLabel);
    }
    row.append(heading);
    for (const field of [
      "contribution", "interest", "cumulativeContribution", "cumulativeInterest", "cumulativeTax", "cumulativeBalance",
    ]) {
      const cell = row.insertCell();
      cell.setAttribute("role", "cell");
      if (field.startsWith("cumulative")) cell.className = "cumulative-amount";
      cell.textContent = won.format(values[field]);
    }
    fragment.append(row);
  }
  view.rows.replaceChildren(fragment);
  if (paginated) {
    pagination.previous.disabled = from === firstMonth;
    pagination.next.disabled = through === lastMonth;
    pagination.pageLabel.textContent = view.rows.firstElementChild.querySelector(".breakdown-month").textContent
      + " – " + view.rows.lastElementChild.querySelector(".breakdown-month").textContent;
  }
}

function updateBreakdown(view, accounts) {
  const updated = summarizeMonths(accounts);
  const rangeChanged = updated.firstMonth !== view.summary?.firstMonth || updated.lastMonth !== view.summary?.lastMonth;
  if (view.pagination && rangeChanged) {
    view.pagination.page = 0;
    view.scroll.scrollTop = 0;
  }
  view.summary = updated;
  renderBreakdown(view);
}

function queueCombinedBreakdown() {
  if (combinedBreakdownQueued) return;
  combinedBreakdownQueued = true;
  queueMicrotask(() => {
    combinedBreakdownQueued = false;
    updateBreakdown(combinedBreakdown, accountRows().map(row => estimates.get(row)));
  });
}

function updateRow(row) {
  const result = calculateAccount(readAccount(row), copy.errors);
  estimates.set(row, result);
  const detail = accountDetails.get(row);
  if (!detail.row.hidden) updateBreakdown(detail.breakdown, [result]);
  queueCombinedBreakdown();
  const { duration, errors } = result;
  row.querySelector('[data-result="duration"]').textContent = duration ? formatDuration(duration) : "—";
  for (const output of row.querySelectorAll("output[data-result]")) {
    const value = result[output.dataset.result];
    const formatted = value === null ? "—" : won.format(value);
    if (output.textContent !== formatted) output.textContent = formatted;
  }
  showFeedback(row.querySelector('[data-result="error"]'), errors.total);

  for (const field of row.querySelectorAll("[name]")) {
    const feedback = field.closest("td").querySelector(".field-error");
    if (!feedback) continue;
    const error = errors[field.name] || "";
    field.setCustomValidity(error);
    const show = field.value !== "" || field.validity.badInput || field.dataset.visited;
    const message = show ? error : "";
    if (message) field.setAttribute("aria-invalid", "true");
    else field.removeAttribute("aria-invalid");
    showFeedback(feedback, message);
  }
}

function appendAccount(saved = {}, index = accountRows().length) {
  const content = template.content.cloneNode(true);
  const [row, detail] = content.children;
  const panel = detail.querySelector(".breakdown");
  panel.id = "account-breakdown-" + ++nextAccountId;
  panel.firstElementChild.id = panel.id + "-title";
  row.querySelector(".account-toggle").setAttribute("aria-controls", panel.id);
  accountDetails.set(row, { row: detail, panel });
  for (const field of row.querySelectorAll("[name]")) {
    const value = saved?.[field.name];
    if (typeof value !== "string") continue;
    if (field instanceof HTMLSelectElement && !Array.from(field.options).some(option => option.value === value)) continue;
    field.value = value;
  }
  formatContribution(row.querySelector('[name="contribution"]'));
  committedAccounts.set(row, readAccount(row));
  rows.append(content);
  labelRow(row, index);
  updateRow(row);
  emptyState.hidden = true;
  return row;
}

function toggleAccountBreakdown(button) {
  const row = button.closest(".account-row");
  const detail = accountDetails.get(row);
  const opening = detail.row.hidden;
  if (opening) {
    detail.breakdown ??= createBreakdown(detail.panel, { idPrefix: detail.panel.id, paginate: true });
    updateBreakdown(detail.breakdown, [estimates.get(row)]);
  }
  detail.row.hidden = !opening;
  button.setAttribute("aria-expanded", String(opening));
}

// Blurring a field can expand its error text and move the control being pressed.
// Transfer focus on click so the pointer can finish activating the same control.
document.addEventListener("pointerdown", event => {
  if (edit && event.button === 0 && event.target.closest("button")) event.preventDefault();
});

document.addEventListener("click", event => {
  if (edit) event.target.closest("button")?.focus({ preventScroll: true });
}, true);

addButton.addEventListener("click", () => {
  appendAccount().querySelector("input").focus();
  saveAccounts();
});

rows.addEventListener("click", event => {
  const toggle = event.target.closest(".account-toggle");
  if (toggle) {
    toggleAccountBreakdown(toggle);
    return;
  }
  const remove = event.target.closest(".remove-account");
  if (!remove) return;
  const row = remove.closest(".account-row");
  const accounts = accountRows();
  const index = accounts.indexOf(row);
  const next = accounts[index + 1] || accounts[index - 1];
  accountDetails.get(row).row.remove();
  row.remove();
  accounts.splice(index, 1);
  accounts.forEach(labelRow);
  queueCombinedBreakdown();
  emptyState.hidden = accounts.length > 0;
  (next?.querySelector("input") || addButton).focus();
  saveAccounts();
});

rows.addEventListener("input", ({ target }) => {
  if (!target.name) return;
  if (target.name !== "name") updateRow(target.closest("tr"));
  // Native choices and autofill can complete without the field losing focus.
  if (target instanceof HTMLSelectElement || edit?.field !== target) saveField(target);
});

rows.addEventListener("focusin", ({ target }) => {
  // A native date input can refocus its own segments during the same edit.
  if (!target.name || edit?.field === target) return;
  edit = { field: target, original: target.value };
  if (target.name === "contribution") {
    // Let the browser establish its text selection before changing the display.
    queueMicrotask(() => {
      if (edit?.field === target) ungroupContribution(target);
    });
  }
});

rows.addEventListener("focusout", ({ target }) => finishEdit(target));

rows.addEventListener("keydown", event => {
  const field = event.target;
  if (edit?.field !== field || event.defaultPrevented || event.isComposing || event.keyCode === 229) return;
  if (event.key !== "Enter" && event.key !== "Escape") return;
  // Enter on an unchanged select opens its native option list.
  if (event.key === "Enter" && field instanceof HTMLSelectElement && field.value === edit.original) return;
  event.preventDefault();
  finishEdit(field, event.key === "Escape");
  field.blur();
});

window.addEventListener("pagehide", () => {
  if (edit) {
    saveField(edit.field);
    edit.original = edit.field.value;
  }
});

function applyBrowserLanguage() {
  const language = browserLanguage(navigator);
  if (copy === messages[language]) return;
  copy = messages[language];
  formatDuration = durationFormatter(language);
  formatMonth = new Intl.DateTimeFormat(language, { year: "numeric", month: "short", timeZone: "UTC" });
  localizeDocument(document, language);
  showStorageState(storageState);
  accountRows().forEach((row, index) => {
    labelRow(row, index);
    updateRow(row);
  });
  queueCombinedBreakdown();
}

applyBrowserLanguage();
window.addEventListener("languagechange", applyBrowserLanguage);
const saved = loadAccounts();
saved.forEach(appendAccount);
emptyState.hidden = accountRows().length > 0;
