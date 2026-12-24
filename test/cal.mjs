/* 구글 캘린더 읽기와 날씨 판단 */
import assert from 'node:assert/strict';
import { read } from '../worker/calendar.js';
import { ev, ics } from './ics.mjs';
import worker from '../worker/index.js';
import { kind, read as readSky, wet } from '../src/weather.js';
let n = 0; const ok = (t) => { n++; console.log('통과:', t); };
const D = ';VALUE=DATE:', K = ';TZID=Asia/Seoul:', go = (l) => read(ics(l), '2026-12-23'), t = (r) => r.list.map((x) => `${x.from} ${x.at} ${x.title}`);
let r = go([ev('저녁\\, 외식', ':20261223T100000Z', ':20261223T120000Z', 'LOCATION:집 앞 식당\\, 2층'), ev('새벽 비행기', ':20261223T170000Z', ':20261223T190000Z'), ev('뉴욕 통화', ';TZID=America/New_York:20261224T200000', ';TZID=America/New_York:20261224T210000'), ev('지난 일', ':20261222T100000Z', ':20261222T110000Z')]);
assert.deepEqual(t(r), ['2026-12-23 19:00 저녁, 외식', '2026-12-24 02:00 새벽 비행기', '2026-12-25 10:00 뉴욕 통화']); assert.equal(r.list[0].where, '집 앞 식당'); ok('시각은 한국 시간, 지난 일정은 뺌');
r = go([ev('제주 여행', D + '20261222', D + '20261225'), ev('엄마 생일', D + '20260110', D + '20260111', 'RRULE:FREQ=YEARLY'), ev('★ 발표회', K + '20270301T140000', K + '20270301T150000'), ev('분리수거', D + '20261224', D + '20261225')]);
assert.deepEqual([r.list[0].from, r.list[0].to], ['2026-12-22', '2026-12-24']); assert.deepEqual(r.dday, [{ title: '엄마 생일', day: '2027-01-10' }, { title: '발표회', day: '2027-03-01' }]); ok('여러 날 일정과 D-day');
r = go([ev('피아노', K + '20260302T160000', K + '20260302T170000', 'UID=p|RRULE:FREQ=WEEKLY;BYDAY=MO,WE|EXDATE;TZID=Asia/Seoul:20261228T160000'), ev('피아노 보강', K + '20261231T100000', K + '20261231T110000', 'UID=p|RECURRENCE-ID;TZID=Asia/Seoul:20261230T160000'), ev('피아노', K + '20270104T160000', K + '20270104T170000', 'UID=p|RECURRENCE-ID;TZID=Asia/Seoul:20270104T160000|STATUS:CANCELLED'), ev('끝난 반복', K + '20260101T090000', K + '20260101T100000', 'RRULE:FREQ=DAILY;UNTIL=20261201T000000Z'), ev('셋째 금', K + '20260116T190000', K + '20260116T200000', 'RRULE:FREQ=MONTHLY;BYDAY=1FR')]);
assert.deepEqual(t(r), ['2026-12-23 16:00 피아노', '2026-12-31 10:00 피아노 보강', '2027-01-01 19:00 셋째 금']); ok('반복, 하루 빼기, 옮긴 날, 취소한 날');
// 건너뛰어 센 결과가 처음부터 센 것과 같은지: 격주, 사흘마다, 요일 여러 개
{ const day = '2026-12-23', w = (r, s, ex = '') => go([ev('x', K + s + 'T090000', K + s + 'T100000', `RRULE:${r}${ex}`)]).list.map((x) => x.from), d = (x) => new Date(x + 'T00:00:00Z'), all = Array.from({ length: 14 }, (_, i) => new Date(d(day).getTime() + i * 864e5).toISOString().slice(0, 10)), mon = (x) => { const y = d(x); return Math.floor((y.getTime() / 864e5 + 3) / 7); };
  for (const s of ['20230104', '20241106', '20260107']) { const S = `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6)}`;
    assert.deepEqual(w('FREQ=DAILY;INTERVAL=3', s), all.filter((x) => (d(x) - d(S)) / 864e5 % 3 === 0));
    assert.deepEqual(w('FREQ=WEEKLY;INTERVAL=2;BYDAY=TU,FR', s), all.filter((x) => (mon(x) - mon(S)) % 2 === 0 && [2, 5].includes(d(x).getUTCDay())));
    assert.deepEqual(w('FREQ=WEEKLY;INTERVAL=2;WKST=SU;BYDAY=SU,WE', s), all.filter((x) => { const k = (y) => Math.floor((d(y).getTime() / 864e5 + 4) / 7); return (k(x) - k(S)) % 2 === 0 && [0, 3].includes(d(x).getUTCDay()); })); }
  assert.deepEqual(w('FREQ=DAILY;COUNT=10', '20261220'), all.slice(0, 7)); assert.deepEqual(w('FREQ=DAILY;UNTIL=20261225T000000Z', '20260101'), all.slice(0, 3)); }
