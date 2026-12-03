export const messages = {
  en: {
    title: "Savings calculator",
    description: "Estimate the maturity payout of savings accounts with lump-sum or monthly deposits in Korean won.",
    accounts: "Your accounts",
    addAccount: "Add account",
    caption: "Savings account inputs and estimated maturity payouts in Korean won",
    name: "Name",
    startDate: "Start date",
    endDate: "End date",
    duration: "Duration",
    depositType: "Deposit type",
    contribution: "Deposit",
    monthlyDeposit: "Monthly",
    lumpSumDeposit: "Lump sum",
    rate: "Annual rate",
    taxRate: "Tax rate",
    compounding: "Interest method",
    totalContribution: "Principal",
    totalInterest: "Net interest",
    total: "Payout",
    simple: "Simple",
    daily: "Daily",
    monthly: "Monthly",
    quarterly: "Quarterly",
    semiannual: "Semiannual",
    annual: "Annual",
    empty: "No accounts yet. Add an account to start an estimate.",
    temporary: "Browser storage is unavailable. Changes last for this visit.",
    unreadable: "Saved rows could not be read. Add your account details again.",
    breakdown: "Monthly breakdown",
    combinedBreakdown: "Combined monthly breakdown",
    breakdownEmpty: "Enter account details to see monthly deposits, net interest, tax to date, and net balances.",
    month: "Month",
    monthlyContribution: "Deposits",
    monthlyInterest: "Net interest",
    cumulative: "To date",
    cumulativeContribution: "Deposits to date",
    cumulativeInterest: "Net interest to date",
    cumulativeTax: "Tax to date",
    cumulativeBalance: "Net balance",
    breakdownPages: "Monthly breakdown pages",
    previousMonths: "Previous months",
    nextMonths: "Next months",
    contributionLabel: "Deposit amount in won",
    rateLabel: "Annual interest rate in percent",
    taxRateLabel: "Interest tax rate in percent",
    fieldLabel: (label, number) => label + ", account " + number,
    removeAccount: number => "Remove account " + number,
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
    title: "예·적금 계산기",
    description: "일시 납입 예금과 월 납입 적금의 예상 만기 수령액을 원 단위로 계산합니다.",
    accounts: "내 예·적금 계좌",
    addAccount: "계좌 추가",
    caption: "계좌별 예·적금 납입 조건과 예상 만기 수령액(원)",
    name: "이름",
    startDate: "가입일",
    endDate: "만기일",
    duration: "가입 기간",
    depositType: "납입 방식",
    contribution: "납입액",
    monthlyDeposit: "매월 납입",
    lumpSumDeposit: "일시 납입",
    rate: "연이율",
    taxRate: "세율",
    compounding: "이자 계산 방식",
    totalContribution: "원금",
    totalInterest: "세후 이자",
    total: "만기 수령액",
    simple: "단리",
    daily: "일복리",
    monthly: "월복리",
    quarterly: "분기 복리",
    semiannual: "반기 복리",
    annual: "연복리",
    empty: "아직 등록한 계좌가 없습니다. 계좌를 추가해 만기 수령액을 계산해 보세요.",
    temporary: "브라우저에 저장할 수 없어 입력한 내용은 이번 방문 중에만 유지됩니다.",
    unreadable: "저장된 계좌 정보를 불러올 수 없습니다. 계좌 정보를 다시 입력해 주세요.",
    breakdown: "월별 내역",
    combinedBreakdown: "전체 계좌 월별 내역",
    breakdownEmpty: "계좌 정보를 입력하면 월별 납입액과 세후 이자, 누적 세금과 세후 잔액을 확인할 수 있습니다.",
    month: "월",
    monthlyContribution: "납입액",
    monthlyInterest: "세후 이자",
    cumulative: "누적",
    cumulativeContribution: "누적 납입액",
    cumulativeInterest: "누적 세후 이자",
    cumulativeTax: "누적 세금",
    cumulativeBalance: "세후 잔액",
    breakdownPages: "월별 내역 페이지",
    previousMonths: "이전 월",
    nextMonths: "다음 월",
    contributionLabel: "납입액(원)",
    rateLabel: "연이율(%)",
    taxRateLabel: "이자 세율(%)",
    fieldLabel: (label, number) => number + "번 계좌 " + label,
    removeAccount: number => number + "번 계좌 삭제",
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
