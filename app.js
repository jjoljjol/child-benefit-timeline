import { BRAND, formatPageTitle } from './app-core.js';
import {
  BASIS_DATE,
  HOME_CARE_ESTIMATE_NOTE,
  ICT_SCHEDULE_NOTE,
  RANK_LABELS,
  REGION_LABELS,
  computeTimeline,
  formatIctRoundsNote,
  formatShortWon,
  formatWon,
  parseIsoDate,
} from './policy-2027.js';
import {
  buildIcs,
  buildKakaoSummary,
  buildShareQuery,
  buildShareUrl,
  parseShareQuery,
} from './export-core.js';
import {
  BENEFIT_CATEGORIES,
  CHECKED_AT,
  EXISTING_BENEFITS,
  buildCategoryCountNote,
  countByCategory,
  getBenefitCategories,
  getBoundaryGuidance,
  highlightTextHtml,
  searchExistingBenefits,
} from './existing-benefits.js';

const $ = (selector, root = document) => root.querySelector(selector);
const STORAGE_KEY = 'child-benefit-timeline:inputs:v1';

const form = $('#benefit-form');
const birthInput = $('#birth-date');
const homecareInput = $('#homecare');
const nameInput = $('#child-name');
const errorEl = $('#form-error');
const resultsEl = $('#results');
const emptyEl = $('#empty-state');
const statusEl = $('#save-status');
const existingNowEl = $('#existing-now');
const existingQueryInput = $('#existing-query');
const existingCategoryEl = $('#existing-categories');
const existingFilterNoteEl = $('#existing-filter-note');
const existingCountEl = $('#existing-result-count');
const existingEmptyEl = $('#existing-empty');
const existingListEl = $('#existing-list');
const existingClearBtn = $('#existing-clear');

const STATUS_CLASS = {
  '통합 대상': 'is-integrated',
  '별도 유지': 'is-separate',
  '변동 확인 필요': 'is-check',
};

let currentResult = null;
let currentInput = null;
let existingCategory = '전체';

function create(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key.startsWith('on') && typeof value === 'function') {
      node.addEventListener(key.slice(2), value);
    } else node.setAttribute(key, value);
  }
  for (const child of Array.isArray(children) ? children : [children]) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return node;
}

// 검색어가 일치한 부분에만 <mark>를 붙인다. highlightTextHtml이 원문·검색어를 모두 escapeHtml하므로
// innerHTML에는 우리가 만든 <mark class="search-mark"> 말고는 태그가 들어가지 않는다.
function createHighlighted(tag, text, query, props = {}) {
  const node = create(tag, props);
  node.innerHTML = highlightTextHtml(text, query);
  return node;
}

function checkedValue(name, fallback) {
  const el = form.querySelector(`input[name="${name}"]:checked`);
  return el ? el.value : fallback;
}

function readForm() {
  const rawHomeCare = homecareInput.value.trim();
  return {
    birthDate: birthInput.value.trim(),
    rank: checkedValue('rank', 'first'),
    region: checkedValue('region', 'basic'),
    homeCareMonths: rawHomeCare === '' ? 0 : Number(rawHomeCare),
    name: nameInput.value.trim().slice(0, 20),
  };
}

function writeForm(input) {
  birthInput.value = input.birthDate || '';
  const rank = ['first', 'second', 'third'].includes(input.rank) ? input.rank : 'first';
  const region = input.region === 'preferred' ? 'preferred' : 'basic';
  for (const el of form.querySelectorAll('input[name="rank"]')) el.checked = el.value === rank;
  for (const el of form.querySelectorAll('input[name="region"]')) el.checked = el.value === region;
  const homeCare = Number.isFinite(Number(input.homeCareMonths))
    ? Math.min(24, Math.max(0, Math.round(Number(input.homeCareMonths))))
    : 0;
  homecareInput.value = String(homeCare);
  nameInput.value = input.name || '';
}

function loadLocal() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (!parsed || !parseIsoDate(parsed.birthDate)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveLocal(input) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(input));
  } catch {
    // localStorage can be blocked (private mode). The app still works without saving.
  }
}

function updateUrl(input) {
  try {
    history.replaceState(null, '', `${location.pathname}${buildShareQuery(input)}`);
  } catch {
    // Ignore history errors in restricted environments.
  }
}

function showError(message) {
  errorEl.textContent = message;
  errorEl.hidden = false;
  resultsEl.hidden = true;
  emptyEl.hidden = false;
  emptyEl.textContent = message;
  renderExisting(null);
}

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.style.color = isError ? '#b91c1c' : '';
}

