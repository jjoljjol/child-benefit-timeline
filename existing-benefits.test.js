import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CHECKED_AT,
  DATA_CATEGORIES,
  EXISTING_BENEFITS,
  REFORM_STATUS,
  REFORM_STATUS_LIST,
  buildCategoryCountNote,
  countByCategory,
  countByStatus,
  escapeHtml,
  getBenefitCategories,
  getBoundaryGuidance,
  getOverlappingCategoryItems,
  highlightTextHtml,
  searchExistingBenefits,
  validateExistingBenefits,
} from './existing-benefits.js';

test('데이터 검증: 필수 필드·https 출처·기준일·중복 id 없음', () => {
  assert.deepEqual(validateExistingBenefits(), []);
  assert.ok(EXISTING_BENEFITS.length >= 24);
  assert.deepEqual(validateExistingBenefits([]), []);

  const ids = new Set();
  for (const item of EXISTING_BENEFITS) {
    for (const field of ['id', 'name', 'category', 'reformStatus', 'summary', 'support', 'applyVia', 'sourceUrl', 'sourceLabel', 'checkedAt']) {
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
  assert.ok(errors.some((e) => e.includes('sourceLabel')));
  assert.ok(errors.some((e) => e.includes('중복된 id')));
  assert.ok(errors.some((e) => e.includes('category')));
  assert.ok(errors.some((e) => e.includes('reformStatus')));
  assert.ok(errors.some((e) => e.includes('https')));
  assert.ok(errors.some((e) => e.includes('checkedAt')));
});

test('모든 항목에 기관명 sourceLabel이 있고 실제 URL 도메인과 맞다', () => {
  const labelByHost = {
    'www.bokjiro.go.kr': '복지로 공식 안내',
    'www.gov.kr': '정부24 안내',
    'www.childcare.go.kr': '아이사랑 포털 안내',
    'idolbom.go.kr': '아이돌봄 포털 안내',
    'm.work24.go.kr': '고용24 안내',
    'www.work24.go.kr': '고용24 안내',
    'www.nts.go.kr': '국세청 안내',
    'www.mohw.go.kr': '보건복지부 안내',
    'www.kosaf.go.kr': '한국장학재단 안내',
    'www.easylaw.go.kr': '찾기쉬운 생활법령정보 안내',
    'nhuf.molit.go.kr': '주택도시기금 안내',
  };
  const labels = new Set();
  for (const item of EXISTING_BENEFITS) {
    assert.equal(typeof item.sourceLabel, 'string', item.id);
    assert.ok(item.sourceLabel.trim().length > 0, `${item.id} sourceLabel 비어 있음`);
    assert.notEqual(item.sourceLabel, '공식 출처 URL 확인', `${item.id} 획일 문구 금지`);
    labels.add(item.sourceLabel);
    if (item.category === '지자체 안내') {
      assert.equal(item.sourceLabel, '복지로 지자체 복지서비스 찾기', item.id);
    } else {
      const host = new URL(item.sourceUrl).host;
      assert.equal(item.sourceLabel, labelByHost[host], `${item.id} (${host})`);
    }
  }
  assert.ok(labels.size >= 8, `기관명 종류가 너무 적음: ${labels.size}`);
  const app = readFileSync(new URL('./app.js', import.meta.url), 'utf8');
  assert.ok(app.includes('text: item.sourceLabel'), '카드에 sourceLabel을 렌더링해야 함');
  assert.ok(!app.includes('공식 출처 URL 확인'), '획일 링크 문구가 남아 있음');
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
    assert.ok(results.every((item) => getBenefitCategories(item).includes(category)), category);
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

test('다중 카테고리: 부모급여·아동수당·첫만남이용권은 임신·출산과 보육·교육 모두에서 검색된다', () => {
  const cases = [
    ['부모급여', 'parent-benefit'],
    ['아동수당', 'child-allowance'],
    ['첫만남이용권', 'first-meeting-voucher'],
  ];
  for (const [query, id] of cases) {
    assert.ok(searchExistingBenefits({ query, category: '임신·출산' }).some((item) => item.id === id), `${query} + 임신·출산`);
    assert.ok(searchExistingBenefits({ query, category: '보육·교육' }).some((item) => item.id === id), `${query} + 보육·교육`);
    assert.ok(searchExistingBenefits({ query }).some((item) => item.id === id), `${query}`);
    assert.ok(!searchExistingBenefits({ query, category: '지자체 안내' }).some((item) => item.id === id), `${query} + 지자체 안내`);
    const item = EXISTING_BENEFITS.find((b) => b.id === id);
    assert.deepEqual(getBenefitCategories(item), ['임신·출산', '보육·교육']);
  }

  const counts = countByCategory();
  for (const category of DATA_CATEGORIES) {
    assert.equal(counts[category], searchExistingBenefits({ category }).length, category);
  }
  assert.equal(counts['임신·출산'], 7);
  assert.equal(counts['보육·교육'], 8);
  const totalAssignments = Object.values(counts).reduce((sum, n) => sum + n, 0);
  const extraAssignments = EXISTING_BENEFITS.reduce(
    (sum, item) => sum + (getBenefitCategories(item).length - 1),
    0,
  );
  assert.equal(extraAssignments, 3);
  assert.equal(totalAssignments, EXISTING_BENEFITS.length + extraAssignments);

  // 카테고리 버튼에 건수 표시(다중 카테고리는 각 카테고리에 모두 집계)
  const app = readFileSync(new URL('./app.js', import.meta.url), 'utf8');
  assert.ok(app.includes('countByCategory'));
  assert.ok(app.includes('chip-count'));
  assert.ok(app.includes('getBenefitCategories(item).join'));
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

test('지자체 안내는 임의 금액을 단정하지 않고 복지로 지역별 검색 페이지로 연결한다', () => {
  const local = EXISTING_BENEFITS.filter((item) => item.category === '지자체 안내');
  assert.equal(local.length, 2);
  const verifiedPath = '/ssis-tbu/twataa/wlfareInfo/moveTWAT52005M.do';
  for (const item of local) {
    assert.equal(item.reformStatus, REFORM_STATUS.CHECK);
    assert.ok(!/\d[\d,.]*\s*(만\s*)?원/.test(`${item.summary} ${item.support}`), `${item.id}에 금액 단정`);
    const url = new URL(item.sourceUrl);
    assert.equal(url.protocol, 'https:', item.id);
    assert.equal(url.host, 'www.bokjiro.go.kr', item.id);
    assert.equal(url.pathname, verifiedPath, item.id);
    assert.equal(url.searchParams.get('tabId'), '2', `${item.id} 지자체 탭`);
    assert.equal(url.searchParams.get('orderBy'), 'date', item.id);
    assert.equal(item.sourceLabel, '복지로 지자체 복지서비스 찾기', item.id);
    assert.ok(!/^https:\/\/(www\.)?(bokjiro\.go\.kr|gov\.kr)\/?$/.test(item.sourceUrl), `${item.id} 메인 링크 금지`);
  }
  const [grant, pregnancy] = local;
  assert.equal(new URL(grant.sourceUrl).searchParams.get('searchTerm'), '출산');
  // 복지로 서비스 목록 > 지자체 탭(2026-12-19 브라우저 실접속 확인: 제목 “복지서비스>서비스 찾기>서비스 목록 | 복지로”, 지자체 4,841건)
  assert.ok(!local.some((item) => /^https:\/\/(www\.)?gov\.kr\//.test(item.sourceUrl)));
});

test('경계별 안내: 비대상(2026-12-31 이하)에서도 기존 사업 검색을 노출한다', () => {
  const guidance = getBoundaryGuidance('not_eligible');
  assert.equal(guidance.showSearch, true);
  assert.equal(guidance.title, '조건 확인 후 신청 가능한 기존·병행 사업');
  assert.match(guidance.description, /2026-12-31/);
  assert.match(guidance.description, /조건을 확인한 뒤 신청/);

  for (const boundary of ['not_eligible', 'retroactive_july_settlement', 'new_system', null, undefined, 'unknown']) {
    const g = getBoundaryGuidance(boundary);
    assert.equal(g.showSearch, true, String(boundary));
    assert.equal(g.title, '조건 확인 후 신청 가능한 기존·병행 사업', String(boundary));
    assert.ok(g.description && g.hint, String(boundary));
  }
  const app = readFileSync(new URL('./app.js', import.meta.url), 'utf8');
  assert.ok(app.includes('조건 확인 후 신청 가능한 기존·병행 사업 검색하기'));
  assert.ok(!app.includes('지금 바로 신청 가능한 기존 사업'));
  assert.ok(!app.includes('지금 신청 가능한 기존·병행 사업'));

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

test('카테고리 필터 중복 포함 안내: 중복 사업과 전체 27개를 정확히 알려 준다', () => {
  const overlapping = getOverlappingCategoryItems();
  assert.deepEqual(
    overlapping.map((item) => item.id),
    ['first-meeting-voucher', 'parent-benefit', 'child-allowance'],
  );

  const note = buildCategoryCountNote();
  assert.equal(EXISTING_BENEFITS.length, 27);
  assert.ok(note.includes('첫만남이용권'));
  assert.ok(note.includes('부모급여'));
  assert.ok(note.includes('아동수당'));
  assert.ok(note.includes('중복 포함'));
  assert.ok(note.includes('합계가 전체 27개보다 많아요'));
  assert.equal(buildCategoryCountNote([...EXISTING_BENEFITS].filter((i) => !i.extraCategories)), '');

  const counts = countByCategory();
  const sum = Object.values(counts).reduce((a, b) => a + b, 0);
  assert.equal(sum, EXISTING_BENEFITS.length + overlapping.length);

  const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  const app = readFileSync(new URL('./app.js', import.meta.url), 'utf8');
  assert.ok(html.includes('id="existing-filter-note"'));
  assert.ok(app.includes('buildCategoryCountNote'));
  assert.ok(app.includes('existing-filter-note'));
});

test('검색어 하이라이트: escapeHtml 후 <mark>로 감싸고 raw HTML/XSS를 막는다', () => {
  assert.equal(escapeHtml('<b>"x" & \'y\'</b>'), '&lt;b&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/b&gt;');

  const hit = highlightTextHtml('부모급여는 만 2세 미만 모든 아동', '부모급여');
  assert.equal(
    hit,
    '<mark class="search-mark">부모급여</mark>는 만 2세 미만 모든 아동',
  );
  assert.ok(highlightTextHtml('아동수당과 부모급여', '아동수당 부모급여').includes('<mark class="search-mark">아동수당</mark>'));
  assert.ok(highlightTextHtml('아동수당과 부모급여', '아동수당 부모급여').includes('<mark class="search-mark">부모급여</mark>'));
  // 검색과 같이 글자 사이 공백은 무시하고 매칭한다.
  assert.equal(highlightTextHtml('부모 급여', '부모급여'), '<mark class="search-mark">부모 급여</mark>');
  assert.equal(highlightTextHtml('DAYCARE 보육료', 'daycare'), '<mark class="search-mark">DAYCARE</mark> 보육료');

  // 검색어가 없거나 매칭이 없으면 이스케이프한 원문 그대로(태그 없음)
  assert.equal(highlightTextHtml('a < b & "c"', ''), 'a &lt; b &amp; &quot;c&quot;');
  assert.equal(highlightTextHtml('안전한 텍스트', '없는말'), '안전한 텍스트');

  // XSS: 본문·검색어 어느 쪽에 raw HTML을 넣어도 태그로 살아나지 않는다.
  const script = highlightTextHtml('부모급여 <script>alert(1)</script>', '부모급여');
  assert.ok(script.includes('<mark class="search-mark">부모급여</mark>'));
  assert.ok(!script.includes('<script'));
  assert.ok(script.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));

  const img = highlightTextHtml('<img src=x onerror=alert(1)>', '<img');
  assert.ok(!img.includes('<img'));
  assert.ok(img.includes('&lt;img'));
  assert.ok(img.includes('onerror=alert(1)&gt;'));
  assert.equal((img.match(/<mark/g) || []).length, 1);

  const attr = highlightTextHtml('" onmouseover="alert(1)', 'onmouseover');
  assert.ok(!attr.includes('<"'));
  assert.ok(attr.includes('&quot; <mark class="search-mark">onmouseover</mark>=&quot;alert(1)'));
  assert.equal(attr.includes('<mark class="search-mark">onmouseover</mark>'), true);

  // 출력 태그는 <mark class="search-mark"> 뿐이다.
  const stripped = script.replace(/<mark class="search-mark">|<\/mark>/g, '');
  assert.equal(/[<>]/.test(stripped), false);

  // app.js는 innerHTML을 이 헬퍼에서만 쓴다.
  const app = readFileSync(new URL('./app.js', import.meta.url), 'utf8');
  assert.equal((app.match(/\.innerHTML/g) || []).length, 1);
  assert.ok(app.includes('node.innerHTML = highlightTextHtml(text, query);'));
  assert.ok(app.includes("createHighlighted('h3', item.name, query)"));
  assert.ok(app.includes("createHighlighted('dd', item.summary, query)"));
  assert.ok(app.includes("createHighlighted('dd', item.support, query)"));
  assert.ok(app.includes("createHighlighted('dd', item.applyVia, query)"));
});
