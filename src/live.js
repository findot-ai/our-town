/* 마을 위에서 움직이는 것들: 친구, 탈것, 깜짝 선물 상자. 자리는 life.js가 정하고 여기서는 CSS로 옮긴다 */
import { U, beastV, stamp } from './engine.js';
import { friendV } from './friends.js';
import { more } from './more.js';
import { gift } from './season.js';
import { at, high } from './life.js';
import { prop, wearing } from './party.js';
// 바라보는 쪽으로 돌린 모형. 0은 그대로, 2는 좌우 반대, 1과 3은 가로세로를 바꾼다
export function turned(v, dir) {
  if (!dir) return v;
  const X = Math.max.apply(null, Array.from(v.keys()).map((k) => Number(k.split(',')[0]))), r = new Map();
  v.forEach((c, k) => { const q = k.split(',').map(Number), x = dir > 1 ? X - q[0] : q[0]; r.set(dir % 2 ? q[1] + ',' + x + ',' + q[2] : x + ',' + q[1] + ',' + q[2], c); });
  return r;
}
export const present = () => { const c = { '#e23b32': '#8a4fd0', '#ffd84a': '#ffe27a' }, r = new Map(); gift().forEach((v, k) => r.set(k, c[v] || v)); return r; };
/* 친구, 탈것, 놀러 온 대장의 모형. 날씨에 맞춘 옷까지 입힌다 */
export function shape(w, z, both) { if (z.car) return more(w, z.i, z.l); const v = z.pet ? beastV(z.w, z.l) : friendV(z.w || w, z.i, both); return z.wear ? wearing(v, z.wear, z.i) : v; }
export const look = (z) => (z.car ? 'c' + z.i + z.l : z.pet ? 'p' + z.w + z.l : 'f' + (z.w || '') + z.i + (z.wear || ''));
export const size = (z, T) => (z.car ? U(z.i) : Math.max(.078, 2.7 / T) * (z.pet ? .86 : z.rare ? 1.15 : 1));
const SP = {}; let kept = 0;
function sprite(w, z, T) {
  const u = size(z, T) * T, key = [w, look(z), z.dir, u.toFixed(2)].join();
  if (SP[key]) return SP[key];
  // 오래된 아이패드에서 쌓이지 않게 가끔 비운다
  if (kept++ > 160) { Object.keys(SP).forEach((k) => { SP[k].c.width = SP[k].c.height = 0; delete SP[k]; }); kept = 1; }
  const v = turned(shape(w, z), z.dir), p = Array.from(v.keys()).map((k) => k.split(',').map(Number)), mid = (i) => (Math.min.apply(null, p.map((q) => q[i])) + Math.max.apply(null, p.map((q) => q[i])) + 1) / 2 * u;
  const r = stamp(v, u), mx = mid(0), my = mid(1);
  // 칸 한가운데에서 그림 왼쪽 위까지
  r.dx = r.x - (mx - my); r.dy = r.y - (mx + my) / 2;
  return (SP[key] = r);
}
function dress(e, w, z, T) {
  const s = sprite(w, z, T), c = e.firstChild; if (e.sp === s.c && c.width) return;
  e.sp = s.c; c.width = s.c.width; c.height = s.c.height; c.getContext('2d').drawImage(s.c, 0, 0);
  c.style.width = s.w + 'px'; c.style.height = s.h + 'px'; c.style.left = Math.round(s.dx) + 'px'; c.style.top = Math.round(s.dy) + 'px'; e.lastChild.style.top = Math.round(s.dy - 34) + 'px';
}
const spot = (g, x, y, up) => { const p = g.P(x + .5, y + .5, up || 0); return `translate3d(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px,0)`; };
const UP = 2.2, SKY = 2.8; // 나는 친구와 비행기의 높이(칸)
function move(e, g, z, now) {
  const left = z.t0 + z.d - now, s = e.style, up = z.fly ? UP : (z.alt || 0) * SKY;
  s.zIndex = z.fly ? 90 : z.alt || (z.alt0 && left > 0) ? 92 : 11 + 2 * Math.min(z.fx + z.fy, z.x + z.y);
  s.transition = left > 30 ? `transform ${Math.round(left)}ms linear` : 'none'; s.transform = spot(g, z.x, z.y, up);
}
/* 한 장면을 새로 얹는다. max는 보여 줄 친구 수 */
export function mount(host, w, g, l, now, max, box, tapOk, p) {
  const list = l.a.filter((z) => z.car || z.guest || z.rare || z.i < max), go = []; host.mv = {}; host.geo = g; host.w = w;
  list.forEach((z) => {
    const e = document.createElement('div'); e.className = 'mv'; e.innerHTML = '<canvas></canvas><i></i>';
    const c = e.firstChild, q = at(z, now); c.className = 'fr1' + (z.car ? ' car' : z.fly ? ' air' : ''); if (tapOk) c.setAttribute('data-fr', z.id);
    e.style.transform = spot(g, q[0], q[1], z.fly ? UP : high(z, now) * SKY); dress(e, w, z, g.T); host.appendChild(e); host.mv[z.id] = e; go.push([e, z]);
  });
  if (box) {
    const u = .1 * g.T, s = stamp(present(), u), e = document.createElement('div'); e.className = 'mv bx'; e.style.zIndex = 11 + 2 * (box[0] + box[1]); e.style.transform = spot(g, box[0], box[1]);
    s.c.style.cssText = `width:${s.w}px;height:${s.h}px;left:${Math.round(s.x)}px;top:${Math.round(s.y - 4 * u)}px`; if (tapOk) s.c.setAttribute('data-bx', '1'); e.appendChild(s.c); host.appendChild(e);
  }
  if (p) {
    const u = .105 * g.T, s = stamp(prop(p.p), u), e = document.createElement('div'); e.className = 'mv pr'; e.style.zIndex = 10 + 2 * (p.x + p.y); e.style.transform = spot(g, p.x, p.y);
    s.c.style.cssText = `width:${s.w}px;height:${s.h}px;left:${Math.round(s.x)}px;top:${Math.round(s.y - 4 * u)}px`; e.appendChild(s.c); host.appendChild(e);
  }
  host.sg = null; sign(host, l);
  // 처음 자리를 한 번 그리게 한 뒤에 옮겨야 중간부터 이어서 움직인다
  if (go.length) go[0][0].offsetWidth; // eslint-disable-line
  go.forEach((q) => { move(q[0], g, q[1], now); feel(q[0], q[1], now); });
}
// 건물 위에 띄우는 표시(소방 훈련)
function sign(host, l) {
  const s = l.sign, e = host.sg; if (!s || !s.e) { if (e) { host.removeChild(e); host.sg = null; } return; }
  const i = e || document.createElement('div'); if (!e) { i.className = 'mv'; i.innerHTML = '<canvas width="1" height="1"></canvas><i class="on"></i>'; i.style.zIndex = 95; host.appendChild(i); host.sg = i; }
  i.style.transform = spot(host.geo, s.x, s.y, s.up || 1.5); if (i.lastChild.textContent !== s.e) i.lastChild.textContent = s.e;
}
function feel(e, z, now) {
  const b = e.lastChild; if (b.textContent !== (z.e || '')) b.textContent = z.e || ''; b.className = z.e ? 'on' : '';
  const c = e.firstChild, k = 'fr1' + (z.car ? ' car' : z.fly ? ' air' : now - (z.jump || -1e4) < 100 ? ' jump' : z.t0 + z.d > now + 30 ? ' step' : ''); if (c.className !== k) c.className = k;
}
export function update(host, list, now, l) {
  if (!host.mv) return;
  if (l) sign(host, l);
  list.forEach((z) => { const e = host.mv[z.id]; if (!e) return; dress(e, host.w, z, host.geo.T); if (z.t0 + z.d > now) move(e, host.geo, z, now); feel(e, z, now); });
}
