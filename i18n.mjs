export const messages = {
  en: {
    title: "Savings calculator",
    description: "Track lump sum deposits and estimate monthly savings account balances in Korean won.",
    monthlyAccounts: "Monthly deposits",
    lumpSumAccounts: "Lump sum deposits",
    addAccount: "Add account",
    monthlyCaption: "Monthly savings account inputs and estimated balances to date in Korean won",
    lumpSumCaption: "Lump sum deposits, interest rates, and principal amounts in Korean won",
    name: "Name",
    startDate: "Start date",
    endDate: "End date",
    duration: "Duration",
    contribution: "Deposit",
    rate: "Annual rate",
    lumpSumRate: "Interest rate",
    taxRate: "Tax rate",
    compounding: "Interest method",
    totalContribution: "Principal",
    totalInterest: "Net interest",
    total: "Payout",
    totals: "Totals",
    simple: "Simple",
    daily: "Daily",
    monthly: "Monthly",
    quarterly: "Quarterly",
    semiannual: "Semiannual",
    annual: "Annual",
    empty: "No accounts yet.",
    temporary: "Browser storage is unavailable. Changes last for this visit.",
    unreadable: "Saved rows could not be read. Add your account details again.",
    contributionLabel: "Deposit amount in won",
    rateLabel: "Annual interest rate in percent",
    lumpSumRateLabel: "Interest rate in percent",
    taxRateLabel: "Interest tax rate in percent",
    fieldLabel: (label, number) => label + ", account " + number,
    removeAccount: number => "Remove account " + number,
    moveAccountUp: number => "Move account " + number + " up",
    moveAccountDown: number => "Move account " + number + " down",
    errors: {
      startDate: "Enter a valid start date.",
      endDate: "Enter a valid end date.",
      dateOrder: "Choose a date after the start date.",
      depositType: "Choose a deposit type.",
      contribution: "Enter a whole-won amount of zero or more.",
      rate: "Enter a rate of zero or more.",
      taxRate: "Enter a tax rate from 0% to 100%.",
      compounding: "Choose an interest method.",
      total: "This estimate is too large to display in whole won.",
    },
  },
  ko: {
    title: "예금·적금 계산기",
    description: "예금 원금을 기록하고 적금의 현재 예상 잔액을 원 단위로 계산합니다.",
    monthlyAccounts: "적금",
    lumpSumAccounts: "예금",
    addAccount: "계좌 추가",
    monthlyCaption: "적금 납입 조건과 현재 예상 잔액(원)",
    lumpSumCaption: "예금 정보, 금리 및 원금(원)",
    name: "이름",
    startDate: "가입일",
    endDate: "만기일",
    duration: "가입 기간",
    contribution: "납입액",
    rate: "연이율",
    lumpSumRate: "금리",
    taxRate: "세율",
    compounding: "이자 계산 방식",
    totalContribution: "원금",
    totalInterest: "세후 이자",
    total: "예상 수령액",
    totals: "합계",
    simple: "단리",
    daily: "일복리",
    monthly: "월복리",
    quarterly: "분기 복리",
    semiannual: "반기 복리",
    annual: "연복리",
    empty: "아직 등록한 계좌가 없습니다.",
    temporary: "브라우저에 저장할 수 없어 입력한 내용은 이번 방문 중에만 유지됩니다.",
    unreadable: "저장된 계좌 정보를 불러올 수 없습니다. 계좌 정보를 다시 입력해 주세요.",
    contributionLabel: "납입액(원)",
    rateLabel: "연이율(%)",
    lumpSumRateLabel: "금리(%)",
    taxRateLabel: "이자 세율(%)",
    fieldLabel: (label, number) => number + "번 계좌 " + label,
    removeAccount: number => number + "번 계좌 삭제",
    moveAccountUp: number => number + "번 계좌 위로 이동",
    moveAccountDown: number => number + "번 계좌 아래로 이동",
    errors: {
      startDate: "가입일을 올바르게 입력해 주세요.",
      endDate: "만기일을 올바르게 입력해 주세요.",
      dateOrder: "가입일보다 늦은 만기일을 선택해 주세요.",
      depositType: "납입 방식을 선택해 주세요.",
      contribution: "납입액을 0원 이상의 정수로 입력해 주세요.",
      rate: "연이율을 0 이상의 숫자로 입력해 주세요.",
      taxRate: "세율을 0% 이상 100% 이하로 입력해 주세요.",
      compounding: "이자 계산 방식을 선택해 주세요.",
      total: "계산 금액이 너무 커서 원 단위로 표시할 수 없습니다.",
    },
  },
};

export function browserLanguage({ language, languages }) {
  const preferred = language || languages?.[0] || "";
  return /^ko(?:-|$)/i.test(preferred) ? "ko" : "en";
}

export function localizeDocument(doc, language) {
  doc.documentElement.lang = language;
  const copy = messages[language];
  const templates = Array.from(doc.querySelectorAll("template"), template => template.content);
  for (const root of [doc, ...templates]) {
    for (const element of root.querySelectorAll("[data-i18n]")) {
      const text = copy[element.dataset.i18n];
      const attribute = element.dataset.i18nAttr;
      if (attribute) element.setAttribute(attribute, text);
      else element.textContent = text;
    }
  }
}

export function durationFormatter(language) {
  const options = { style: "unit", unitDisplay: "long", useGrouping: false };
  const month = new Intl.NumberFormat(language, { ...options, unit: "month" });
  const day = new Intl.NumberFormat(language, { ...options, unit: "day" });
  return ({ months, days }) => {
    const parts = [];
    if (months) parts.push(month.format(months));
    if (days) parts.push(day.format(days));
    return parts.join(language === "ko" ? " " : ", ");
  };
}
