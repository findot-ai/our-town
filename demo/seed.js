/* 체험판의 가짜 가족. 날짜는 여는 날에 맞춘다. 실제 사람이 아니다 */
export const MOM = '00000000-0000-4000-8000-0000000000a1', DAD = '00000000-0000-4000-8000-0000000000a2';
export const PEOPLE = [[MOM, 'google', 'mom@example.com', true], [DAD, 'google', 'dad@example.com', true]];
const ALL = [0, 1, 2, 3, 4, 5, 6], T = (title, icon, stars, chk) => ({ title, icon, stars, chk, days: ALL }), S = (l) => l.map(([t, i]) => ({ t, i }));
const pad = (n) => ('0' + n).slice(-2);
export async function seed(db, rpc, code, lessons) {
  const must = (r) => { if (r.err) throw new Error(r.err); return r; }, act = async (d, p) => must(await rpc(MOM, 'home_act', { p_do: d, p }));
  const s = await act('start', { code, name: '엄마', off: [], adult: { name: '아빠', email: 'dad@example.com' }, kids: [
    { name: '하린', lv: 10, tasks: [T('학교 숙제', 'pen', 2, true), T('책 읽기', 'book', 1, false), T('가방 챙기기', 'bag', 1, false)] },
    { name: '도담', lv: 5, tasks: [T('장난감 정리', 'toy', 1, false), T('이 닦기', 'bath', 1, false), T('옷 바구니에 넣기', 'wear', 1, false)] }] });
  const [a, b] = s.kids.map((k) => k.id), task = (k, t) => s.all.find((x) => x.kid === k && x.title === t).id;
  const { token } = await rpc(null, 'pad_pair', { p_code: (await act('code', {})).code }), p = async (d, x) => must(await rpc(null, 'pad_act', { p_token: token, p_do: d, p: x }));
  await p('tribe', { kid: a, tribe: 'dino' }); await p('tribe', { kid: b, tribe: 'sea' });
  // 지난 3주 동안 모은 스티커와 지은 집
  await db.query(`insert into town.star (kid, n, at) select k, n, now() - make_interval(days => d) from generate_series(1, 21) d, (values ($1::uuid, 5), ($2::uuid, 3)) v (k, n)`, [a, b]);
  await db.query('delete from town.build');
  const B = [[a, 'dino', [[4, 3, 3, 1], [2, 5, 2, 2], [6, 2, 1, 2], [1, 2, 0, 2], [6, 5, 0, 1], [3, 1, 1, 1], [4, 6, 0, 1], [1, 5, 5, 1], [3, 7, 8, 2], [7, 3, 6, 1]]], [b, 'sea', [[4, 3, 2, 2], [2, 6, 1, 1], [6, 2, 0, 2], [2, 2, 0, 1], [6, 5, 0, 1], [3, 5, 7, 1], [5, 1, 10, 1]]]];
  for (const [k, t, l] of B) for (const [x, y, i, lv] of l) await db.query('insert into town.build (kid, tribe, x, y, i, l, paid) values ($1, $2, $3, $4, $5, $6, $7)', [k, t, x, y, i, lv, [3, 8, 15, 25, 40, 12, 12, 12, 6, 6, 6][i]]);
  // 소원: 모으는 중인 것과 부모의 답을 기다리는 것
  for (const [k, t, n, g] of [[a, '놀이공원 가기', 60, 48], [b, '딸기 케이크 만들기', 30, 21], [null, '바다로 캠핑 가기', 200, 126]]) await db.query("insert into town.wish (family, kid, title, need, base, st) select f.id, $1::uuid, $2, $3::int, coalesce(town.total(f.id, $1::uuid), 0) - $4::int, 'on' from town.family f", [k, t, n, g]);
  await p('ask', { kid: a, title: '친구랑 파자마 파티' });
  const m = new Date(Date.now() + 9 * 36e5), now = m.getUTCHours() * 60 + m.getUTCMinutes(), at = (x) => pad(Math.floor(x / 60)) + ':' + pad(x % 60);
  // 순서는 언제 열어도 해 볼 수 있게 조금 전에 시작한 것으로 둔다. 저절로 열리지는 않는다
  await act('flow', { slot: 'am', at: now > 340 && now < 720 ? at(now - 40) : '07:20', every: true, stars: 1, steps: { [a]: S([['화장실 가기', 'wc'], ['세수하기', 'wash'], ['밥 먹기', 'meal'], ['옷 입기', 'wear'], ['가방 챙기기', 'bag']]), [b]: S([['화장실 가기', 'wc'], ['세수하기', 'wash'], ['밥 먹기', 'meal'], ['옷 입기', 'wear']]) } });
  await act('flow', { slot: 'pm', at: now >= 720 ? at(now - 40) : '20:00', every: true, stars: 1, steps: { [a]: S([['샤워하기', 'tub'], ['숙제 확인', 'pen'], ['이 닦기', 'bath'], ['내일 가방 싸기', 'bag']]), [b]: S([['장난감 정리', 'toy'], ['샤워하기', 'tub'], ['이 닦기', 'bath'], ['책 읽기', 'book']]) } });
  await act('meet', { title: '함께 책 읽기', icon: 'book', who: s.people.map((x) => x.id), days: ALL, start: now < 1200 ? '20:30' : '08:00', mins: 20, stars: 2, ask: '읽은 책', once: '' });
  await act('cal', { url: 'https://calendar.google.com/calendar/ical/demo/public/basic.ics' }); await act('place', { lat: 37.57, lon: 126.98 });
  await act('lessons', { list: lessons }); const d = (await act('season', { on: true })).drafts; if (d && d.length) await act('lesson', { ids: d.map((x) => x.id), ok: true });
  await p('done', { task: task(a, '학교 숙제') }); await p('done', { task: task(b, '이 닦기') });
  return token;
}
const iso = (n) => new Date(Date.now() + 9 * 36e5 + n * 864e5).toISOString().slice(0, 10);
export const cal = () => {
  const E = [[0, '16:00', '하린 피아노', '음악 학원'], [0, '18:30', '할머니와 저녁', ''], [1, '10:00', '도담 치과', '튼튼 치과'], [2, '', '도서관 책 반납', ''], [3, '14:00', '수영 수업', '구민 체육관'], [5, '11:00', '가족 사진 찍기', ''], [12, '', '하린 생일', '']];
  return { list: E.map(([n, at, title, where]) => ({ title, where, from: iso(n), to: iso(n), at })), dday: [{ title: '하린 생일', day: iso(12) }] };
};
// 오늘은 맑고 내일은 비. 기온은 여는 달에 맞춘다
export const sky = () => {
  const day = [0, 1, 2, 3, 4, 5, 6].map(iso), code = [1, 61, 3, 0, 2, 1, 3], cold = [21, 18, 12, 5, 0, -3, -5, -5, -1, 5, 12, 18][Number(iso(0).slice(5, 7)) - 1], hi = [24, 23, 21, 24, 25, 24, 22].map((x) => x - cold), time = [], t = [], p = [], mm = [], w = [];
  day.forEach((d, i) => { for (let h = 0; h < 24; h++) { time.push(`${d}T${pad(h)}:00`); t.push(hi[i] - 8 + 8 * Math.max(0, Math.sin((h - 6) / 14 * Math.PI))); p.push(i === 1 ? 80 : 5); mm.push(i === 1 ? 1 : 0); w.push(code[i]); } });
  return { current: { temperature_2m: 22 - cold, weather_code: 1 }, hourly: { time, temperature_2m: t, precipitation_probability: p, precipitation: mm, weather_code: w }, daily: { time: day, weather_code: code, temperature_2m_max: hi, temperature_2m_min: hi.map((x) => x - 8) } };
};
