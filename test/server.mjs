/* 시험용 서버: 화면 파일, Supabase 로그인과 함수 부르기(진짜 Postgres), 실시간 연결 */
import worker from '../worker/index.js';
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { mock } from './mock.mjs';
import { DAD, MOM, OTHER, open } from './db.mjs';
export async function serve(P, bare) {
const real = globalThis.fetch; globalThis.fetch = (u, x) => (String(u).startsWith('https://web.push.apple.com/') ? (o.sent.push([String(u), x]), Promise.resolve(new Response(null, { status: o.code }))) : String(u).startsWith('https://calendar.google.com/') ? (o.hits++, Promise.resolve(new Response(o.ics || '없음', { status: o.ics ? 200 : 404 }))) : real(u, x));
const o = { sent: [], code: 201, key: '', ics: '', hits: 0, down: false, gOn: false, who: 'signup_disabled' };
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { pw = createRequire('/')('playwright'); }
const { db, rpc, on } = await open(bare), m = mock();
const U = { dad: DAD, mom: MOM, other: OTHER }, b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const T = { html: 'text/html', js: 'text/javascript', png: 'image/png', webmanifest: 'application/manifest+json', wav: 'audio/wav', mp3: 'audio/mpeg' };
const srv = createServer(async (q, r) => {
  let p = q.url.split('?')[0], body = ''; for await (const c of q) body += c;
  const js = (v, s = 200) => { r.statusCode = s; r.setHeader('content-type', 'application/json'); r.end(JSON.stringify(v)); };
  if (p === '/config.json') return js({ url: `http://localhost:${P}`, key: 'sb_publishable_test' });
  if (p === '/auth/v1/settings') return js({ external: { google: o.gOn } });
  if (p === '/auth/v1/logout') { r.statusCode = 204; return r.end(); }
  // Google 화면 대신 고른 사람으로 바로 돌려보낸다
  if (p === '/auth/v1/authorize') { const a = new URL(q.url, 'http://x').searchParams; assert.equal(a.get('provider'), 'google'); assert.ok(a.get('code_challenge')); assert.equal(a.get('redirect_to'), `http://localhost:${P}/phone`); r.statusCode = 302; r.setHeader('location', a.get('redirect_to') + (U[o.who] ? '?code=' + o.who : `?error=access_denied&error_code=${o.who}`)); return r.end(); }
  if (p === '/auth/v1/token') { const g = JSON.parse(body), id = U[g.auth_code]; assert.match(q.url, /grant_type=pkce/); assert.ok(g.code_verifier);
    const exp = Math.floor(Date.now() / 1000) + 3600; return js({ access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: id, exp, role: 'authenticated' })}.x`, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'r', user: { id, email: g.auth_code + '@example.com', aud: 'authenticated' } }); }
  if (p.startsWith('/rest/v1/rpc/')) { if (o.down) return js({}, 503); const a = q.headers.authorization, uid = a ? JSON.parse(Buffer.from(a.split('.')[1], 'base64url')).sub : null;
    assert.equal(q.headers.apikey, 'sb_publishable_test'); try { return js(await rpc(uid, p.slice(13), JSON.parse(body))); } catch (e) { return js({ code: e.code || 'X', message: e.message }, 400); } }
  // 캘린더는 진짜 Worker 코드로 읽는다. 구글 대신 o.ics를 준다
  if (p === '/cal') { const w = await worker.fetch(new Request(`http://localhost:${P}/cal`, { method: q.method, headers: q.headers, body }), { SUPABASE_URL: `http://localhost:${P}`, SUPABASE_KEY: 'sb_publishable_test' }); return js(await w.json(), w.status); }
  if (p === '/push') { const w = await worker.fetch(new Request(`http://localhost:${P}/push`, { method: 'POST' }), { SUPABASE_URL: `http://localhost:${P}`, SUPABASE_KEY: 'sb_publishable_test', PUSH_KEY: o.key }); return js(await w.json()); }
  if (p === '/') p = '/index.html'; if (p === '/phone') p = '/phone.html';
  if (p === '/lessons.json') { r.setHeader('content-type', 'application/json'); return r.end(o.les ? readFileSync('dist/lessons.json') : '[]'); } // 다른 시험이 글 때문에 흔들리지 않게 켤 때만 싣는다
  const f = 'dist' + p; if (!existsSync(f)) { r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', T[f.split('.').pop()]); r.end(readFileSync(f));
});
// 실시간 연결은 같은 주소로 들어오므로 가짜 서버로 넘긴다
srv.on('upgrade', (q, s, h) => m.upgrade(q, s, h));
srv.listen(P);
const b = await pw.chromium.launch(), errs = [], over = [], shots = process.env.SHOTS; let c = 0;
const watch = (p) => { p.setDefaultTimeout(5000); p.on('pageerror', (e) => errs.push(process.env.STACK ? e.stack.slice(0, 600) : e.message)); return p; };
// 넘침 검사: 화면 밖으로 나간 글과 버튼, 안에서 넘친 상자
const snap = async (p, name) => { await p.waitForTimeout(120); const o = await p.evaluate(() => { const W = innerWidth, H = innerHeight, pad = W > 600, r = []; document.querySelectorAll('#app button,#app b,#app small,#app span,#app strong,#app input').forEach((e) => { const x = e.getBoundingClientRect(); if (!x.width) return; if (x.right > W + 1 || x.left < -1 || (pad && (x.bottom > H + 1 || x.top < -1))) r.push(e.textContent.slice(0, 20)); if (e.tagName === 'BUTTON' && e.scrollWidth > e.clientWidth + 2) r.push('안 넘침:' + e.textContent.slice(0, 20)); }); if (document.documentElement.scrollWidth > W) r.push('가로 스크롤'); return r; }); if (o.length) over.push(name + ': ' + o.join(' | ')); if (shots) await p.screenshot({ path: `${shots}/${String(++c).padStart(2, '0')}-${name}.png` }); };
return { o, db, on, rpc, m, b, pw, watch, snap, errs, over, close: async () => { await b.close(); m.close(); srv.close(); } };
}
export const see = (p, t) => p.waitForFunction((x) => document.body.innerText.includes(x), t);
export const click = (p, t) => p.locator('button', { hasText: t }).first().click();
export const tab = (p, t) => p.locator('nav button', { hasText: t }).click();
export const plan = async (p, t) => { await tab(p, '계획'); await p.locator('.seg button', { hasText: t }).click(); };
export const kid = async (p, n) => { await tab(p, '오늘'); await p.locator('.vil').nth(n).click(); };
