import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BASIS_DATE,
  HOME_CARE_ESTIMATE_NOTE,
  ICT_SCHEDULE_NOTE,
  IS_ESTIMATE,
  POLICY,
  computeTimeline,
  formatIctRoundsNote,
  formatShortWon,
  formatWon,
  getBoundary,
  normalizeInput,
  parseIsoDate,
} from './policy-2027.js';
import { buildKakaoSummary } from './export-core.js';

test('basis date and estimate flag are exposed', () => {
  assert.equal(BASIS_DATE, '2026-12-19');
  assert.equal(IS_ESTIMATE, true);
  assert.equal(POLICY.basisDate, '2026-12-19');
  assert.equal(POLICY.reformStart, '2027-07-01');
  assert.equal(POLICY.retroactiveStart, '2027-01-01');
});

test('date parsing rejects invalid dates', () => {
  assert.equal(parseIsoDate('2027-02-29'), null);
  assert.equal(parseIsoDate('2027-13-01'), null);
  assert.equal(parseIsoDate('2027-3-1'), null);
  assert.equal(parseIsoDate(''), null);
  assert.equal(parseIsoDate('2028-02-29'), '2028-02-29');
});

test('three boundary cases: 2026 vs 2027 H1 vs 2027 H2', () => {
  assert.equal(getBoundary('2026-12-31'), 'not_eligible');
  assert.equal(getBoundary('2027-01-01'), 'retroactive_july_settlement');
  assert.equal(getBoundary('2027-06-30'), 'retroactive_july_settlement');
  assert.equal(getBoundary('2027-07-01'), 'new_system');
  assert.equal(getBoundary('2027-12-31'), 'new_system');

  const notEligible = computeTimeline({ birthDate: '2026-12-31', rank: 'first', region: 'basic', homeCareMonths: 0 });
  assert.equal(notEligible.eligibleForReform, false);
  assert.equal(notEligible.boundary, 'not_eligible');
  assert.equal(notEligible.months.length, 0);
  assert.equal(notEligible.summary, null);
  assert.ok(notEligible.oldSystemGuide.message.includes('대상이 아닙니다'));

  const retro = computeTimeline({ birthDate: '2027-01-01', rank: 'first', region: 'basic', homeCareMonths: 0 });
  assert.equal(retro.boundary, 'retroactive_july_settlement');
  assert.ok(retro.julySettlement);

  const newSystem = computeTimeline({ birthDate: '2027-07-01', rank: 'first', region: 'basic', homeCareMonths: 0 });
  assert.equal(newSystem.boundary, 'new_system');
  assert.equal(newSystem.julySettlement, null);
});

test('new system: first child, basic region, no home care', () => {
  const result = computeTimeline({ birthDate: '2027-08-15', rank: 'first', region: 'basic', homeCareMonths: 0 });
  assert.equal(result.months.length, 156);
  assert.equal(result.months[0].key, '2027-08');
  assert.equal(result.months[155].key, '2040-07');

  const first = result.months[0];
  const ict = first.items.find((it) => it.type === 'ict');
  assert.equal(ict.amount, 2_500_000);
  assert.equal(ict.round, 1);
  assert.equal(first.items.find((it) => it.type === 'allowance_cash').amount, 100_000);
  assert.equal(first.items.find((it) => it.type === 'allowance_voucher').amount, 100_000);
  assert.equal(first.items.some((it) => it.type === 'homecare'), false);
  assert.equal(first.total, 2_700_000);

  const ictMonths = result.months.filter((m) => m.items.some((it) => it.type === 'ict')).map((m) => m.key);
  assert.deepEqual(ictMonths, ['2027-08', '2027-11', '2028-02', '2028-05']);

  assert.equal(result.summary.ictTotal, 10_000_000);
  assert.equal(result.summary.ictInstallment, 2_500_000);
  assert.equal(result.summary.monthlyAllowanceTotal, 200_000);
  assert.equal(result.summary.totalUntil13, 10_000_000 + 156 * 200_000);
  assert.equal(result.summary.julySettlement, null);
  assert.equal(result.months.reduce((s, m) => s + m.total, 0), result.summary.totalUntil13);
});

