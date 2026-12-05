import assert from "node:assert/strict";
import test from "node:test";
import { calculateAccount, calculateLumpSum, sumWholeWon, summarizeMonths } from "../calculator.mjs";

const example = {
  startDate: "2026-01-01",
  endDate: "2026-04-01",
  contribution: "100,000",
  rate: "12",
  taxRate: "0",
  compounding: "monthly",
};

function estimate(changes = {}, asOfDate) {
  const asOfDay = asOfDate && new Date(asOfDate);
  return calculateAccount({ ...example, ...changes }, undefined, { asOfDay });
}

function closeTo(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 0.00001, actual + " should equal " + expected);
}

test("totals add rounded amounts and preserve large whole-won sums", () => {
  assert.equal(sumWholeWon([null]), null);
  assert.equal(sumWholeWon([0, null]), 0n);
  assert.equal(sumWholeWon([100.49, 100.49, null]), 200n);
  assert.equal(sumWholeWon([1.5, 2.5]), 5n);
  assert.equal(sumWholeWon([Number.MAX_SAFE_INTEGER, 2]), 9_007_199_254_740_993n);
});

test("lump sum principal uses the entered deposit amount", () => {
  const principal = { totalContribution: 100000, errors: {} };
  assert.deepEqual(calculateLumpSum({ contribution: "100,000" }), principal);
  assert.deepEqual(calculateLumpSum({ contribution: "100,000", rate: "3.75" }), principal);
  assert.deepEqual(calculateLumpSum({ contribution: "100,000", taxRate: "101" }), principal);
  assert.equal(calculateLumpSum({ contribution: "0" }).totalContribution, 0);

  const invalidDeposit = calculateLumpSum({ contribution: "1.50" });
  assert.equal(invalidDeposit.totalContribution, null);
  assert.ok(invalidDeposit.errors.contribution);
});

test("three opening-day deposits earn monthly or quarterly interest", () => {
  const result = estimate();
  assert.deepEqual(result.duration, { months: 3, days: 0 });
  assert.deepEqual(result.errors, {});
  assert.equal(result.totalContribution, 300000);
  closeTo(result.totalInterest, 6040.1);
  closeTo(result.total, 306040.1);
  closeTo(estimate({ compounding: "quarterly" }).total, 306000);
  const noInterest = estimate({ rate: "0" });
  assert.equal(noInterest.totalInterest, 0);
  assert.equal(noInterest.total, noInterest.totalContribution);
});

test("the default tax applies to compounded interest through maturity", () => {
  const result = estimate({ taxRate: undefined });
  assert.equal(result.totalContribution, 300000);
  closeTo(result.totalTax, 6040.1 * 0.154);
  closeTo(result.totalInterest, 6040.1 * 0.846);
  closeTo(result.total, 300000 + 6040.1 * 0.846);
  assert.deepEqual(result.monthly.map(month => month.tax), [154, 310, 466, 0]);
  assert.deepEqual(result.monthly.map(month => month.interest), [846, 1700, 2564, 0]);

  const allTaxed = estimate({ taxRate: "100" });
  closeTo(allTaxed.totalTax, 6040.1);
  assert.equal(allTaxed.totalInterest, 0);
  assert.equal(allTaxed.total, allTaxed.totalContribution);
});

test("maturity includes the unfinished credit period", () => {
  const result = estimate({ startDate: "2026-04-01", endDate: "2026-04-16" });
  assert.deepEqual(result.duration, { months: 0, days: 15 });
  assert.equal(result.totalContribution, 100000);
  closeTo(result.totalInterest, 500);
  closeTo(result.total, 100500);
  // April and May deposits are held 45 and 15 days of a 91-day quarter.
  closeTo(estimate({ startDate: "2026-04-01", endDate: "2026-05-16", compounding: "quarterly" }).total,
    200000 + 100000 * 0.03 * (45 + 15) / 91);
});

test("balances to date include only elapsed deposits and after-tax interest", () => {
  for (const [depositType, principal, grossInterest] of [["monthly", 200000, 2005], ["lumpSum", 100000, 1505]]) {
    const result = estimate({ depositType, taxRate: "20" }, "2026-02-15");
    assert.deepEqual(result.duration, { months: 3, days: 0 });
    assert.equal(result.totalContribution, principal);
    closeTo(result.totalTax, grossInterest * 0.2);
    closeTo(result.totalInterest, grossInterest * 0.8);
    closeTo(result.total, principal + grossInterest * 0.8);
  }
});

test("an active account counts the deposit due on its month-end anniversary", () => {
  const account = { startDate: "2024-01-31", endDate: "2024-03-31" };
  assert.equal(estimate(account, "2024-02-28").totalContribution, 100000);
  const anniversary = estimate(account, "2024-02-29");
  assert.equal(anniversary.totalContribution, 200000);
  closeTo(anniversary.totalInterest, 1000);
  closeTo(anniversary.total, 201000);

  const maturity = estimate(account);
  assert.equal(maturity.totalContribution, 200000);
  assert.deepEqual(estimate(account, "2024-03-31"), maturity);
  assert.deepEqual(estimate(account, "2024-04-15"), maturity);
});

