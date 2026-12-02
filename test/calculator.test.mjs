import assert from "node:assert/strict";
import test from "node:test";
import { calculateAccount } from "../docs/calculator.mjs";

const example = {
  startDate: "2026-01-01",
  endDate: "2026-04-01",
  contribution: "100,000",
  rate: "12",
  compounding: "monthly",
};

function estimate(changes = {}) {
  return calculateAccount({ ...example, ...changes });
}

function closeTo(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 0.00001, actual + " should equal " + expected);
}

test("three opening-day deposits earn monthly or quarterly interest", () => {
  const result = estimate();
  assert.deepEqual(result.duration, { months: 3, days: 0 });
  assert.deepEqual(result.errors, {});
  closeTo(result.total, 306040.1);
  closeTo(estimate({ compounding: "quarterly" }).total, 306000);
  assert.equal(estimate({ rate: "0" }).total, 300000);
});

test("maturity includes the unfinished credit period", () => {
  const result = estimate({ startDate: "2026-04-01", endDate: "2026-04-16" });
  assert.deepEqual(result.duration, { months: 0, days: 15 });
  closeTo(result.total, 100500);
  // April and May deposits are held 45 and 15 days of a 91-day quarter.
  closeTo(estimate({ startDate: "2026-04-01", endDate: "2026-05-16", compounding: "quarterly" }).total,
    200000 + 100000 * 0.03 * (45 + 15) / 91);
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
    closeTo(result.total, expected);
  }
});

test("month-end deposits return to the opening day after February", () => {
  for (const [year, februaryEnd] of [["2024", "29"], ["2025", "28"]]) {
    const startDate = year + "-01-31";
    const february = estimate({ startDate, endDate: year + "-02-" + februaryEnd });
    assert.deepEqual(february.duration, { months: 1, days: 0 });
    closeTo(february.total, 101000);
    const march = estimate({ startDate, endDate: year + "-03-30", rate: "0" });
    assert.deepEqual(march.duration, { months: 1, days: 30 });
    assert.equal(march.total, 200000);
    const april = estimate({ startDate, endDate: year + "-04-01", rate: "0" });
    assert.deepEqual(april.duration, { months: 2, days: 1 });
    assert.equal(april.total, 300000);
  }
});

test("dates are complete calendar dates and maturity follows opening", () => {
  for (const [field, value] of [
    ["startDate", ""], ["startDate", "2026-02-29"], ["startDate", "2026-2-01"],
    ["endDate", "2026-01-01"], ["endDate", "2025-12-31"],
  ]) {
    const result = estimate({ [field]: value });
    assert.equal(result.duration, null);
    assert.equal(result.total, null);
    assert.ok(result.errors[field]);
  }
});

test("incomplete or invalid amounts leave the valid duration available", () => {
  for (const [field, value] of [
    ["contribution", ""], ["contribution", "-1"], ["contribution", "0.50"], ["contribution", "1,00"],
    ["rate", ""], ["rate", "-1"], ["rate", "Infinity"], ["compounding", "unknown"],
  ]) {
    const result = estimate({ [field]: value });
    assert.deepEqual(result.duration, { months: 3, days: 0 });
    assert.equal(result.total, null);
    assert.ok(result.errors[field]);
  }
  assert.equal(estimate({ contribution: "0" }).total, 0);
});

test("fractional won carry forward and unrepresentable totals have a field message", () => {
  closeTo(estimate({ contribution: "1" }).total, 3.060401);
  const result = estimate({ contribution: "9007199254740991", rate: "0" });
  assert.equal(result.total, null);
  assert.ok(result.errors.total);
});
