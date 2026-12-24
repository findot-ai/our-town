/* 체험판 껍데기: 브라우저 안에 DB를 켜고 가짜 가족을 넣은 뒤 두 화면을 연다 */
import { PGlite } from '@electric-sql/pglite';
import { base, calls } from './db.js';
import { MOM, PEOPLE, cal, seed, sky } from './seed.js';
const $ = (s) => document.querySelector(s), get = (f) => fetch(f).then((r) => { if (!r.ok) throw new Error(f); return r; }), wasm = async (f) => WebAssembly.compile(await (await get(f)).arrayBuffer());
const pad = $('#pad'), phone = $('#phone'), subs = new Set();
let turned = false;
function fit() {
  const w = innerWidth, wide = w >= 1000, H = innerHeight - $('header').offsetHeight - (wide ? 24 : 0), one = !wide;
  document.body.classList.toggle('wide', wide); document.body.classList.toggle('turned', turned && one);
  const s = turned && one ? Math.min(w / 768, innerHeight / 1024) : wide ? Math.min((w - 72) / (1024 + 390), H / 768) : Math.min(w / 1024, H / 768);
  $('#pw').style.width = 1024 * s + 'px'; $('#pw').style.height = 768 * s + 'px'; pad.style.transform = `scale(${s})`;
  if (turned && one) { $('#pw').style.width = 768 * s + 'px'; $('#pw').style.height = 1024 * s + 'px'; pad.style.transform = `translateX(${768 * s}px) rotate(90deg) scale(${s})`; }
  $('#turn').hidden = wide || w > innerHeight;
  if (wide) { $('#hw').style.width = 390 * s + 'px'; $('#hw').style.height = 768 * s + 'px'; phone.style.height = '768px'; phone.style.width = '390px'; phone.style.transform = `scale(${s})`; } else { $('#hw').style.cssText = `height:${H}px`; phone.style.cssText = ''; }
}
const show = (v) => { document.body.dataset.v = v; for (const b of document.querySelectorAll('[data-show]')) b.setAttribute('aria-selected', b.dataset.show === v); fit(); };
document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.show) show(b.dataset.show); if (b.id === 'turn' || b.id === 'unturn') { turned = !turned; fit(); } });
addEventListener('resize', fit); show('pad');
// 깃허브 페이지에서 열면 저장소 주소를 스스로 안다
const gh = /^([\w-]+)\.github\.io$/.exec(location.hostname), repo = location.pathname.split('/')[1];
if (gh && repo) { $('#get').href = `https://github.com/${gh[1]}/${repo}`; $('#get').hidden = false; }
(async () => {
  const [pgliteWasmModule, initdbWasmModule, fsBundle, sql, les] = await Promise.all([wasm('pglite.wasm'), wasm('initdb.wasm'), get('pglite.data').then((r) => r.blob()), get('install.sql').then((r) => r.text()), get('lessons.json').then((r) => r.json())]);
  const db = new PGlite({ pgliteWasmModule, initdbWasmModule, fsBundle });
  await db.exec(base(PEOPLE));
  const out = await db.exec(sql), code = Object.values(out[out.length - 1].rows[0])[0].replace(/\(.*/, '').replace(/\D/g, ''), { rpc } = calls(db);
  const token = await seed(db, rpc, code, les), waits = async () => { const n = (await db.query("select (select count(*) from town.done where st = 'wait') + (select count(*) from town.wish where st in ('ask', 'win')) as n")).rows[0].n; $('#n').textContent = n; $('#n').hidden = !Number(n); };
  await waits();
  window.town = { token, db, uid: MOM, cal, sky, pad: (w) => w === pad.contentWindow,
    rpc: async (fn, a) => { const r = await rpc(fn.startsWith('home') ? MOM : null, fn, a); if (fn.startsWith('home')) delete r.push; if (fn.endsWith('act')) waits(); return JSON.parse(JSON.stringify(r)); },
    join: (f, me) => { const x = { f, me }; subs.add(x); return () => subs.delete(x); }, cast: (me, m) => subs.forEach((x) => { if (x.me !== me) x.f(m.topic, m); }) };
  pad.src = 'pad.html'; phone.src = 'phone.html';
  pad.onload = () => { $('#wait').hidden = true; document.body.classList.add('on'); };
})().catch((e) => { console.error(e); $('#wait').innerHTML = '<b>체험판을 열지 못했어요</b><p>오래된 브라우저에서는 열리지 않아요. 최신 크롬이나 사파리에서 다시 열어 주세요.</p>'; });
