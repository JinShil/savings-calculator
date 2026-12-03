import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { calculateAccount } from "../calculator.mjs";
import { browserLanguage, durationFormatter, messages } from "../i18n.mjs";

test("only a primary Korean language selects Korean", () => {
  for (const language of ["ko", "ko-KR", "KO-kp", "ko-Kore-KR"]) {
    assert.equal(browserLanguage({ language }), "ko");
  }
  for (const language of ["en-US", "ja-JP", "fr", "kok-IN"]) {
    assert.equal(browserLanguage({ language, languages: [language, "ko-KR"] }), "en");
  }
  assert.equal(browserLanguage({ languages: ["ko-KR", "en-US"] }), "ko");
  assert.equal(browserLanguage({}), "en");
});

test("both languages cover the calculator at the project root and its validation messages", () => {
  assert.deepEqual(Object.keys(messages.ko).sort(), Object.keys(messages.en).sort());
  assert.deepEqual(Object.keys(messages.ko.errors).sort(), Object.keys(messages.en.errors).sort());
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.match(html, /id="account-rows"/);
  assert.match(html, /id="lump-sum-rows"/);
  for (const [, key] of html.matchAll(/\bdata-i18n="([^"]+)"/g)) {
    assert.equal(typeof messages.en[key], "string", key);
    assert.match(messages.ko[key], /[가-힣]/, key);
  }
});

test("calendar durations use each language’s units and word order", () => {
  const en = durationFormatter("en");
  const ko = durationFormatter("ko");
  assert.equal(en({ months: 1, days: 2 }), "1 month, 2 days");
  assert.equal(en({ months: 2, days: 1 }), "2 months, 1 day");
  assert.equal(ko({ months: 1, days: 2 }), "1개월 2일");
  assert.equal(ko({ months: 0, days: 1 }), "1일");
  assert.equal(ko({ months: 2, days: 0 }), "2개월");
});

test("the same saved inputs produce localized errors and the same payout", () => {
  const account = { startDate: "2026-01-01", endDate: "2026-04-01", contribution: "100,000", rate: "12", compounding: "monthly" };
  assert.deepEqual(calculateAccount(account, messages.ko.errors), calculateAccount(account));
  const invalid = { ...account, endDate: account.startDate, contribution: "-1", taxRate: "101" };
  assert.deepEqual(calculateAccount(invalid, messages.ko.errors).errors, {
    endDate: "가입일보다 늦은 만기일을 선택해 주세요.",
    contribution: "납입액을 0원 이상의 정수로 입력해 주세요.",
    taxRate: "세율을 0% 이상 100% 이하로 입력해 주세요.",
  });
});