function renderBoundary(result) {
  const note = $('#boundary-note');
  const input = result.input;
  const who = `${input.name || '아이'} · ${input.birthDate} 출산(예정) · ${RANK_LABELS[input.rank]} · ${REGION_LABELS[input.region]}`;
  note.replaceChildren(create('p', { text: who }));
  note.classList.remove('is-warn', 'is-old');

  if (result.boundary === 'not_eligible') {
    note.classList.add('is-old');
    note.append(
      create('p', { text: '2026-12-31 이하 출생아는 2027년 7월 개편(아이맞이지원금·아동기본수당) 대상이 아닙니다. 기존 제도(첫만남이용권·부모급여·아동수당)가 유지됩니다.' }),
    );
  } else if (result.boundary === 'retroactive_july_settlement') {
    note.classList.add('is-warn');
    note.append(
      create('p', { text: '2027-01-01~06-30 출생아입니다. 2027-01-01 출생아부터 소급 적용되어, 출생월~6월은 기존 급여를 먼저 받고 7월 이후 새 제도와의 차액을 급여별로 정산하는 예상입니다. 아이맞이지원금은 기존 첫만남이용권·부모급여와, 아동기본수당은 기존 아동수당과 차감하고, 초과 지급액은 하반기 같은 급여에서 차감합니다.' }),
    );
  } else {
    note.append(
      create('p', { text: `2027-07-01 이후 출생아입니다. 새 제도(아이맞이지원금 ${ICT_SCHEDULE_NOTE} + 아동기본수당 월 단위)가 적용되는 예상입니다.` }),
    );
  }

  const linkText = '조건 확인 후 신청 가능한 기존·병행 사업 검색하기';
  note.append(
    create('p', { class: 'boundary-link' }, [create('a', { href: '#existing-benefits', text: linkText })]),
  );
}

function addStat(container, title, value, sub) {
  container.append(
    create('div', { class: 'stat' }, [
      create('h3', { text: title }),
      create('p', { class: 'value', text: value }),
      sub ? create('p', { class: 'sub', text: sub }) : null,
    ]),
  );
}

function renderSummary(result) {
  const grid = $('#summary-grid');
  grid.replaceChildren();

  if (!result.eligibleForReform) {
    const g = result.oldSystemGuide;
    addStat(grid, '첫만남이용권 (기존 제도)', formatShortWon(g.firstMeeting), '1회 · 2026년 기준');
    addStat(
      grid,
      '부모급여 (기존 제도)',
      `0세 월 ${formatShortWon(g.parentBenefitUnder12)}`,
      `1세 월 ${formatShortWon(g.parentBenefitUnder24)} · 만 2세 미만`,
    );
    addStat(grid, '아동수당 (기존 제도)', `월 ${formatShortWon(g.childAllowance)}`, '2026년 기준 · 연령·지역별 차이 있음');
    addStat(grid, '2027년 7월 개편', '대상 아님', '2027-01-01 이후 출생아부터 소급 적용 예상');
    return;
  }

  const s = result.summary;
  addStat(grid, '13세 전까지 총 지원액 (추정)', formatShortWon(s.totalUntil13), `${s.monthsCount}개월 합계 · ${s.childLabel}`);
  addStat(
    grid,
    '아이맞이지원금 총액',
    formatShortWon(s.ictTotal),
    `${ICT_SCHEDULE_NOTE} · 회차당 ${formatShortWon(s.ictInstallment)}`,
  );
  addStat(
    grid,
    '아동기본수당 월액',
    formatShortWon(s.monthlyAllowanceTotal),
    `현금 ${formatShortWon(s.monthlyAllowanceCash)} + 지역사랑상품권 ${formatShortWon(s.monthlyAllowanceVoucher)}`,
  );
  if (s.homeCareMonths > 0) {
    addStat(
      grid,
      '가정양육 가산 (예상)',
      `월 ${formatShortWon(s.homeCareAddonMonthly)} × ${s.homeCareMonths}개월`,
      `${HOME_CARE_ESTIMATE_NOTE} · 합계 ${formatShortWon(s.homeCareAddonMonthly * s.homeCareMonths)}`,
    );
  }
  if (s.julySettlement !== null) {
    addStat(
      grid,
      '7월 차액 정산 (추정)',
      formatShortWon(s.julySettlement),
      s.julySettlement > 0 ? '급여별 차액을 7월에 지급(예상)' : '7월에 받을 차액 없음(초과분은 하반기 차감, 예상)',
    );
  }
}