test('new system: second child, preferred region, 12 months home care', () => {
  const result = computeTimeline({ birthDate: '2027-09-01', rank: 'second', region: 'preferred', homeCareMonths: 12 });
  assert.equal(result.summary.ictTotal, 17_000_000);
  assert.equal(result.summary.ictInstallment, 4_250_000);
  assert.equal(result.summary.monthlyAllowanceCash, 150_000);
  assert.equal(result.summary.monthlyAllowanceVoucher, 150_000);
  assert.equal(result.summary.monthlyAllowanceTotal, 300_000);

  const addonMonths = result.months.filter((m) => m.items.some((it) => it.type === 'homecare'));
  assert.equal(addonMonths.length, 12);
  assert.equal(addonMonths[0].key, '2027-09');
  assert.equal(addonMonths[11].key, '2028-08');

  const expected = 17_000_000 + 156 * 300_000 + 12 * 300_000;
  assert.equal(result.summary.totalUntil13, expected);
  assert.ok(result.caveats.length >= 6);
});

test('new system: third child or more gets 15M plus 5M preferred bonus', () => {
  const result = computeTimeline({ birthDate: '2027-10-10', rank: 'third', region: 'preferred', homeCareMonths: 24 });
  assert.equal(result.summary.ictTotal, 20_000_000);
  assert.equal(result.summary.ictInstallment, 5_000_000);
  assert.equal(result.months[0].items.find((it) => it.type === 'ict').amount, 5_000_000);

  const resultBasic = computeTimeline({ birthDate: '2027-10-10', rank: 'third', region: 'basic', homeCareMonths: 0 });
  assert.equal(resultBasic.summary.ictTotal, 15_000_000);
  assert.equal(resultBasic.summary.ictInstallment, 3_750_000);
});

test('summary card ICT round copy matches the actual quarterly 4-round schedule', () => {
  assert.equal(ICT_SCHEDULE_NOTE, '출생 후 1년간 분기 4회');
  const result = computeTimeline({ birthDate: '2027-08-15', rank: 'first', region: 'basic', homeCareMonths: 0 });
  const ictRows = result.months.filter((m) => m.items.some((it) => it.type === 'ict'));
  assert.equal(ictRows.length, 4, '아이맞이지원금은 총 4회차');
  assert.deepEqual(ictRows.map((m) => m.items.find((it) => it.type === 'ict').round), [1, 2, 3, 4]);
  assert.deepEqual(ictRows.map((m) => m.key), ['2027-08', '2027-11', '2028-02', '2028-05'], '3개월 간격');
  for (const row of ictRows) {
    const item = row.items.find((it) => it.type === 'ict');
    assert.equal(item.amount, result.summary.ictInstallment);
    assert.ok(item.label.includes(`${item.round}회차`));
  }
  const app = readFileSync(new URL('./app.js', import.meta.url), 'utf8');
  assert.ok(app.includes('`${ICT_SCHEDULE_NOTE} · 회차당 ${formatShortWon(s.ictInstallment)}`'), '요약 카드 회차 문구');
  assert.ok(app.includes('${ICT_SCHEDULE_NOTE} + 아동기본수당 월 단위'), '경계 안내 문구');
  assert.equal(app.includes('`분기 4회 · 회차당'), false, '불명확한 기존 문구 제거');
  const exportCore = readFileSync(new URL('./export-core.js', import.meta.url), 'utf8');
  assert.ok(exportCore.includes('${ICT_SCHEDULE_NOTE}, 회차당 ${formatShortWon(s.ictInstallment)}'));
  const kakao = buildKakaoSummary(result, result.input);
  assert.ok(kakao.includes(`출생 후 1년간 분기 4회, 회차당 ${formatShortWon(result.summary.ictInstallment)}`));
  const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  assert.ok(html.includes('출생 후 1년간 분기 4회'));
});

