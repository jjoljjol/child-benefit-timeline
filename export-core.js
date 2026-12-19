// Pure export helpers: share query, KakaoTalk summary text, RFC 5545 .ics.
import {
  BASIS_DATE,
  HOME_CARE_ESTIMATE_NOTE,
  ICT_SCHEDULE_NOTE,
  POLICY,
  RANK_LABELS,
  REGION_LABELS,
  formatShortWon,
  formatWon,
  parseIsoDate,
} from './policy-2027.js';

export const APP_URL = 'https://jjoljjol.github.io/child-benefit-timeline/';

const RANK_CODE = { first: 1, second: 2, third: 3 };
const CODE_RANK = { 1: 'first', 2: 'second', 3: 'third' };

export function buildShareQuery(input) {
  const params = new URLSearchParams();
  params.set('b', input.birthDate);
  params.set('r', String(RANK_CODE[input.rank] || 1));
  params.set('g', input.region === 'preferred' ? 'preferred' : 'basic');
  const homeCare = Math.min(24, Math.max(0, Math.round(Number(input.homeCareMonths) || 0)));
  params.set('h', String(homeCare));
  return `?${params.toString()}`;
}

export function parseShareQuery(search) {
  const params = new URLSearchParams(String(search || ''));
  const birthDate = parseIsoDate(params.get('b'));
  if (!birthDate) return null;
  const rank = CODE_RANK[params.get('r')] || 'first';
  const region = params.get('g') === 'preferred' ? 'preferred' : 'basic';
  const rawHomeCare = Number(params.get('h'));
  const homeCareMonths = Number.isFinite(rawHomeCare)
    ? Math.min(24, Math.max(0, Math.round(rawHomeCare)))
    : 0;
  return { birthDate, rank, region, homeCareMonths };
}

export function buildShareUrl(input) {
  return `${APP_URL}${buildShareQuery(input)}`;
}

export function buildKakaoSummary(result, input) {
  const i = input || result.input;
  const lines = [];
  const nameLabel = i.name || '아이';
  lines.push('[우리 아이 2027 지원금 입금 타임라인 · 예상치]');
  lines.push(
    `${nameLabel} · ${i.birthDate} 출산(예정) · ${RANK_LABELS[i.rank] || ''} · ${REGION_LABELS[i.region] || ''}`,
  );
  lines.push(`기준일 ${BASIS_DATE} · 시행령 전 예상치라 실제 금액·지급일과 다를 수 있어요.`);

  if (!result.eligibleForReform) {
    lines.push('');
    lines.push('2026-12-31 이하 출생아는 2027년 7월 개편 대상이 아니에요.');
    lines.push('기존 제도(첫만남이용권·부모급여·아동수당)가 유지됩니다.');
  } else {
    const s = result.summary;
    lines.push('');
    lines.push(`■ 13세 전까지 총 지원액(추정): ${formatShortWon(s.totalUntil13)}`);
    lines.push(
      `■ 아이맞이지원금: ${formatShortWon(s.ictTotal)} (${ICT_SCHEDULE_NOTE}, 회차당 ${formatShortWon(s.ictInstallment)})`,
    );
    lines.push(
      `■ 아동기본수당: 월 ${formatShortWon(s.monthlyAllowanceTotal)} (현금 ${formatShortWon(s.monthlyAllowanceCash)} + 상품권 ${formatShortWon(s.monthlyAllowanceVoucher)})`,
    );
    if (s.homeCareMonths > 0) {
      lines.push(
        `■ 만 0~1세 가정양육 가산(0~23개월, 총 24개월) · ${HOME_CARE_ESTIMATE_NOTE}: 월 ${formatShortWon(s.homeCareAddonMonthly)} × ${s.homeCareMonths}개월`,
      );
    }
    if (result.julySettlement) {
      const settle = result.julySettlement;
      lines.push(
        `■ 7월 차액 정산(추정): ${
          s.julySettlement > 0
            ? `${formatShortWon(s.julySettlement)} — 7월에 한꺼번에 지급(예상)`
            : '0원 (기존 급여가 더 커서 추가 정산 없음, 환수 없음 가정)'
        }`,
      );
      lines.push(
        `  · 새 제도 예상 ${formatShortWon(settle.newPreJuly)} − 기존 급여 ${formatShortWon(settle.oldPreJuly)}`,
      );
    }
    const ictMonths = result.months
      .filter((m) => m.items.some((it) => it.type === 'ict'))
      .map((m) => `${m.year}년 ${m.month}월`);
    if (ictMonths.length > 0) {
      lines.push(`■ 아이맞이지원금 입금 예상 월: ${ictMonths.join(', ')}`);
    }
  }

  lines.push('');
  lines.push(`자세히 보기(공유 링크 · 출산일·순위·지역·가정양육 기간 포함, 아이 이름 미포함): ${buildShareUrl(i)}`);
  lines.push('최종 지급액·지급일은 보건복지부·지자체 공고를 확인하세요.');
  return lines.join('\n');
}

const encoder = new TextEncoder();

function pad2(value) {
  return String(value).padStart(2, '0');
}

function icsDate(year, month, day) {
  return `${year}${pad2(month)}${pad2(day)}`;
}

function addDays(year, month, day, days) {
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
}

