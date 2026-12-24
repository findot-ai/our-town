/* 시즌: 날짜에 맞춰 바뀌고, 그날 선물을 열고, 부모가 끌 수 있다 */
import assert from 'node:assert/strict';
import { DAD } from './db.mjs';
import { click, see, serve, tab } from './server.mjs';
const P = 4350, s = await serve(P), { db, on, rpc, b, watch, snap, errs, over } = s;
let n = 0; const ok = (t) => { n++; console.log('통과:', t); };
try {
  await on('2026-12-23');
  const { code, kids } = await rpc(DAD, 'home_act', { p_do: 'code', p: {} }), { token } = await rpc(null, 'pad_pair', { p_code: code }), A = (d, p) => rpc(null, 'pad_act', { p_token: token, p_do: d, p });
  for (const [i, t] of ['dino', 'sea'].entries()) await A('tribe', { kid: kids[i].id, tribe: t });
  await db.query('insert into town.star (kid, n) values ($1, 90), ($2, 40)', [kids[0].id, kids[1].id]); for (const [k, i, x, y] of [[0, 1, 2, 0], [0, 3, 1, 2], [1, 2, 2, 0], [1, 1, 1, 1]]) await A('build', { kid: kids[k].id, i, x, y });
  const c = await b.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true }); await c.addInitScript((t) => { if (!localStorage['town.token']) localStorage['town.token'] = t; }, token);
  const pad = watch(await c.newPage()), ph = watch(await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true })).newPage()), again = () => pad.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))), st = () => pad.evaluate(() => JSON.parse(localStorage['town.state']));
  await pad.goto(`http://localhost:${P}/`); await see(pad, '크리스마스까지 2일'); await snap(pad, 'xmas-home'); await tab(pad, '마을'); await snap(pad, 'xmas-town'); assert.equal(await pad.locator('[data-gift]').count(), 0);
  // 칸 가운데의 화면 위치. engine.js의 투영과 같은 식
  const cell = async (x, y) => { const r = await pad.locator('.land').boundingBox(), N = (await st()).kids[0].land, p = 130, T = Math.min((r.width - 20) / (N * 2), (r.height - p) / (N + .9)) * .98; return [r.x + r.width / 2 + (x - y) * T, r.y + p * .78 + (r.height - p - T * (N + .8)) / 2 + (x + y + 1) * T / 2]; };
  const N = (await st()).kids[0].land; await pad.mouse.click(...await cell(N - 1, 0)); await see(pad, '크리스마스에 열 수 있어요. 2일 남았어요'); ok('선물은 그날까지 기다림');
  await click(pad, '건물 짓기'); await pad.locator('[data-buy="0"]').click(); await snap(pad, 'xmas-put'); await pad.mouse.click(...await cell(N - 1, 0)); await see(pad, '야자 숲 완성!'); await pad.waitForTimeout(3200); await snap(pad, 'xmas-moved'); ok('선물 자리에도 지을 수 있고 선물은 옆 칸으로');
  await on('2026-12-25'); await again(); await see(pad, '선물 열기'); await click(pad, '선물 열기'); await see(pad, '첫째의 선물'); await snap(pad, 'xmas-open'); await click(pad, '와!'); assert.equal((await st()).kids[0].total, 93); assert.equal(await pad.locator('[data-gift]').count(), 0); await tab(pad, '홈'); await see(pad, '메리 크리스마스!'); ok('그날 한 번 엶');
  await on('2026-12-29'); await again(); await see(pad, '새해까지 3일'); await snap(pad, 'year-home'); ok('새해로 넘어감');
  s.o.gOn = true; s.o.who = 'dad'; await ph.goto(`http://localhost:${P}/phone`); await click(ph, 'Google로 로그인'); await see(ph, '확인할 것'); await tab(ph, '설정'); await see(ph, '지금은 새해 마을이에요'); await snap(ph, 'phone-set'); await click(ph, '끄기'); await see(ph, '꺼져 있어요'); await pad.waitForFunction(() => !document.querySelector('.gl')); await click(ph, '켜기'); await see(pad, '새해까지 3일'); ok('폰에서 끄고 켜면 바로 반영');
  await on('2026-07-01'); await again(); await pad.waitForFunction(() => !document.querySelector('.gl')); await snap(pad, 'plain'); ok('시즌이 아니면 평소 화면');
  assert.deepEqual(errs, []); assert.deepEqual(over, []); ok('화면 오류와 넘침 0'); console.log(`시즌 시험 ${n}개 통과`);
} catch (e) { console.log('여기서 멈춤', errs, over); if (process.env.SHOTS) for (const [i, p] of b.contexts().flatMap((x) => x.pages()).entries()) await p.screenshot({ path: `${process.env.SHOTS}/fail${i}.png` }); throw e; } finally { await s.close(); }
process.exit(0);