function renderSettlement(result) {
  const card = $('#settlement-card');
  const body = $('#settlement-body');
  body.replaceChildren();

  if (!result.julySettlement) {
    card.hidden = true;
    return;
  }
  card.hidden = false;
  const settle = result.julySettlement;

  const row = (label, value) =>
    create('div', { class: 'settle-row' }, [
      create('span', { text: label }),
      create('strong', { text: value }),
    ]);

  const b = settle.breakdown;
  if (b) {
    const ict = b.ict;
    const allow = b.allowance;
    const care = b.homeCare;
    body.append(
      row('아이맞이지원금 · 상반기 몫(출생월~6월)', formatWon(ict.newPre)),
      row('아이맞이지원금 · 기존 첫만남이용권+부모급여', formatWon(ict.oldPre)),
      row(
        '아이맞이지원금 · 7월 차액 / 하반기 차감',
        `${formatWon(ict.difference)} / ${formatWon(ict.h2Deducted)}`,
      ),
      row('아동기본수당 · 상반기 몫(출생월~6월)', formatWon(allow.newPre)),
      row('아동기본수당 · 기존 아동수당', formatWon(allow.oldPre)),
      row('아동기본수당 · 7월 차액', formatWon(allow.difference)),
      row(`가정양육 가산 · 상반기 몫(포함 가정) · ${HOME_CARE_ESTIMATE_NOTE}`, formatWon(care.newPre)),
      create('p', { class: 'settle-total', text: `7월 정산액(추정): ${formatWon(settle.difference)}` }),
      create('p', {
        class: 'settle-emphasis',
        text:
          settle.difference > 0
            ? '급여별 차액을 7월에 지급(예상). 초과 지급액은 하반기 같은 급여에서 차감합니다.'
            : '7월에 받을 차액이 없어요. 초과 지급액은 하반기 같은 급여에서 차감합니다(예상).',
      }),
    );
  } else {
    body.append(
      row('기존 급여로 이미 받은 금액 (출생월~6월)', formatWon(settle.oldPreJuly)),
      row('새 제도 예상액 (출생월~6월)', formatWon(settle.newPreJuly)),
      create('p', { class: 'settle-total', text: `7월 정산액(추정): ${formatWon(settle.difference)}` }),
    );
  }
  body.append(
    create('p', { class: 'settle-ict-note', text: formatIctRoundsNote(settle) }),
    create('p', {
      class: 'help',
      text: '기존 아동수당은 월 10만 원으로 가정해 정산액이 실제와 다를 수 있습니다. 어린이집 이용 시 부모급여는 차액만 지급되어 정산액이 달라질 수 있습니다. 가정양육 가산은 1~6월 정산 포함 가정이며, 미포함이면 과다가 최대 2,400,000원으로 커질 수 있습니다(2027-01-10생 기준: 포함 가정 600,000원 과다 → 미포함 시 2,400,000원 과다).',
    }),
    create('p', {
      class: 'help',
      text: '정산은 급여별로 계산합니다. 시행령 전 참고값이라 실제 정산 방식·금액과 다를 수 있습니다.',
    }),
  );
}

function renderTimeline(result) {
  const timeline = $('#timeline');
  timeline.replaceChildren();
  if (!result.eligibleForReform) return;

  const byYear = new Map();
  for (const row of result.months) {
    if (!byYear.has(row.year)) byYear.set(row.year, []);
    byYear.get(row.year).push(row);
  }

  let index = 0;
  for (const [year, rows] of byYear) {
    const yearTotal = rows.reduce((sum, r) => sum + r.total, 0);
    const details = create('details', { class: 'timeline-year' });
    if (index === 0) details.setAttribute('open', '');
    details.append(
      create('summary', {}, [
        create('span', { text: `${year}년` }),
        create('span', { class: 'year-total', text: `합계 ${formatShortWon(yearTotal)}` }),
      ]),
    );
    for (const row of rows) {
      const rowEl = create('div', {
        class: `month-row${row.items.some((it) => it.type === 'settlement') ? ' has-settlement' : ''}`,
      }, [
        create('span', { class: 'month-head', text: `${row.month}월` }),
        create('span', { class: 'month-total', text: formatWon(row.total) }),
        create(
          'ul',
          { class: 'month-items' },
          row.items.map((it) =>
            create('li', { text: `${it.label} ${formatShortWon(it.amount)}` }),
          ),
        ),
      ]);
      details.append(rowEl);
    }
    timeline.append(details);
    index += 1;
  }
}