test('가정양육 가산은 요약·타임라인·7월 정산·카톡·FAQ에서 예상·변동 안내를 표시한다', () => {
  assert.equal(HOME_CARE_ESTIMATE_NOTE, '예상 · 시행령에 따라 달라질 수 있음');
  const result = computeTimeline({ birthDate: '2027-08-15', rank: 'first', region: 'basic', homeCareMonths: 12 });
  const homeItem = result.months[0].items.find((it) => it.type === 'homecare');
  assert.ok(homeItem.label.includes('만 0~1세 가정양육 가산(0~23개월)'));
  assert.ok(homeItem.label.includes(HOME_CARE_ESTIMATE_NOTE), homeItem.label);

  const retro = computeTimeline({ birthDate: '2027-01-10', rank: 'first', region: 'basic', homeCareMonths: 12 });
  assert.equal(retro.julySettlement.breakdown.homeCare.estimateNote, HOME_CARE_ESTIMATE_NOTE);
  const july = retro.months.find((m) => m.key === '2027-07');
  const homeSettle = july.items.find((it) => it.type === 'settlement' && it.category === 'homeCare');
  assert.ok(homeSettle && homeSettle.label.includes(HOME_CARE_ESTIMATE_NOTE), homeSettle && homeSettle.label);

  const app = readFileSync(new URL('./app.js', import.meta.url), 'utf8');
  assert.ok(app.includes("'가정양육 가산 (예상)'"), '요약 카드');
  assert.ok(app.includes('`${HOME_CARE_ESTIMATE_NOTE} · 합계 ${formatShortWon(s.homeCareAddonMonthly * s.homeCareMonths)}`'));
  assert.ok(app.includes('상반기 몫(포함 가정) · ${HOME_CARE_ESTIMATE_NOTE}'), '7월 정산 카드');

  const kakao = buildKakaoSummary(result, result.input);
  assert.ok(kakao.includes(`만 0~1세 가정양육 가산(0~23개월, 총 24개월) · ${HOME_CARE_ESTIMATE_NOTE}`), '카톡 요약');

  const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  const visibleFaq = html.slice(html.indexOf('<details class="faq"><summary>가정양육 가산'));
  assert.ok(visibleFaq.slice(0, 300).includes(HOME_CARE_ESTIMATE_NOTE), 'FAQ 본문');
  assert.ok((html.match(new RegExp(`예상 · 시행령에 따라 달라질 수 있음`, 'g')) || []).length >= 2, 'FAQ 구조화 데이터 포함');
});

test('home care months are clamped to 24 months', () => {
  const over = computeTimeline({ birthDate: '2027-08-01', rank: 'first', region: 'basic', homeCareMonths: 30 });
  assert.equal(over.input.homeCareMonths, 24);
  assert.equal(over.summary.homeCareMonths, 24);
  assert.equal(over.months.filter((m) => m.items.some((it) => it.type === 'homecare')).length, 24);

  const zero = computeTimeline({ birthDate: '2027-08-01', rank: 'first', region: 'basic', homeCareMonths: 0 });
  assert.equal(zero.months.some((m) => m.items.some((it) => it.type === 'homecare')), false);
});

test('retroactive: March 2027 first child basic with 12 months home care', () => {
  const result = computeTimeline({ birthDate: '2027-03-15', rank: 'first', region: 'basic', homeCareMonths: 12 });
  assert.equal(result.boundary, 'retroactive_july_settlement');

  // March-June are paid with old benefits first.
  const march = result.months[0];
  assert.equal(march.key, '2027-03');
  assert.equal(march.items.some((it) => it.type === 'old_first_meeting'), true);
  assert.equal(march.items.find((it) => it.type === 'old_first_meeting').amount, 2_000_000);
  assert.equal(march.items.find((it) => it.type === 'old_parent_benefit').amount, 1_000_000);
  assert.equal(march.items.find((it) => it.type === 'old_child_allowance').amount, 100_000);
  assert.equal(march.items.some((it) => it.type === 'ict'), false);
  assert.equal(march.total, 3_100_000);

  for (const key of ['2027-04', '2027-05', '2027-06']) {
    const row = result.months.find((m) => m.key === key);
    assert.equal(row.total, 1_100_000);
    assert.equal(row.items.some((it) => it.type === 'allowance_cash'), false);
  }

  // Benefit-by-benefit settlement for March 2027:
  //  - ICT: new pre-July 5,000,000 vs old first meeting + parent benefit 6,000,000 -> excess 1,000,000 deducted in H2.
  //  - Child allowance: new 800,000 vs old 400,000 -> 400,000 paid in July.
  //  - Home-care addon (included assumption): 1,200,000 paid in July.
  assert.equal(result.julySettlement.oldPreJuly, 6_400_000);
  assert.equal(result.julySettlement.newPreJuly, 7_000_000);
  assert.equal(result.julySettlement.difference, 1_600_000);
  assert.equal(result.summary.julySettlement, 1_600_000);
  assert.equal(result.julySettlement.breakdown.ict.difference, 0);
  assert.equal(result.julySettlement.breakdown.ict.excess, 1_000_000);
  assert.equal(result.julySettlement.breakdown.ict.h2Deducted, 1_000_000);
  assert.equal(result.julySettlement.breakdown.allowance.difference, 400_000);
  assert.equal(result.julySettlement.breakdown.homeCare.difference, 1_200_000);

  const july = result.months.find((m) => m.key === '2027-07');
  assert.equal(july.items[0].type, 'settlement');
  assert.equal(july.items[0].category, 'allowance');
  assert.equal(july.items[0].amount, 400_000);
  assert.equal(july.items[1].category, 'homeCare');
  assert.equal(july.items[1].amount, 1_200_000);
  assert.equal(july.items.some((it) => it.type === 'allowance_cash'), true);
  assert.equal(july.items.some((it) => it.type === 'homecare'), true);
  assert.equal(july.items.some((it) => it.type === 'ict'), false);

  // ICT installments after July: Sep (round 3) and Dec (round 4), minus the 1,000,000 excess.
  const ictItems = result.months.flatMap((m) => m.items.filter((it) => it.type === 'ict').map((it) => ({ month: m.key, amount: it.amount })));
  assert.deepEqual(ictItems.map((it) => it.month), ['2027-09', '2027-12']);
  assert.deepEqual(ictItems.map((it) => it.amount), [1_500_000, 2_500_000]);
  assert.equal(ictItems.reduce((sum, it) => sum + it.amount, 0), 4_000_000);

  // Pre-July months (4) are shown as old benefits + July settlement; total equals the official 44,800,000.
  assert.equal(result.summary.totalUntil13, 44_800_000);
  assert.equal(result.summary.ictScheduledInTimeline, 4_000_000);
  assert.equal(result.months.find((m) => m.key === '2027-07').items.some((it) => it.type === 'settlement' && it.amount > 0), true);
});

