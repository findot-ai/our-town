/* 체험판: 하위 주소(깃허브 페이지처럼)에서 열리고, 두 화면이 이어지고, 밖으로 요청이 나가지 않는다 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { pw = createRequire('/')('playwright'); }
const T = { html: 'text/html', js: 'text/javascript', wasm: 'application/wasm', json: 'application/json', png: 'image/png', sql: 'text/plain' }, P = 4490, U = `http://localhost:${P}/town/`, shots = process.env.SHOTS;
createServer((q, r) => { let p = q.url.split('?')[0]; p = p.startsWith('/town/') ? p.slice(5) : '/없음'; if (p === '/') p = '/index.html'; const f = 'dist-demo' + p; if (!existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', T[f.split('.').pop()] || 'application/octet-stream'); r.end(readFileSync(f)); }).listen(P);
const b = await pw.chromium.launch(), errs = [], out = []; let c = 0;
const open = async (o) => { const p = await (await b.newContext({ hasTouch: true, ...o })).newPage(); p.setDefaultTimeout(8000); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push(e.message)); p.on('request', (q) => { if (!q.url().startsWith(U) && !/^(blob|data):/.test(q.url())) out.push(q.url()); }); p.on('response', (r) => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url()); }); const t = Date.now(); await p.goto(U); await p.waitForSelector('body.on', { timeout: 15000 }); console.log(`여는 데 ${((Date.now() - t) / 1000).toFixed(1)}초`); return p; };
const snap = async (p, n) => { await p.waitForTimeout(500); if (shots) await p.screenshot({ path: `${shots}/${('0' + ++c).slice(-2)}-${n}.png` }); };
const F = (p) => [p.frameLocator('#pad'), p.frameLocator('#phone')], nav = (f, t) => f.locator('nav button', { hasText: t }).click();
try {
  const p = await open({ viewport: { width: 1440, height: 860 } }), [pad, ph] = F(p);
  await pad.getByText('하린').first().waitFor(); await ph.getByText('확인할 것').first().waitFor(); await snap(p, 'wide');
  await nav(pad, '할 일'); await pad.locator('button', { hasText: '다 했어요!' }).first().click(); await snap(p, 'done');
  await ph.locator('button', { hasText: /줄게요|확인|스티커/ }).first().waitFor(); const n0 = await p.locator('#n').textContent(); assert.equal(n0, '2');
  for (const t of ['일정', '마을', '약속', '배우기', '소원', '홈']) { await nav(pad, t); await pad.locator('nav .on', { hasText: t }).waitFor(); await snap(p, 'pad-' + t); }
  for (const t of ['배우기', '계획', '소원', '설정', '오늘']) { await nav(ph, t); await ph.locator('nav [aria-current]', { hasText: t }).waitFor(); await snap(p, 'ph-' + t); }
  const m = await open({ viewport: { width: 390, height: 780 }, isMobile: true }), [mp, mh] = F(m); await mp.getByText('하린').first().waitFor(); await snap(m, 'mobile'); await m.click('#turn'); await snap(m, 'turned'); await nav(mp, '할 일'); await mp.getByText('다 했어요!').first().waitFor(); await m.click('#unturn'); await m.click('[data-show="phone"]'); await mh.getByText('확인할 것').first().waitFor(); await nav(mh, '계획'); await mh.locator('nav [aria-current]', { hasText: '계획' }).waitFor(); await nav(mh, '오늘'); await mh.locator('button', { hasText: '스티커 2개 주기' }).click(); await m.waitForFunction(() => document.querySelector('#n').textContent === '1'); await snap(m, 'mobile-phone');
  assert.deepEqual(errs, []); assert.deepEqual(out, []); console.log('체험판 통과'); process.exit(0);
} catch (e) { console.log('멈춤:', e, errs, out); if (shots) for (const [i, p] of b.contexts().flatMap((x) => x.pages()).entries()) await p.screenshot({ path: `${shots}/fail${i}.png` }); process.exit(1); }
