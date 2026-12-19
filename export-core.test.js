import test from 'node:test';
import assert from 'node:assert/strict';
import { computeTimeline, BASIS_DATE } from './policy-2027.js';
import {
  APP_URL,
  buildIcs,
  buildKakaoSummary,
  buildShareQuery,
  buildShareUrl,
  escapeIcsText,
  foldIcsLine,
  parseShareQuery,
} from './export-core.js';

const newInput = { birthDate: '2027-08-15', rank: 'first', region: 'basic', homeCareMonths: 12, name: '하늘' };
const retroInput = { birthDate: '2027-03-15', rank: 'first', region: 'basic', homeCareMonths: 12, name: '하늘' };

function unfold(ics) {
  return ics.replace(/\r\n[ \t]/g, '');
}

function parseVevents(ics) {
  const lines = unfold(ics).split('\r\n');
  const events = [];
  let current = null;
  let inAlarm = false;
  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') {
      current = { alarms: 0, props: {} };
      inAlarm = false;
    } else if (line === 'END:VEVENT') {
      events.push(current);
      current = null;
      inAlarm = false;
    } else if (current && line === 'BEGIN:VALARM') {
      current.alarms += 1;
      inAlarm = true;
    } else if (current && line === 'END:VALARM') {
      inAlarm = false;
    } else if (current && !inAlarm) {
      const idx = line.indexOf(':');
      if (idx > 0) current.props[line.slice(0, idx)] = line.slice(idx + 1);
    }
  }
  return events;
}

test('share query round trip and validation', () => {
  const query = buildShareQuery(newInput);
  assert.equal(query, '?b=2027-08-15&r=1&g=basic&h=12');
  assert.deepEqual(parseShareQuery(query), {
    birthDate: '2027-08-15',
    rank: 'first',
    region: 'basic',
    homeCareMonths: 12,
  });

  const preferred = { birthDate: '2027-03-05', rank: 'third', region: 'preferred', homeCareMonths: 24 };
  assert.deepEqual(parseShareQuery(buildShareQuery(preferred)), {
    birthDate: '2027-03-05',
    rank: 'third',
    region: 'preferred',
    homeCareMonths: 24,
  });

  assert.equal(parseShareQuery(''), null);
  assert.equal(parseShareQuery('?b=2027-02-30&r=1&g=basic&h=12'), null);
  assert.equal(parseShareQuery('?b=not-a-date'), null);

  const clamped = parseShareQuery('?b=2027-08-15&r=9&g=weird&h=99');
  assert.deepEqual(clamped, { birthDate: '2027-08-15', rank: 'first', region: 'basic', homeCareMonths: 24 });

  assert.equal(buildShareUrl(newInput), `${APP_URL}${query}`);
  assert.equal(buildShareQuery(newInput).includes('name'), false);
  assert.equal(buildShareQuery({ ...newInput, name: '하늘' }).includes('%ED'), false);
});

test('KakaoTalk summary text includes estimate notice and key amounts', () => {
  const result = computeTimeline(newInput);
  const text = buildKakaoSummary(result, newInput);
  assert.ok(text.includes('예상치'));
  assert.ok(text.includes(`기준일 ${BASIS_DATE}`));
  assert.ok(text.includes('13세 전까지 총 지원액'));
  assert.ok(text.includes('1,000만 원'));
  assert.ok(text.includes('아동기본수당: 월 20만 원'));
  assert.ok(text.includes('0~1세 가정양육 가산'));
  assert.ok(text.includes(buildShareUrl(newInput)));
  assert.ok(text.includes('최종 지급액·지급일은 보건복지부·지자체 공고를 확인하세요.'));
  assert.ok(text.includes('하늘'));

  const retroText = buildKakaoSummary(computeTimeline(retroInput), retroInput);
  assert.ok(retroText.includes('7월 차액 정산'));
  assert.ok(retroText.includes('7월에 한꺼번에'));

  const oldResult = computeTimeline({ birthDate: '2026-12-31', rank: 'first', region: 'basic', homeCareMonths: 0 });
  const oldText = buildKakaoSummary(oldResult, { ...newInput, birthDate: '2026-12-31' });
  assert.ok(oldText.includes('개편 대상이 아니에요'));
  assert.ok(oldText.includes('기존 제도'));
});

test('ICS escaping and folding follow RFC 5545 limits', () => {
  assert.equal(escapeIcsText('a,b;c\\d\ne'), 'a\\,b\\;c\\\\d\\ne');
  const longLine = `DESCRIPTION:${'가나다라마바사아자차'.repeat(20)}`;
  const folded = foldIcsLine(longLine);
  const physical = folded.split('\r\n');
  assert.ok(physical.length > 1);
  for (const line of physical) {
    assert.ok(new TextEncoder().encode(line).length <= 75, `line exceeds 75 octets: ${line}`);
  }
  assert.equal(unfold(folded), longLine);
  for (const line of physical.slice(1)) assert.ok(line.startsWith(' '));
});

