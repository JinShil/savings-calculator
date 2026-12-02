export const messages = {
  en: {
    title: "Savings calculator",
    openCalculator: "Open the savings calculator",
    description: "Estimate the maturity payout of savings accounts with monthly deposits in Korean won.",
    intro: "Estimate what your monthly deposits will be worth at maturity, in Korean won.",
    accounts: "Your accounts",
    addAccount: "Add account",
    tableLabel: "Savings account table",
    caption: "Savings account inputs and estimated maturity payouts in Korean won",
    startDate: "Start date",
    endDate: "End date",
    duration: "Duration",
    contribution: "Monthly contribution",
    rate: "Annual interest rate",
    compounding: "Compounding",
    total: "Total at maturity",
    simple: "Simple",
    daily: "Daily",
    monthly: "Monthly",
    quarterly: "Quarterly",
    semiannual: "Semiannual",
    annual: "Annual",
    empty: "No accounts yet. Add an account to start an estimate.",
    saved: "Rows are saved in this browser.",
    temporary: "Browser storage is unavailable. Changes last for this visit.",
    unreadable: "Saved rows could not be read. Add your account details again.",
    beforeTaxes: "Estimates are before taxes and fees.",
    guide: "How interest is calculated",
    depositsHeading: "Monthly deposits",
    depositsHelp: "The first deposit is made on the start date. Each later deposit falls on the same day of the month, or its last day if the month is shorter. Deposits stop before the end date.",
    dailyHeading: "Simple and daily interest",
    dailyHelp: "Both use the annual rate divided by 365 for each calendar day. Simple interest is paid at maturity. Daily compounding adds each day’s interest to the balance for the next day.",
    periodsHeading: "Other compounding periods",
    periodsHelp: "The annual rate is divided into 12 monthly, 4 quarterly, 2 semiannual, or 1 annual credit period. Credit dates count from account opening. Each deposit earns interest for the fraction of the period it is held.",
    maturityHeading: "Maturity payout",
    maturityHelp: "The estimate includes deposits and interest earned up to the end date, including a partial final period. Only the displayed payout is rounded to whole won.",
    contributionLabel: "Monthly contribution in won",
    rateLabel: "Annual interest rate in percent",
    fieldLabel: (label, number) => label + ", account " + number,
    removeAccount: number => "Remove account " + number,
    errors: {
      startDate: "Enter a valid start date.",
      endDate: "Enter a valid end date.",
      dateOrder: "Choose a date after the start date.",
      contribution: "Enter a whole-won amount of zero or more.",
      rate: "Enter a rate of zero or more.",
      compounding: "Choose an interest method.",
      total: "This estimate is too large to display in whole won.",
    },
  },
  ko: {
    title: "적금 계산기",
    openCalculator: "적금 계산기 열기",
    description: "월 납입액과 연이율을 기준으로 적금의 예상 만기 수령액을 원 단위로 계산합니다.",
    intro: "매달 적금을 납입하면 만기에 얼마를 받을 수 있는지 원 단위로 계산해 보세요.",
    accounts: "내 적금 계좌",
    addAccount: "계좌 추가",
    tableLabel: "적금 계좌 표",
    caption: "계좌별 적금 납입 조건과 예상 만기 수령액(원)",
    startDate: "가입일",
    endDate: "만기일",
    duration: "가입 기간",
    contribution: "월 납입액",
    rate: "연이율",
    compounding: "이자 계산 방식",
    total: "만기 수령액",
    simple: "단리",
    daily: "일복리",
    monthly: "월복리",
    quarterly: "분기 복리",
    semiannual: "반기 복리",
    annual: "연복리",
    empty: "아직 등록한 계좌가 없습니다. 계좌를 추가해 만기 수령액을 계산해 보세요.",
    saved: "계좌 정보는 이 브라우저에 저장됩니다.",
    temporary: "브라우저에 저장할 수 없어 입력한 내용은 이번 방문 중에만 유지됩니다.",
    unreadable: "저장된 계좌 정보를 불러올 수 없습니다. 계좌 정보를 다시 입력해 주세요.",
    beforeTaxes: "예상 수령액은 세금과 수수료를 차감하기 전 금액입니다.",
    guide: "이자 계산 방법",
    depositsHeading: "월 납입일",
    depositsHelp: "가입일에 처음 납입하고 이후 매월 같은 날짜에 납입합니다. 해당 날짜가 없는 달에는 그달의 마지막 날에 납입합니다. 만기일에는 납입하지 않습니다.",
    dailyHeading: "단리와 일복리",
    dailyHelp: "두 방식 모두 연이율을 365로 나누어 하루 이자를 계산합니다. 단리는 납입 원금에만 이자가 붙으며, 이자는 만기에 지급됩니다. 일복리는 매일 이자가 잔액에 더해져 다음 날부터 그 이자에도 이자가 붙습니다.",
    periodsHeading: "월·분기·반기·연 복리",
    periodsHelp: "월복리, 분기 복리, 반기 복리, 연복리는 연이율을 각각 12, 4, 2, 1로 나누어 계산합니다. 이자가 잔액에 더해지는 날짜는 가입일을 기준으로 정합니다. 각 납입금에는 해당 기간에 실제로 예치한 일수에 비례해 이자가 붙습니다.",
    maturityHeading: "만기 수령액",
    maturityHelp: "납입 원금에 만기일까지 발생한 이자를 더합니다. 마지막 이자 계산 기간을 다 채우지 않아도 경과한 일수만큼 이자를 포함합니다. 최종 표시 금액만 원 단위로 반올림합니다.",
    contributionLabel: "월 납입액(원)",
    rateLabel: "연이율(%)",
    fieldLabel: (label, number) => number + "번 계좌 " + label,
    removeAccount: number => number + "번 계좌 삭제",
    errors: {
      startDate: "가입일을 올바르게 입력해 주세요.",
      endDate: "만기일을 올바르게 입력해 주세요.",
      dateOrder: "가입일보다 늦은 만기일을 선택해 주세요.",
      contribution: "월 납입액을 0원 이상의 정수로 입력해 주세요.",
      rate: "연이율을 0 이상의 숫자로 입력해 주세요.",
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
