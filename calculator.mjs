import { messages } from "./i18n.mjs";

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

export function sumWholeWon(amounts) {
  let total = null;
  for (const amount of amounts) {
    if (amount == null) continue;
    // Sum each rounded amount so the total matches the displayed rows.
    total = (total ?? 0n) + BigInt(Math.round(amount));
  }
  return total;
}

function parseTaxPercent(value) {
  const percent = value.trim() === "" ? NaN : Number(value);
  return percent >= 0 && percent <= 100 ? percent : null;
}

export function calculateLumpSum({ contribution }, errorText = messages.en.errors) {
  const totalContribution = parseWon(contribution);
  const errors = {};
  if (totalContribution === null) errors.contribution = errorText.contribution;
  return { totalContribution, errors };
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

function calendarMonth(date) {
  return date.getUTCFullYear() * 12 + date.getUTCMonth();
}

function accountSchedule(start, end, { periodCount, depositCount, deposit, rate, taxRate, method }) {
  const monthsPerCredit = creditMonths.get(method);
  const dailyRate = Math.log1p(rate / 365);
  const months = [];
  let creditStart = start;
  let creditEnd = monthsPerCredit ? anniversary(start, monthsPerCredit) : null;
  let balance = 0;
  let accrued = 0;
  let principal = 0;
  let from = start;
  let finalContribution = 0;

  for (let period = 1; period <= periodCount; period += 1) {
    const contribution = period <= depositCount ? deposit : 0;
    balance += contribution;
    principal += contribution;
    const nextAnniversary = anniversary(start, period);
    const until = nextAnniversary < end ? nextAnniversary : end;
    const days = (until - from) / DAY;
    const openingBalance = balance;
    const openingAccrued = accrued;
    let interest = 0;

    if (method === "simple") {
      interest = balance * rate * days / 365;
      accrued += interest;
    } else if (method === "daily") {
      balance *= Math.exp(days * dailyRate);
    } else {
      const fraction = (until - from) / (creditEnd - creditStart);
      interest = balance * (rate * monthsPerCredit / 12) * fraction;
      accrued += interest;
      if (until.getTime() === creditEnd.getTime()) {
        balance += accrued;
        accrued = 0;
        creditStart = creditEnd;
        creditEnd = anniversary(start, period + monthsPerCredit);
      }
    }
    const value = balance + accrued;
    if (!(value <= Number.MAX_SAFE_INTEGER)) return null;

    // An interval between anniversaries can cross one calendar-month boundary.
    const nextMonth = new Date(from);
    nextMonth.setUTCMonth(from.getUTCMonth() + 1, 1);
    finalContribution = contribution;
    if (nextMonth <= until) {
      let monthValue = value;
      if (nextMonth < until) {
        const daysInMonth = (nextMonth - from) / DAY;
        monthValue = method === "daily"
          ? openingBalance * Math.exp(daysInMonth * dailyRate)
          : openingBalance + (openingAccrued + interest * (daysInMonth / days));
      }
      months.push({ month: calendarMonth(from), contribution, interestToDate: monthValue - principal });
      finalContribution = 0;
    }
    from = until;
  }

  // A deposit on the cutoff date adds principal without earning interest yet.
  const cutoffDeposit = depositCount > periodCount ? deposit : 0;
  const grossBalance = balance + accrued;
  if (!(grossBalance + cutoffDeposit <= Number.MAX_SAFE_INTEGER)) return null;

  const grossInterest = grossBalance - principal;
  const netShare = 1 - taxRate;
  const totalInterest = grossInterest * netShare;
  const totalTax = grossInterest * taxRate;
  months.push({ month: calendarMonth(end), contribution: finalContribution + cutoffDeposit, interestToDate: grossInterest });

  // Round the running amounts so the displayed months add up to the account totals.
  const roundedInterest = Math.round(totalInterest);
  const roundedTax = Math.round(totalTax);
  let previousInterest = 0;
  let previousTax = 0;
  const monthly = months.map(({ month, contribution, interestToDate }) => {
    const cumulativeInterest = Math.max(previousInterest, Math.min(roundedInterest, Math.round(interestToDate * netShare)));
    const cumulativeTax = Math.max(previousTax, Math.min(roundedTax, Math.round(interestToDate * taxRate)));
    const interest = cumulativeInterest - previousInterest;
    const tax = cumulativeTax - previousTax;
    previousInterest = cumulativeInterest;
    previousTax = cumulativeTax;
    return { month, contribution, interest, tax };
  });
  return { monthly, totalInterest, totalTax, total: principal + cutoffDeposit + totalInterest };
}

// Represent asOfDay at midnight UTC, like the start and end dates.
export function calculateAccount(
  { startDate, endDate, depositType = "monthly", contribution, rate, taxRate = "15.4", compounding },
  errorText = messages.en.errors,
  { asOfDay } = {},
) {
  const errors = {};
  const start = calendarDate(startDate);
  const end = calendarDate(endDate);
  const deposit = parseWon(contribution);
  const percent = rate.trim() === "" ? NaN : Number(rate);
  const taxPercent = parseTaxPercent(taxRate);
  const validDepositType = depositType === "monthly" || depositType === "lumpSum";

  if (!start) errors.startDate = errorText.startDate;
  if (!end) errors.endDate = errorText.endDate;
  if (start && end && end <= start) errors.endDate = errorText.dateOrder;
  if (!validDepositType) errors.depositType = errorText.depositType;
  if (deposit === null) errors.contribution = errorText.contribution;
  if (!Number.isFinite(percent) || percent < 0) errors.rate = errorText.rate;
  if (taxPercent === null) errors.taxRate = errorText.taxRate;
  if (compounding !== "simple" && compounding !== "daily" && !creditMonths.has(compounding)) {
    errors.compounding = errorText.compounding;
  }

  const duration = start && end && end > start ? accountDuration(start, end) : null;
  const result = { duration, monthly: [], totalContribution: null, totalInterest: null, totalTax: null, total: null, errors };
  if (!duration || deposit === null || !validDepositType) return result;

  const cutoff = asOfDay && asOfDay < end ? asOfDay : end;
  if (cutoff < start) {
    result.totalContribution = 0;
    if (!Object.keys(errors).length) Object.assign(result, { totalInterest: 0, totalTax: 0, total: 0 });
    return result;
  }

  const elapsed = cutoff === end ? duration : accountDuration(start, cutoff);
  const periodCount = elapsed.months + (elapsed.days > 0 ? 1 : 0);
  // Monthly deposits include an anniversary at the cutoff when the account is still open.
  const depositCount = depositType === "lumpSum" ? 1
    : periodCount + (cutoff < end && elapsed.days === 0 ? 1 : 0);
  const principal = deposit * depositCount;
  if (Number.isSafeInteger(principal)) result.totalContribution = principal;
  else errors.total = errorText.total;
  if (Object.keys(errors).length) return result;

  const ratePerYear = deposit === 0 ? 0 : percent / 100;
  const schedule = accountSchedule(start, cutoff, {
    periodCount, depositCount, deposit, rate: ratePerYear, taxRate: taxPercent / 100, method: compounding,
  });
  if (schedule) Object.assign(result, schedule);
  else errors.total = errorText.total;
  return result;
}

export function summarizeMonths(accounts) {
  const months = new Map();
  let firstMonth = Infinity;
  let lastMonth = -Infinity;

  for (const { monthly } of accounts) {
    if (!monthly.length) continue;
    firstMonth = Math.min(firstMonth, monthly[0].month);
    lastMonth = Math.max(lastMonth, monthly.at(-1).month);
    for (const { month, contribution, interest, tax = 0 } of monthly) {
      const values = months.get(month) ?? { contribution: 0n, interest: 0n, tax: 0n };
      values.contribution += BigInt(contribution);
      values.interest += BigInt(interest);
      values.tax += BigInt(tax);
      months.set(month, values);
    }
  }

  let totalContribution = 0n;
  let totalInterest = 0n;
  let totalTax = 0n;
  for (let month = firstMonth; month <= lastMonth; month += 1) {
    const values = months.get(month) ?? { contribution: 0n, interest: 0n, tax: 0n };
    totalContribution += values.contribution;
    totalInterest += values.interest;
    totalTax += values.tax;
    values.cumulativeContribution = totalContribution;
    values.cumulativeInterest = totalInterest;
    values.cumulativeTax = totalTax;
    values.cumulativeBalance = totalContribution + totalInterest;
    months.set(month, values);
  }
  return { months, firstMonth, lastMonth, totalContribution, totalInterest, totalTax };
}
