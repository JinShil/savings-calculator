import { calculateAccount, parseWon, summarizeMonths } from "./calculator.mjs";
import { browserLanguage, durationFormatter, localizeDocument, messages } from "./i18n.mjs";

const rows = document.querySelector("#account-rows");
const template = document.querySelector("#account-template");
const emptyState = document.querySelector("#empty-state");
const addButton = document.querySelector("#add-account");
const storageStatus = document.querySelector("#storage-status");
const breakdownEmpty = document.querySelector("#breakdown-empty");
const breakdownScroll = document.querySelector("#breakdown-scroll");
const breakdownRows = document.querySelector("#breakdown-rows");
const breakdownContribution = document.querySelector("#breakdown-contribution");
const breakdownInterest = document.querySelector("#breakdown-interest");
const breakdownPages = document.querySelector("#breakdown-pages");
const breakdownPageLabel = document.querySelector("#breakdown-page");
const breakdownPrevious = document.querySelector("#breakdown-previous");
const breakdownNext = document.querySelector("#breakdown-next");
const storageKey = "savings-calculator.accounts.v1";
const committedAccounts = new WeakMap();
const estimates = new WeakMap();
const won = new Intl.NumberFormat("ko-KR", { style: "currency", currency: "KRW" });
const wholeNumber = new Intl.NumberFormat("ko-KR");
const fieldLabels = { contribution: "contributionLabel", rate: "rateLabel" };
const monthsPerPage = 120;
let copy;
let formatDuration;
let formatMonth;
let storageState = "saved";
let edit = null;
let breakdown;
let breakdownPage = 0;
let breakdownQueued = false;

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
    const accounts = Array.from(rows.rows, row => committedAccounts.get(row));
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
  updateRow(field.closest("tr"));
  saveField(field);
}

function labelRow(row, index) {
  const number = index + 1;
  for (const field of row.querySelectorAll("[name]")) {
    const feedback = field.closest("td").querySelector(".field-error");
    feedback.id = field.name + "-error-" + number;
    const label = copy[fieldLabels[field.name] || field.name];
    field.setAttribute("aria-label", copy.fieldLabel(label, number));
    field.setAttribute("aria-describedby", feedback.id);
  }
  for (const output of row.querySelectorAll("output[data-result]")) {
    output.setAttribute("aria-label", copy.fieldLabel(copy[output.dataset.result], number));
  }
  const remove = row.querySelector(".remove-account");
  remove.title = copy.removeAccount(number);
  remove.setAttribute("aria-label", remove.title);
}

function showFeedback(element, message) {
  element.textContent = message || "";
  element.hidden = !message;
}

function renderBreakdown() {
  const { months, firstMonth, lastMonth, totalContribution, totalInterest } = breakdown;
  const paginated = lastMonth - firstMonth >= monthsPerPage;
  breakdownEmpty.hidden = months.size > 0;
  breakdownScroll.hidden = months.size === 0;
  breakdownScroll.classList.toggle("paginated", paginated);
  breakdownScroll.tabIndex = paginated ? 0 : -1;
  breakdownPages.hidden = !paginated;
  if (!months.size) {
    breakdownRows.replaceChildren();
    return;
  }

  const from = firstMonth + breakdownPage * monthsPerPage;
  const through = Math.min(lastMonth, from + monthsPerPage - 1);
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
    const cumulativeLabel = document.createElement("span");
    cumulativeLabel.className = "breakdown-cumulative-label";
    cumulativeLabel.setAttribute("aria-hidden", "true");
    cumulativeLabel.textContent = copy.cumulative;
    heading.append(monthLabel, cumulativeLabel);
    row.append(heading);
    for (const field of ["contribution", "interest", "cumulativeContribution", "cumulativeInterest"]) {
      const cell = row.insertCell();
      cell.setAttribute("role", "cell");
      if (field.startsWith("cumulative")) cell.className = "cumulative-amount";
      cell.textContent = won.format(values[field]);
    }
    fragment.append(row);
  }
  breakdownRows.replaceChildren(fragment);
  breakdownContribution.textContent = won.format(totalContribution);
  breakdownInterest.textContent = won.format(totalInterest);
  if (paginated) {
    breakdownPrevious.disabled = from === firstMonth;
    breakdownNext.disabled = through === lastMonth;
    breakdownPageLabel.textContent = breakdownRows.firstElementChild.querySelector(".breakdown-month").textContent
      + " – " + breakdownRows.lastElementChild.querySelector(".breakdown-month").textContent;
  }
}

