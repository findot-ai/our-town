/* 소개 영상과 설정 영상을 가짜 가족으로 찍는다(1080x1920, 소리 없음): npm run demo 뒤에 node scripts/film.mjs [reel|setup]. ffmpeg이 있어야 한다 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { serve } from '../test/server.mjs';
const O = process.env.OUT || 'dist-film', T = { html: 'text/html', js: 'text/javascript', wasm: 'application/wasm', json: 'application/json' }; mkdirSync(O, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const CSS = `*{box-sizing:border-box}body.film{margin:0;background:linear-gradient(#0f2a42,#1c5468)!important;height:1920px;overflow:hidden}.film header,.film #hint,.film #unturn{display:none!important}
.film #cap{position:fixed;left:60px;right:60px;top:250px;height:220px;display:flex;align-items:center;justify-content:center;text-align:center;font:800 68px/1.28 Inter,"Noto Sans KR","Noto Sans CJK KR",sans-serif;color:#fff;word-break:keep-all;white-space:pre-line;transition:opacity .25s,transform .25s;z-index:20}#cap:before{content:'';position:absolute;left:-60px;right:-60px;top:-260px;bottom:-14px;background:#10304a;opacity:0;z-index:-1;transition:opacity .4s}.film[data-s=hook] #cap:before{opacity:.92}#cap.no{opacity:0;transform:translateY(18px)}
.film main{display:block!important;position:static!important;padding:0!important}.film #pw,.film #hw,.film .dev{position:fixed!important;visibility:visible!important;z-index:5!important;overflow:hidden;border:20px solid #0a1520;box-shadow:0 30px 70px rgba(0,0,0,.45);transition:transform .55s cubic-bezier(.3,.8,.3,1),opacity .4s;margin:0!important;background:#dff0f7}
.film #pw{left:14px!important;top:520px!important;width:1052px!important;height:799px!important;border-radius:44px!important}.film #pad{transform:scale(.988)!important}
.film #hw,.film .dev{left:175px!important;top:500px!important;width:730px!important;height:1060px!important;border-radius:70px!important}.film #phone,.film .dev iframe{width:390px!important;height:577px!important;transform:scale(1.77)!important;transform-origin:0 0;border:0}
.film[data-s=hook] #pw{transform:scale(2.35);transform-origin:27% 47%}.film[data-s=hook] #hw{transform:translateX(1100px);opacity:0}.film #pw{transform-origin:27% 47%}.film[data-s=end] #pw{transform-origin:50% 50%}.film[data-s=pad] #hw{transform:translateX(1100px);opacity:0}.film[data-s=phone] #pw{transform:translateX(-1100px);opacity:0}.film[data-s=end] #pw{transform:translateY(120px) scale(.86)}.film[data-s=end] #hw{transform:translateX(1100px);opacity:0}
#foot{position:fixed;left:0;right:0;bottom:270px;text-align:center;font:600 34px/1.5 Inter,"Noto Sans KR","Noto Sans CJK KR",sans-serif;color:#cfe3ec;white-space:pre-line}
.film .dev{height:1240px!important}.film .dev iframe{height:679px!important}
#dot{position:fixed;left:0;top:0;width:84px;height:84px;margin:-42px;border-radius:42px;background:rgba(255,255,255,.55);border:5px solid #fff;box-shadow:0 0 0 3px rgba(10,30,50,.35);z-index:30;transition:transform .5s cubic-bezier(.4,0,.2,1),opacity .25s;opacity:0;pointer-events:none}#dot.tap{background:#ffd34d}`;
// 화면이 바뀔 때마다 받은 그림을 실제 시간대로 이어 붙인다
async function film(p, name, run) {
  const dir = `${O}/${name}`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const c = await p.context().newCDPSession(p), L = []; c.on('Page.screencastFrame', (f) => { const n = `${String(L.length).padStart(5, '0')}.jpg`; writeFileSync(`${dir}/${n}`, Buffer.from(f.data, 'base64')); L.push([n, f.metadata.timestamp]); c.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  await c.send('Page.startScreencast', { format: 'jpeg', quality: 93, maxWidth: 1080, maxHeight: 1920, everyNthFrame: 1 }); await run(); const end = Date.now() / 1000; await c.send('Page.stopScreencast');
  writeFileSync(`${dir}/l.txt`, L.map(([n, t], i) => `file '${n}'\nduration ${Math.max(.001, (L[i + 1] ? L[i + 1][1] : end) - t).toFixed(4)}`).join('\n') + `\nfile '${L[L.length - 1][0]}'\n`);
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', `${dir}/l.txt`, '-vf', `setpts=PTS/${name === 'reel' ? 1.25 : 1},fps=30,scale=1080:1920:flags=lanczos,format=yuv420p`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-movflags', '+faststart', `${O}/${name}.mp4`], { encoding: 'utf8' });
  if (r.status) throw new Error(r.stderr); rmSync(dir, { recursive: true }); console.log(name, L.length, '장', (end - L[0][1]).toFixed(1), '초');
}
const stage = async (p) => { await p.addStyleTag({ content: CSS }); await p.evaluate(() => { document.body.classList.add('film'); document.body.insertAdjacentHTML('beforeend', '<div id="cap" class="no"></div><div id="foot"></div><div id="dot"></div>'); }); };
const tools = (p) => {
  const cap = async (t, s) => { await p.evaluate(([t, s]) => { const c = document.querySelector('#cap'); c.className = 'no'; if (s) document.body.dataset.s = s; setTimeout(() => { c.textContent = t; c.className = ''; }, 260); }, [t, s]); await wait(620); };
  const at = async (x, y) => { await p.evaluate(([x, y]) => { const d = document.querySelector('#dot'); d.style.opacity = 1; d.style.transform = `translate(${x}px,${y}px)`; }, [x, y]); await wait(560); await p.evaluate(() => { const d = document.querySelector('#dot'); d.classList.add('tap'); d.style.transform += ' scale(.78)'; }); await wait(110); };
  const off = () => p.evaluate(() => { const d = document.querySelector('#dot'); d.classList.remove('tap'); d.style.opacity = 0; });
  const tap = async (l) => { await l.first().evaluate((e) => { const q = e.getBoundingClientRect(); if (q.top < 20 || q.bottom > innerHeight - 20) e.scrollIntoView({ block: 'center', behavior: 'smooth' }); }); await wait(320); const q = await l.first().boundingBox(); await at(q.x + q.width / 2, q.y + q.height / 2); await l.first().click(); await off(); }, xy = async (x, y) => { await at(x, y); await p.mouse.click(x, y); await off(); };
  return { cap, tap, xy };
};
async function reel() {
  const P = 4472; createServer((q, r) => { let p = q.url.split('?')[0]; if (p === '/') p = '/index.html'; const f = 'dist-demo' + p; if (!existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', T[f.split('.').pop()] || 'application/octet-stream'); r.end(readFileSync(f)); }).listen(P);
  const p = await (await B.newContext({ viewport: { width: 1080, height: 1920 }, hasTouch: true, locale: 'ko-KR', timezoneId: 'Asia/Seoul' })).newPage(); p.setDefaultTimeout(6000); await p.goto(`http://localhost:${P}/`); await p.waitForSelector('body.on');
  const A = p.frameLocator('#pad'), H = p.frameLocator('#phone'), nav = (t) => A.locator('nav button', { hasText: t }), { cap, tap, xy } = tools(p);
  // 소원이 3개 남은 상태에서 시작해 부모가 확인하면 이뤄지게 한다. 모은 스티커는 집 한 채 값으로 맞춘다
  await p.evaluate(async () => { await window.town.rpc('home_act', { p_do: 'season', p: { on: false } }); await window.town.db.exec("update town.wish set base = base - 9 where title = '놀이공원 가기'"); for (const f of document.querySelectorAll('iframe')) f.contentDocument.dispatchEvent(new Event('visibilitychange')); });
  await stage(p); await p.evaluate(() => { document.body.dataset.s = 'hook'; }); await A.getByText('57/60').first().waitFor(); await wait(900);
  const foot = (t) => p.evaluate((t) => { document.querySelector('#foot').textContent = t; }, t); await foot('화면은 예시 가족이에요'); await cap(CAP[0]); await wait(400);
  await film(p, 'reel', async () => {
    await wait(2000); await p.evaluate(() => { document.body.dataset.s = 'pad'; }); await wait(1500);
    await tap(nav('할 일')); await cap(CAP[1]); await tap(A.locator('button', { hasText: '다 했어요!' })); await wait(2000);
    await cap(CAP[2]); await tap(nav('마을')); await wait(500); await tap(A.locator('button', { hasText: '건물 짓기' })); await wait(500); await tap(A.locator('[data-buy]').first()); await wait(400);
    { const r = await A.locator('.land').boundingBox(), z = .988, N = (await p.evaluate(async () => (await window.town.rpc('pad_state', { p_token: window.town.token })).kids[0].land)), W = r.width / z, h = r.height / z, q = 130, t = Math.min((W - 20) / (N * 2), (h - q) / (N + .9)) * .98, x = 3, y = 5; await xy(r.x + (W / 2 + (x - y) * t) * z, r.y + (q * .78 + (h - q - t * (N + .8)) / 2 + (x + y + 1) * t / 2) * z); } await wait(2300);
    await tap(nav('홈')); await cap(CAP[3]); await tap(A.locator('.fr [data-v="flow"]')); await wait(500); await tap(A.locator('button', { hasText: '했어요!' })); await wait(700); await tap(A.locator('button', { hasText: '했어요!' })); await wait(900);
    await cap(CAP[4]); await tap(nav('배우기')); await wait(900); await tap(A.locator('.seg button', { hasText: '도담' })); await wait(700); await tap(A.locator('button', { hasText: '따라 쓰기' })); await wait(1700);
    await cap(CAP[5], 'phone'); await wait(500); await tap(H.locator('button', { hasText: '스티커 2개 주기' })); await wait(900);
    await cap(CAP[6], 'pad'); await wait(1900); await tap(A.locator('[data-x]')); await tap(nav('마을')); await tap(A.locator('.seg button', { hasText: '하린' })); await wait(200);
    await foot('설치 방법을 보내드릴게요\n팔로우해 두시면 다음에 만드는 것도 볼 수 있어요'); await cap(CAP[7], 'end'); await wait(3400);
  });
}
async function setup() {
  const P = 4473, s = await serve(P, true); s.o.les = true; const code = /(\d{4}) (\d{4})/.exec((await s.db.query('select town.start_code() as r')).rows[0].r).slice(1).join('');
  const p = await (await s.b.newContext({ viewport: { width: 1080, height: 1920 }, hasTouch: true, locale: 'ko-KR', timezoneId: 'Asia/Seoul' })).newPage(); p.setDefaultTimeout(6000); await p.route('**/stage', (x) => x.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><body style="margin:0"><div class="dev"><iframe src="/phone"></iframe></div></body>' })); await p.goto(`http://localhost:${P}/stage`); await stage(p);
  const F = p.frameLocator('iframe'), { cap, tap } = tools(p), nx = F.locator('[data-nu="next"]'), type = async (q, t) => { await tap(F.locator(q)); await F.locator(q).pressSequentially(t, { delay: 90 }); await wait(200); }; await F.getByText('마을을 열어').waitFor(); await wait(400);
  await p.evaluate(() => { const d = document.querySelector('iframe').contentDocument, fix = () => d.querySelectorAll('b.cp').forEach((e) => { if (/^http:\/\/localhost/.test(e.textContent)) { e.textContent = 'https://내앱.내계정.workers.dev'; e.style.fontSize = '15px'; } }); new MutationObserver(fix).observe(d.body, { childList: true, subtree: true }); fix(); });
  await film(p, 'setup', async () => {
    await cap('폰에서 앱 주소 뒤에\n/phone을 붙여 열어요'); await wait(1700);
    await cap('설치를 마치면 나오는\n번호 8자리를 넣어요'); await type('#nc', code); await type('#nm', '엄마'); await wait(500); await tap(nx); await F.getByText('누가 살까요?').waitFor();
    await cap('아이 이름과\n나이를 골라요'); await type('#nk', '하린'); await tap(F.locator('[data-nu="lv"][data-i="10"]')); await wait(900); await tap(F.locator('[data-nu="more"]')); await type('#nk', '도담'); await tap(F.locator('[data-nu="lv"][data-i="5"]')); await wait(900); await tap(nx);
    await cap('쓰지 않을 기능은\n꺼 두세요'); await wait(1300); await tap(nx); await cap('첫 할 일은\n나이에 맞춰 골라져요'); await wait(1500); await tap(nx);
    await cap('함께 쓸 어른은\n이름만 넣어요'); await type('#na', '아빠'); await tap(F.locator('[data-nu="open"]')); await F.locator('output').waitFor();
    await p.evaluate(() => { const d = document.querySelector('iframe').contentDocument; const t = d.querySelector('#toast'); if (t) t.style.visibility = 'hidden'; });
    await cap('이 번호를 아이패드에\n누르면 끝이에요'); await wait(2600);
  });
}
const CAP = JSON.parse(readFileSync('scripts/film.json', 'utf8'));
let pw; try { pw = (await import('playwright')).default; } catch { pw = (await import('node:module')).createRequire('/')('playwright'); }
const B = await pw.chromium.launch(), w = process.argv[2]; if (w !== 'setup') await reel(); if (w !== 'reel') await setup(); process.exit(0);
