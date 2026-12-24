/* 선긋기 계산: 길 따라 긋기, 짝 잇기, 점 잇기. 자리는 모두 0~1로 적고 화면에서 늘린다 */
import { mix, rnd } from './learn.js';
import { HAN } from './words.js';
const some = (l) => l[rnd(0, l.length - 1)];
// 서로 어울리는 짝
export const MATE = ['🐰 🥕', '🐵 🍌', '🐝 🌷', '🐶 🦴', '🐭 🧀', '🐔 🥚', '🔑 🔒', '🧦 👟', '✏️ 📒', '🐻 🍯', '🚒 🔥', '🌧 ☂️', '👶 🍼', '🐮 🥛', '🐿 🌰', '🕷 🕸', '⚽ 🥅', '🎣 🐟', '🚀 🌙', '🐘 🍉'].map((x) => x.split(' '));
const WIDE = [104, 88, 74, 62];
const tri = (t) => 1 - Math.abs((t % 1) * 2 - 1) * 2;
const ROAD = [
  [() => { const a = rnd(20, 80) / 100, b = rnd(20, 80) / 100; return (t) => a + (b - a) * t; }, () => (t) => .75 - .5 * Math.sin(Math.PI * t)],
  [() => { const s = some([-1, 1]); return (t) => .5 + s * .3 * Math.sin(2 * Math.PI * t); }, () => (t) => .5 - .3 * tri(t * 1.5 + .25)],
  [() => { const s = some([-1, 1]); return (t) => .5 + s * .32 * Math.sin(4 * Math.PI * t); }, () => (t) => .5 - .32 * tri(t * 2.5 + .25)],
  [() => { const s = some([-1, 1]); return (t) => .5 + s * .34 * Math.sin(6 * Math.PI * t); }, () => (t) => .5 - .34 * tri(t * 3.5 + .25)]
];
// 계단과 달팽이 길은 옆으로만 가지 않아서 점으로 적는다
const STEP = (n) => { const p = [[.07, .84]]; for (let i = 0; i < n; i++) { const y = .84 - .68 * (i + 1) / n, x = .07 + .86 * (i + .5) / n; p.push([x, p[p.length - 1][1]], [x, y]); } p.push([.93, p[p.length - 1][1]]); return p; };
const SNAIL = () => { const p = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 3.6, r = 1 - i / 60 * .82; p.push([.5 + .42 * r * Math.cos(a), .5 + .42 * r * Math.sin(a)]); } return p; };
// 꺾은선을 고른 간격의 점 160개로
export function even(p, W, H) {
  const d = [0]; for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.sqrt(Math.pow((p[i][0] - p[i - 1][0]) * W, 2) + Math.pow((p[i][1] - p[i - 1][1]) * H, 2)));
  const r = [], all = d[d.length - 1]; let j = 1;
  for (let i = 0; i < 160; i++) { const s = all * i / 159; while (j < d.length - 1 && d[j] < s) j++; const u = (s - d[j - 1]) / (d[j] - d[j - 1] || 1); r.push([p[j - 1][0] + (p[j][0] - p[j - 1][0]) * u, p[j - 1][1] + (p[j][1] - p[j - 1][1]) * u]); }
  return r;
}
function road(l) {
  const k = rnd(0, l ? 3 : 1);
  if (k === 2) return even(STEP(l + 1), 876, 560);
  if (k === 3 && l > 1) return even(SNAIL(), 876, 560);
  const f = some(ROAD[l])(), p = []; for (let i = 0; i <= 200; i++) p.push([.07 + .86 * i / 200, f(i / 200)]);
  return even(p, 876, 560);
}
// 점 잇기 그림: [이름, 색, 이모지, 점들]. 점은 1번부터 차례로
export const DOT = [
  ['세모', '#ffc93a', '🔺', '50,12 88,84 12,84'], ['네모', '#4a8fe0', '🎁', '18,18 82,18 82,82 18,82'], ['연', '#ff8fb8', '🎏', '50,8 82,44 50,90 18,44'],
  ['집', '#e2503c', '🏠', '50,10 88,44 76,44 76,88 24,88 24,44 12,44'], ['배', '#35a7cf', '⛵', '48,10 80,58 92,58 76,86 24,86 8,58 48,58'], ['왕관', '#ffc93a', '👑', '12,26 32,52 50,16 68,52 88,26 80,82 20,82'],
  ['물고기', '#ff9a3c', '🐟', '92,50 70,26 42,24 24,42 8,26 8,74 24,58 42,76 70,74'], ['하트', '#e2503c', '❤️', '50,30 66,14 86,20 90,44 50,88 10,44 14,20 34,14'], ['나무', '#4fae5b', '🌲', '50,8 74,38 62,38 84,70 56,70 56,92 44,92 44,70 16,70'],
  ['별', '#ffc93a', '⭐', '50,8 61,38 92,38 67,57 77,88 50,69 23,88 33,57 8,38 39,38'], ['로켓', '#a06fd6', '🚀', '50,6 66,28 66,60 84,80 66,78 50,92 34,78 16,80 34,60 34,28'], ['고양이', '#ee8a35', '🐱', '18,10 40,28 60,28 82,10 88,50 74,80 50,90 26,80 12,50']
].map((x) => [x[0], x[1], x[2], x[3].split(' ').map((q) => q.split(',').map((v) => v / 100))]);
export function makeLine(g, l, last) {
  if (g === 'trace') { const m = mix(MATE).slice(0, 3); return { g, l, w: WIDE[l], roads: m.map((x) => ({ a: x[0], b: x[1], p: road(l) })), r: 0, at: 0 }; }
  if (g === 'dots') { const f = DOT.map((x, i) => i).filter((i) => i !== last && (l === 0 ? DOT[i][3].length < 5 : l === 1 ? DOT[i][3].length < 8 : DOT[i][3].length > 5)), s = some(f); return { g, d: s, at: 0 }; }
  const n = [3, 3, 4, 5][l], k = some(['mate', 'mate', 'num', 'han', 'shade']), pair = k === 'mate' ? mix(MATE).slice(0, n)
    : k === 'num' ? mix(l ? [1, 2, 3, 4, 5, 6, 7, 8, 9] : [1, 2, 3, 4, 5]).slice(0, n).map((x) => [String(x), x])
      : k === 'han' ? mix(Object.keys(HAN)).slice(0, n).map((c) => [c, some(HAN[c].filter((x) => !/^[bm]:/.test(x[1])))[1]])
        : mix(['🐘', '🦒', '🐟', '🚗', '✈️', '🐢', '🍄', '☂️', '🎸', '🐿', '🦋', '🐇', '⛄', '🌵', '🦖', '🍌']).slice(0, n).map((x) => [x, x]);
  return { g, k, e: pair.map((x) => x[1]), pair, thing: some(['🍎', '⭐', '🐥', '🍪', '🎈']), right: mix(pair.map((x, i) => i)), done: [], sel: -1 };
}
// 손가락 자리로 길을 나아간다. 바로 앞의 점만 보므로 건너뛰지 못한다
export function trace(z, x, y, W, H) {
  const p = z.roads[z.r].p, lim = z.lim || z.w * .75; let to = z.at;
  for (let i = z.at; i < Math.min(p.length, z.at + 14); i++) if (Math.pow(p[i][0] * W - x, 2) + Math.pow(p[i][1] * H - y, 2) < lim * lim) to = i;
  // 길 가장자리에서 미리 당겨지지 않게 손가락과 가장 가까운 점까지만
  let best = z.at, bd = 1e9; for (let i = z.at; i <= to; i++) { const d = Math.pow(p[i][0] * W - x, 2) + Math.pow(p[i][1] * H - y, 2); if (d < bd) { bd = d; best = i; } }
  z.at = best > p.length - 4 ? p.length - 1 : best; return z.at === p.length - 1;
}
// 다음 점을 지났으면 하나 나아간다. 마지막 점 다음은 1번으로 돌아가 닫는다
export function dot(z, x, y, S0) {
  const p = DOT[z.d][3], q = p[z.at % p.length];
  if (z.at <= p.length && Math.pow(q[0] * S0 - x, 2) + Math.pow(q[1] * S0 - y, 2) < 46 * 46) { z.at++; return true; }
  return false;
}
const px = (c) => { const W = c.clientWidth, H = c.clientHeight, g = c.getContext('2d'); if (c.width !== W * 2 || c.height !== H * 2) { c.width = W * 2; c.height = H * 2; } g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(2, 0, 0, 2, 0, 0); g.setLineDash([]); g.lineCap = g.lineJoin = 'round'; return [g, W, H]; };
const path = (g, p, W, H, a, b) => { g.beginPath(); for (let i = a; i <= b; i++) g[i > a ? 'lineTo' : 'moveTo'](p[i][0] * W, p[i][1] * H); };
export function drawRoad(c, z) {
  const q = px(c), g = q[0], p = z.roads[z.r].p, n = p.length - 1;
  path(g, p, q[1], q[2], 0, n); g.lineWidth = z.w; g.strokeStyle = '#fff'; g.stroke(); g.lineWidth = 5; g.setLineDash([2, 18]); g.strokeStyle = '#8fb3c5'; g.stroke();
}
export function drawDone(c, z, x, y) {
  const q = px(c), g = q[0], W = q[1], H = q[2];
  if (z.g === 'trace') { path(g, z.roads[z.r].p, W, H, 0, z.at); g.lineWidth = z.w * .42; g.strokeStyle = '#ffc31f'; g.stroke(); return; }
  const p = DOT[z.d][3], n = Math.min(z.at, p.length + 1), l = p.concat([p[0]]);
  // 다음 점에 닿기 전에도 손가락까지 선을 보여 준다
  if (n > 0 && n <= p.length && x !== undefined) { g.beginPath(); g.moveTo(l[n - 1][0] * W, l[n - 1][1] * H); g.lineTo(x, y); g.lineWidth = 11; g.strokeStyle = '#ffc31f'; g.stroke(); }
  if (n > 0) { path(g, l, W, H, 0, n - 1); if (n > p.length) { g.fillStyle = DOT[z.d][1]; g.fill(); } g.lineWidth = 11; g.strokeStyle = '#14304a'; g.stroke(); }
}
// 따라 쓰기 바탕: 회색 글자, 지금 쓸 획의 점선, 쓰기 시작하는 곳과 방향
export function drawInk(c, z) {
  const q = px(c), g = q[0], W = q[1], H = q[2];
  z.roads.forEach((r) => { path(g, r.p, W, H, 0, 159); g.lineWidth = z.w * .8; g.strokeStyle = '#dbe6ec'; g.stroke(); });
  if (z.ok) return;
  const s = Math.max(.5, z.w / 96), p = z.roads[z.r].p, b = [p[16][0] * W - p[0][0] * W, p[16][1] * H - p[0][1] * H], n = Math.sqrt(b[0] * b[0] + b[1] * b[1]) || 1, a = [b[0] / n, b[1] / n], x = p[0][0] * W, y = p[0][1] * H;
  if (!z.t) { path(g, p, W, H, 0, 159); g.lineWidth = 6; g.setLineDash([2, 18]); g.strokeStyle = '#5f87a0'; g.stroke(); g.setLineDash([]); }
  g.fillStyle = '#2f9e4c'; g.beginPath(); g.moveTo(x + a[0] * 66 * s, y + a[1] * 66 * s); g.lineTo(x + (a[0] * 32 - a[1] * 27) * s, y + (a[1] * 32 + a[0] * 27) * s); g.lineTo(x + (a[0] * 32 + a[1] * 27) * s, y + (a[1] * 32 - a[0] * 27) * s); g.fill();
  g.beginPath(); g.arc(x, y, 31 * s, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = `700 ${Math.round(34 * s)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(z.r + 1), x, y + 2);
}
export function drawPen(c, z) {
  const q = px(c), g = q[0];
  z.roads.forEach((r, i) => { const n = i < z.r || z.ok ? 159 : i === z.r ? z.at : 0; if (!n) return; path(g, r.p, q[1], q[2], 0, n); g.lineWidth = z.w * .56; g.strokeStyle = z.ok ? '#2f9e4c' : '#e2503c'; g.stroke(); });
}
export function drawLinks(c, l) { const q = px(c), g = q[0]; g.lineWidth = 13; l.forEach((x) => { g.strokeStyle = x[4]; g.beginPath(); g.moveTo(x[0], x[1]); g.lineTo(x[2], x[3]); g.stroke(); }); }
