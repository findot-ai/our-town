/* 구조 그림: docs/img/how.png. node scripts/how.mjs (Playwright 필요) */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const img = (f) => `data:image/png;base64,${readFileSync('docs/img/' + f).toString('base64')}`;
const html = `<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box;margin:0}body{font:26px/1.45 Inter,"Noto Sans KR","Noto Sans CJK KR",sans-serif;color:#14304a;word-break:keep-all}
#g{width:1200px;height:1190px;position:relative;background:#dff1f7}.c{position:absolute;background:#fff;border-radius:26px;padding:24px 28px}.c h2{font-size:34px;line-height:1.25}.c p{color:#40586b;margin-top:6px}.c small{display:block;font-size:24px;color:#40586b}
.d{background:#14304a;color:#fff}.d p,.d small{color:#cfe2ec}.c img{display:block;border-radius:12px;margin:0 auto 14px}svg{position:absolute;left:0;top:0}.t{position:absolute;font-weight:700;font-size:24px;color:#14304a;text-align:center;line-height:1.3}</style>
<div id="g"><svg width="1200" height="1190" fill="none" stroke-width="7"><defs>${[['r', '#e2503c'], ['b', '#2f74ea']].map(([i, c]) => `<marker id="${i}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${c}"/></marker>`).join('')}</defs>
${[310, 890].map((x) => `<path d="M${x} 468V566" stroke="#e2503c" marker-end="url(#r)" marker-start="url(#r)"/><path d="M${x} 958V868" stroke="#2f74ea" marker-end="url(#b)"/>`).join('')}<rect x="24" y="576" width="1152" height="282" rx="32" fill="#c3dfea"/></svg>
<div class="c" style="left:40px;top:40px;width:540px;height:420px"><img src="${img('pad-home.png')}" width="350"><h2>거실 아이패드</h2><p>아이가 할 일, 마을, 배우기</p></div>
<div class="c" style="left:620px;top:40px;width:540px;height:420px;display:flex;align-items:center"><img src="${img('phone-today.png')}" height="360" style="margin:0 26px 0 0"><div><h2>부모 폰</h2><p>확인하고, 할 일과 소원을 정하기</p></div></div>
<div class="t" style="left:40px;top:592px;width:1120px">두 화면이 함께 씁니다. 한쪽에서 누르면 다른 쪽도 바뀌어요</div>
<div class="c d" style="left:44px;top:646px;width:546px;height:190px"><h2>Cloudflare</h2><p>앱 화면을 보내 주고, 캘린더를 읽고, 폰 알림을 보내요</p></div>
<div class="c d" style="left:610px;top:646px;width:546px;height:190px"><h2>Supabase</h2><p>할 일, 스티커, 소원을 저장하고, 누가 들어왔는지 확인해요</p></div>
<div class="c" style="left:40px;top:966px;width:540px;height:184px"><h2>내 GitHub</h2><p>앱 코드의 내 복사본. 여기를 고치면 앱도 새로 올라가요</p></div>
<div class="c" style="left:620px;top:966px;width:540px;height:184px"><h2>Google 로그인</h2><p>초대한 어른만 부모 폰으로 들어올 수 있어요</p></div></div>`;
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 1190 } });
await p.setContent(html); await p.waitForTimeout(400); await p.locator('#g').screenshot({ path: 'docs/img/how.png' }); await b.close();