ok('오래된 반복도 맞는 날에만');
assert.deepEqual(read(ics([]), '2026-12-23'), { list: [], dday: [] }); r = go([ev('자정까지', K + '20261223T220000', K + '20261224T000000'), ev('취소', K + '20261224T100000', '', 'STATUS:CANCELLED'), ev('', K + '20261224T110000', '')]); assert.deepEqual([r.list[0].to, r.list.length, r.list[1].title], ['2026-12-23', 2, '제목 없음']); ok('자정에 끝나는 일정, 빈 캘린더');
{ const many = Array.from({ length: 300 }, (_, i) => ev('일' + i, K + '20230101T090000', K + '20230101T100000', i % 10 ? '' : 'RRULE:FREQ=DAILY')), a = ics(many), t0 = performance.now(); read(a, '2026-12-23'); console.log(`일정 300개(매일 반복 30개) 읽는 시간 ${Math.round(performance.now() - t0)}ms`); const s = ics(Array.from({ length: 60 }, (_, i) => ev('일' + i, K + '20261001T090000', K + '20261001T100000', i % 6 ? '' : 'RRULE:FREQ=WEEKLY'))), l = []; for (let i = 0; i < 15; i++) { const x = performance.now(); read(s, '2026-12-23'); l.push(performance.now() - x); } l.sort((x, y) => x - y); assert.ok(l[0] < 8, '느림'); console.log(`보통 크기(60개) ${l[0].toFixed(1)}ms`); }
// Worker: 확인이 끝나기 전에는 구글을 부르지 않는다
{ const f = globalThis.fetch, env = { SUPABASE_URL: 'https://db.example', SUPABASE_KEY: 'sb_publishable_x' }; let ans, hit = 0, goo = new Response('x');
  globalThis.fetch = async (x) => { if (String(x).startsWith('https://db.example/')) return Response.json(ans); hit++; return goo; };
  const post = async () => (await worker.fetch(new Request('https://a/cal', { method: 'POST', body: '{"token":"t"}' }), env)).json();
  ans = { err: 'device' }; assert.deepEqual(await post(), { err: 'device' }); ans = { url: null }; assert.deepEqual(await post(), { err: 'none' }); ans = { url: 'https://evil.example/basic.ics', day: '2026-12-23' }; assert.deepEqual(await post(), { err: 'cal' }); assert.equal(hit, 0);
  ans = { url: 'https://calendar.google.com/calendar/ical/a/private-1/basic.ics', day: '2026-12-23' }; assert.deepEqual(await post(), { err: 'cal' }); goo = new Response(ics([ev('밥', ':20261223T100000Z', '')])); assert.equal((await post()).list[0].title, '밥'); goo = new Response('', { status: 302 }); assert.deepEqual(await post(), { err: 'cal' });
  assert.equal((await worker.fetch(new Request('https://a/cal'), env)).status, 404); globalThis.fetch = f; ok('등록된 기기만, 구글 캘린더만 읽음'); }
// 날씨
const sky = (o = {}) => { const time = Array.from({ length: 24 }, (_, h) => `2026-12-23T${String(h).padStart(2, '0')}:00`), a = (v) => time.map((_, h) => (o[h] ? o[h][v] : 0)); return readSky({ current: { temperature_2m: 3.6, weather_code: 3 }, daily: { time: ['2026-12-23'], weather_code: [3], temperature_2m_max: [5.5], temperature_2m_min: [-2.4] }, hourly: { time, temperature_2m: a('t'), precipitation_probability: a('p'), precipitation: a('mm'), weather_code: a('c') } }); };
const w = (o, h = 7) => wet(sky(o), '2026-12-23', h), R = { t: 5, p: 70, mm: 1, c: 61 };
assert.equal(w({}), null); assert.equal(w({ 14: { ...R, p: 40, mm: .1 } }), null); assert.deepEqual(w({ 14: R }), { h: 14, snow: false, p: 70 }); assert.equal(w({ 14: { ...R, p: 20, mm: .5 } }).h, 14); assert.equal(w({ 5: R }), null); assert.equal(w({ 21: R }), null); assert.equal(w({ 9: { t: -1, p: 80, mm: 1, c: 73 } }).snow, true); assert.equal(kind(95), 'storm'); assert.equal(kind(80), 'rain'); assert.equal(sky().days[0].lo, -2); ok('우산은 나가 있는 시간의 비와 눈만');
console.log(`캘린더와 날씨 시험 ${n}개 통과`);
