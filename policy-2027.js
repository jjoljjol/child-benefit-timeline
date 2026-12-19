// Pure policy engine for child-benefit-timeline. No DOM access, no network.
// All amounts are estimates before the enforcement decree (기준일 2026-12-19).

export const BRAND = 'AIorSI';
export const BASIS_DATE = '2026-12-19';
export const IS_ESTIMATE = true;
export const ICT_SCHEDULE_NOTE = '출생 후 1년간 분기 4회';
export const HOME_CARE_ESTIMATE_NOTE = '예상 · 시행령에 따라 달라질 수 있음';

export const POLICY = Object.freeze({
  basisDate: BASIS_DATE,
  isEstimate: IS_ESTIMATE,
  reformStart: '2027-07-01',
  retroactiveStart: '2027-01-01',
  lastOldBirth: '2026-12-31',
  settlementMonth: '2027-07',
  ict: Object.freeze({
    amounts: Object.freeze({ first: 10_000_000, second: 12_000_000, third: 15_000_000 }),
    preferredBonus: 5_000_000,
    installments: 4,
    intervalMonths: 3,
  }),
  allowance: Object.freeze({
    totalMonths: 156,
    monthly: Object.freeze({
      basic: Object.freeze({ cash: 100_000, voucher: 100_000 }),
      preferred: Object.freeze({ cash: 150_000, voucher: 150_000 }),
    }),
    homeCareAddon: 300_000,
    homeCareMaxMonths: 24,
  }),
  oldSystem: Object.freeze({
    firstMeeting: Object.freeze({ first: 2_000_000, second: 3_000_000, third: 3_000_000 }),
    parentBenefit: Object.freeze({ under12Months: 1_000_000, under24Months: 500_000 }),
    childAllowance: 100_000,
    childAllowanceMonths: 108,
  }),
});

export const RANK_LABELS = Object.freeze({ first: '첫째', second: '둘째', third: '셋째 이상' });
export const REGION_LABELS = Object.freeze({ basic: '기본 지역', preferred: '지방우대지역' });

export const SOURCES = Object.freeze([
  {
    label: '보건복지부 2027 예산안 (korea.kr)',
    url: 'https://www.korea.kr/news/policyFocusView.do?newsId=148971130&pkgId=49500845',
  },
  {
    label: '인구전략위원회 Q&A (2026-09-23)',
    url: 'https://www.betterfuture.go.kr/home/kor/M916047858/board.do?act=detail&deleteAt=N&idx=3131',
  },
  {
    label: '복지뉴스 (복지로, 2026-08-28)',
    url: 'https://www.bokjiro.go.kr/ssis-tbu/cms/pc/news/news/1310283_1114.html',
  },
  {
    label: '연합뉴스 (2026-12-16, 지방우대·1~6월생 차액)',
    url: 'https://www.yna.co.kr/view/AKR20261216114900054',
  },
  {
    label: '베이비뉴스 (2026-12-03, 예산 확정·2027-01-01생 소급)',
    url: 'https://www.ibabynews.com/news/articleView.html?idxno=157557',
  },
  {
    label: '복지로 (bokjiro.go.kr)',
    url: 'https://www.bokjiro.go.kr/',
  },
]);

export const CAVEATS = Object.freeze([
  '시행령·아동수당법 개정 전 예상치입니다. 금액·지급 방식·지급일은 달라질 수 있습니다.',
  '지급일은 월 중 특정 날짜를 단정하지 않고 월 단위 예상으로만 표시합니다.',
  '2027년 1~6월 출생아의 7월 정산은 급여별로 계산합니다. 아이맞이지원금은 기존 첫만남이용권·부모급여와, 아동기본수당은 기존 아동수당과 차감하고, 초과 지급액은 하반기 같은 급여에서 차감합니다.',
  '기존 급여(첫만남이용권·부모급여·아동수당)는 2026년 기준 금액으로 비교했습니다.',
  '기존 아동수당은 월 100,000원으로 가정해 정산액이 실제와 다를 수 있습니다. 실제 아동수당은 지역별로 월 10만~13만 원(현금+지역사랑상품권) 차이가 있습니다.',
  '어린이집 이용 시 부모급여는 차액만 지급되므로 기존 급여가 줄어 7월 정산액이 달라질 수 있습니다.',
  '보건복지부 자료에 1~6월 가정양육 가산의 정산 포함 여부가 없어 이 앱은 포함 가정으로 계산합니다. 미포함이면 과다가 최대 2,400,000원으로 커질 수 있습니다(2027-01-10생 기준: 포함 가정 600,000원 과다 → 미포함 시 2,400,000원 과다).',
  '2030년 이후 만 13세 미만 연령 확대 예산은 변동될 수 있습니다.',
  '지자체 자체 추가 지원과 어린이집 이용 시 보육료 전환은 계산에 넣지 않았습니다.',
]);

