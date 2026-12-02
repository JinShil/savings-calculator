import { calculateAccount, parseWon } from "./calculator.mjs";
import { browserLanguage, durationFormatter, localizeDocument, messages } from "./i18n.mjs";

const rows = document.querySelector("#account-rows");
const template = document.querySelector("#account-template");
const emptyState = document.querySelector("#empty-state");
const addButton = document.querySelector("#add-account");
const storageStatus = document.querySelector("#storage-status");
const storageKey = "savings-calculator.accounts.v1";
const won = new Intl.NumberFormat("ko-KR", { style: "currency", currency: "KRW" });
const wholeNumber = new Intl.NumberFormat("ko-KR");
const fieldLabels = { contribution: "contributionLabel", rate: "rateLabel" };
let copy;
let formatDuration;
let storageState = "saved";

function readAccount(row) {
  return Object.fromEntries(Array.from(row.querySelectorAll("[name]"), field => [field.name, field.value]));
}

function showStorageState(state) {
  storageState = state;
  const message = copy[state];
  if (storageStatus.textContent !== message) storageStatus.textContent = message;
}

function saveAccounts() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(Array.from(rows.rows, readAccount)));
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

function labelRow(row, index) {
  const number = index + 1;
  for (const field of row.querySelectorAll("[name]")) {
    const feedback = field.closest("td").querySelector(".field-error");
    feedback.id = field.name + "-error-" + number;
    const label = copy[fieldLabels[field.name] || field.name];
    field.setAttribute("aria-label", copy.fieldLabel(label, number));
    field.setAttribute("aria-describedby", feedback.id);
  }
  row.querySelector("output").setAttribute("aria-label", copy.fieldLabel(copy.total, number));
  const remove = row.querySelector(".remove-account");
  remove.title = copy.removeAccount(number);
  remove.setAttribute("aria-label", remove.title);
}

function showFeedback(element, message) {
  element.textContent = message || "";
  element.hidden = !message;
}

function updateRow(row) {
  const { duration, total, errors } = calculateAccount(readAccount(row), copy.errors);
  row.querySelector('[data-result="duration"]').textContent = duration ? formatDuration(duration) : "—";
  const payout = row.querySelector("output");
  const formatted = total === null ? "—" : won.format(total);
  if (payout.textContent !== formatted) payout.textContent = formatted;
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
  rows.append(row);
  labelRow(row, row.sectionRowIndex);
  updateRow(row);
  emptyState.hidden = true;
  return row;
}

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
  emptyState.hidden = rows.rows.length > 0;
  (next?.querySelector("input") || addButton).focus();
  saveAccounts();
});

rows.addEventListener("input", event => {
  if (!event.target.name) return;
  updateRow(event.target.closest("tr"));
  saveAccounts();
});

rows.addEventListener("focusin", ({ target }) => {
  if (target.name === "contribution" && parseWon(target.value) !== null) {
    target.value = target.value.replaceAll(",", "");
  }
});

rows.addEventListener("focusout", ({ target }) => {
  if (!target.name) return;
  target.dataset.visited = "true";
  if (target.name === "contribution") formatContribution(target);
  updateRow(target.closest("tr"));
});

function applyBrowserLanguage() {
  const language = browserLanguage(navigator);
  if (copy === messages[language]) return;
  copy = messages[language];
  formatDuration = durationFormatter(language);
  localizeDocument(document, language);
  showStorageState(storageState);
  Array.from(rows.rows).forEach((row, index) => {
    labelRow(row, index);
    updateRow(row);
  });
}

applyBrowserLanguage();
window.addEventListener("languagechange", applyBrowserLanguage);
const saved = loadAccounts();
saved.forEach(appendAccount);
emptyState.hidden = rows.rows.length > 0;
