import { calculateAccount, calculateLumpSum, parseWon, sumWholeWon } from "./calculator.mjs";
import { browserLanguage, durationFormatter, localizeDocument, messages } from "./i18n.mjs";

const monthlyAccounts = accountSection("monthly", "#monthly-accounts", "#account-template");
const lumpSumAccounts = accountSection("lumpSum", "#lump-sum-accounts", "#lump-sum-template");
const accountSections = [monthlyAccounts, lumpSumAccounts];
const storageStatus = document.querySelector("#storage-status");
const storageKey = "savings-calculator.accounts.v1";
const committedAccounts = new WeakMap();
const rowAmounts = new WeakMap();
const won = new Intl.NumberFormat("ko-KR", { style: "currency", currency: "KRW" });
const wholeNumber = new Intl.NumberFormat("ko-KR");
const fieldLabels = { contribution: "contributionLabel", rate: "rateLabel", taxRate: "taxRateLabel" };
let copy;
let formatDuration;
let asOfDay = localCalendarDay(new Date());
let dateTimer;
let storageState = "saved";
let edit = null;

function localCalendarDay(now) {
  const day = new Date(0);
  day.setUTCFullYear(now.getFullYear(), now.getMonth(), now.getDate());
  return day;
}

function accountSection(depositType, selector, templateSelector) {
  const section = document.querySelector(selector);
  return {
    depositType,
    rows: section.querySelector(".account-rows"),
    emptyState: section.querySelector(".empty-state"),
    addButton: section.querySelector(".add-account"),
    template: document.querySelector(templateSelector),
    totals: section.querySelectorAll("[data-total]"),
    totalsQueued: false,
  };
}

function accountRows({ rows }) {
  return Array.from(rows.children);
}