function queueBreakdown() {
  if (breakdownQueued) return;
  breakdownQueued = true;
  queueMicrotask(() => {
    breakdownQueued = false;
    const updated = summarizeMonths(Array.from(rows.rows, row => estimates.get(row)));
    if (updated.firstMonth !== breakdown?.firstMonth || updated.lastMonth !== breakdown?.lastMonth) {
      breakdownPage = 0;
      breakdownScroll.scrollTop = 0;
    }
    breakdown = updated;
    renderBreakdown();
  });
}

function updateRow(row) {
  const result = calculateAccount(readAccount(row), copy.errors);
  estimates.set(row, result);
  queueBreakdown();
  const { duration, errors } = result;
  row.querySelector('[data-result="duration"]').textContent = duration ? formatDuration(duration) : "—";
  for (const output of row.querySelectorAll("output[data-result]")) {
    const value = result[output.dataset.result];
    const formatted = value === null ? "—" : won.format(value);
    if (output.textContent !== formatted) output.textContent = formatted;
  }
  showFeedback(row.querySelector('[data-result="error"]'), errors.total);

  for (const field of row.querySelectorAll("[name]")) {
    const error = errors[field.name] || "";
    field.setCustomValidity(error);
    const show = field.value !== "" || field.validity.badInput || field.dataset.visited;
    const message = show ? error : "";
    if (message) field.setAttribute("aria-invalid", "true");
    else field.removeAttribute("aria-invalid");
    showFeedback(field.closest("td").querySelector(".field-error"), message);
  }
}

function appendAccount(saved = {}) {
  const row = template.content.firstElementChild.cloneNode(true);
  for (const field of row.querySelectorAll("[name]")) {
    const value = saved?.[field.name];
    if (typeof value !== "string") continue;
    if (field instanceof HTMLSelectElement && !Array.from(field.options).some(option => option.value === value)) continue;
    field.value = value;
  }
  formatContribution(row.querySelector('[name="contribution"]'));
  committedAccounts.set(row, readAccount(row));
  rows.append(row);
  labelRow(row, row.sectionRowIndex);
  updateRow(row);
  emptyState.hidden = true;
  return row;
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
  const remove = event.target.closest(".remove-account");
  if (!remove) return;
  const row = remove.closest("tr");
  const next = row.nextElementSibling || row.previousElementSibling;
  row.remove();
  Array.from(rows.rows).forEach(labelRow);
  queueBreakdown();
  emptyState.hidden = rows.rows.length > 0;
  (next?.querySelector("input") || addButton).focus();
  saveAccounts();
});

rows.addEventListener("input", ({ target }) => {
  if (!target.name) return;
  updateRow(target.closest("tr"));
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

breakdownPrevious.addEventListener("click", () => {
  breakdownPage -= 1;
  breakdownScroll.scrollTop = 0;
  renderBreakdown();
});
breakdownNext.addEventListener("click", () => {
  breakdownPage += 1;
  breakdownScroll.scrollTop = 0;
  renderBreakdown();
});

function applyBrowserLanguage() {
  const language = browserLanguage(navigator);
  if (copy === messages[language]) return;
  copy = messages[language];
  formatDuration = durationFormatter(language);
  formatMonth = new Intl.DateTimeFormat(language, { year: "numeric", month: "short", timeZone: "UTC" });
  localizeDocument(document, language);
  showStorageState(storageState);
  Array.from(rows.rows).forEach((row, index) => {
    labelRow(row, index);
    updateRow(row);
  });
  queueBreakdown();
}

applyBrowserLanguage();
window.addEventListener("languagechange", applyBrowserLanguage);
const saved = loadAccounts();
saved.forEach(appendAccount);
emptyState.hidden = rows.rows.length > 0;