test('공식 예시: 2027-01-10 첫째 가정양육 — 아이맞이 500만−기존 300만 초과 → 하반기 200만, 총액 44,800,000', () => {
  const result = computeTimeline({ birthDate: '2027-01-10', rank: 'first', region: 'basic', homeCareMonths: 12 });
  // New Jan-Jun: ICT 5,000,000 + allowance 1,200,000 + addon 1,800,000 = 8,000,000.
  assert.equal(result.julySettlement.newPreJuly, 8_000_000);
  // Old Jan-Jun: first meeting 2,000,000 + parent 6,000,000 + child allowance 600,000 = 8,600,000.
  assert.equal(result.julySettlement.oldPreJuly, 8_600_000);
  // ICT: old 8,000,000 (first meeting 2,000,000 + parent 6,000,000) > new pre-July 5,000,000 -> excess 3,000,000 deducted in H2.
  assert.equal(result.julySettlement.breakdown.ict.newPre, 5_000_000);
  assert.equal(result.julySettlement.breakdown.ict.oldPre, 8_000_000);
  assert.equal(result.julySettlement.breakdown.ict.excess, 3_000_000);
  assert.equal(result.julySettlement.breakdown.ict.h2Deducted, 3_000_000);
  // Allowance 600,000 + home-care addon 1,800,000 are paid in July (addon included assumption).
  assert.equal(result.julySettlement.breakdown.allowance.difference, 600_000);
  assert.equal(result.julySettlement.breakdown.homeCare.difference, 1_800_000);
  assert.equal(result.julySettlement.difference, 2_400_000);
  assert.equal(result.summary.julySettlement, 2_400_000);

  // H2 ICT total: scheduled 5,000,000 - deducted 3,000,000 = 2,000,000 (official example: 500만-300만=200만).
  const ictItems = result.months.flatMap((m) => m.items.filter((it) => it.type === 'ict'));
  assert.equal(ictItems.reduce((sum, it) => sum + it.amount, 0), 2_000_000);
  assert.equal(result.summary.ictScheduledInTimeline, 2_000_000);
  assert.equal(result.summary.totalUntil13, 44_800_000);

  // Breakdown of the 44,800,000 total: ICT 10,000,000 + allowance 31,200,000 + addon 3,600,000.
  const totalIct = ictItems.reduce((sum, it) => sum + it.amount, 0) + 8_000_000; // + old first meeting 2M + parent benefit 6M
  const totalAllowance = result.months.reduce(
    (sum, m) => sum + m.items.filter((it) => it.type === 'allowance_cash' || it.type === 'allowance_voucher' || it.type === 'old_child_allowance').reduce((s, it) => s + it.amount, 0),
    0,
  );
  const totalHomeCare = result.months.reduce(
    (sum, m) => sum + m.items.filter((it) => it.type === 'homecare').reduce((s, it) => s + it.amount, 0),
    0,
  );
  assert.equal(totalIct, 10_000_000);
  assert.equal(totalAllowance + 600_000, 31_200_000); // + 600,000 July allowance settlement
  assert.equal(totalHomeCare + 1_800_000, 3_600_000); // + 1,800,000 July addon settlement
  assert.equal(result.months.find((m) => m.key === '2027-01').items[0].type, 'old_first_meeting');
});

