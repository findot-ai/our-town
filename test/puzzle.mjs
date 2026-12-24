/* 퍼즐 세 가지의 어려운 단계. 쉬운 단계는 learn.mjs가 본다 */
import assert from 'node:assert/strict';
import { DAD } from './db.mjs';
import { click, see, serve, tab } from './server.mjs';
const P = 4400, s = await serve(P), { rpc, b, watch, snap, errs, over } = s;
let n = 0; const ok = (t) => { n++; console.log('통과:', t); };
try {
  const { code, kids } = await rpc(DAD, 'home_act', { p_do: 'code', p: {} }), { token } = await rpc(null, 'pad_pair', { p_code: code });
  for (const [i, t] of ['dino', 'sea'].entries()) await rpc(null, 'pad_act', { p_token: token, p_do: 'tribe', p: { kid: kids[i].id, tribe: t } });
  const c = await b.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true }); await c.addInitScript((t) => { if (!localStorage['town.token']) localStorage['town.token'] = t; speechSynthesis.speak = () => {}; }, token);
  const pad = watch(await c.newPage()); await pad.goto(`http://localhost:${P}/`); await see(pad, '첫째'); await tab(pad, '배우기'); await pad.locator('[data-kid="1"]').click(); await click(pad, '퍼즐');
  // 퍼즐: 손가락으로 끌기와 눌러서 옮기기
  const drag = (i, sel) => pad.evaluate(([i, sel]) => { const a = document.querySelector(`[data-zi="${i}"]`), c = document.querySelector(sel).getBoundingClientRect(), r = a.getBoundingClientRect(), p = (x, y) => new Touch({ identifier: 1, target: a, clientX: x, clientY: y }), go = (t, x, y) => a.dispatchEvent(new TouchEvent(t, { bubbles: true, cancelable: true, touches: t === 'touchend' ? [] : [p(x, y)], changedTouches: [p(x, y)] })); const x = r.left + r.width / 2, y = r.top + r.height / 2, X = c.left + c.width / 2, Y = c.top + c.height / 2; go('touchstart', x, y); go('touchmove', (x + X) / 2, (y + Y) / 2); go('touchmove', X, Y); go('touchend', X, Y); }, [i, sel]);
  const left = () => pad.evaluate(() => [].map.call(document.querySelectorAll('[data-zi]'), (x) => Number(x.getAttribute('data-zi'))));

  for (const lv of [6, 9]) { await pad.evaluate((n) => { const s = JSON.parse(localStorage['town.state']); localStorage['town.pz'] = JSON.stringify({ [s.kids[1].id]: { cut: n, shade: n, pair: n } }); }, lv);
    await click(pad, '조각 맞추기'); await pad.waitForTimeout(80); const l = await left(); assert.equal(l.length, [4, 6, 9, 12][lv / 3]); await snap(pad, `z-cut${lv}`); if (!lv) { await drag(l[0], `[data-zs="${(l[0] + 1) % 4}"]`); assert.equal((await left()).length, 4); }
    for (const [j, i] of l.entries()) { if (j % 2) { await pad.locator(`[data-zi="${i}"]`).click(); await pad.locator(`[data-zs="${i}"]`).click(); } else await drag(i, `[data-zs="${i}"]`); assert.equal((await left()).length, l.length - j - 1); if (j === 2 && lv === 6) await snap(pad, 'z-cut-mid'); }
    await see(pad, '다 맞췄어요!'); await snap(pad, `z-cut-end${lv}`); await click(pad, '다른 퍼즐');
    await click(pad, '그림자 찾기'); await pad.waitForTimeout(80); await snap(pad, `z-shade${lv}`); for (const i of await left()) await drag(i, `[data-zs]:has([data-zh="${i}"])`); await see(pad, '다 맞췄어요!'); await pad.locator('.ze [data-zq]').click();
    await click(pad, '같은 그림 찾기'); const n = await pad.locator('[data-zc]').count(); assert.equal(n, [6, 8, 12, 16][lv / 3]); const face = []; for (let i = 0; i < n; i += 2) { await pad.locator(`[data-zc="${i}"]`).click(); await pad.locator(`[data-zc="${i + 1}"]`).click(); for (const j of [i, i + 1]) face[j] = await pad.locator(`[data-zc="${j}"]`).textContent(); if (i === 2) await snap(pad, `z-pair${lv}`); await pad.waitForTimeout(1180); }
    for (let i = 0; i < n; i++) { const j = face.indexOf(face[i], i + 1); if (j < 0 || await pad.locator(`[data-zc="${i}"].got`).count()) continue; await pad.locator(`[data-zc="${i}"]`).click(); await pad.locator(`[data-zc="${j}"]`).click(); await pad.waitForTimeout(520); } await see(pad, '다 맞췄어요!'); await pad.locator('.ze [data-zq]').click(); }
  ok('조각, 그림자, 같은 그림의 어려운 단계');
  assert.deepEqual(errs, []); assert.deepEqual(over, []); ok('화면 오류와 넘침 0'); console.log(`퍼즐 시험 ${n}개 통과`);
} catch (e) { console.log('여기서 멈춤', errs, over); if (process.env.SHOTS) for (const [i, p] of b.contexts().flatMap((x) => x.pages()).entries()) await p.screenshot({ path: `${process.env.SHOTS}/fail${i}.png` }); throw e; } finally { await s.close(); }
process.exit(0);