function renderCaveats(result) {
  const list = $('#caveats-list');
  list.replaceChildren(...result.caveats.map((text) => create('li', { text })));
  list.append(
    create('li', { text: `기준일 ${BASIS_DATE} · 예상치. 최종 지급액·지급일은 보건복지부·지자체 공고를 확인하세요.` }),
  );
}

function renderActions(result) {
  const eligible = result.eligibleForReform;
  $('#actions-card').hidden = !eligible;
  $('#timeline-card').hidden = !eligible;
}

function buildCategoryButtons() {
  const counts = countByCategory();
  if (existingFilterNoteEl) existingFilterNoteEl.textContent = buildCategoryCountNote();
  existingCategoryEl.replaceChildren(
    ...BENEFIT_CATEGORIES.map((category) => {
      const count = category === '전체' ? EXISTING_BENEFITS.length : counts[category] ?? 0;
      const button = create(
        'button',
        {
          type: 'button',
          class: 'filter-chip',
          dataset: { category },
          'aria-pressed': category === existingCategory ? 'true' : 'false',
          'aria-label': `${category} ${count}개`,
        },
        [
          create('span', { text: category }),
          create('span', { class: 'chip-count', text: String(count), 'aria-hidden': 'true' }),
        ],
      );
      button.addEventListener('click', () => {
        existingCategory = category;
        syncCategoryButtons();
        renderExistingList();
      });
      return button;
    }),
  );
}

function syncCategoryButtons() {
  for (const button of existingCategoryEl.querySelectorAll('.filter-chip')) {
    button.setAttribute('aria-pressed', button.dataset.category === existingCategory ? 'true' : 'false');
  }
}

function renderExistingBanner(boundary) {
  const guide = getBoundaryGuidance(boundary);
  existingNowEl.replaceChildren(
    create('h3', { text: guide.title }),
    create('p', { text: guide.description }),
    create('p', { class: 'help', text: guide.hint }),
    create('p', {
      class: 'existing-now-meta',
      text: `수록 ${EXISTING_BENEFITS.length}개 사업 · 기준일 ${CHECKED_AT}`,
    }),
  );
  existingNowEl.classList.toggle('is-old', boundary === 'not_eligible');
  existingNowEl.classList.toggle('is-now', boundary !== null && boundary !== undefined);
}

function renderExistingList() {
  const query = existingQueryInput.value;
  const results = searchExistingBenefits({ query, category: existingCategory });
  const filtering = query.trim() !== '' || existingCategory !== '전체';
  existingCountEl.textContent = filtering
    ? `검색 결과 ${results.length}개 (전체 ${EXISTING_BENEFITS.length}개)`
    : `전체 ${EXISTING_BENEFITS.length}개 사업`;
  existingEmptyEl.hidden = results.length > 0;
  existingListEl.replaceChildren(
    ...results.map((item) =>
      create('article', { class: 'benefit-card', dataset: { status: item.reformStatus, id: item.id } }, [
        create('div', { class: 'benefit-head' }, [
          createHighlighted('h3', item.name, query),
          createHighlighted('span', item.reformStatus, query, {
            class: `status-badge ${STATUS_CLASS[item.reformStatus] || ''}`,
          }),
        ]),
        createHighlighted('p', getBenefitCategories(item).join(' · '), query, { class: 'benefit-cat' }),
        create('dl', { class: 'benefit-meta' }, [
          create('div', {}, [
            create('dt', { text: '대상 요약' }),
            createHighlighted('dd', item.summary, query),
          ]),
          create('div', {}, [
            create('dt', { text: '지원 내용' }),
            createHighlighted('dd', item.support, query),
          ]),
          create('div', {}, [
            create('dt', { text: '신청처' }),
            createHighlighted('dd', item.applyVia, query),
          ]),
        ]),
        create('p', { class: 'benefit-source' }, [
          create('a', {
            href: item.sourceUrl,
            target: '_blank',
            rel: 'noopener noreferrer',
            text: item.sourceLabel,
          }),
          create('span', { class: 'benefit-checked', text: `기준일 ${item.checkedAt}` }),
        ]),
      ]),
    ),
  );
}

function renderExisting(boundary) {
  renderExistingBanner(boundary);
  renderExistingList();
}