test('retroactive: second child preferred region June birth gets positive settlement', () => {
  const result = computeTimeline({ birthDate: '2027-06-20', rank: 'second', region: 'preferred', homeCareMonths: 6 });
  // Only June is pre-July. ICT round 1 = 4,250,000 + allowance 300,000 + addon 300,000 = 4,850,000.
  assert.equal(result.julySettlement.newPreJuly, 4_850_000);
  // Old June: first meeting 3,000,000 + parent 1,000,000 + child allowance 100,000 = 4,100,000.
  assert.equal(result.julySettlement.oldPreJuly, 4_100_000);
  assert.equal(result.julySettlement.breakdown.ict.difference, 250_000);
  assert.equal(result.julySettlement.breakdown.allowance.difference, 200_000);
  assert.equal(result.julySettlement.breakdown.homeCare.difference, 300_000);
  assert.equal(result.julySettlement.difference, 750_000);
  assert.equal(result.summary.monthsCount, 156);
});

test('retroactive: February second child preferred region settlement is positive', () => {
  const result = computeTimeline({ birthDate: '2027-02-10', rank: 'second', region: 'preferred', homeCareMonths: 24 });
  // Feb-Jun: ICT 4,250,000 x 2 + allowance 1,500,000 + addon 1,500,000 = 11,500,000.
  assert.equal(result.julySettlement.newPreJuly, 11_500_000);
  // Old: 3,000,000 + 5,000,000 + 500,000 = 8,500,000.
  assert.equal(result.julySettlement.oldPreJuly, 8_500_000);
  assert.equal(result.julySettlement.breakdown.ict.difference, 500_000);
  assert.equal(result.julySettlement.breakdown.allowance.difference, 1_000_000);
  assert.equal(result.julySettlement.breakdown.homeCare.difference, 1_500_000);
  assert.equal(result.julySettlement.difference, 3_000_000);
  const ictMonths = result.months.filter((m) => m.items.some((it) => it.type === 'ict')).map((m) => m.key);
  assert.deepEqual(ictMonths, ['2027-08', '2027-11']);
});

test('invalid inputs throw RangeError', () => {
  assert.throws(() => normalizeInput({ birthDate: 'nope' }), RangeError);
  assert.throws(() => normalizeInput({ birthDate: '2027-08-01', rank: 'fourth' }), RangeError);
  assert.throws(() => normalizeInput({ birthDate: '2027-08-01', region: 'other' }), RangeError);
  assert.throws(() => normalizeInput({ birthDate: '2027-08-01', homeCareMonths: -1 }), RangeError);
  assert.throws(() => normalizeInput({ birthDate: '2027-08-01', homeCareMonths: 'abc' }), RangeError);
  assert.throws(() => computeTimeline(null), RangeError);
});

test('name is trimmed and limited to 20 characters', () => {
  const input = normalizeInput({ birthDate: '2027-08-01', name: '  하늘하늘하늘하늘하늘하늘하늘하늘하늘하늘하늘  ' });
  assert.equal(input.name.length, 20);
  const result = computeTimeline({ birthDate: '2027-08-01', name: '하늘' });
  assert.equal(result.summary.childLabel, '하늘');
});

test('format helpers produce Korean won text', () => {
  assert.equal(formatWon(2500000), '2,500,000원');
  assert.equal(formatShortWon(10_000_000), '1,000만 원');
  assert.equal(formatShortWon(3_750_000), '375만 원');
  assert.equal(formatShortWon(0), '0원');
  assert.equal(formatWon(-5000), '-5,000원');
});