const RANKS = new Set(['first', 'second', 'third']);
const REGIONS = new Set(['basic', 'preferred']);

export function parseIsoDate(value) {
  if (typeof value !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1900 || year > 2200 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return `${match[1]}-${match[2]}-${match[3]}`;
}

export function formatNumber(value) {
  const n = Math.round(Number(value) || 0);
  const sign = n < 0 ? '-' : '';
  return sign + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function formatWon(amount) {
  return `${formatNumber(amount)}원`;
}

export function formatShortWon(amount) {
  const n = Math.round(Number(amount) || 0);
  if (n !== 0 && n % 10000 === 0) return `${formatNumber(n / 10000)}만 원`;
  return formatWon(n);
}

function oldFirstMeetingAmount(rank) {
  return POLICY.oldSystem.firstMeeting[rank] ?? POLICY.oldSystem.firstMeeting.first;
}

function addMonths(year, month, offset) {
  const total = year * 12 + (month - 1) + offset;
  return { year: Math.floor(total / 12), month: ((total % 12) + 12) % 12 + 1 };
}

function monthKey(year, month) {
  return `${year}-${String(month).padStart(2, '0')}`;
}

function sumItems(items) {
  return items.reduce((sum, item) => sum + item.amount, 0);
}

export function normalizeInput(input) {
  const src = input && typeof input === 'object' ? input : {};
  const birthDate = parseIsoDate(src.birthDate);
  if (!birthDate) throw new RangeError('birthDate must be a valid YYYY-MM-DD date');
  const rank = src.rank === undefined ? 'first' : src.rank;
  if (!RANKS.has(rank)) throw new RangeError('rank must be first, second, or third');
  const region = src.region === undefined ? 'basic' : src.region;
  if (!REGIONS.has(region)) throw new RangeError('region must be basic or preferred');
  const rawHomeCare = src.homeCareMonths === undefined ? 0 : Number(src.homeCareMonths);
  if (!Number.isFinite(rawHomeCare) || rawHomeCare < 0) {
    throw new RangeError('homeCareMonths must be a number between 0 and 24');
  }
  const homeCareMonths = Math.min(
    POLICY.allowance.homeCareMaxMonths,
    Math.round(rawHomeCare),
  );
  const name = typeof src.name === 'string' ? src.name.trim().slice(0, 20) : '';
  return { birthDate, rank, region, homeCareMonths, name };
}

export function getBoundary(birthDate) {
  if (birthDate < POLICY.retroactiveStart) return 'not_eligible';
  if (birthDate < POLICY.reformStart) return 'retroactive_july_settlement';
  return 'new_system';
}

function buildCaveats(input) {
  const caveats = [...CAVEATS];
  if (input.region === 'basic') {
    caveats.push('지방우대지역 여부를 모르면 기본 지역으로 계산합니다. 주민센터에서 확인하세요.');
  }
  return caveats;
}

export function computeTimeline(rawInput) {
  const input = normalizeInput(rawInput);
  const boundary = getBoundary(input.birthDate);
  const caveats = buildCaveats(input);

  if (boundary === 'not_eligible') {
    return {
      input,
      boundary,
      eligibleForReform: false,
      basisDate: BASIS_DATE,
      isEstimate: IS_ESTIMATE,
      summary: null,
      months: [],
      julySettlement: null,
      caveats,
      oldSystemGuide: {
        firstMeeting: oldFirstMeetingAmount(input.rank),
        parentBenefitUnder12: POLICY.oldSystem.parentBenefit.under12Months,
        parentBenefitUnder24: POLICY.oldSystem.parentBenefit.under24Months,
        childAllowance: POLICY.oldSystem.childAllowance,
        message: '2026-12-31 이하 출생아는 이 개편 대상이 아닙니다. 기존 제도(첫만남이용권·부모급여·아동수당)가 유지됩니다.',
      },
    };
  }

  const [birthYear, birthMonth] = input.birthDate.split('-').map(Number);
  const ictBase = POLICY.ict.amounts[input.rank];
  const ictPreferred = input.region === 'preferred' ? POLICY.ict.preferredBonus : 0;
  const ictTotal = ictBase + ictPreferred;
  const ictInstallment = ictTotal / POLICY.ict.installments;
  const monthly = POLICY.allowance.monthly[input.region];
  const allowanceMonthlyTotal = monthly.cash + monthly.voucher;
  const addonMonths = Math.min(input.homeCareMonths, POLICY.allowance.homeCareMaxMonths);
  const installmentOffsets = new Set();
  for (let round = 0; round < POLICY.ict.installments; round += 1) {
    installmentOffsets.add(round * POLICY.ict.intervalMonths);
  }

  const months = [];
  // Benefit-by-benefit settlement (보건복지부 2026-12-03 붙임2):
  //  - 아이맞이지원금  <-> 기존 첫만남이용권 + 부모급여
  //  - 아동기본수당    <-> 기존 아동수당
  //  - 가정양육 가산: 자료에 1~6월 정산 포함 여부가 없어 "포함" 가정으로 계산한다.
  //    미포함이면 과다가 최대 2,400,000원으로 커질 수 있다(2027-01-10생 기준: 포함 600,000원 과다 → 미포함 2,400,000원 과다).
  let preNewIct = 0;
  let preNewAllowance = 0;
  let preNewHomeCare = 0;
  let preOldIct = 0;
  let preOldAllowance = 0;
  const ictRoundsInSettlement = [];
  const ictRoundsInTimeline = [];

  for (let ageMonths = 0; ageMonths < POLICY.allowance.totalMonths; ageMonths += 1) {
    const { year, month } = addMonths(birthYear, birthMonth, ageMonths);
    const key = monthKey(year, month);
    const items = [];
    const isPreJuly = boundary === 'retroactive_july_settlement' && key < POLICY.settlementMonth;

    if (isPreJuly) {
      // Months before July 2027 for Jan-Jun births: old benefits are paid first.
      if (ageMonths === 0) {
        items.push({
          type: 'old_first_meeting',
          label: '기존 급여 · 첫만남이용권',
          amount: oldFirstMeetingAmount(input.rank),
        });
      }
      const parentBenefit =
        ageMonths < 12
          ? POLICY.oldSystem.parentBenefit.under12Months
          : ageMonths < 24
            ? POLICY.oldSystem.parentBenefit.under24Months
            : 0;
      if (parentBenefit > 0) {
        items.push({ type: 'old_parent_benefit', label: '기존 급여 · 부모급여', amount: parentBenefit });
      }
      if (ageMonths < POLICY.oldSystem.childAllowanceMonths) {
        items.push({
          type: 'old_child_allowance',
          label: '기존 급여 · 아동수당',
          amount: POLICY.oldSystem.childAllowance,
        });
      }
      // New-system entitlement for the same months, only used for the July settlement.
      if (installmentOffsets.has(ageMonths)) {
        preNewIct += ictInstallment;
        ictRoundsInSettlement.push(ageMonths / POLICY.ict.intervalMonths + 1);
      }
      preNewAllowance += allowanceMonthlyTotal;
      if (ageMonths < addonMonths) preNewHomeCare += POLICY.allowance.homeCareAddon;
      for (const it of items) {
        if (it.type === 'old_first_meeting' || it.type === 'old_parent_benefit') preOldIct += it.amount;
        else if (it.type === 'old_child_allowance') preOldAllowance += it.amount;
      }
    } else {
      if (installmentOffsets.has(ageMonths)) {
        const round = ageMonths / POLICY.ict.intervalMonths + 1;
        ictRoundsInTimeline.push(round);
        items.push({
          type: 'ict',
          label: `아이맞이지원금 ${round}회차 (분기)`,
          amount: ictInstallment,
          round,
        });
      }
      items.push({ type: 'allowance_cash', label: '아동기본수당 현금', amount: monthly.cash });
      items.push({ type: 'allowance_voucher', label: '아동기본수당 지역사랑상품권', amount: monthly.voucher });
      if (ageMonths < addonMonths) {
        items.push({
          type: 'homecare',
          label: `만 0~1세 가정양육 가산(0~23개월) · ${HOME_CARE_ESTIMATE_NOTE}`,
          amount: POLICY.allowance.homeCareAddon,
        });
      }
    }

    months.push({
      key,
      year,
      month,
      ageMonths,
      items,
      total: sumItems(items),
    });
  }

  let julySettlement = null;
  let oldPreJuly = 0;
  let newPreJuly = 0;
  if (boundary === 'retroactive_july_settlement') {
    const category = (key, label, newPre, oldPre, estimateNote = '') => ({
      key,
      label,
      estimateNote,
      newPre,
      oldPre,
      difference: Math.max(0, newPre - oldPre),
      excess: Math.max(0, oldPre - newPre),
      h2Deducted: 0,
    });
    const breakdown = {
      ict: category('ict', '아이맞이지원금', preNewIct, preOldIct),
      allowance: category('allowance', '아동기본수당', preNewAllowance, preOldAllowance),
      homeCare: category('homeCare', '가정양육 가산(포함 가정)', preNewHomeCare, 0, HOME_CARE_ESTIMATE_NOTE),
    };

    // 초과 지급액은 하반기(7월 이후) 같은 급여에서 차감한다.
    const deductFromItems = (cat, itemTypes) => {
      let remaining = cat.excess;
      if (remaining <= 0) return;
      for (const row of months) {
        if (row.key < POLICY.settlementMonth) continue;
        for (const item of row.items) {
          if (remaining <= 0) break;
          if (!itemTypes.includes(item.type) || item.amount <= 0) continue;
          const cut = Math.min(item.amount, remaining);
          item.amount -= cut;
          remaining -= cut;
          cat.h2Deducted += cut;
        }
        row.total = sumItems(row.items);
        if (remaining <= 0) break;
      }
      cat.excessRemaining = remaining;
    };
    deductFromItems(breakdown.ict, ['ict']);
    deductFromItems(breakdown.allowance, ['allowance_cash', 'allowance_voucher']);
    deductFromItems(breakdown.homeCare, ['homecare']);

    const parts = [breakdown.ict, breakdown.allowance, breakdown.homeCare];
    newPreJuly = preNewIct + preNewAllowance + preNewHomeCare;
    oldPreJuly = preOldIct + preOldAllowance;
    const difference = parts.reduce((sum, part) => sum + part.difference, 0);
    julySettlement = {
      applicable: true,
      month: POLICY.settlementMonth,
      newPreJuly,
      oldPreJuly,
      difference,
      breakdown,
      ictRoundsInSettlement,
      ictRoundsInTimeline,
      note: '급여별 차액은 7월에, 초과 지급액은 하반기 급여에서 차감(예상)',
    };
    const row = months.find((m) => m.key === POLICY.settlementMonth);
    const settlementItems = [];
    for (const part of parts) {
      if (part.difference > 0) {
        settlementItems.push({
          type: 'settlement',
          category: part.key,
          label: `7월 정산 · ${part.label}${part.estimateNote ? ` · ${part.estimateNote}` : ''} 차액 (예상)`,
          amount: part.difference,
        });
      }
    }
    if (settlementItems.length) {
      row.items.unshift(...settlementItems);
      row.total = sumItems(row.items);
    }
  }

  const totalUntil13 = months.reduce((sum, m) => sum + m.total, 0);
  const ictInTimeline = months.reduce(
    (sum, m) => sum + m.items.filter((it) => it.type === 'ict').reduce((a, b) => a + b.amount, 0),
    0,
  );

  const summary = {
    childLabel: input.name || '아이',
    boundary,
    totalUntil13,
    ictTotal,
    ictInstallment,
    ictScheduledInTimeline: ictInTimeline,
    monthlyAllowanceTotal: allowanceMonthlyTotal,
    monthlyAllowanceCash: monthly.cash,
    monthlyAllowanceVoucher: monthly.voucher,
    homeCareAddonMonthly: POLICY.allowance.homeCareAddon,
    homeCareMonths: addonMonths,
    julySettlement: julySettlement ? julySettlement.difference : null,
    oldBenefitsPreJuly: boundary === 'retroactive_july_settlement' ? oldPreJuly : null,
    monthsCount: POLICY.allowance.totalMonths,
  };

  return {
    input,
    boundary,
    eligibleForReform: true,
    basisDate: BASIS_DATE,
    isEstimate: IS_ESTIMATE,
    summary,
    months,
    julySettlement,
    caveats,
  };
}

// 2027-01~06 출생아의 7월 정산 카드에 붙는 한 줄 설명.
// 정산에 합산된 아이맞이지원금 회차와 타임라인에 남는 회차를 실제 계산 결과에서 그대로 읽어 만든다.
export function formatIctRoundsNote(settlement) {
  if (!settlement || !Array.isArray(settlement.ictRoundsInSettlement)) return '';
  const settled = settlement.ictRoundsInSettlement;
  if (settled.length === 0) return '';
  const later = Array.isArray(settlement.ictRoundsInTimeline) ? settlement.ictRoundsInTimeline : [];
  const laterClause =
    later.length > 0
      ? `이후 분기별 ${later.join('·')}회차가 타임라인에 표시됩니다.`
      : '이후 타임라인에 추가로 표시되는 회차는 없습니다.';
  return `아이맞이지원금 ${settled.join('·')}회차(기존 첫만남이용권 포함 비교)는 위 7월 차액 정산에 합산 반영되며, ${laterClause}`;
}