function render() {
  const raw = readForm();
  errorEl.hidden = true;

  if (!raw.birthDate) {
    currentResult = null;
    currentInput = null;
    resultsEl.hidden = true;
    emptyEl.hidden = false;
    emptyEl.textContent = '출산(예정)일을 입력하면 바로 타임라인을 계산합니다.';
    renderExisting(null);
    return;
  }

  if (!parseIsoDate(raw.birthDate)) {
    showError('출산(예정)일을 정확히 입력해 주세요. (예: 2027-03-15)');
    return;
  }
  if (!Number.isFinite(raw.homeCareMonths) || raw.homeCareMonths < 0) {
    showError('가정양육 기간은 0~24 사이의 숫자로 입력해 주세요.');
    return;
  }

  let result;
  try {
    result = computeTimeline(raw);
  } catch {
    showError('입력값을 확인해 주세요. 출산일은 1900~2200년 사이여야 합니다.');
    return;
  }

  currentResult = result;
  currentInput = result.input;
  if (Number(homecareInput.value) > 24) homecareInput.value = '24';
  if (Number(homecareInput.value) !== result.input.homeCareMonths && homecareInput.value !== '') {
    homecareInput.value = String(result.input.homeCareMonths);
  }
  saveLocal(result.input);
  updateUrl(result.input);

  emptyEl.hidden = true;
  resultsEl.hidden = false;
  renderBoundary(result);
  renderSummary(result);
  renderSettlement(result);
  renderTimeline(result);
  renderCaveats(result);
  renderActions(result);
  renderExisting(result.boundary);
  setStatus('');
}

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = create('textarea', { readonly: '' });
  area.value = text;
  area.style.position = 'fixed';
  area.style.top = '0';
  area.style.left = '-9999px';
  document.body.append(area);
  area.focus();
  area.select();
  const ok = document.execCommand('copy');
  area.remove();
  if (!ok) throw new Error('copy failed');
}

function downloadIcs() {
  if (!currentResult || !currentInput) return;
  const ics = buildIcs(currentResult, currentInput, { alarm: $('#ics-alarm').checked });
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = create('a', {
    href: url,
    download: `child-benefit-timeline-${currentInput.birthDate}.ics`,
  });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  setStatus('캘린더 파일(.ics)을 만들었습니다. 가족 캘린더에 가져오면 월별 예상 일정을 볼 수 있습니다.');
}

async function copyKakao() {
  if (!currentResult || !currentInput) return;
  try {
    await copyText(buildKakaoSummary(currentResult, currentInput));
    setStatus('카톡 요약을 복사했습니다. 카카오톡 대화창에 붙여 넣어 보세요.');
  } catch {
    setStatus('복사하지 못했습니다. 브라우저가 클립보드 접근을 막았을 수 있어요.', true);
  }
}

async function copyUrl() {
  if (!currentInput) return;
  try {
    await copyText(buildShareUrl(currentInput));
    setStatus('공유 링크를 복사했습니다. 출산(예정)일·순위·지역·가정양육 기간은 링크에 포함되고, 아이 이름은 들어가지 않습니다.');
  } catch {
    setStatus('복사하지 못했습니다. 주소창의 링크를 직접 복사해 주세요.', true);
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  render();
});
form.addEventListener('input', render);
form.addEventListener('change', render);

for (const button of document.querySelectorAll('[data-homecare]')) {
  button.addEventListener('click', () => {
    homecareInput.value = button.dataset.homecare;
    render();
  });
}

$('#reset-btn').addEventListener('click', () => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  form.reset();
  homecareInput.value = '0';
  nameInput.value = '';
  try {
    history.replaceState(null, '', location.pathname);
  } catch {
    // ignore
  }
  render();
});

$('#download-ics').addEventListener('click', downloadIcs);
$('#copy-kakao').addEventListener('click', copyKakao);
$('#copy-url').addEventListener('click', copyUrl);

existingQueryInput.addEventListener('input', renderExistingList);
existingClearBtn.addEventListener('click', () => {
  existingQueryInput.value = '';
  existingCategory = '전체';
  syncCategoryButtons();
  renderExistingList();
  existingQueryInput.focus();
});

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
}

function init() {
  document.title = formatPageTitle(document.body.dataset.appTitle || document.title);
  for (const el of document.querySelectorAll('[data-brand]')) el.textContent = BRAND;
  $('#estimate-badge').textContent = `예상치 · 기준일 ${BASIS_DATE}`;

  const fromQuery = parseShareQuery(location.search);
  const stored = loadLocal();
  if (fromQuery) writeForm(fromQuery);
  else if (stored) writeForm(stored);
  else writeForm({ birthDate: '', rank: 'first', region: 'basic', homeCareMonths: 0, name: '' });

  buildCategoryButtons();
  render();
  registerServiceWorker();
}

init();