export function escapeIcsText(value) {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

// RFC 5545 line folding: max 75 octets per physical line, continuation starts with one space.
export function foldIcsLine(line) {
  const text = String(line ?? '');
  const chunks = [];
  let current = '';
  let bytes = 0;
  for (const char of text) {
    const size = encoder.encode(char).length;
    if (bytes + size > 75) {
      chunks.push(current);
      current = ` ${char}`;
      bytes = 1 + size;
    } else {
      current += char;
      bytes += size;
    }
  }
  chunks.push(current);
  return chunks.join('\r\n');
}

// Stable short fingerprint of the child + inputs (never exposes the name itself).
// UID must differ per child/input so two children's calendars do not collide or overwrite each other.
function inputFingerprint(result, input) {
  const i = input || (result && result.input) || {};
  const raw = [i.birthDate || '', i.rank || '', i.region || '', i.homeCareMonths ?? '', i.name || ''].join('|');
  let hash = 0x811c9dc5;
  for (let k = 0; k < raw.length; k += 1) {
    hash ^= raw.charCodeAt(k);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

const DAY_PLACEHOLDER_NOTE = '달력에는 그 달 1일로 표시하지만 실제 입금일이 아닙니다. 지급일은 월 단위 예상이며 정확한 날짜는 공표 전입니다.';

export function buildIcs(result, input, options = {}) {
  const alarm = options.alarm !== false;
  const dtstamp = `${BASIS_DATE.replace(/-/g, '')}T000000Z`;
  const fingerprint = inputFingerprint(result, input);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AIorSI//child-benefit-timeline//KO',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText('우리 아이 2027 지원금 입금 타임라인 (예상)')}`,
    'X-WR-TIMEZONE:Asia/Seoul',
    `X-WR-CALDESC:${escapeIcsText(`기준일 ${BASIS_DATE} 예상치. ${DAY_PLACEHOLDER_NOTE}`)}`,
  ];

  if (result.eligibleForReform) {
    const events = [];

    for (const row of result.months) {
      const regularItems = row.items.filter((item) => item.type !== 'settlement');
      const regularTotal = regularItems.reduce((sum, item) => sum + item.amount, 0);
      if (regularTotal <= 0) continue;
      events.push({
        start: [row.year, row.month, 1],
        uid: `cbt-${fingerprint}-${row.key}@child-benefit-timeline.aiorsi`,
        summary: `[예상] ${row.year}년 ${row.month}월 지원금 ${formatShortWon(regularTotal)}`,
        description: [
          `기준일 ${BASIS_DATE} 예상치입니다. ${DAY_PLACEHOLDER_NOTE}`,
          ...regularItems.map((item) => `· ${item.label}: ${formatWon(item.amount)}`),
        ].join('\n'),
      });
    }

    if (result.julySettlement && result.julySettlement.difference > 0) {
      const settle = result.julySettlement;
      events.push({
        start: [2027, 7, 1],
        uid: `cbt-${fingerprint}-settlement-2027-07@child-benefit-timeline.aiorsi`,
        summary: `[예상] 7월 차액 정산 ${formatShortWon(settle.difference)}`,
        description: [
          `2027년 1~6월 출생아 7월 정산 예상치(기준일 ${BASIS_DATE}).`,
          '급여별 정산(초과 지급액은 하반기 같은 급여에서 차감):',
          `· 아이맞이지원금: 상반기 몫 ${formatWon(settle.breakdown.ict.newPre)} vs 기존 첫만남이용권+부모급여 ${formatWon(settle.breakdown.ict.oldPre)} → 7월 차액 ${formatWon(settle.breakdown.ict.difference)}, 하반기 차감 ${formatWon(settle.breakdown.ict.h2Deducted)}`,
          `· 아동기본수당: 상반기 몫 ${formatWon(settle.breakdown.allowance.newPre)} vs 기존 아동수당 ${formatWon(settle.breakdown.allowance.oldPre)} → 7월 차액 ${formatWon(settle.breakdown.allowance.difference)}`,
          `· 가정양육 가산(포함 가정): 상반기 몫 ${formatWon(settle.breakdown.homeCare.newPre)} → 7월 차액 ${formatWon(settle.breakdown.homeCare.difference)}`,
          `· 7월 정산액(추정): ${formatWon(settle.difference)}`,
          '· 기존 아동수당은 월 10만 원 가정, 1~6월 가정양육 가산은 정산 포함 가정입니다. 어린이집 이용 시 부모급여는 차액만 지급됩니다.',
          DAY_PLACEHOLDER_NOTE,
        ].join('\n'),
      });
    }

    events.sort((a, b) => `${a.start[0]}-${pad2(a.start[1])}-${pad2(a.start[2])}`.localeCompare(
      `${b.start[0]}-${pad2(b.start[1])}-${pad2(b.start[2])}`,
    ));

    for (const event of events) {
      const [year, month, day] = event.start;
      const next = addDays(year, month, day, 1);
      lines.push('BEGIN:VEVENT');
      lines.push(`UID:${event.uid}`);
      lines.push(`DTSTAMP:${dtstamp}`);
      lines.push(`DTSTART;VALUE=DATE:${icsDate(year, month, day)}`);
      lines.push(`DTEND;VALUE=DATE:${icsDate(next.year, next.month, next.day)}`);
      lines.push(`SUMMARY:${escapeIcsText(event.summary)}`);
      lines.push(`DESCRIPTION:${escapeIcsText(event.description)}`);
      lines.push('TRANSP:TRANSPARENT');
      if (alarm) {
        lines.push('BEGIN:VALARM');
        lines.push('ACTION:DISPLAY');
        lines.push(`DESCRIPTION:${escapeIcsText(event.summary)}`);
        lines.push('TRIGGER:-PT15H');
        lines.push('END:VALARM');
      }
      lines.push('END:VEVENT');
    }
  }

  lines.push('END:VCALENDAR');
  return `${lines.map((line) => foldIcsLine(line)).join('\r\n')}\r\n`;
}

export { POLICY };
