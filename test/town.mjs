/* 마을 키우기: 고르고, 짓고, 높이고, 옮기고, 껐다 켠다 */
import assert from 'node:assert/strict';
import { DAD } from './db.mjs';
import { click, see, serve, tab } from './server.mjs';
const P = 4330, s = await serve(P), { db, rpc, b, watch, snap, errs, over } = s;
let n = 0; const ok = (t) => { n++; console.log('통과:', t); };
try {
  const { code, kids } = await rpc(DAD, 'home_act', { p_do: 'code', p: {} }), { token } = await rpc(null, 'pad_pair', { p_code: code });
  await rpc(null, 'pad_act', { p_token: token, p_do: 'tribe', p: { kid: kids[0].id, tribe: 'dino' } }); await rpc(null, 'pad_act', { p_token: token, p_do: 'tribe', p: { kid: kids[1].id, tribe: 'sea' } });
  await db.query('insert into town.star (kid, n) values ($1, 9), ($2, 100)', [kids[0].id, kids[1].id]);
  const c = await b.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true }); await c.addInitScript((t) => { if (!localStorage['town.token']) localStorage['town.token'] = t; }, token);
  const pad = watch(await c.newPage()); await pad.goto(`http://localhost:${P}/`); await see(pad, '첫째');
  const st = () => pad.evaluate(() => JSON.parse(localStorage['town.state']).kids), until = (i, f) => pad.waitForFunction(([i, f]) => new Function('k', 'return ' + f)(JSON.parse(localStorage['town.state']).kids[i]), [i, f]);
  // 칸 가운데의 화면 위치. engine.js의 투영과 같은 식
  const cell = async (x, y, z = 0) => { const r = await pad.locator('.land').boundingBox(), k = (await st())[await pad.evaluate(() => Number(document.querySelector('[data-i]').dataset.i))], W = r.width, H = r.height, N = k.land, p = 130, T = Math.min((W - 20) / (N * 2), (H - p) / (N + .9)) * .98; return [r.x + W / 2 + (x - y) * T, r.y + p * .78 + (H - p - T * (N + .8)) / 2 + (x + y + 1) * T / 2 - z * T]; };
  const hit = async (x, y, z) => pad.mouse.click(...await cell(x, y, z));
  await tab(pad, '마을'); await see(pad, '건물 짓기'); await snap(pad, 'town0'); await click(pad, '건물 짓기'); await see(pad, '화산'); await see(pad, '31개 더 모아요'); await snap(pad, 'shop-big');
  await pad.locator('[data-buy="4"]').click(); await see(pad, '31개를 더 모으면'); assert.equal(await pad.locator('.ask').count(), 0); ok('모자라면 몇 개 더 필요한지 알려 줌');
  await pad.locator('[data-buy="1"]').click(); await see(pad, '어디에 지을까'); await snap(pad, 'put'); await hit(0, 0); await pad.waitForTimeout(200); assert.equal((await st())[0].builds.length, 1); await hit(2, 1); await until(0, 'k.builds.length===2'); const v = (await st())[0]; assert.deepEqual([v.bal, v.builds[1].x, v.builds[1].y], [1, 2, 1]); await see(pad, '뼈 움막 완성!'); ok('고른 칸에 지음');
  await pad.locator('[data-kid="1"]').click(); assert.equal(await pad.locator('#toast.on').count(), 0); await click(pad, '건물 짓기'); assert.equal(await pad.locator('[data-buy]').count(), 3); await snap(pad, 'shop-small'); await click(pad, '다른 건물'); await pad.locator('[data-buy="4"]').click(); await hit(1, 3); await until(1, 'k.builds.length===2'); ok('미취학 아이는 건물이 3개씩');
  await hit(1, 3, .5); await see(pad, '바다 왕궁'); await see(pad, '1단계'); await snap(pad, 'sel'); await click(pad, '높이기'); await until(1, 'k.builds[1].l===2'); await see(pad, '2단계'); assert.equal((await st())[1].bal, 16); assert.ok(await pad.locator('[data-up]').isDisabled()); ok('지붕을 눌러도 골라지고 높아짐');
  await click(pad, '옮기기'); await hit(3, 0); await until(1, 'k.builds[1].x===3&&k.builds[1].y===0'); assert.equal((await st())[1].bal, 16); ok('옮기기');
  await click(pad, '건물 짓기'); await pad.locator('[data-buy="2"]').click(); await hit(0, 4); await until(1, 'k.builds.length===3'); await pad.waitForTimeout(3200); await snap(pad, 'town-sea');
  s.o.down = true; await click(pad, '건물 짓기'); await db.query('insert into town.star (kid, n) values ($1, 50)', [kids[1].id]); s.o.down = false; await pad.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await until(1, 'k.bal===51'); assert.equal(await pad.locator('[data-buy]').count(), 3); ok('고르는 중에 스티커가 와도 화면이 닫히지 않음');
  { await click(pad, '닫기'); const l = () => pad.locator('.mv').evaluateAll((x) => x.map((c) => c.style.transform)); const a = await l(); assert.ok(a.length >= 6 && a.length <= 7); assert.ok(await pad.locator(".fr1.air").count() >= 1); await pad.waitForFunction((o) => JSON.stringify([].map.call(document.querySelectorAll('.mv'), (c) => c.style.transform)) !== o, JSON.stringify(a), { timeout: 20000 });
    // 움직이는 중이거나 건물 뒤에 있으면 다시 눌러 본다
    let hitF = false; for (let i = 0; i < 20 && !hitF; i++) { const r = await pad.locator('.fr1:not(.air)').first().boundingBox(); await pad.mouse.click(r.x + r.width / 2, r.y + r.height * .55); hitF = await pad.locator('.tk1 .tx1 b').count() > 0; if (!hitF) { if (await pad.locator('.lv .cl', { hasText: '닫기' }).count()) await click(pad, '닫기'); await pad.waitForTimeout(400); } } assert.ok(hitF); await snap(pad, 'friends'); await pad.locator('.nothing, #win [data-x]').first().click({ timeout: 300 }).catch(() => {}); await pad.locator('.tk1 .b2').last().click(); await see(pad, '건물 짓기'); ok('건물 수만큼 친구가 와서 돌아다니고, 누르면 이야기를 건넴'); }
  const a = await st(); await pad.reload(); await see(pad, '첫째'); assert.deepEqual((await st()).map((k) => k.builds), a.map((k) => k.builds)); await pad.waitForTimeout(300); await snap(pad, 'home-town'); ok('껐다 켜도 건물이 그 자리에');
  assert.deepEqual(errs, []); assert.deepEqual(over, []); ok('화면 오류와 넘침 0'); console.log(`마을 시험 ${n}개 통과`);
} finally { await s.close(); }
process.exit(0);
