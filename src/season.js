/* 시즌 그림: 모자, 트리, 선물, 전구, 눈. 어떤 시즌에 무엇을 쓰는지는 LOOK에 적는다 */
export const LOOK = { xmas: { snow: true, tree: true, hat: 'santa', open: '메리 크리스마스!' }, year: { snow: true, tree: false, hat: 'cone', open: '새해 복 많이 받아요!' } };
const box = (v, a, b, z, f) => { for (let x = a; x < b; x++) for (let y = a; y < b; y++) v.set(x + ',' + y + ',' + z, typeof f === 'string' ? f : f(x, y)); };
export function hat(v, kind) {
  const p = Array.from(v.keys()).map((k) => k.split(',').map(Number)), h = Math.max.apply(null, p.map((q) => q[2])), t = p.filter((q) => q[2] >= h - 1), avg = (i) => Math.round(t.reduce((a, q) => a + q[i], 0) / t.length);
  const mx = avg(0), my = avg(1), r = new Map(v), S = (x, y, z, c) => r.set((mx + x) + ',' + (my + y) + ',' + (h + z), c), sq = (a, b, z, c) => { for (let x = a; x < b; x++) for (let y = a; y < b; y++) S(x, y, z, c); };
  if (kind === 'santa') { sq(-2, 2, 1, '#ffffff'); sq(-1, 1, 2, '#e23b32'); sq(-1, 1, 3, '#e23b32'); S(0, 0, 4, '#e23b32'); S(0, 0, 5, '#ffffff'); }
  else { sq(-2, 2, 1, '#8a63d2'); sq(-1, 1, 2, '#ffc31f'); sq(-1, 1, 3, '#8a63d2'); S(0, 0, 4, '#ffc31f'); S(0, 0, 5, '#ff6f91'); }
  return r;
}
export const snowcap = (v) => { const r = new Map(); v.forEach((c, k) => { const q = k.split(',').map(Number); r.set(k, v.has(q[0] + ',' + q[1] + ',' + (q[2] + 1)) ? c : '#f6fbff'); }); return r; };
export function tree() {
  const v = new Map();
  box(v, 3, 5, 0, '#7a4b2a'); box(v, 3, 5, 1, '#7a4b2a');
  [[0, 8], [0, 8], [1, 7], [1, 7], [2, 6], [2, 6], [3, 5]].forEach((q, i) => box(v, q[0], q[1], i + 2, (x, y) => ((x * 3 + y * 5 + i * 2) % 7 ? '#1f8a4c' : ['#ffc31f', '#e23b32', '#5ec8ff'][(x + y + i) % 3])));
  v.set('3,3,9', '#ffd84a'); v.set('4,4,9', '#ffd84a'); v.set('4,4,10', '#ffd84a');
  return v;
}
export function gift() { const v = new Map(); for (let z = 0; z < 4; z++) box(v, 1, 7, z, (x, y) => (x === 3 || x === 4 || y === 3 || y === 4 ? '#ffd84a' : '#e23b32')); v.set('3,3,4', '#ffd84a'); v.set('2,4,4', '#ffd84a'); v.set('4,2,4', '#ffd84a'); v.set('4,4,4', '#ffd84a'); return v; }
const dots = (n, w, h, r) => { let s = ''; for (let i = 0; i < n; i++) s += `<circle cx="${(i * i * 37 + i * 113) % w}" cy="${(i * i * 53 + i * 71) % h}" r="${r + i % 3}" opacity="${.5 + i % 3 * .15}"/>`; return s; };
export const FLAKES = `<svg class="fl" viewBox="0 0 400 480" preserveAspectRatio="xMidYMin slice"><g fill="#fff">${dots(24, 400, 380, 2)}</g></svg>`;
export const SNOW = `<svg class="fl" viewBox="0 0 924 768" preserveAspectRatio="xMidYMid slice"><g fill="#fff">${dots(56, 924, 600, 3)}</g></svg>`;
export const LIGHTS = (() => { let s = ''; for (let i = 0; i < 24; i++) { const x = 20 + i * 38.5; s += `<circle cx="${x}" cy="${9 + 8 * Math.abs(Math.sin(x / 154 * Math.PI))}" r="6" fill="${['#e23b32', '#ffc31f', '#2f9e5b', '#4aa8ff'][i % 4]}"/>`; } return `<svg class="gl" viewBox="0 0 924 26"><path d="M0 0Q77 20 154 0T308 0T462 0T616 0T770 0T924 0" fill="none" stroke="#1f5d3c" stroke-width="3"/>${s}</svg>`; })();
