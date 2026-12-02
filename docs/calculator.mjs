const DAY = 86_400_000;
const creditMonths = new Map([
  ["monthly", 1],
  ["quarterly", 3],
  ["semiannual", 6],
  ["annual", 12],
]);

export function parseWon(value) {
  const text = value.trim();
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(text)) return null;
  const amount = Number(text.replaceAll(",", ""));
  return Number.isSafeInteger(amount) ? amount : null;
}

function calendarDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return null;
  const date = new Date(value + "T00:00:00Z");
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return null;
  return date;
}

// Always count from opening so that February cannot shift a March 31 deposit.
function anniversary(start, months) {
  const date = new Date(start);
  date.setUTCMonth(start.getUTCMonth() + months + 1, 0);
  date.setUTCDate(Math.min(start.getUTCDate(), date.getUTCDate()));
  return date;
}

function accountDuration(start, end) {
  let months = (end.getUTCFullYear() - start.getUTCFullYear()) * 12
    + end.getUTCMonth() - start.getUTCMonth();
  if (anniversary(start, months) > end) months -= 1;
  return { months, days: (end - anniversary(start, months)) / DAY };
}

function maturityBalance(start, end, duration, deposit, rate, method) {
  const deposits = duration.months + (duration.days > 0 ? 1 : 0);
  if (rate === 0 || deposit === 0) return deposit * deposits;

  const monthsPerCredit = creditMonths.get(method);
  let creditStart = start;
  let creditEnd = monthsPerCredit ? anniversary(start, monthsPerCredit) : null;
  let balance = 0;
  let accrued = 0;
  let from = start;

  for (let month = 1; month <= deposits; month += 1) {
    balance += deposit;
    const nextDeposit = anniversary(start, month);
    const until = nextDeposit < end ? nextDeposit : end;
    const days = (until - from) / DAY;

    if (method === "simple") {
      accrued += balance * rate * days / 365;
    } else if (method === "daily") {
      balance *= Math.exp(days * Math.log1p(rate / 365));
    } else {
      const fraction = (until - from) / (creditEnd - creditStart);
      accrued += balance * (rate * monthsPerCredit / 12) * fraction;
      if (until.getTime() === creditEnd.getTime()) {
        balance += accrued;
        accrued = 0;
        creditStart = creditEnd;
        creditEnd = anniversary(start, month + monthsPerCredit);
      }
    }
    if (balance + accrued > Number.MAX_SAFE_INTEGER) return Infinity;
    from = until;
  }
  return balance + accrued;
}

export function calculateAccount({ startDate, endDate, contribution, rate, compounding }) {
  const errors = {};
  const start = calendarDate(startDate);
  const end = calendarDate(endDate);
  const deposit = parseWon(contribution);
  const percent = rate.trim() === "" ? NaN : Number(rate);

  if (!start) errors.startDate = "Enter a valid start date.";
  if (!end) errors.endDate = "Enter a valid end date.";
  if (start && end && end <= start) errors.endDate = "Choose a date after the start date.";
  if (deposit === null) errors.contribution = "Enter a whole-won amount of zero or more.";
  if (!Number.isFinite(percent) || percent < 0) errors.rate = "Enter a rate of zero or more.";
  if (compounding !== "simple" && compounding !== "daily" && !creditMonths.has(compounding)) {
    errors.compounding = "Choose an interest method.";
  }

  const duration = start && end && end > start ? accountDuration(start, end) : null;
  let total = null;
  if (Object.keys(errors).length === 0) {
    const value = maturityBalance(start, end, duration, deposit, percent / 100, compounding);
    if (Number.isFinite(value) && value <= Number.MAX_SAFE_INTEGER) total = value;
    else errors.total = "This estimate is too large to display in whole won.";
  }
  return { duration, total, errors };
}
