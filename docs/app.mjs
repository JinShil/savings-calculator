import { calculateAccount, parseWon } from "./calculator.mjs";

const rows = document.querySelector("#account-rows");
const template = document.querySelector("#account-template");
const emptyState = document.querySelector("#empty-state");
const addButton = document.querySelector("#add-account");
const storageStatus = document.querySelector("#storage-status");
const storageKey = "savings-calculator.accounts.v1";
const savedMessage = storageStatus.textContent;
const temporaryMessage = "Browser storage is unavailable. Changes last for this visit.";
const won = new Intl.NumberFormat("ko-KR", { style: "currency", currency: "KRW" });
const wholeNumber = new Intl.NumberFormat("ko-KR");
const labels = {
  startDate: "Start date",
  endDate: "End date",
  contribution: "Monthly contribution in won",
  rate: "Annual interest rate in percent",
  compounding: "Compounding",
};

function readAccount(row) {
  return Object.fromEntries(Array.from(row.querySelectorAll("[name]"), field => [field.name, field.value]));
}

function saveAccounts() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(Array.from(rows.rows, readAccount)));
    if (storageStatus.textContent !== savedMessage) storageStatus.textContent = savedMessage;
  } catch {
    if (storageStatus.textContent !== temporaryMessage) storageStatus.textContent = temporaryMessage;
  }
}

function loadAccounts() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved)) return saved;
  } catch (error) {
    storageStatus.textContent = error instanceof SyntaxError
      ? "Saved rows could not be read. Add your account details again."
      : temporaryMessage;
  }
  return [{}];
}

function formatDuration({ months, days }) {
  const parts = [];
  if (months) parts.push(months + (months === 1 ? " month" : " months"));
  if (days) parts.push(days + (days === 1 ? " day" : " days"));
  return parts.join(", ");
}

function formatContribution(field) {
  const amount = parseWon(field.value);
  if (amount !== null) field.value = wholeNumber.format(amount);
}

function labelRow(row, index) {
  const account = "account " + (index + 1);
  for (const field of row.querySelectorAll("[name]")) {
    const feedback = field.closest("td").querySelector(".field-error");
    feedback.id = field.name + "-error-" + (index + 1);
    field.setAttribute("aria-label", labels[field.name] + ", " + account);
    field.setAttribute("aria-describedby", feedback.id);
  }
  row.querySelector("output").setAttribute("aria-label", "Total at maturity, " + account);
  const remove = row.querySelector(".remove-account");
  remove.setAttribute("aria-label", "Remove " + account);
  remove.title = "Remove " + account;
}

function showFeedback(element, message) {
  element.textContent = message || "";
  element.hidden = !message;
}

function updateRow(row) {
  const { duration, total, errors } = calculateAccount(readAccount(row));
  row.querySelector('[data-result="duration"]').textContent = duration ? formatDuration(duration) : "—";
  const payout = row.querySelector("output");
  const formatted = total === null ? "—" : won.format(total);
  if (payout.textContent !== formatted) payout.textContent = formatted;
  showFeedback(row.querySelector('[data-result="error"]'), errors.total);

  for (const field of row.querySelectorAll("[name]")) {
    const show = field.value !== "" || field.validity.badInput || field.dataset.visited;
    const message = show ? errors[field.name] : "";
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

const saved = loadAccounts();
saved.forEach(appendAccount);
emptyState.hidden = rows.rows.length > 0;
