/* 나이에 맞춘 과목과 화면. 1학년과 7세 아이가 끝까지 배우고, 부모가 나이와 과목을 바꾼다 */
import assert from 'node:assert/strict';
import { DAD } from './db.mjs';
import { click, see, serve, tab } from './server.mjs';
const P = 4460, s = await serve(P), { db, on, rpc, b, watch, snap, errs, over } = s, home = (d, p) => rpc(DAD, 'home_act', { p_do: d, p });
const kid = (p, i) => p.locator(`[data-kid="${i}"]`).click();
let n = 0; const ok = (t) => { n++; console.log('통과:', t); };
try {
  await on('2026-12-28');
  const { code, kids } = await home('code', {}), { token } = await rpc(null, 'pad_pair', { p_code: code }), st = () => rpc(null, 'pad_state', { p_token: token });
  const A = (d, p) => rpc(null, 'pad_act', { p_token: token, p_do: d, p }), study = (k, kind, o = {}) => A('study', { kid: kids[k].id, kind, score: 1, total: 1, miss: [], ...o });
  let x = await st(); assert.deepEqual(x.kids.map((k) => [k.lv, k.big, k.subs.length, k.next]), [[11, true, 3, null], [4, false, 6, null]]); assert.equal((await study(1, 'math')).err, 'what'); assert.equal((await study(0, 'han')).err, 'what');
  await db.query('insert into town.star (kid, n) values ($1, 40)', [kids[1].id]); for (const [i, t] of ['dino', 'sea'].entries()) await A('tribe', { kid: kids[i].id, tribe: t });
  const land = async () => (await st()).kids.map((k) => [k.land, k.steps.join(), k.grow, k.total].join('/')), l0 = await land();
  await home('kid', { kid: kids[1].id, lv: 8 }); await home('kid', { kid: kids[0].id, lv: 7 }); assert.deepEqual(await land(), l0);
  x = await st(); assert.deepEqual(x.kids[1].subs, ['math', 'read', 'abc', 'puzzle']); assert.equal(x.kids[1].big, true); assert.equal(x.kids[0].big, false); ok('나이를 바꾸면 과목과 화면이 바뀌고 레벨과 땅은 그대로');
  await home('kid', { kid: kids[1].id, subs: ['puzzle', 'math', 'write', 'math'] }); assert.deepEqual((await st()).kids[1].subs, ['math', 'write', 'puzzle']); assert.equal((await study(1, 'read')).err, 'what');
  await assert.rejects(home('kid', { kid: kids[1].id, subs: ['test'] })); await assert.rejects(home('kid', { kid: kids[1].id, lv: 12 })); assert.equal((await home('kid', { kid: DAD, lv: 8 })).err, 'gone'); await home('kid', { kid: kids[1].id, subs: [] }); ok('과목은 정해진 것만, 고르지 않으면 나이대로');
  await on('2027-02-28'); assert.ok((await st()).kids.every((k) => !k.next)); await on('2027-03-01'); assert.deepEqual((await st()).kids.map((k) => k.next), [8, 9]); await home('kid', { kid: kids[0].id, lv: 7 }); assert.deepEqual((await st()).kids.map((k) => k.next), [null, 9]);
  await on('2029-03-02'); assert.deepEqual((await st()).kids.map((k) => k.next), [9, 11]); await db.exec('update town.kid set lvy = 2026'); await on('2026-12-28'); ok('3월 1일에 새 학년을 묻고, 그대로 두면 다음 해에 다시 물음');

  s.o.les = true; s.o.gOn = true; s.o.who = 'dad';
  const ph = watch(await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true })).newPage()), c = await b.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true });
  await c.addInitScript((t) => { localStorage['town.token'] = t; window.said = []; speechSynthesis.speak = (u) => said.push(u.text); }, token);
  await ph.goto(`http://localhost:${P}/phone`); await click(ph, 'Google로 로그인'); await see(ph, '20편'); await click(ph, '읽고 승인하기'); await see(ph, '독해 · 초1~2'); await click(ph, '남은 글 모두 승인'); await click(ph, '정말 20편을'); await see(ph, '기다리는 것이 없어요'); ok('1학년에게 필요한 글 20편만 들어옴');
  const pad = watch(await c.newPage()), said = () => pad.evaluate(() => said.join('|')); await pad.goto(`http://localhost:${P}/`); await see(pad, '첫째'); await tab(pad, '배우기'); await kid(pad, 1); await see(pad, '독해'); await see(pad, '주간 테스트'); assert.equal(await pad.locator('.tl button').count(), 6); await snap(pad, 'g1-learn');
  const run = async (t, by) => { await pad.locator(`[data-lk="${t}"]`).click(); await pad.waitForSelector('[data-la]'); for (let i = 0; i < 9; i++) { if (by) await by(i); for (const o of await pad.locator('[data-la]').all()) { if (await pad.locator('[data-ln]').count()) break; await o.click(); } await snap(pad, `${t}-end-${i}`); await pad.locator('[data-ln]').click(); if (await pad.locator('.rs').count()) break; } await see(pad, '한 번에 맞혔어요'); await snap(pad, t + '-result'); await pad.locator('[data-lx]').click(); };
  await run('math', async (i) => { await click(pad, '문제 듣기'); await snap(pad, 'g1-math-' + i); }); const h = await said(); assert.ok(h.length > 20 && !/[<□×−]/.test(h), h);
  await run('read', async (i) => { if (!i) { await click(pad, '듣기'); await pad.locator('[data-rd]').click(); await snap(pad, 'g1-read'); } }); ok('1학년 수학과 독해를 듣고 풀어 스티커를 받음');
  for (const u of ['shp1', 'clk1']) { await home('unit', { kid: kids[1].id, unit: u }); await pad.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await see(pad, u === 'shp1' ? '여러 가지 모양' : '시계 보기'); await run('math', (i) => i < 3 && snap(pad, u + '-' + i)); }
  await kid(pad, 0); await see(pad, '따라 쓰기'); await pad.locator('[data-lk="write"]').click(); await see(pad, '21부터 50까지'); await snap(pad, 'y7-write'); ok('7세는 숫자를 21부터 시작');

  await ph.locator('nav button', { hasText: '배우기' }).click(); await click(ph, '둘째'); await see(ph, '초1 단원'); await see(ph, '나이와 과목'); await snap(ph, 'phone-age'); await ph.locator('h2', { hasText: '나이와 과목' }).evaluate((e) => e.scrollIntoView()); await snap(ph, 'phone-age2');
  await click(ph, '초3'); await see(ph, '초3으로 바꿀까요?'); await ph.locator('[data-lv="10"]').first().click(); await see(ph, '세 자리 수 덧셈과 뺄셈'); await see(ph, '독해 21편');
  await ph.locator('[data-subj="write"]').click(); await see(ph, '따라 쓰기'); await ph.locator('[data-subj="puzzle"]').click(); await ph.locator('[data-subj="puzzle"][aria-pressed=true]').waitFor(); await ph.locator('[data-subj="han"]').click(); await ph.locator('[data-subj="han"][aria-pressed=true]').waitFor(); await ph.locator('[data-subj="num"]').click(); await see(ph, '6개까지');
  await ph.locator('[data-look=""]').click(); await ph.locator('[data-look=""][aria-pressed=true]').waitFor(); assert.equal((await st()).kids[1].big, false);
  await pad.locator('.top [data-zx], .top .cl').first().click(); await see(pad, '배우기'); await pad.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await kid(pad, 1); await pad.waitForFunction(() => document.querySelectorAll('.tl button').length === 8); await snap(pad, 'eight'); ok('부모가 나이, 과목, 화면을 바꾸면 아이패드에 바로 보임');
  await db.query('update town.kid set lvy = 2025 where id = $1', [kids[1].id]); await ph.reload(); await see(ph, '새 학년이 됐어요'); await see(ph, '초4로 바꾸기'); await snap(ph, 'phone-next'); await click(ph, '그대로 두기'); await ph.waitForFunction(() => !document.body.textContent.includes('새 학년이')); assert.equal((await st()).kids[1].lv, 10); ok('새 학년 제안을 그대로 두면 사라짐');
  assert.deepEqual(errs, []); assert.deepEqual(over, []); console.log(`나이 맞춤 ${n}개 모두 통과`); process.exit(0);
} catch (e) { console.log('멈춤:', e); console.log(errs, over); if (process.env.SHOTS) for (const [i, p] of b.contexts().flatMap((x) => x.pages()).entries()) await p.screenshot({ path: `${process.env.SHOTS}/fail${i}.png` }); process.exit(1); }
