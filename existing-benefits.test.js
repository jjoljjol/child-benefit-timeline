import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CHECKED_AT,
  DATA_CATEGORIES,
  EXISTING_BENEFITS,
  REFORM_STATUS,
  REFORM_STATUS_LIST,
  countByStatus,
  getBoundaryGuidance,
  searchExistingBenefits,
  validateExistingBenefits,
} from './existing-benefits.js';

test('데이터 검증: 필수 필드·https 출처·기준일·중복 id 없음', () => {
  assert.deepEqual(validateExistingBenefits(), []);
  assert.ok(EXISTING_BENEFITS.length >= 24);
  assert.deepEqual(validateExistingBenefits([]), []);

  const ids = new Set();
  for (const item of EXISTING_BENEFITS) {
    for (const field of ['id', 'name', 'category', 'reformStatus', 'summary', 'support', 'applyVia', 'sourceUrl', 'checkedAt']) {
      assert.equal(typeof item[field], 'string', `${item.id}.${field}`);
      assert.ok(item[field].trim().length > 0, `${item.id}.${field} 비어 있음`);
    }
    assert.match(item.sourceUrl, /^https:\/\//, `${item.id} sourceUrl`);
    assert.equal(item.checkedAt, CHECKED_AT, `${item.id} checkedAt`);
    assert.ok(!ids.has(item.id), `중복 id: ${item.id}`);
    ids.add(item.id);
  }
});

test('데이터 검증: 잘못된 항목을 찾아낸다', () => {
  const bad = [
    {
      id: 'dup',
      name: 'A',
      category: '없는 카테고리',
      reformStatus: '이상한 배지',
      summary: 's',
      support: 's',
      applyVia: 's',
      sourceUrl: 'http://example.com',
      checkedAt: '2026/12/19',
    },
    {
      id: 'dup',
      name: '',
      category: '다자녀',
      reformStatus: REFORM_STATUS.SEPARATE,
      summary: 's',
      support: 's',
      applyVia: 's',
      sourceUrl: 'https://example.com',
      checkedAt: '2026-12-19',
    },
  ];
  const errors = validateExistingBenefits(bad);
  assert.ok(errors.some((e) => e.includes("'name'")));
  assert.ok(errors.some((e) => e.includes('중복된 id')));
  assert.ok(errors.some((e) => e.includes('category')));
  assert.ok(errors.some((e) => e.includes('reformStatus')));
  assert.ok(errors.some((e) => e.includes('https')));
  assert.ok(errors.some((e) => e.includes('checkedAt')));
});

test('카테고리와 2027 개편 관계 배지가 요구 범위를 모두 포함한다', () => {
  for (const category of ['임신·출산', '보육·교육', '휴직·소득', '의료·바우처', '다자녀', '지자체 안내']) {
    assert.ok(DATA_CATEGORIES.includes(category));
    assert.ok(
      EXISTING_BENEFITS.some((item) => item.category === category),
      `${category} 항목 없음`,
    );
  }
  const counts = countByStatus();
  for (const status of REFORM_STATUS_LIST) assert.ok(counts[status] > 0, `${status} 배지 항목 없음`);
  assert.equal(REFORM_STATUS_LIST.join(','), '통합 대상,별도 유지,변동 확인 필요');
});

test('기존 3대(첫만남이용권·부모급여·아동수당)는 통합 대상이다', () => {
  for (const id of ['first-meeting-voucher', 'parent-benefit', 'child-allowance']) {
    const item = EXISTING_BENEFITS.find((b) => b.id === id);
    assert.ok(item, id);
    assert.equal(item.reformStatus, REFORM_STATUS.INTEGRATED);
  }
  assert.equal(countByStatus()[REFORM_STATUS.INTEGRATED], 3);
});

test('검색어 필터: 이름·내용·신청처를 검색하고 공백을 무시한다', () => {
  const all = searchExistingBenefits({});
  assert.equal(all.length, EXISTING_BENEFITS.length);

  const parent = searchExistingBenefits({ query: '부모급여' });
  assert.ok(parent.some((item) => item.id === 'parent-benefit'));
  assert.ok(searchExistingBenefits({ query: '부모 급여' }).some((item) => item.id === 'parent-benefit'));

  const leave = searchExistingBenefits({ query: '육아휴직' });
  assert.ok(leave.some((item) => item.id === 'parental-leave-benefit'));
  assert.ok(leave.some((item) => item.id === 'reduced-hours-benefit'));

  const card = searchExistingBenefits({ query: '국민행복카드' });
  assert.ok(card.some((item) => item.id === 'maternity-checkup-voucher'));
  assert.ok(card.some((item) => item.id === 'first-meeting-voucher'));

  const multi = searchExistingBenefits({ query: '다자녀' });
  assert.ok(multi.length >= 4);
  assert.ok(multi.some((item) => item.category === '지자체 안내'));

  const spacing = searchExistingBenefits({ query: '  난임  ' });
  assert.ok(spacing.some((item) => item.id === 'infertility-treatment'));

  assert.deepEqual(searchExistingBenefits({ query: '존재하지않는검색어xyz' }), []);
});

test('카테고리 필터: 전체와 6개 카테고리', () => {
  assert.equal(searchExistingBenefits({ category: '전체' }).length, EXISTING_BENEFITS.length);

  for (const category of DATA_CATEGORIES) {
    const results = searchExistingBenefits({ category });
    assert.ok(results.length > 0, category);
    assert.ok(results.every((item) => item.category === category), category);
  }

  const pregnancy = searchExistingBenefits({ category: '임신·출산' });
  assert.ok(pregnancy.some((item) => item.id === 'maternity-checkup-voucher'));
  assert.ok(pregnancy.some((item) => item.id === 'first-meeting-voucher'));

  assert.ok(searchExistingBenefits({ category: '보육·교육' }).some((item) => item.id === 'daycare-fee'));
  assert.ok(searchExistingBenefits({ category: '휴직·소득' }).some((item) => item.id === 'child-tax-credit'));
  assert.ok(searchExistingBenefits({ category: '의료·바우처' }).some((item) => item.id === 'energy-voucher'));
  assert.ok(searchExistingBenefits({ category: '다자녀' }).some((item) => item.id === 'newborn-loan'));

  assert.deepEqual(searchExistingBenefits({ category: '없는 카테고리' }), []);
});

test('검색어 + 카테고리 필터를 함께 적용한다', () => {
  const local = searchExistingBenefits({ query: '출산장려금', category: '지자체 안내' });
  assert.ok(local.length >= 1);
  assert.ok(local.every((item) => item.category === '지자체 안내'));

  const none = searchExistingBenefits({ query: '육아휴직', category: '임신·출산' });
  assert.ok(!none.some((item) => item.id === 'parental-leave-benefit'));

  const filteredCount = searchExistingBenefits({ category: '보육·교육' }).length;
  assert.ok(filteredCount < EXISTING_BENEFITS.length);
});

test('지자체 안내는 임의 금액을 단정하지 않고 공식 검색 링크로 연결한다', () => {
  const local = EXISTING_BENEFITS.filter((item) => item.category === '지자체 안내');
  assert.equal(local.length, 2);
  for (const item of local) {
    assert.equal(item.reformStatus, REFORM_STATUS.CHECK);
    assert.ok(!/\d[\d,.]*\s*(만\s*)?원/.test(`${item.summary} ${item.support}`), `${item.id}에 금액 단정`);
    assert.ok(/^https:\/\/(www\.)?(bokjiro\.go\.kr|gov\.kr)\//.test(item.sourceUrl), `${item.id} 검색 링크`);
  }
});

test('경계별 안내: 비대상(2026-12-31 이하)에서도 기존 사업 검색을 노출한다', () => {
  const guidance = getBoundaryGuidance('not_eligible');
  assert.equal(guidance.showSearch, true);
  assert.match(guidance.title, /지금 바로 신청 가능한 기존 사업/);
  assert.match(guidance.description, /2026-12-31/);

  for (const boundary of ['not_eligible', 'retroactive_july_settlement', 'new_system', null, undefined, 'unknown']) {
    const g = getBoundaryGuidance(boundary);
    assert.equal(g.showSearch, true, String(boundary));
    assert.ok(g.title && g.description && g.hint, String(boundary));
  }

  // 출생일 경계와 무관하게 기존 사업 검색 결과는 항상 제공된다
  assert.equal(searchExistingBenefits({ query: '아동수당' }).some((i) => i.id === 'child-allowance'), true);
  assert.equal(EXISTING_BENEFITS.length, searchExistingBenefits({ category: '전체' }).length);
});

test('2026-12-31 비대상 화면: 검색 섹션이 결과 영역 밖에 있고 경계 안내에 진입 링크가 있다', () => {
  const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  const app = readFileSync(new URL('./app.js', import.meta.url), 'utf8');

  const resultsIdx = html.indexOf('<section id="results"');
  const existingIdx = html.indexOf('id="existing-benefits"');
  const applyIdx = html.indexOf('aria-labelledby="apply-title"');
  assert.ok(resultsIdx > -1 && existingIdx > -1 && applyIdx > -1);
  assert.ok(existingIdx > resultsIdx, '검색 섹션은 #results 뒤에 있어야 함');
  assert.ok(existingIdx < applyIdx, '검색 섹션은 적용 안내 앞에 있어야 함');
  assert.ok(
    html.includes('</section>\n\n  <section class="card existing-section" id="existing-benefits"'),
    '검색 섹션은 #results의 닫힘 뒤 최상위 섹션이어야 함',
  );
  assert.ok(html.includes('id="existing-query"'));
  assert.ok(html.includes('id="existing-categories"'));
  assert.ok(html.includes('id="existing-list"'));

  // 검색 섹션은 #results와 별개라서 app.js가 #results를 숨겨도(비대상 아님/입력 오류/초기 상태) 항상 노출된다
  assert.ok(!/existing-section[^\n]*hidden/.test(html));
  assert.ok(!/existingBenefitsEl\.hidden/.test(app));
  // 비대상 안내에서 검색 섹션으로 바로 이동하는 링크
  assert.ok(app.includes("href: '#existing-benefits'"));
  assert.ok(app.includes('2026-12-31 이하 출생아는 2027년 7월 개편'));
  // render()의 모든 경로에서 기존 사업 검색을 다시 렌더한다
  assert.ok((app.match(/renderExisting\(/g) || []).length >= 4);
});
