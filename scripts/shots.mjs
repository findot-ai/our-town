/* 매뉴얼 그림을 가짜 가족으로 다시 만든다: npm run demo 뒤에 node scripts/shots.mjs
   앱 화면은 진짜 화면을 찍고, 밖의 서비스(Supabase, Google, Cloudflare) 화면은 단추 이름을 그대로 쓴 안내 그림으로 그린다 */
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { click, plan, see, serve, tab } from '../test/server.mjs';
import { GUIDE, page } from './guide.mjs';
const O = 'docs/img', T = { html: 'text/html', js: 'text/javascript', wasm: 'application/wasm', json: 'application/json' }; mkdirSync(O, { recursive: true });
const s = await serve(4470, true), { b, o, db } = s, start = async () => /(\d{4}) (\d{4})/.exec((await db.query('select town.start_code() as r')).rows[0].r).slice(1).join('');
const open = async (w, h, z) => (await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, deviceScaleFactor: z, locale: 'ko-KR', timezoneId: 'Asia/Seoul' })).newPage().then((p) => { p.setDefaultTimeout(5000); return p; });
// 눌러야 할 곳에 빨간 테두리와 번호를 붙여 찍는다. 짧은 화면은 남는 아래를 자른다
async function shot(p, n, marks = [], max = 0) {
  await p.waitForTimeout(350); if (marks.length) await p.locator(marks[0]).first().evaluate((e) => { const q = e.getBoundingClientRect(); if (q.top < 60 || q.bottom > innerHeight * 0.6) scrollBy(0, q.top - 170); });
  for (const m of marks) await p.locator(m).first().waitFor({ timeout: 4000 });
  await p.evaluate((l) => { const d = document.createElement('div'); d.id = 'mk'; document.body.appendChild(d); const t = document.querySelector('#toast'); if (t) t.style.visibility = 'hidden'; document.querySelectorAll('b,strong').forEach((e) => { if (/^http:\/\/localhost/.test(e.textContent)) { e.textContent = 'https://내앱.내계정.workers.dev'; e.style.fontSize = '16px'; } }); l.forEach((r, i) => { d.innerHTML += `<i style="position:fixed;z-index:98;left:${r.x - 4}px;top:${r.y - 4}px;width:${r.width + 8}px;height:${r.height + 8}px;border:3px solid #e0301e;border-radius:14px"></i><b style="position:fixed;z-index:99;left:${Math.max(2, r.x - 13)}px;top:${Math.max(2, r.y - 15)}px;width:28px;height:28px;border-radius:14px;background:#e0301e;color:#fff;border:2px solid #fff;box-sizing:border-box;font:700 15px/24px Inter,sans-serif;text-align:center">${i + 1}</b>`; }); }, await Promise.all(marks.map((m) => p.locator(m).first().boundingBox())));
  const v = p.viewportSize(); await p.screenshot({ path: `${O}/${n}.png`, ...(max ? { clip: { x: 0, y: 0, width: v.width, height: max } } : {}) }); await p.evaluate(() => document.querySelector('#mk').remove());
}
async function setup() {
  o.les = true; const p = await open(390, 780, 1.5), nx = '[data-nu="next"]', next = () => p.locator(nx).click(), code = await start();
  await p.goto('http://localhost:4470/phone'); await see(p, '마을을 열어');
  await p.fill('#nc', '1234 5678'); await p.fill('#nm', '엄마'); await shot(p, 'setup-1', ['#nc', '#nm', nx]); await p.fill('#nc', code); await next(); await see(p, '누가 살까요?');
  await p.fill('#nk', '하린'); await p.click('[data-nu="lv"][data-i="10"]'); await shot(p, 'setup-2', ['#nk', '.pick.ag', '[data-nu="more"]', nx]); await click(p, '아이 더 넣기'); await p.fill('#nk', '도담'); await p.click('[data-nu="lv"][data-i="5"]');
  await next(); await see(p, '무엇을 할까요?'); await shot(p, 'setup-3', ['[data-nu="feat"][data-i="cal"]', nx]); await next(); await see(p, '첫 할 일'); await shot(p, 'setup-4', ['.chips', nx]); await next(); await see(p, '함께 쓸 어른');
  await p.fill('#na', '아빠'); await shot(p, 'setup-5', ['#na', '[data-nu="open"]']); await click(p, '마을 열기'); await p.locator('output').waitFor(); await shot(p, 'setup-6', ['output']);
  // 아이패드 등록
  const pin = (await p.locator('output').innerText()).replace(/\D/g, ''), d = await open(1024, 768, 1); await d.goto('http://localhost:4470/'); await see(d, '등록해요'); for (const c of pin) await d.locator('button', { hasText: new RegExp(`^${c}$`) }).first().click();
  await d.evaluate(() => { for (const b of document.querySelectorAll('button')) if (b.textContent.trim() === '확인') b.id = 'okk'; }); await shot(d, 'pad-pair', ['#okk']); await click(d, '확인'); await see(d, '하린');
  await d.locator('nav button', { hasText: '마을' }).click(); await see(d, '어느 종족으로'); await shot(d, 'pad-tribe', ['[data-tribe="dino"]']);
  // 부모 폰에서 넣는 화면
  await see(p, '아이패드를 이었어요'); await click(p, '마을 보러'); await tab(p, '설정'); await see(p, '우리 가족'); await shot(p, 'set-family', ['[data-fam="kid"]', '[data-fam="new"]', '[data-fam="who"]']); 
  await click(p, '아이 넣기'); await p.fill('#fn', '새봄'); await p.click('[data-f="lv"][data-val="6"]'); await shot(p, 'set-kid', ['#fn', '.pick.lv', 'form .pri']); await click(p, '취소'); await p.locator('[data-fam="who"]', { hasText: '아빠' }).click(); await click(p, '번호 받기'); await p.locator('output').waitFor(); await shot(p, 'set-adult', ['output']); await p.locator('[data-back]').click();
  const q = await open(390, 780, 1.5); await q.goto('http://localhost:4470/phone'); await see(q, '번호 8자리'); await q.fill('#pc', '1234 5678'); await shot(q, 'phone-pair', ['#pc', '#pf .pri'], 560);
  await p.locator('[data-feat][data-i="cal"]').click(); await see(p, '비공개 주소'); await p.fill('#cu', 'https://calendar.google.com/calendar/ical/…/basic.ics'); await shot(p, 'set-cal', ['#cu', '[data-cal="on"]']); await p.fill('#cu', ''); await shot(p, 'set-sky', ['[data-geo]', '#al']);
  await shot(p, 'set-push', ['button:text-is("알림 열쇠 만들기")']);
  await plan(p, '할 일'); await click(p, '할 일 넣기'); await p.fill('#t', '수학 숙제'); await shot(p, 'form-task', ['#t', '.pick.kid', '.pick.icon', '.pick.stars']); await shot(p, 'form-task2', ['.pick.days', '.pick.chk', 'form .pri']); await click(p, '취소');
  await plan(p, '아침'); await p.locator('[data-flow="am"]').click(); await shot(p, 'form-flow', ['#st', '.pick.every', '.pick.stars', '.mv']); await click(p, '취소');
  await plan(p, '약속'); await click(p, '약속 넣기'); await p.locator('[data-pm="0"]').click(); await shot(p, 'form-meet', ['.pick.icon', '#t', '.pick.who']); await click(p, '취소');
  await tab(p, '소원'); await click(p, '소원 넣기'); await p.fill('#t', '놀이공원 가기'); await p.fill('#n', '60'); await shot(p, 'form-wish', ['#t', '.pick.kid', '#n', 'form .pri']); await click(p, '취소');
  await tab(p, '배우기'); await tab(p, '오늘'); await p.locator('[data-drafts]').click(); await see(p, '다른 보기'); await shot(p, 'form-lesson', ['[data-les="no"]', '[data-les="ok"]']);
}
async function app() {
  createServer((q, r) => { let p = q.url.split('?')[0]; if (p === '/') p = '/index.html'; const f = 'dist-demo' + p; if (!existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', T[f.split('.').pop()] || 'application/octet-stream'); r.end(readFileSync(f)); }).listen(4471);
  const p = await open(1486, 900, 1); await p.goto('http://localhost:4471/'); await p.waitForSelector('body.on', { timeout: 30000 });
  await p.addStyleTag({ content: '#pw,#hw{border-radius:0!important}' });
  await p.evaluate(async () => { await window.town.rpc('home_act', { p_do: 'season', p: { on: false } }); for (const f of document.querySelectorAll('iframe')) f.contentDocument.dispatchEvent(new Event('visibilitychange')); });
  const A = p.frameLocator('#pad'), H = p.frameLocator('#phone'), nav = (f, t) => f.locator('nav button', { hasText: t }).click(), cut = async (id, n) => { await p.waitForTimeout(700); await p.locator(id).screenshot({ path: `${O}/${n}.png` }); };
  await p.waitForTimeout(800); await cut('#pw', 'pad-home');
  for (const [t, n] of [['일정', 'cal'], ['할 일', 'todo'], ['마을', 'town'], ['약속', 'meet'], ['소원', 'wish'], ['배우기', 'learn']]) { await nav(A, t); await cut('#pw', 'pad-' + n); }
  await nav(A, '마을'); await A.locator('[data-wa]').click(); await p.waitForTimeout(900); await cut('#pw', 'pad-walk'); await A.locator('[data-wx]').click(); await A.locator('[data-v="trip"]').click(); await cut('#pw', 'pad-trip'); await A.locator('[data-v="town"]').first().click(); await A.locator('[data-v="play"]').click(); await cut('#pw', 'pad-play'); await nav(A, '배우기');
  await A.locator('.seg button', { hasText: '도담' }).click(); await cut('#pw', 'pad-learn-5'); await nav(A, '홈'); await A.locator('.fr [data-v="flow"]').click(); await cut('#pw', 'pad-flow');
  await nav(A, '홈'); await cut('#hw', 'phone-today'); for (const [t, n] of [['배우기', 'learn'], ['계획', 'plan'], ['소원', 'wish'], ['설정', 'set']]) { await nav(H, t); await H.locator('nav [aria-current]', { hasText: t }).waitFor({ timeout: 4000 }); await cut('#hw', 'phone-' + n); }
}
async function guide() { const p = await open(1000, 700, 1.5); for (const [n, g] of Object.entries(GUIDE)) { await p.setContent(page(g)); await p.locator('#g').screenshot({ path: `${O}/${n}.png` }); } }
await Promise.all([setup(), app(), guide()]); console.log('docs/img에 찍었어요'); process.exit(0);
