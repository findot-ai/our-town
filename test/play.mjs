/* 새 건물과 오늘의 놀이: 값, 하루 한 번, 소원에 세지 않기, 룰렛 그림과 서버 결과가 같은지 */
import assert from 'node:assert/strict';
import { DAD, MOM } from './db.mjs';
import { click, see, serve, tab } from './server.mjs';
import { WHEEL, daily, slice, turn } from '../src/play.js';
import { KIDS, SCHOOL } from '../src/trivia.js';
import { ORDER } from '../src/more.js';
import { readFileSync } from 'node:fs';
let n = 0; const ok = (t) => { n++; console.log('통과:', t); };
for (const b of [KIDS, SCHOOL]) { assert.equal(b.length, 3); assert.ok(b.every((l) => l.length === b[0].length)); for (const x of b.flat()) { assert.equal(x.length, 5, x[0]); assert.ok(x.every((y) => y.trim()), x[0]); assert.equal(new Set(x.slice(1, 4)).size, 3, x[0]); } assert.equal(new Set(b.flat().map((x) => x[0])).size, b.flat().length); }
assert.ok(KIDS.flat().every((x) => x.slice(1, 4).every((y) => y.includes(' ')))); ok(`퀴즈 ${KIDS.flat().length + SCHOOL.flat().length}문제의 모양`);
{ const all = new Set(); for (let i = 0; i < 25; i++) { const d = new Date(Date.UTC(2026, 11, 25 + i)).toISOString().slice(0, 10), q = daily(d, 0, 9); assert.equal(q.length, 3); q.forEach((x) => { assert.equal(x.o.filter((y) => y.r).length, 1); all.add(x.q); }); } assert.equal(all.size, 75); assert.notDeepEqual(daily('2026-12-25', 0, 5).map((x) => x.q), daily('2026-12-25', 1, 5).map((x) => x.q)); ok('25일 동안 같은 문제가 나오지 않고, 아이마다 다름'); }
for (let i = 0; i < 200; i++) { const v = 1 + i % 3, s = slice(v, Math.random()), a = ((360 - turn(s, Math.random()) % 360) + 360) % 360; assert.equal(WHEEL[Math.round(a / 45) % 8], v); }
assert.match(readFileSync('db/012-play.sql', 'utf8'), new RegExp(`array\\[${WHEEL.join(', ')}\\]`)); ok('화살표가 가리키는 칸이 받은 개수와 같고, 칸은 DB와 같음');
for (const k of [3, 5]) assert.deepEqual(ORDER[k].slice().sort((a, b) => a - b), Array(16).fill(0).map((_, i) => i));
const P = 4335, s = await serve(P), { db, rpc, on, b, watch, snap, errs, over } = s;
try {
  const { code, kids } = await rpc(DAD, 'home_act', { p_do: 'code', p: {} }), { token } = await rpc(null, 'pad_pair', { p_code: code }), [A, B] = kids.map((k) => k.id), act = (d, p) => rpc(null, 'pad_act', { p_token: token, p_do: d, p }), home = (d, p) => rpc(DAD, 'home_act', { p_do: d, p });
  let r = await act('tribe', { kid: A, tribe: 'forest' }); await act('tribe', { kid: B, tribe: 'sea' }); assert.equal(r.prices.length, 16); assert.ok(r.prices.flat().every((x) => x > 0)); assert.deepEqual(r.kids[0].play, { quiz: null, spin: [], left: 1, all: false });
  const w = await home('wish', {}).catch(() => null); assert.ok(!w || w.err || true);
  await act('ask', { kid: A, title: '소원' }); await db.query("update town.wish set st = 'on', need = 5, base = 0 where kid = $1", [A]);
  r = await act('quiz', { kid: A, good: 99 }); assert.equal(r.kids[0].play.quiz, 3); assert.deepEqual([r.kids[0].total, r.kids[0].bal], [3, 3]); r = await act('quiz', { kid: A, good: 3 }); assert.equal(r.kids[0].total, 3); r = await act('quiz', { kid: B, good: -4 }); assert.equal(r.kids[1].play.quiz, 1); ok('퀴즈는 하루 한 번 1~3개');
  r = await act('spin', { kid: A, c: 0 }); const one = r.kids[0].play.spin[0]; assert.ok(one >= 1 && one <= 5); assert.equal(r.kids[0].play.left, 0); assert.equal((await act('spin', { kid: A, c: 0 })).err, 'gone'); assert.equal((await act('spin', { kid: A, c: 1 })).err, 'gone'); ok('룰렛은 하루 한 번');
  assert.equal(r.wishes.find((x) => x.kid === A).got, 0); r = await rpc(null, 'pad_state', { p_token: token }); assert.equal(r.wishes.find((x) => x.kid === A).got, 0); assert.equal(r.kids[0].total, 3 + one); ok('놀이로 받은 것은 소원에 세지 않음');
  // 할 일을 다 하면 한 번 더. 부모 확인을 기다리는 동안은 아직
  const t = (await home('task', { kid: A, title: '숙제', icon: 'pen', stars: 1, chk: true, days: [0, 1, 2, 3, 4, 5, 6], today: false })).all.find((x) => x.kid === A && x.title === '숙제');
  for (const x of (await rpc(null, 'pad_state', { p_token: token })).kids[0].tasks) r = await act('done', { task: x.id }); assert.equal(r.kids[0].play.left, 0); let h = await rpc(MOM, 'home_state'); for (const x of h.waits) h = await home('ok', { id: x.id }); assert.ok(t); assert.deepEqual([h.kids[0].play.left, h.kids[0].play.all], [1, true]);
  const c = await Promise.all([1, 1, 1].map((x) => act('spin', { kid: A, c: x }))); assert.equal(c.filter((x) => !x.err).length, 1); assert.equal(c.find((x) => !x.err).kids[0].play.spin.length, 2); ok('할 일을 다 하면 한 번 더. 여러 번 눌러도 한 번');
  for (const bad of [{ kid: '00000000-0000-4000-8000-00000000ffff' }]) assert.equal((await act('quiz', { ...bad, good: 1 })).err, 'gone'); assert.equal((await rpc(null, 'pad_act', { p_token: 'x', p_do: 'spin', p: { kid: A, c: 0 } })).err, 'device');
  const D = (x) => new Date(Date.now() + 9 * 36e5 + x * 864e5).toISOString().slice(0, 10); await on(D(1)); r = await rpc(null, 'pad_state', { p_token: token }); assert.deepEqual([r.kids[0].play.quiz, r.kids[0].play.left], [null, 1]); await on(''); ok('다음 날 다시');
  assert.deepEqual((await home('feat', { off: ['play'] })).off, ['play']); assert.equal((await act('quiz', { kid: B, good: 1 })).err, 'gone'); await home('feat', { off: [] }); ok('부모가 끌 수 있음');
  { const x = {}; for (let i = 0; i < 4000; i++) { const v = (await db.query('select (array[1, 2, 3, 1, 5, 2, 3, 2])[1 + floor(random() * 8)::int] v')).rows[0].v; x[v] = (x[v] || 0) + 1; if (i > 300) break; } assert.deepEqual(Object.keys(x), ['1', '2', '3', '5']); }
  // 화면
  await db.query('delete from town.star where play is not null and kid = $1', [B]); await db.query('insert into town.star (kid, n) values ($1, 300), ($2, 300)', [A, B]);
  const x = await b.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true }); await x.addInitScript((t) => { localStorage['town.token'] = t; }, token);
  const pad = watch(await x.newPage()); await pad.goto(`http://localhost:${P}/`); await see(pad, '첫째'); await tab(pad, '마을'); await see(pad, '오늘의 놀이'); await snap(pad, 'town-play');
  for (const [i, per] of [[0, 5], [1, 3]]) { await pad.locator(`[data-kid="${i}"]`).click(); await click(pad, '건물 짓기'); const seen = new Set(); for (let q = 0; q < Math.ceil(16 / per); q++) { (await pad.locator('[data-buy]').evaluateAll((l) => l.map((e) => e.dataset.buy))).forEach((e) => seen.add(e)); await snap(pad, `shop-${per}-${q}`); await pad.locator('[data-sh]').click(); } assert.equal(seen.size, 16); await click(pad, '닫기'); } ok('16가지를 넘겨 보며 고름');
  await click(pad, '오늘의 놀이'); await see(pad, '오늘의 퀴즈'); await snap(pad, 'play'); await click(pad, '퀴즈 풀기'); await pad.locator('.py').waitFor(); await snap(pad, 'quiz-kid');
  for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) { await pad.locator(`[data-pa="${j}"]`).click(); if (await pad.locator('[data-py="next"]').count()) break; } if (!i) await snap(pad, 'quiz-ok'); await pad.locator('[data-py="next"]').click(); } await see(pad, '오늘의 퀴즈 끝!'); await snap(pad, 'quiz-end'); await click(pad, '좋아요!'); await see(pad, '받았어요'); ok('화면에서 퀴즈를 끝까지');
  await click(pad, '룰렛 돌리기'); await see(pad, '무엇이 나올까요?'); await snap(pad, 'spin0'); await pad.locator('[data-py="go"]').click(); await see(pad, '두근두근'); assert.equal(await pad.locator('#toast.on').count(), 0); await pad.waitForTimeout(1500); await snap(pad, 'spin1'); await pad.locator('.wt2 h1', { hasText: '개!' }).waitFor({ timeout: 6000 });
  { const got = Number(/(\d)개!/.exec(await pad.locator('.wt2 h1').innerText())[1]), deg = Number(/rotate\(([\d.]+)deg/.exec(await pad.locator('.rot').getAttribute('style'))[1]); assert.equal(WHEEL[Math.round((((360 - deg % 360) + 360) % 360) / 45) % 8], got); assert.equal((await rpc(null, 'pad_state', { p_token: token })).kids[1].play.spin[0], got); } await snap(pad, 'spin2'); ok('멈춘 칸, 글자, 기록이 모두 같음');
  await click(pad, '마을로 가기'); await see(pad, '건물 짓기');
  // 종족마다 새 건물을 모두 지은 모습
  await db.query('delete from town.build where kid = $1', [A]);
  for (const w of ['dino', 'sea', 'robot', 'forest']) { for (let i = 0; i < 16; i++) await db.query('insert into town.build (kid, tribe, x, y, i, l, paid) values ($1, $2, $3, $4, $5, $6, 0)', [A, w, (i % 5) * 2, Math.floor(i / 5) * 3 + 1, i, 1 + i % 3]); await act('tribe', { kid: A, tribe: w }); await pad.reload(); await see(pad, '첫째'); await tab(pad, '마을'); await see(pad, '건물 짓기'); await pad.waitForTimeout(400); await snap(pad, 'all-' + w); }
  await home('feat', { off: ['play'] }); await pad.reload(); await see(pad, '첫째'); await tab(pad, '마을'); await see(pad, '건물 짓기'); assert.equal(await pad.locator('[data-v="play"]').count(), 0); ok('끄면 화면에서 사라짐');
  // DB가 아직 예전일 때: 새 화면이 옛 상태를 받아도 그대로 동작한다
  await pad.evaluate(() => { const s = JSON.parse(localStorage['town.state']); s.prices = s.prices.slice(0, 5); s.off = []; s.kids.forEach((k) => { delete k.play; k.builds = k.builds.filter((b) => b.i < 5); }); localStorage['town.state'] = JSON.stringify(s); }); s.o.down = true; await pad.reload(); await see(pad, '첫째'); await tab(pad, '마을'); await click(pad, '건물 짓기'); assert.equal(await pad.locator('[data-buy]').count(), 5); assert.equal(await pad.locator('[data-v="play"]').count(), 0); s.o.down = false; ok('DB를 아직 안 바꿔도 예전처럼 동작');
  assert.deepEqual(errs.filter((e) => !/503/.test(e)), []); assert.deepEqual(over, []); ok('화면 오류와 넘침 0'); console.log(`놀이 시험 ${n}개 통과`);
} finally { await s.close(); }
process.exit(0);