test('ICS is a valid calendar with monthly estimate events and alarms', () => {
  const result = computeTimeline(newInput);
  const ics = buildIcs(result, newInput, { alarm: true });

  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'));
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
  assert.equal(/(^|[^\r])\n/.test(ics), false, 'must use CRLF line endings');

  const physicalLines = ics.split('\r\n').filter(Boolean);
  for (const line of physicalLines) {
    assert.ok(new TextEncoder().encode(line).length <= 75, `line exceeds 75 octets: ${line}`);
  }

  const unfolded = unfold(ics);
  assert.ok(unfolded.includes('VERSION:2.0'));
  assert.ok(unfolded.includes('PRODID:-//AIorSI//child-benefit-timeline//KO'));
  assert.ok(unfolded.includes('CALSCALE:GREGORIAN'));

  const events = parseVevents(ics);
  assert.equal(events.length, 156);
  const uids = new Set(events.map((ev) => ev.props.UID));
  assert.equal(uids.size, events.length);
  for (const ev of events) {
    assert.match(ev.props['DTSTART;VALUE=DATE'], /^\d{8}$/);
    assert.match(ev.props['DTEND;VALUE=DATE'], /^\d{8}$/);
    assert.ok(ev.props['DTSTART;VALUE=DATE'] < ev.props['DTEND;VALUE=DATE']);
    assert.ok(ev.props.SUMMARY.startsWith('[예상]'));
    assert.ok(ev.props.DESCRIPTION.includes('월 단위 예상'));
    assert.equal(ev.alarms, 1);
  }
  assert.equal(events[0].props['DTSTART;VALUE=DATE'], '20270801');
  assert.equal(events[0].props['DTEND;VALUE=DATE'], '20270802');
  assert.ok(events[0].props.SUMMARY.includes('2027년 8월'));
  assert.ok(events[0].props.DESCRIPTION.includes('아이맞이지원금 1회차'));
  assert.ok(unfolded.includes('TRIGGER:-PT15H'));

  const noAlarm = buildIcs(result, newInput, { alarm: false });
  assert.equal(noAlarm.includes('BEGIN:VALARM'), false);
  assert.equal(parseVevents(noAlarm).length, 156);
});

test('ICS for retroactive birth includes pre-July old benefits and settlement event', () => {
  const result = computeTimeline(retroInput);
  const ics = buildIcs(result, retroInput, { alarm: false });
  const events = parseVevents(ics);

  const settlement = events.filter((ev) => ev.props.UID.includes('settlement'));
  assert.equal(settlement.length, 1);
  assert.equal(settlement[0].props['DTSTART;VALUE=DATE'], '20270701');
  assert.ok(settlement[0].props.SUMMARY.includes('7월 차액 정산'));
  assert.ok(settlement[0].props.SUMMARY.includes('[예상]'));

  const march = events.find((ev) => ev.props.UID.includes('-2027-03@'));
  assert.ok(march.props.DESCRIPTION.includes('기존 급여'));
  assert.equal(march.props.DESCRIPTION.includes('settlement'), false);
  assert.ok(march.props.DESCRIPTION.includes('실제 입금일이 아닙니다'));

  const july = events.find((ev) => ev.props.UID.includes('-2027-07@'));
  assert.ok(july.props.DESCRIPTION.includes('아동기본수당'));
  assert.equal(july.props.SUMMARY.includes('정산'), false);

  // UID includes an input fingerprint: cbt-<8 hex>-<key>@domain, never the raw name.
  for (const ev of events) {
    assert.match(ev.props.UID, /^cbt-[0-9a-f]{8}-(?:settlement-)?\d{4}-\d{2}@child-benefit-timeline\.aiorsi$/);
  }
  // Different child / inputs produce different UIDs for the same month.
  const otherInput = { ...retroInput, birthDate: '2027-03-16' };
  const otherEvents = parseVevents(buildIcs(computeTimeline(otherInput), otherInput, { alarm: false }));
  const otherMarch = otherEvents.find((ev) => ev.props.UID.includes('-2027-03@'));
  assert.notEqual(otherMarch.props.UID, march.props.UID);
  const otherSettlement = otherEvents.find((ev) => ev.props.UID.includes('settlement'));
  assert.notEqual(otherSettlement.props.UID, settlement[0].props.UID);
});

test('ICS for January retroactive birth includes the benefit-by-benefit settlement event', () => {
  const input = { birthDate: '2027-01-10', rank: 'first', region: 'basic', homeCareMonths: 12 };
  const result = computeTimeline(input);
  assert.equal(result.julySettlement.difference, 2_400_000);
  const events = parseVevents(buildIcs(result, input, { alarm: false }));
  const settlement = events.filter((ev) => ev.props.UID.includes('settlement'));
  assert.equal(settlement.length, 1);
  assert.match(settlement[0].props.UID, /^cbt-[0-9a-f]{8}-settlement-2027-07@/);
  assert.ok(settlement[0].props.DESCRIPTION.includes('아이맞이지원금'));
  assert.ok(settlement[0].props.DESCRIPTION.includes('아동기본수당'));
});

test('ICS for not-eligible birth is an empty but valid calendar', () => {
  const input = { birthDate: '2026-12-31', rank: 'first', region: 'basic', homeCareMonths: 0 };
  const result = computeTimeline(input);
  const ics = buildIcs(result, input, { alarm: false });
  assert.ok(ics.startsWith('BEGIN:VCALENDAR'));
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
  assert.equal(parseVevents(ics).length, 0);
});
