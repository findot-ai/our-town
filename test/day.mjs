/* 마을의 하루: 이벤트, 날씨, 잘 준비, 이야기, 놀러 가기, 탈것 타기 */
import assert from 'node:assert/strict';
import { DAD } from './db.mjs';
import { click, see, serve, tab } from './server.mjs';
import { callers, count, friend, rare } from '../src/friends.js';
import { sync, tick } from '../src/life.js';
import { PARTY, night, party, village } from '../src/party.js';
import { bed, chat, cues, hello } from '../src/talk.js';
let n = 0; const ok = (t) => { n++; console.log('통과:', t); };
{ // 이벤트마다 5분, 날씨마다 5분, 밤 5분: 겹치지 않고 막힌 칸을 밟지 않는다
  const B = [[1, 1, 4], [3, 1, 2], [5, 1, 11], [1, 3, 1], [5, 4, 3], [6, 2, 8], [6, 5, 9], [2, 0, 10], [3, 6, 14], [0, 2, 15]].map((q, i) => ({ id: 'b' + i, x: q[0], y: q[1], i: q[2], l: 1 })), taken = (x, y) => B.some((b) => b.x === x && b.y === y), free = (x, y) => x >= 0 && y >= 0 && x < 8 && y < 8 && !(x === 7 && y === 7) && !taken(x, y);
  const runs = Object.keys(PARTY).map((t) => ({ ev: { id: t, t, spot: PARTY[t].how === 'fire' ? [5, 4] : [4, 3], star: 0 } })).concat(['rain', 'storm', 'snow', 'fog', 'clear'].map((wx) => ({ wx })), [{ bed: true, asleep: 4, job: 'bath', night: true }, { bed: true, asleep: 99, job: 'bed', night: true }]), was = {};
  runs.forEach((env, r) => {
    const k = { id: 'D' + r, tribe: 'forest', land: 8, builds: B }, full = env.ev && PARTY[env.ev.t].p ? ['4,3'] : [], e = Object.assign({ wx: 'clear', rare: 100, callers: callers({ ...k }, 'x'), guests: [{ id: 'g1', guest: 1, w: 'sea', i: 0 }] }, env), name = env.ev ? env.ev.t : env.bed ? 'bed' + env.asleep : env.wx;
    let w = sync(k, free, full, 0, e), moods = new Set(), moves = 0, air = 0, helped = 0;
    for (let t = 0; t < 3e5; t += 100) { if (t % 6e4 === 0) w = sync(k, free, full, t, e); tick(w, t); const seen = {}; if (w.done) helped = 1;
      for (const z of w.a) { if (z.e) moods.add(z.e); if (z.t0 === t) moves++; if (z.alt) air = 1; if (z.fly || z.air) continue; const c = z.x + ',' + z.y; assert.ok(!seen[c], name + ' 겹침 ' + c); seen[c] = 1; assert.ok(w.ok[c] || (z.car && z.x === z.hx && z.y === z.hy), name + ' 막힌 칸 ' + c); assert.ok(Math.abs(z.x - z.fx) + Math.abs(z.y - z.fy) <= 1, name); } }
    was[name] = [moods.size, moves];
    if (env.ev && PARTY[env.ev.t].how === 'ring') { const near = w.a.filter((z) => !z.car && !z.fly && z.i < 100 && Math.abs(z.x - 4) + Math.abs(z.y - 3) <= 3); assert.ok(near.length >= 4, name + ' 모인 친구 ' + near.length); }
    if (env.ev && PARTY[env.ev.t].i) assert.ok(helped, name + ' 도착 못 함');
    if (env.asleep === 99) { assert.ok(w.a.every((z) => z.car || z.guest || z.zz)); assert.ok(w.a.filter((z) => z.car).every((z) => z.x === z.hx && z.y === z.hy && !z.alt)); } else assert.ok(moves > 60, name + ' 움직임 ' + moves);
    if (name === 'clear') assert.ok(air); assert.ok(moods.size > (env.asleep === 99 ? 0 : 2), name);
  }); ok(`이벤트 ${Object.keys(PARTY).length}가지, 날씨 5가지, 밤 2가지에서 겹치거나 막히지 않음`);
  const k = { id: 'q', tribe: 'dino', builds: B }; let on = 0, tot = 0; const c = { wx: 'clear' }; for (let d = 0; d < 60; d++) for (let m = 480; m < 1020; m++) { tot++; if (party(k, c, 'd' + d, m)) on++; } assert.ok(on / tot > .2 && on / tot < .4); assert.equal(party(k, { wx: 'storm' }, 'd1', 600, 'cake'), null); assert.equal(party(k, { bed: 1 }, 'd1', 600, 'cake'), null);
  assert.deepEqual([night(1100, 11), night(1100, 6), night(720, 0), night(120, 6)], [true, false, false, true]); ok(`이벤트가 열린 시간 ${Math.round(on / tot * 100)}%, 천둥과 잘 시간에는 없음`);
  let r = 0; for (let d = 0; d < 600; d++) if (rare(k, 'd' + d) > 0) r++; assert.ok(r > 150 && r < 260); assert.equal(friend('forest', callers({ id: 'z', tribe: 'forest', builds: [1] }, 'x')[0]).name, '판다'); for (const w of ['dino', 'sea', 'robot', 'forest']) { const v = village(w, 'd1', [5, 10]), s = new Set(v.builds.map((b) => b.x + ',' + b.y)); assert.equal(s.size, v.builds.length); assert.ok(count(v) > 5); } ok(`유니크 친구가 오는 날 ${Math.round(r / 6)}%, 판다는 첫날부터 놀러 옴`);
}
{ // 이야기의 모든 갈래를 끝까지 눌러 본다
  let q = 0; const walk = (m, d, c) => { q++; assert.ok(m && (m.s || m.d), JSON.stringify(c)); if (m.s) { assert.ok(m.s.length < 62, m.s); assert.ok(!/undefined|null|NaN|\[object/.test(m.s), m.s); } if (d > 3) return; (m.o || []).forEach((o) => { assert.ok(o[0].length < 14, o[0]); walk(o[1](c), d + 1, c); }); };
  for (const wx of ['', 'clear', 'cloud', 'rain', 'storm', 'snow', 'fog']) for (const t of [-5, 15, 33]) for (const nt of [false, true]) for (const ev of [null].concat(Object.keys(PARTY))) for (const x of [{}, { task: '책 읽기' }, { place: '산호 바다' }, { rare: true }]) { const c = { name: '판다', kid: '첫째', wx, t, night: nt, ev, sleep: false, bed: false, step: null, ...x }; for (let i = 0; i < 3; i++) walk(hello(c), 0, c); walk(chat(c), 0, c); }
  for (const sleep of [false, true]) for (const step of [null].concat(['bath', 'toy', 'bag', 'wear', 'book', 'tub', 'wash', 'pen', 'wc', 'star'].map((i) => ({ t: '무엇', i, e: '🌙' })))) { const c = { name: '판다', kid: '첫째', wx: '', t: 10, night: true, bed: true, sleep, step }; walk(hello(c), 0, c); walk(bed(c, '잘했어! '), 0, c); } Object.values(cues).forEach((l) => assert.equal(l.length, 6)); ok(`이야기 ${q}마디에 빈 말이 없음`);
}
const P = 4391, s = await serve(P), { db, rpc, b, watch, snap, errs, over } = s;
try {
  const { code, kids } = await rpc(DAD, 'home_act', { p_do: 'code', p: {} }), { token } = await rpc(null, 'pad_pair', { p_code: code }), [A, B] = kids.map((k) => k.id), st = async () => (await rpc(null, 'pad_state', { p_token: token }));
  await db.exec("create or replace function town.box_min(f uuid, d date) returns int language sql immutable set search_path = '' as 'select null::int'"); await db.query("update town.family set feat_off = array['play']");
  const L = [[1, 1, 4, 2], [3, 1, 2, 2], [5, 1, 11, 2], [1, 3, 1, 3], [6, 2, 8, 2], [6, 5, 9, 3], [3, 6, 14, 2], [0, 2, 15, 2]]; for (const [k, t] of [[A, 'forest'], [B, 'sea']]) { await rpc(null, 'pad_act', { p_token: token, p_do: 'tribe', p: { kid: k, tribe: t } }); await db.query('delete from town.build where kid = $1', [k]); await db.query('insert into town.star (kid, n) values ($1, 150)', [k]); for (const q of L) await db.query('insert into town.build (kid, tribe, x, y, i, l, paid) values ($1, $2, $3, $4, $5, $6, 0)', [k, t, ...q]); }
  const open = async (look) => { const c = await b.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true }); await c.addInitScript(([t, l]) => { localStorage['town.token'] = t; localStorage['town.look'] = l; }, [token, JSON.stringify(look)]); const p = watch(await c.newPage()); await p.goto(`http://localhost:${P}/`); await see(p, '첫째'); return p; };
  let p = await open({ wx: 'rain', t: 18, min: 700, ev: 'pool', rare: 1 }); assert.equal(await p.locator('.kc .fall.rain').count(), 2); await snap(p, 'd-home'); await tab(p, '마을'); await see(p, '물웅덩이 첨벙! 같이 놀기'); await snap(p, 'd-rain'); await p.locator('[data-ch]').tap(); await see(p, '친구들이 신나해요!'); await p.context().close();
  p = await open({ wx: 'snow', t: -2, min: 700, ev: 'snow' }); await tab(p, '마을'); await see(p, '눈사람 만들기'); assert.equal(await p.locator('.fall.snow').count(), 1); await snap(p, 'd-snow'); ok('비와 눈이 내리고 날씨에 맞는 이벤트가 열림');
  // 놀러 가기
  await click(p, '놀러 가기'); await see(p, '어느 마을에 놀러 갈까?'); await snap(p, 'd-trip'); await click(p, '둘째 마을'); await see(p, '둘째 마을에 놀러 왔어요'); await snap(p, 'd-visit'); assert.equal(await p.locator('[data-m]').count(), 0);
  await click(p, '다른 마을'); await click(p, '티라노 계곡'); await see(p, '티라노 계곡에 놀러 왔어요'); { const q = await p.locator('.scene.xl').boundingBox(); for (let i = 0; i < 40; i++) await p.touchscreen.tap(q.x + 20 + (i * 173) % (q.width - 40), q.y + 20 + (i * 97) % (q.height - 60)); } await click(p, '집으로'); await see(p, '종족 바꾸기'); assert.deepEqual((await st()).kids.map((k) => k.builds.length), [8, 8]); ok('다른 마을에 놀러 갔다가 돌아옴. 그 마을은 바뀌지 않음'); await p.context().close();
  // 잘 준비: 저녁 할 일과 이어진다
  await rpc(DAD, 'home_act', { p_do: 'task', p: { kid: A, title: '이 닦기', icon: 'bath', days: [0, 1, 2, 3, 4, 5, 6], stars: 1, chk: false } }); let k = (await st()).kids[0]; const linked = k.tasks.length === 1; assert.ok(linked, JSON.stringify(k.tasks));
  p = await open({ wx: 'clear', t: 10, min: 1200 }); await tab(p, '마을'); await see(p, '잘 준비 · 이 닦기'); await snap(p, 'd-bed'); await p.locator('[data-ch="bed"]').tap(); await click(p, '같이 닦자'); await see(p, '1:5'); await snap(p, 'd-brush'); await p.locator('[data-co="done"]').tap(); await p.locator('.tk1 p', { hasText: '장난감' }).waitFor(); assert.equal((await st()).kids[0].tasks[0].st, 'ok'); await snap(p, 'd-tidy');
  await click(p, '벌써 했어!'); await see(p, '잘 준비 끝! 잘 자요'); await p.waitForTimeout(2500); assert.equal(await p.evaluate(() => document.querySelectorAll('.chp.bed').length), 1); await p.reload(); await see(p, '첫째'); await tab(p, '마을'); await see(p, '잘 준비 끝! 잘 자요'); await snap(p, 'd-sleep'); ok('이를 닦으면 할 일이 끝나고, 정리까지 하면 모두 잠듦'); await p.context().close();
  // 탈것 타기: 자동차, 배, 비행기
  p = await open({ wx: 'clear', t: 18, min: 700 }); await tab(p, '마을'); const seen = new Set();
  for (let i = 0; i < 60 && seen.size < 3; i++) { const l = p.locator('.fr1.car'), q = await l.nth(i % await l.count()).boundingBox(); await p.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2); await p.waitForTimeout(80); if (await p.locator('[data-rd]').count()) { const t = (await p.locator('.lv').innerText()).match(/비행기|호두 배|소방차|경찰차|차/); if (t && !seen.has(t[0])) { seen.add(t[0]); await click(p, '타기'); await p.locator('#walk.ride').waitFor(); await p.locator('[data-wr="horn"]').tap(); await p.touchscreen.tap(512, 400); await p.waitForTimeout(1200); await snap(p, 'd-ride' + seen.size); assert.equal(await p.locator('#walk.talk').count(), 0); await p.locator('[data-wr="off"]').tap(); assert.equal(await p.locator('#walk.ride').count(), 0); await p.waitForTimeout(300); await p.locator('[data-wx]').tap(); await see(p, '종족 바꾸기'); continue; } } if (await p.locator('.lv [data-m=""]').count()) await p.locator('.lv [data-m=""]').first().tap(); else if (await p.locator('.tk1 .b2').count()) await p.locator('.tk1 .b2').last().tap(); }
  assert.equal(seen.size, 3, [...seen].join()); ok('탄 것: ' + [...seen].join(', '));
  assert.deepEqual(errs, []); assert.deepEqual(over, []); ok('화면 오류와 넘침 0'); console.log(`마을의 하루 시험 ${n}개 통과`);
} catch (e) { console.log('여기서 멈춤', errs, over); if (process.env.SHOTS) for (const [i, q] of b.contexts().flatMap((x) => x.pages()).entries()) await q.screenshot({ path: `${process.env.SHOTS}/dfail${i}.png` }); throw e; } finally { await s.close(); }
process.exit(0);