test('2027-03-15: 정산에는 아이맞이지원금 1·2회차가 합산되고 타임라인에는 3·4회차가 표시된다', () => {
  const result = computeTimeline({ birthDate: '2027-03-15', rank: 'first', region: 'basic', homeCareMonths: 12 });
  assert.equal(result.summary.totalUntil13, 44_800_000);
  assert.equal(result.summary.julySettlement, 1_600_000);
  assert.deepEqual(result.julySettlement.ictRoundsInSettlement, [1, 2]);
  assert.deepEqual(result.julySettlement.ictRoundsInTimeline, [3, 4]);

  // 타임라인에는 정말로 3·4회차만 있고 1·2회차는 없다(정산에 합산).
  const ictRoundsInTimeline = result.months
    .flatMap((m) => m.items.filter((it) => it.type === 'ict').map((it) => it.round));
  assert.deepEqual(ictRoundsInTimeline, [3, 4]);
  const settlementJuly = result.months.find((m) => m.key === '2027-07');
  assert.equal(settlementJuly.items[0].type, 'settlement');
  assert.equal(settlementJuly.items[0].amount, 400_000);

  const note = formatIctRoundsNote(result.julySettlement);
  assert.ok(note.includes('아이맞이지원금 1·2회차'));
  assert.ok(note.includes('기존 첫만남이용권 포함 비교'));
  assert.ok(note.includes('7월 차액 정산에 합산 반영'));
  assert.ok(note.includes('3·4회차가 타임라인에 표시'));
  assert.equal(formatIctRoundsNote(null), '');

  // 정산 카드와 계산 로직이 같은 문구를 쓰는지 확인
  const app = readFileSync(new URL('./app.js', import.meta.url), 'utf8');
  assert.ok(app.includes('formatIctRoundsNote(settle)'));
  assert.ok(app.includes("class: 'settle-ict-note'"));
});

test('2027-01~03월생은 1·2회차, 2027-04~06월생은 1회차만 7월 정산에 합산된다', () => {
  for (const birthDate of ['2027-01-01', '2027-02-10', '2027-03-31']) {
    const r = computeTimeline({ birthDate, rank: 'first', region: 'basic', homeCareMonths: 0 });
    assert.deepEqual(r.julySettlement.ictRoundsInSettlement, [1, 2], birthDate);
    assert.deepEqual(r.julySettlement.ictRoundsInTimeline, [3, 4], birthDate);
    const note = formatIctRoundsNote(r.julySettlement);
    assert.ok(note.includes('1·2회차') && note.includes('3·4회차'), birthDate);
    // 정산·타임라인 회차를 다 더하면 아이맞이지원금 4회차 총액과 같다.
    const totalRounds = [
      ...r.julySettlement.ictRoundsInSettlement,
      ...r.julySettlement.ictRoundsInTimeline,
    ];
    assert.deepEqual(totalRounds, [1, 2, 3, 4], birthDate);
  }
  for (const birthDate of ['2027-04-01', '2027-05-15', '2027-06-30']) {
    const r = computeTimeline({ birthDate, rank: 'first', region: 'basic', homeCareMonths: 0 });
    assert.deepEqual(r.julySettlement.ictRoundsInSettlement, [1], birthDate);
    assert.deepEqual(r.julySettlement.ictRoundsInTimeline, [2, 3, 4], birthDate);
    const note = formatIctRoundsNote(r.julySettlement);
    assert.ok(note.includes('아이맞이지원금 1회차'), birthDate);
    assert.ok(note.includes('2·3·4회차가 타임라인에 표시'), birthDate);
    assert.ok(!note.includes('1·2회차'), birthDate);
    const totalRounds = [
      ...r.julySettlement.ictRoundsInSettlement,
      ...r.julySettlement.ictRoundsInTimeline,
    ];
    assert.deepEqual(totalRounds, [1, 2, 3, 4], birthDate);
  }
  // 2027-07 이후 출생은 정산 자체가 없다.
  const fresh = computeTimeline({ birthDate: '2027-07-01', rank: 'first', region: 'basic', homeCareMonths: 0 });
  assert.equal(fresh.julySettlement, null);
  assert.equal(formatIctRoundsNote(fresh.julySettlement), '');
});