test("balances are zero before opening and include the first deposit on opening day", () => {
  for (const depositType of ["monthly", "lumpSum"]) {
    for (const [asOfDate, principal] of [["2025-12-31", 0], ["2026-01-01", 100000]]) {
      const result = estimate({ depositType }, asOfDate);
      assert.deepEqual(result.errors, {});
      assert.equal(result.totalContribution, principal);
      assert.equal(result.totalInterest, 0);
      assert.equal(result.total, principal);
    }
  }
});

test("two years of deposits, including a leap day, under each interest method", () => {
  // Reference balances from a day-by-day ledger with calendar-date interest credits.
  const balances = {
    simple: 2700690.410959,
    daily: 2726811.241242,
    monthly: 2724319.950172,
    quarterly: 2720983.440782,
    semiannual: 2716619.995356,
    annual: 2709855.935325,
  };
  for (const [compounding, expected] of Object.entries(balances)) {
    const result = estimate({ startDate: "2024-01-01", endDate: "2026-01-01", compounding });
    assert.equal(result.totalContribution, 2400000);
    closeTo(result.totalInterest, expected - 2400000);
    assert.equal(result.totalContribution + Math.round(result.totalInterest), Math.round(result.total));
    closeTo(result.total, expected);
  }
});

test("one lump-sum deposit earns interest for the entire term under each method", () => {
  const days = 731;
  const factors = {
    simple: 1 + 0.12 * days / 365,
    daily: (1 + 0.12 / 365) ** days,
    monthly: 1.01 ** 24,
    quarterly: 1.03 ** 8,
    semiannual: 1.06 ** 4,
    annual: 1.12 ** 2,
  };
  for (const [compounding, factor] of Object.entries(factors)) {
    const result = estimate({ depositType: "lumpSum", startDate: "2024-01-31", endDate: "2026-01-31", compounding });
    assert.deepEqual(result.errors, {});
    assert.equal(result.totalContribution, 100000);
    closeTo(result.total, 100000 * factor);
  }
});

test("month-end deposits return to the opening day after February", () => {
  for (const [year, februaryEnd] of [["2024", "29"], ["2025", "28"]]) {
    const startDate = year + "-01-31";
    const february = estimate({ startDate, endDate: year + "-02-" + februaryEnd });
    assert.deepEqual(february.duration, { months: 1, days: 0 });
    assert.equal(february.totalContribution, 100000);
    closeTo(february.total, 101000);
    const march = estimate({ startDate, endDate: year + "-03-30", rate: "0" });
    assert.deepEqual(march.duration, { months: 1, days: 30 });
    assert.equal(march.total, 200000);
    const april = estimate({ startDate, endDate: year + "-04-01", rate: "0" });
    assert.deepEqual(april.duration, { months: 2, days: 1 });
    assert.equal(april.totalContribution, 300000);
    assert.equal(april.total, 300000);
  }
});

test("the breakdown splits earned interest at calendar boundaries, including a leap month", () => {
  const result = estimate({ startDate: "2024-01-31", endDate: "2024-03-30" });
  const january = 2024 * 12;
  // January earns one day of the first period. February includes the next deposit on leap day.
  assert.deepEqual(result.monthly, [
    { month: january, contribution: 100000, interest: 34, tax: 0 },
    { month: january + 1, contribution: 100000, interest: 1031, tax: 0 },
    { month: january + 2, contribution: 0, interest: 1880, tax: 0 },
  ]);
  assert.equal(result.monthly.reduce((sum, row) => sum + row.interest, 0), Math.round(result.totalInterest));

  const daily = estimate({ startDate: "2024-01-31", endDate: "2024-02-02", contribution: "10,000", rate: "365", compounding: "daily" });
  assert.deepEqual(daily.monthly, [
    { month: january, contribution: 10000, interest: 100, tax: 0 },
    { month: january + 1, contribution: 0, interest: 101, tax: 0 },
  ]);
});

test("the breakdown combines a lump sum with monthly deposits through partial maturity", () => {
  const lumpSum = estimate({ depositType: "lumpSum", startDate: "2024-01-31", endDate: "2024-03-16" });
  const january = 2024 * 12;
  assert.deepEqual(lumpSum.monthly, [
    { month: january, contribution: 100000, interest: 34, tax: 0 },
    { month: january + 1, contribution: 0, interest: 999, tax: 0 },
    { month: january + 2, contribution: 0, interest: 488, tax: 0 },
  ]);

  const monthly = estimate({
    depositType: "monthly", startDate: "2024-02-29", endDate: "2024-04-29", contribution: "200", rate: "0",
  });
  const { months, totalContribution, totalInterest } = summarizeMonths([lumpSum, monthly]);
  assert.deepEqual(Array.from(months.values(), month => month.contribution), [100000n, 200n, 200n, 0n]);
  assert.equal(totalContribution, 100400n);
  assert.equal(totalInterest, 1521n);
});