function queueTotals(section) {
  if (section.totalsQueued) return;
  section.totalsQueued = true;
  queueMicrotask(() => {
    section.totalsQueued = false;
    const amounts = accountRows(section).map(row => rowAmounts.get(row));
    for (const output of section.totals) {
      const field = output.dataset.total;
      const total = sumWholeWon(amounts.map(account => account[field]));
      const formatted = total === null ? "—" : won.format(total);
      if (output.textContent !== formatted) output.textContent = formatted;
    }
  });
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
    const accounts = accountSections.flatMap(section => accountRows(section).map(row => committedAccounts.get(row)));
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

function affectsEstimate({ depositType }, { name }) {
  return depositType === "lumpSum" ? name === "contribution" : name !== "name";
}

function finishEdit(section, field, cancel = false) {
  if (edit?.field !== field) return;
  if (cancel) field.value = edit.original;
  else field.dataset.visited = "true";
  edit = null;
  if (field.name === "contribution") formatContribution(field);
  if (affectsEstimate(section, field)) updateRow(section, field.closest("tr"));
  saveField(field);
}

function labelRow(row, index) {
  const number = index + 1;
  const { depositType } = committedAccounts.get(row);
  for (const field of row.querySelectorAll("[name]")) {
    const label = depositType === "lumpSum" && field.name === "rate"
      ? "lumpSumRateLabel"
      : fieldLabels[field.name] || field.name;
    field.setAttribute("aria-label", copy.fieldLabel(copy[label], number));
    const feedback = field.closest("td").querySelector(".field-error");
    if (feedback) {
      feedback.id = depositType + "-" + field.name + "-error-" + number;
      field.setAttribute("aria-describedby", feedback.id);
    }
  }
  for (const output of row.querySelectorAll("output[data-result]")) {
    output.setAttribute("aria-label", copy.fieldLabel(copy[output.dataset.result], number));
  }
  const remove = row.querySelector(".remove-account");
  const up = row.querySelector('[data-move="up"]');
  const down = row.querySelector('[data-move="down"]');
  up.disabled = !row.previousElementSibling;
  down.disabled = !row.nextElementSibling;
  for (const [button, label] of [[remove, copy.removeAccount], [up, copy.moveAccountUp], [down, copy.moveAccountDown]]) {
    button.title = label(number);
    button.setAttribute("aria-label", button.title);
  }
}

function showFeedback(element, message) {
  element.textContent = message || "";
  element.hidden = !message;
}

function updateRow(section, row) {
  const input = readAccount(row);
  const { depositType } = committedAccounts.get(row);
  const result = depositType === "lumpSum"
    ? calculateLumpSum({ contribution: input.contribution }, copy.errors)
    : calculateAccount(input, copy.errors, { asOfDay });
  const { duration, errors } = result;
  if (depositType === "monthly") {
    row.querySelector('[data-result="duration"]').textContent = duration ? formatDuration(duration) : "—";
    showFeedback(row.querySelector('[data-result="error"]'), errors.total);
  }
  const amounts = { contribution: parseWon(input.contribution) };
  for (const output of row.querySelectorAll("output[data-result]")) {
    const field = output.dataset.result;
    const value = result[field];
    amounts[field] = value;
    const formatted = value === null ? "—" : won.format(value);
    if (output.textContent !== formatted) output.textContent = formatted;
  }
  rowAmounts.set(row, amounts);
  queueTotals(section);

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

function appendAccount(section, saved = {}) {
  const { rows, template, emptyState, depositType } = section;
  const row = template.content.firstElementChild.cloneNode(true);
  for (const field of row.querySelectorAll("[name]")) {
    const value = saved?.[field.name];
    if (typeof value !== "string") continue;
    if (field instanceof HTMLSelectElement && !Array.from(field.options).some(option => option.value === value)) continue;
    field.value = value;
  }
  formatContribution(row.querySelector('[name="contribution"]'));
  // Keep details entered under the older lump sum form in browser storage.
  const previousFields = depositType === "lumpSum" ? saved : {};
  committedAccounts.set(row, { ...previousFields, ...readAccount(row), depositType });
  rows.append(row);
  const index = rows.childElementCount - 1;
  if (row.previousElementSibling) labelRow(row.previousElementSibling, index - 1);
  labelRow(row, index);
  updateRow(section, row);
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

for (const section of accountSections) {
  const { rows, addButton, emptyState } = section;
  addButton.addEventListener("click", () => {
    appendAccount(section).querySelector("input").focus();
    saveAccounts();
  });

  rows.addEventListener("click", event => {
    const move = event.target.closest(".move-account");
    if (!move || move.disabled) return;
    const row = move.closest(".account-row");
    const movingUp = move.dataset.move === "up";
    const adjacent = movingUp ? row.previousElementSibling : row.nextElementSibling;
    if (!adjacent) return;

    rows.insertBefore(row, movingUp ? adjacent : adjacent.nextElementSibling);
    accountRows(section).forEach(labelRow);
    const nextButton = move.disabled ? row.querySelector(".move-account:enabled") : move;
    nextButton.focus();
    saveAccounts();
  });

  rows.addEventListener("click", event => {
    const remove = event.target.closest(".remove-account");
    if (!remove) return;
    const row = remove.closest(".account-row");
    const accounts = accountRows(section);
    const index = accounts.indexOf(row);
    const next = accounts[index + 1] || accounts[index - 1];
    row.remove();
    accounts.splice(index, 1);
    accounts.forEach(labelRow);
    emptyState.hidden = accounts.length > 0;
    queueTotals(section);
    (next?.querySelector("input") || addButton).focus();
    saveAccounts();
  });

  rows.addEventListener("input", ({ target }) => {
    if (!target.name) return;
    if (affectsEstimate(section, target)) updateRow(section, target.closest("tr"));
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

  rows.addEventListener("focusout", ({ target }) => finishEdit(section, target));

  rows.addEventListener("keydown", event => {
    const field = event.target;
    if (edit?.field !== field || event.defaultPrevented || event.isComposing || event.keyCode === 229) return;
    if (event.key !== "Enter" && event.key !== "Escape") return;
    // Enter on an unchanged select opens its native option list.
    if (event.key === "Enter" && field instanceof HTMLSelectElement && field.value === edit.original) return;
    event.preventDefault();
    finishEdit(section, field, event.key === "Escape");
    field.blur();
  });
}

window.addEventListener("pagehide", () => {
  if (edit) {
    saveField(edit.field);
    edit.original = edit.field.value;
  }
});

function refreshEstimateDate() {
  const now = new Date();
  const day = localCalendarDay(now);
  if (day.getTime() !== asOfDay.getTime()) {
    asOfDay = day;
    for (const row of accountRows(monthlyAccounts)) updateRow(monthlyAccounts, row);
  }
  const nextMidnight = now.setHours(24, 0, 0, 0);
  clearTimeout(dateTimer);
  dateTimer = setTimeout(refreshEstimateDate, nextMidnight - Date.now());
}

function applyBrowserLanguage() {
  const language = browserLanguage(navigator);
  if (copy === messages[language]) return;
  copy = messages[language];
  formatDuration = durationFormatter(language);
  localizeDocument(document, language);
  showStorageState(storageState);
  for (const section of accountSections) {
    accountRows(section).forEach((row, index) => {
      labelRow(row, index);
      updateRow(section, row);
    });
  }
}

applyBrowserLanguage();
window.addEventListener("languagechange", applyBrowserLanguage);
for (const saved of loadAccounts()) {
  const section = saved?.depositType === "lumpSum" ? lumpSumAccounts : monthlyAccounts;
  appendAccount(section, saved);
}
for (const { rows, emptyState } of accountSections) emptyState.hidden = rows.childElementCount > 0;
refreshEstimateDate();
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) refreshEstimateDate();
});