test('가정양육 라벨은 만 0~1세(생후 0~23개월, 총 24개월) 기준으로 통일되어 있다', () => {
  const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  const result = computeTimeline({ birthDate: '2027-08-15', rank: 'first', region: 'basic', homeCareMonths: 24 });
  const homecareMonths = result.months.filter((m) => m.items.some((it) => it.type === 'homecare'));
  assert.equal(homecareMonths.length, 24);
  assert.equal(homecareMonths[0].ageMonths, 0);
  assert.equal(homecareMonths[23].ageMonths, 23);
  assert.equal(homecareMonths.every((m) => m.ageMonths < 24), true);
  assert.ok(homecareMonths[0].items.find((it) => it.type === 'homecare').label.includes('0~23개월'));

  // 입력 라벨·도움말·FAQ·구조화 데이터 모두 같은 표현을 쓴다.
  assert.ok(html.includes('가정양육 기간 — 만 0~1세(생후 0~23개월, 총 24개월)'));
  assert.ok(html.includes('만 0~1세(생후 0~23개월, 총 24개월) 중 어린이집을 쓰지 않는 예정 개월 수(0~24)'));
  assert.equal((html.match(/만 0~1세\(생후 0~23개월, 총 24개월\)/g) || []).length >= 4, true);
  assert.ok(!html.includes('가정양육 기간 (0~1세, 어린이집 미이용 예정 개월)'));
  assert.ok(!html.includes('0~1세(생후 24개월 미만) 어린이집'));

  const sw = readFileSync(new URL('./sw.js', import.meta.url), 'utf8');
  assert.ok(sw.includes("aiorsi-child-benefit-v0.3.4"));
  // network-first + offline cache fallback
  assert.ok(sw.includes('network-first'));
  assert.ok(sw.includes("cache: 'no-cache'"));
  assert.ok(sw.includes('await cache.match(req)'));
  assert.equal(sw.includes('cache-first'), false);
});

test('고지: 기존 아동수당 10만원 가정, 어린이집 부모급여 차액, 가정양육 가산 포함 가정·최대 2,400,000원 한계', () => {
  const result = computeTimeline({ birthDate: '2027-08-15', rank: 'first', region: 'basic', homeCareMonths: 12 });
  assert.ok(result.caveats.some((c) => c.includes('아동수당은 월 100,000원으로 가정')));
  assert.ok(result.caveats.some((c) => c.includes('어린이집 이용 시 부모급여는 차액만 지급')));
  assert.ok(result.caveats.some((c) => c.includes('가정양육 가산') && c.includes('포함 가정') && c.includes('2,400,000원으로 커질 수 있습니다')));
  assert.ok(result.caveats.some((c) => c.includes('급여별로 계산')));

  const app = readFileSync(new URL('./app.js', import.meta.url), 'utf8');
  assert.ok(app.includes('기존 아동수당은 월 10만 원으로 가정해 정산액이 실제와 다를 수 있습니다'));
  assert.ok(app.includes('어린이집 이용 시 부모급여는 차액만 지급'));
  assert.ok(app.includes('최대 2,400,000원으로 커질 수 있습니다'));
  assert.ok(app.includes('settle.breakdown'));
});

test('지방우대지역 문구·미공개 고지·AdSense 제거·공유 안내', () => {
  const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  assert.ok(html.includes('지방자치분권법 시행령 제44조의3'));
  assert.ok(html.includes('지방우대지수 고시 권역'));
  assert.ok(html.includes('최종 명단은 아직 공개되지 않았습니다'));
  assert.equal(html.includes('인구감소지역·지방소멸대응기금 대상 지역 등'), false);
  assert.equal(html.includes('pagead2.googlesyndication.com'), false);
  assert.equal(html.includes('google-adsense-account'), false);
  assert.equal(html.includes('adsbygoogle'), false);
  assert.ok(html.includes('ad-slot') && html.includes('hidden'));
  assert.equal(html.includes('기기 밖으로 나가지 않습니다'), false);
  assert.ok(html.includes('입력값은 서버로 전송되지 않습니다'));
  assert.ok(html.includes('아이 이름은 들어가지 않습니다'));
  assert.ok(html.includes('급여별로 정산합니다'));

  const privacy = readFileSync(new URL('./privacy.html', import.meta.url), 'utf8');
  assert.equal(privacy.includes('Google AdSense를 사용할 수 있습니다'), false);
  assert.ok(privacy.includes('어떤 광고·제3자 스크립트도 불러오지 않습니다'));
  assert.ok(privacy.includes('아이 이름은 넣지 않습니다'));
});
