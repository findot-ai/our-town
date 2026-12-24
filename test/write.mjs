/* 따라 쓰기: 숫자와 자음, 모음을 모두 써 본다 */
import assert from 'node:assert/strict';
import { DAD } from './db.mjs';
import { click, see, serve, tab } from './server.mjs';
const P = Number(process.env.PT) || 4410, s = await serve(P), { rpc, b, watch, snap, errs, over } = s;
let n = 0; const ok = (t) => { n++; console.log('통과:', t); };
try {
  const { code, kids } = await rpc(DAD, 'home_act', { p_do: 'code', p: {} }), { token } = await rpc(null, 'pad_pair', { p_code: code });
  for (const [i, t] of ['dino', 'sea'].entries()) await rpc(null, 'pad_act', { p_token: token, p_do: 'tribe', p: { kid: kids[i].id, tribe: t } });
  const c = await b.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true }); await c.addInitScript((t) => { if (!localStorage['town.token']) localStorage['town.token'] = t; speechSynthesis.speak = () => {}; }, token);
  const pad = watch(await c.newPage()); await pad.goto(`http://localhost:${P}/`); await see(pad, '첫째'); await tab(pad, '배우기'); await pad.locator('[data-kid="1"]').click(); await click(pad, '따라 쓰기');
  // 단계마다 두 묶음씩, write.js의 획 자리를 그대로 읽어 손가락 움직임으로 바꾼다
  const { WK, strokes, stageOf } = await import('../src/write.js'), { even } = await import('../src/lines.js');
  const draw = (pts) => pad.evaluate((pts) => { const el = document.querySelector('.sqr canvas'), go = (t, q) => { const p = new Touch({ identifier: 1, target: el, clientX: q[0], clientY: q[1] }); (el.isConnected ? el : document).dispatchEvent(new TouchEvent(t, { bubbles: true, cancelable: true, touches: t === 'touchend' ? [] : [p], changedTouches: [p] })); }; go('touchstart', pts[0]); pts.slice(1).forEach((q) => go('touchmove', q)); go('touchend', pts[pts.length - 1]); }, pts);
  const line = (p, z) => even(p, 600, 600).filter((q, j) => j % 4 === 0 || j === 159).map((q) => [z.x + q[0] * z.width, z.y + q[1] * z.height]), kid = kids[1].id, ink = () => s.db.query('select c, n, good from town.ink where kid = $1', [kid]).then((r) => r.rows);
  const again = () => pad.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await see(pad, '무엇을 써 볼까?'); await see(pad, '1단계 · 모음'); await snap(pad, 'w-pick'); let star = 0;
  for (const set of ['num', 'han']) for (const [si, [name, all]] of WK[set][2].entries()) {
    // 앞 단계를 다 익힌 것으로 만들면 다음 단계가 저절로 열린다
    if (si) { await s.db.query(`insert into town.ink (kid, c, n, good, day) select $1, x, 3, 2, town.today() from unnest($2::text[]) x on conflict on constraint ink_pkey do update set n = 3, good = 2`, [kid, WK[set][2][si - 1][1]]); await again(); await see(pad, `${si + 1}단계 · ${name}`); if (si === 3) await snap(pad, `w-pick-${set}`); }
    await pad.locator(`[data-wg="${set}"]`).click(); await see(pad, `쓰기 · ${name}`);
    // 모음 ㅜ와 글자 우는 이름이 같다. 모음에는 아래에 예시 낱말이 있다
    for (let i = 0; i < 6; i++) {
      const z = await pad.locator('.sqr').boundingBox(), t = await pad.evaluate(() => document.querySelector('.ws strong').textContent), w = await pad.locator('.wd').count(), cand = [].concat(...WK[set][2].map((x) => x[1])), { label, under } = await import('../src/write.js'), sub = await pad.locator('.ws > b').count(), ch = cand.find((c) => label({ set, ch: c }) === t && (set === 'num' || !sub === !under({ ch: c })));
      if (!i) { const q = line(strokes(w ? ch[0] : ch)[0][0], z); await draw(q.slice(0, Math.floor(q.length / 2))); await snap(pad, `w-${set}${si}-half`); }
      for (const [u, c] of (w ? ch.split('') : [ch]).entries()) { if (u) await pad.waitForFunction((u) => { const l = document.querySelectorAll('.wd i'); return l[u] && l[u].className === 'on'; }, u); for (const p of strokes(c)[0]) await draw(line(p, z)); }
      await pad.locator('.ws .do').waitFor(); await snap(pad, `w-${set}${si}-${i}`); if (await pad.locator('.ws [data-wg]').count()) break; await pad.locator('.ws .do').click();
    }
    await pad.locator('.ws [data-wg]').waitFor(); await pad.waitForFunction(() => localStorage['town.wr'] === undefined || Object.values(JSON.parse(localStorage['town.wr'])).every((l) => !l.length)); if (!star++) await see(pad, '1개를 받았어요'); await click(pad, '다른 것 쓰기');
  }
  assert.equal((await s.db.query(`select count(*)::int n from town.star where kid = $1 and kind = 'write'`, [kid])).rows[0].n, 1); ok('숫자 네 단계와 한글 다섯 단계, 익히면 다음 단계, 스티커는 하루 1개');
  // 모든 글자의 획이 화면 안에 있고 굵기가 읽을 만한지
  for (const set of ['num', 'han']) for (const [, all] of WK[set][2]) for (const x of all) for (const c of set === 'num' || x.length === 1 ? [x] : x.split('')) for (const p of strokes(c)[0]) for (const q of p) assert.ok(q[0] >= .04 && q[0] <= .98 && q[1] >= .04 && q[1] <= .96, x + q);
  assert.equal(stageOf('num', {}, 0), 0); assert.equal(stageOf('num', {}, 3), 2); console.log('쓸 수 있는 것', [].concat(...['num', 'han'].flatMap((x) => WK[x][2].map((y) => y[1]))).length);
  // 부모 폰: 무엇을 익혔는지 보고 단계를 고른다
  const ph = watch(await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage()); s.o.gOn = true; s.o.who = 'dad'; await ph.goto(`http://localhost:${P}/phone`); await click(ph, 'Google로 로그인'); await tab(ph, '배우기'); await click(ph, '둘째'); await see(ph, '따라 쓰기'); await see(ph, '지금 4단계 · 51부터 100까지'); await ph.locator('h2:has-text("따라 쓰기")').scrollIntoViewIfNeeded(); await ph.screenshot({ path: (process.env.SHOTS || '/tmp') + '/98-ink.png', fullPage: true });
  await ph.locator('[data-stg="num,1"]').click(); await see(ph, '지금 1단계 · 0부터 9까지'); await see(pad, '1단계 · 0부터 9까지'); await ph.locator('[data-stg="num,0"]').click(); await see(ph, '지금 4단계 · 51부터 100까지'); ok('부모가 익힌 것을 보고 단계를 고르거나 자동으로 둠');
  const big = await rpc(null, 'pad_act', { p_token: token, p_do: 'study', p: { kid: kids[0].id, kind: 'write', wr: [], fin: true } }); assert.equal(big.err, 'what'); assert.ok((await ink()).every((x) => x.good <= x.n));
  assert.deepEqual(errs, []); assert.deepEqual(over, []); ok('화면 오류와 넘침 0'); console.log(`따라 쓰기 시험 ${n}개 통과`);
} catch (e) { console.log('여기서 멈춤', errs, over); if (process.env.SHOTS) for (const [i, p] of b.contexts().flatMap((x) => x.pages()).entries()) await p.screenshot({ path: `${process.env.SHOTS}/fail${i}.png` }); throw e; } finally { await s.close(); }
process.exit(0);
