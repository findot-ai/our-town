/* 구글 캘린더의 iCal 글에서 앞으로의 일정과 D-day를 뽑는다. 시각은 모두 한국 시간 */
import ICAL from 'ical.js';
const DAY = 864e5, iso = (ms) => new Date(ms).toISOString();
export const add = (d, n) => iso(Date.parse(d + 'T00:00:00Z') + n * DAY).slice(0, 10);
// 제목에 이런 말이 있는 종일 일정이나 ★로 시작하는 일정은 D-day로 센다
const BIG = /생일|기념일|여행|방학|휴가|시험|대회|디데이/, MARK = /^\s*[★☆⭐]\uFE0F?\s*|\s*D-?day\s*/i;
// 거의 모든 일정이 한국 시간이라 시간대 계산을 건너뛴다. 무료 Worker는 계산 시간이 짧다
const wall = (t) => { const z = t.zone.tzid, a = Date.UTC(t.year, t.month - 1, t.day, t.hour, t.minute, t.second); return t.isDate || z === 'floating' || z === 'Asia/Seoul' ? a : z === 'UTC' ? a + 9 * 36e5 : t.toUnixTime() * 1000 + 9 * 36e5; };
// 반복하지 않는 지난 일정은 풀어 보기 전에 버린다. 여러 날 일정이 있어 끝나는 날로 본다
const trim = (s, day) => { const old = add(day, -2).replace(/-/g, ''); return s.replace(/BEGIN:VEVENT[\s\S]*?END:VEVENT\r?\n?/g, (v) => { if (/\n(RRULE|RDATE|RECURRENCE-ID)/.test(v)) return v; const m = /\nDTEND[^:\r\n]*:(\d{8})/.exec(v) || /\nDTSTART[^:\r\n]*:(\d{8})/.exec(v); return m && m[1] < old && !/\nDURATION/.test(v) ? '' : v.replace(/\n(DESCRIPTION|ATTENDEE|X-)[^\n]*(\n[ \t][^\n]*)*/g, ''); }); };
// 매일·매주 반복은 지난 것을 세지 않고 오늘 근처로 건너뛴다. 횟수가 정해진 반복은 처음부터 센다
function near(rule, s, day) {
  const step = { DAILY: 1, WEEKLY: 7 }[rule.freq] * (rule.interval || 1), t = s.clone();
  if (step && !rule.count) { const n = Math.floor((Date.parse(day) - wall(s)) / DAY / step) - Math.ceil(40 / step); if (n > 0) t.adjust(n * step, 0, 0, 0); }
  return t;
}
export function read(text, day, days = 14) {
  const all = new ICAL.Component(ICAL.parse(trim(text, day))).getAllSubcomponents('vevent'), out = [], end = add(day, days - 1), last = add(day, 366);
  const uid = (v) => v.getFirstPropertyValue('uid'), off = (v) => String(v.getFirstPropertyValue('status')).toUpperCase() === 'CANCELLED', moved = {};
  // 반복 가운데 하루만 옮기거나 취소한 것: 원래 자리는 비우고, 옮긴 자리에 따로 넣는다
  for (const v of all) { const r = v.getFirstPropertyValue('recurrence-id'); if (r) (moved[uid(v)] = moved[uid(v)] || new Set()).add(wall(r)); }
  for (const v of all) {
    try {
      if (off(v)) continue;
      const e = new ICAL.Event(v), s = e.startDate, raw = String(e.summary || '제목 없음').trim(), big = MARK.test(raw) || (s.isDate && BIG.test(raw)), a0 = wall(s), len = Math.max(0, wall(e.endDate || s) - a0);
      const base = { title: raw.replace(MARK, ' ').trim().slice(0, 40) || '일정', where: String(e.location || '').split(/[,\n]/)[0].trim().slice(0, 30), big };
      const stop = big ? last : end, put = (a) => { const from = iso(a).slice(0, 10), to = iso(Math.max(a, a + len - 1)).slice(0, 10); if (to >= day && from <= stop) out.push({ ...base, from, to, at: s.isDate ? '' : iso(a).slice(11, 16) }); return from <= stop; };
      const rules = v.hasProperty('recurrence-id') ? [] : v.getAllProperties('rrule');
      if (!rules.length) { put(a0); continue; }
      const skip = new Set(moved[uid(v)]);
      for (const x of v.getAllProperties('exdate')) for (const y of x.getValues()) skip.add(wall(y));
      for (const x of rules) {
        const rule = x.getFirstValue(), it = rule.iterator(near(rule, s, day));
        for (let t, n = 0; n < 5000 && (t = it.next()); n++) { const a = wall(t); if (!skip.has(a) && !put(a)) break; if (a > Date.parse(stop) + DAY) break; }
      }
      for (const x of v.getAllProperties('rdate')) for (const y of x.getValues()) if (y.isDate !== undefined && !skip.has(wall(y))) put(wall(y));
    } catch { /* 읽을 수 없는 일정 하나 때문에 나머지를 버리지 않는다 */ }
  }
  out.sort((a, b) => (a.from + a.at < b.from + b.at ? -1 : 1));
  const seen = new Set();
  return {
    list: out.filter((e) => e.from <= end).slice(0, 200).map(({ big, ...e }) => e),
    dday: out.filter((e) => e.big && e.from >= day && !seen.has(e.title) && seen.add(e.title)).slice(0, 5).map((e) => ({ title: e.title, day: e.from }))
  };
}