test("cumulative tax and balances combine accounts with different tax rates", () => {
  const monthly = estimate({ taxRate: "15.4" });
  const lumpSum = estimate({ depositType: "lumpSum", startDate: "2026-02-01", taxRate: "25" });
  const { months, totalTax } = summarizeMonths([monthly, lumpSum]);
  assert.deepEqual(Array.from(months.values(), month => month.cumulativeTax), [154n, 714n, 1433n, 1433n]);
  assert.deepEqual(Array.from(months.values(), month => month.cumulativeBalance), [100846n, 303296n, 406618n, 406618n]);
  assert.equal(totalTax, 1433n);
});

test("cumulative amounts combine overlapping accounts and carry through inactive months", () => {
  const first = estimate();
  const second = estimate({ startDate: "2026-03-15", endDate: "2026-03-30", contribution: "7", rate: "0" });
  const later = estimate({ startDate: "2026-06-15", endDate: "2026-06-30", contribution: "3", rate: "0" });
  const incomplete = estimate({ endDate: "2026-08-01", rate: "" });
  const { months, firstMonth, lastMonth, totalContribution, totalInterest } = summarizeMonths([later, first, second, incomplete]);
  assert.equal(firstMonth, 2026 * 12);
  assert.equal(lastMonth, 2026 * 12 + 5);
  assert.deepEqual(months.get(firstMonth + 2), {
    contribution: 100007n, interest: 3030n, tax: 0n,
    cumulativeContribution: 300007n, cumulativeInterest: 6040n, cumulativeTax: 0n, cumulativeBalance: 306047n,
  });
  // April is the first account's maturity month and May falls between accounts.
  for (const month of [firstMonth + 3, firstMonth + 4]) {
    assert.deepEqual(months.get(month), {
      contribution: 0n, interest: 0n, tax: 0n,
      cumulativeContribution: 300007n, cumulativeInterest: 6040n, cumulativeTax: 0n, cumulativeBalance: 306047n,
    });
  }
  assert.deepEqual(months.get(lastMonth), {
    contribution: 3n, interest: 0n, tax: 0n,
    cumulativeContribution: totalContribution, cumulativeInterest: totalInterest, cumulativeTax: 0n, cumulativeBalance: 306050n,
  });
  assert.equal(totalContribution, 300010n);
  assert.equal(totalInterest, 6040n);
});

test("dates are complete calendar dates and maturity follows opening", () => {
  for (const [field, value] of [
    ["startDate", ""], ["startDate", "2026-02-29"], ["startDate", "2026-2-01"],
    ["endDate", "2026-01-01"], ["endDate", "2025-12-31"],
  ]) {
    const result = estimate({ [field]: value });
    assert.equal(result.duration, null);
    assert.equal(result.totalContribution, null);
    assert.equal(result.totalInterest, null);
    assert.equal(result.total, null);
    assert.ok(result.errors[field]);
  }
});

test("incomplete or invalid amounts leave the valid duration available", () => {
  for (const [field, value] of [
    ["contribution", ""], ["contribution", "-1"], ["contribution", "0.50"], ["contribution", "1,00"],
    ["rate", ""], ["rate", "-1"], ["rate", "Infinity"],
    ["taxRate", ""], ["taxRate", "-0.1"], ["taxRate", "100.1"], ["taxRate", "Infinity"],
    ["compounding", "unknown"],
  ]) {
    const result = estimate({ [field]: value });
    assert.deepEqual(result.duration, { months: 3, days: 0 });
    assert.equal(result.totalContribution, field === "contribution" ? null : 300000);
    assert.equal(result.totalInterest, null);
    assert.equal(result.totalTax, null);
    assert.equal(result.total, null);
    assert.ok(result.errors[field]);
  }
  const zero = estimate({ contribution: "0" });
  assert.equal(zero.totalContribution, 0);
  assert.equal(zero.totalInterest, 0);
  assert.equal(zero.total, 0);

  const invalidType = estimate({ depositType: "unknown" });
  assert.ok(invalidType.errors.depositType);
  assert.equal(invalidType.totalContribution, null);
  assert.equal(invalidType.total, null);
});

test("fractional won carry forward and unrepresentable totals have a field message", () => {
  const small = estimate({ contribution: "1" });
  closeTo(small.total, 3.060401);
  closeTo(small.totalInterest, 0.060401);
  const result = estimate({ contribution: "9007199254740991", rate: "0" });
  assert.equal(result.totalContribution, null);
  assert.equal(result.totalInterest, null);
  assert.equal(result.total, null);
  assert.ok(result.errors.total);
  const highRate = estimate({ rate: "1e200" });
  assert.equal(highRate.totalContribution, 300000);
  assert.equal(highRate.totalInterest, null);
  assert.equal(highRate.total, null);
  assert.ok(highRate.errors.total);
});
