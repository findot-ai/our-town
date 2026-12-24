/* 선긋기: 아이 손처럼 긋는다. 빠르게 긋기, 손바닥이 닿은 채 긋기, 도착한 뒤 바로 다시 만지기 */
import assert from 'node:assert/strict';
import { DAD } from './db.mjs';
import { click, see, serve, tab } from './server.mjs';
const P = Number(process.env.PT) || 4391, s = await serve(P), { rpc, b, watch, errs } = s, bad = [];
let n = 0; const check = (ok, t) => { n++; console.log(ok ? '통과:' : '실패:', t); if (!ok) bad.push(t); };
try {
  const { code, kids } = await rpc(DAD, 'home_act', { p_do: 'code', p: {} }), { token } = await rpc(null, 'pad_pair', { p_code: code });
  for (const [i, t] of ['dino', 'sea'].entries()) await rpc(null, 'pad_act', { p_token: token, p_do: 'tribe', p: { kid: kids[i].id, tribe: t } });
  const c = await b.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true });
  await c.addInitScript((t) => {
    if (!localStorage['town.token']) localStorage['town.token'] = t; speechSynthesis.speak = () => {};
    // 붙어 있는 손가락들. down/move/up마다 실제 기기처럼 touches에는 전부, changedTouches에는 바뀐 것만 넣는다
    const on = {}, all = () => Object.keys(on).map((k) => on[k]), send = (t, p) => p.target.dispatchEvent(new TouchEvent(t, { bubbles: true, cancelable: true, touches: all(), changedTouches: [p] }));
    window.F = { down(id, x, y) { const p = on[id] = new Touch({ identifier: id, target: document.elementFromPoint(x, y), clientX: x, clientY: y }); send('touchstart', p); }, move(id, x, y) { const p = on[id] = new Touch({ identifier: id, target: on[id].target, clientX: x, clientY: y }); send('touchmove', p); }, up(id) { const p = on[id]; delete on[id]; send('touchend', p); } };
  }, token);
  const pad = watch(await c.newPage()); await pad.goto(`http://localhost:${P}/`); await see(pad, '첫째'); await tab(pad, '배우기'); await pad.locator('[data-kid="1"]').click(); await click(pad, '퍼즐');
  const mid = (q) => pad.locator(q).first().boundingBox().then((r) => [r.x + r.width / 2, r.y + r.height / 2]), F = (list) => pad.evaluate((l) => l.forEach((x) => window.F[x[0]](...x.slice(1))), list);
  const kid = (o) => pad.evaluate((o) => { const s = JSON.parse(localStorage['town.state']); localStorage['town.pz'] = JSON.stringify({ [s.kids[1].id]: o }); }, o);
  const back = async () => { await tab(pad, '배우기'); await click(pad, '퍼즐'); };
  // 길 한가운데를 px 간격으로 따라간 자리. 하얀 길의 점선은 캔버스에서 읽는다
  const road = () => pad.evaluate(() => { const c = document.querySelector('[data-zl="road"]'), r = c.getBoundingClientRect(), g = c.getContext('2d'), k = c.width / r.width, d = g.getImageData(0, 0, c.width, c.height).data, e = [...document.querySelectorAll('.gl2')], out = [], A = [parseFloat(e[1].style.left) / 100 * r.width, parseFloat(e[1].style.top) / 100 * r.height], B = [parseFloat(e[0].style.left) / 100 * r.width, parseFloat(e[0].style.top) / 100 * r.height];
    for (let x = A[0]; x <= B[0]; x += 4) { let y0 = 1e9, y1 = -1; const X = Math.round(x * k); for (let y = 0; y < c.height; y++) if (d[(y * c.width + X) * 4 + 3] > 100) { y0 = Math.min(y0, y); y1 = y; } out.push([r.left + x, r.top + (y0 + y1) / 2 / k]); } return out.concat([[r.left + B[0], r.top + B[1]]]); });
  const right = () => pad.evaluate(() => { const e = [...document.querySelectorAll('.gl2')]; return [e[1].style.left === e[0].style.left && e[1].style.top === e[0].style.top, e.length]; });
  const run = async (step, palm) => { const p = await road(), q = p.filter((x, i) => i % step === 0).concat([p[p.length - 1]]); await F([...(palm ? [['down', 9, 980, 700]] : []), ['down', 1, ...q[0]], ...q.slice(1).map((x) => ['move', 1, ...x]), ['up', 1], ...(palm ? [['up', 9]] : [])]); return (await right())[0]; };
  await kid({ trace: 0 }); await click(pad, '길 따라 긋기'); await pad.waitForTimeout(100); check(await run(2), '천천히 긋기');
  // 도착한 뒤 바로 다시 만지기
  for (let i = 0; i < 3; i++) await F([['down', 1, 500, 400], ['up', 1]]);
  await pad.waitForTimeout(1300); check(!errs.length && await pad.locator('.gl2').count() === 2, '도착한 뒤 바로 만져도 다음 길이 나온다 ' + errs.splice(0).join().slice(0, 90));
  await back(); await click(pad, '길 따라 긋기'); await pad.waitForTimeout(100); check(await run(50), '빠르게 긋기(200px 간격)');
  await back(); await click(pad, '길 따라 긋기'); await pad.waitForTimeout(100); check(await run(2, true), '손바닥이 닿은 채 길 긋기');
  await back(); await click(pad, '짝 잇기'); await pad.waitForTimeout(100); const l = await mid('[data-zn="00"]'), r = await mid('[data-zn="10"]');
  await F([['down', 9, 560, 740], ['down', 1, ...l], ['move', 1, 500, 300], ['move', 1, ...r], ['up', 1], ['up', 9]]); check(await pad.locator('.got').count() === 2, '손바닥이 닿은 채 짝 잇기');
  await back(); await click(pad, '점 잇기'); await pad.waitForTimeout(100); const k = await pad.locator('[data-zp]').count(), d = []; for (let i = 0; i < k; i++) d.push(await mid(`[data-zp="${i}"]`));
  const ink = () => pad.evaluate(() => { const c = document.querySelector('[data-zl="done"]'), a = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < a.length; i += 4) if (a[i] > 100) n++; return n; });
  await F([['down', 1, ...d[0]], ['move', 1, d[0][0] + (d[1][0] - d[0][0]) * .5, d[0][1] + (d[1][1] - d[0][1]) * .5]]); check(await ink() > 2000, '점 사이에서도 손가락을 따라 선이 보인다');
  await F([...d.slice(1).map((x) => ['move', 1, x[0] + (x[0] - 400) * .02, x[1]]), ['move', 1, ...d[0]], ['up', 1]]); check(await pad.locator('.ze').count() === 1, '점 잇기 끝까지');
  assert.deepEqual(errs, []); assert.deepEqual(bad, []); console.log(`손 흉내 시험 ${n}개 통과`);
} finally { await s.close(); }
process.exit(0);
