/* 마을 산책: 대장의 눈으로 걸어 다닌다. WebGL 1만 쓰고, 모형은 마을 화면과 같은 블록을 그대로 세운다 */
import { TR, U, model, shade, tile } from './engine.js';
import { fine } from './more.js';
import { snowcap, tree, gift } from './season.js';
import { at, high, route, world } from './life.js';
import { look, present, shape } from './live.js';
import { prop } from './party.js';
const EYE = .56, FOV = 1.05, NEAR = .04, FAR = 40, FU = .055, CU = .05, R = .2;
const VS = 'attribute vec3 p;attribute vec4 c;uniform mat4 m;uniform vec4 o;uniform vec2 r;varying vec3 v;varying float f;void main(){vec3 q=vec3(p.x*r.x-p.y*r.y,p.x*r.y+p.y*r.x,p.z)*o.w+o.xyz;gl_Position=m*vec4(q,1.);v=c.rgb;f=c.a*clamp((gl_Position.w-7.)/18.,0.,.9);}';
const FS = 'precision mediump float;varying vec3 v;varying float f;uniform vec3 g;uniform vec3 t;void main(){gl_FragColor=vec4(mix(v*t,g,f),1.);}';
const rgb = (h) => { if (h.length < 7) h = '#' + h.slice(1).split('').map((c) => c + c).join(''); return [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16)); };
const SIDE = [[1, 0, 0, .78], [-1, 0, 0, .7], [0, 1, 0, .92], [0, -1, 0, .66], [0, 0, 1, 1.1]], CORNER = [[[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]], [[0, 1, 0], [0, 0, 0], [0, 0, 1], [0, 1, 1]], [[1, 1, 0], [0, 1, 0], [0, 1, 1], [1, 1, 1]], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]];
// 꼭짓점을 모은다. 한 점은 자리 셋과 색 하나, 16바이트
function pile() {
  let n = 0, f = new Float32Array(1 << 16), b = new Uint8Array(f.buffer);
  const quad = (q, c, a) => {
    if ((n + 6) * 4 > f.length) { const g = new Float32Array(f.length * 2); g.set(f); f = g; b = new Uint8Array(f.buffer); }
    [0, 1, 2, 0, 2, 3].forEach((i) => { f[n * 4] = q[i][0]; f[n * 4 + 1] = q[i][1]; f[n * 4 + 2] = q[i][2]; const o = n * 16 + 12; b[o] = c[0]; b[o + 1] = c[1]; b[o + 2] = c[2]; b[o + 3] = a === undefined ? 255 : a; n++; });
  };
  const vox = (v, u, x, y, z) => v.forEach((c, k) => { const q = k.split(',').map(Number); SIDE.forEach((s, i) => { if (v.has((q[0] + s[0]) + ',' + (q[1] + s[1]) + ',' + (q[2] + s[2]))) return; quad(CORNER[i].map((e) => [x + (q[0] + e[0]) * u, y + (q[1] + e[1]) * u, z + (q[2] + e[2]) * u]), rgb(shade(c, s[3]))); }); });
  return { quad, vox, get n() { return n; }, data: () => f.subarray(0, n * 4) };
}
// 가운데를 (0,0)에 맞춘 모형
function centered(v, u) { const p = pile(), k = Array.from(v.keys()).map((s) => s.split(',').map(Number)), mid = (i) => (Math.min.apply(null, k.map((q) => q[i])) + Math.max.apply(null, k.map((q) => q[i])) + 1) / 2 * u; p.vox(v, u, -mid(0), -mid(1), 0); return p; }
const mul = (a, b) => { const r = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) r[i * 4 + j] = a[j] * b[i * 4] + a[4 + j] * b[i * 4 + 1] + a[8 + j] * b[i * 4 + 2] + a[12 + j] * b[i * 4 + 3]; return r; };
export const can = (() => { let r = null; return () => { if (r === null) { try { const c = document.createElement('canvas'), g = c.getContext('webgl'), x = g && g.getExtension('WEBGL_lose_context'); r = !!g; if (x) x.loseContext(); } catch (e) { r = false; } } return r; }; })();
let W = null;
export const walking = () => !!W;
/* o: { k 아이, d 트리·선물·눈·하늘, box 상자 칸, prop 이벤트 소품, tap(무엇, 값), press(단추), out() } */
export function enter(o) {
  const el = document.createElement('div'); el.id = 'walk';
  el.innerHTML = '<canvas></canvas><div class="fall"></div><div class="bbs"></div><b class="wn"></b><div class="wc"></div><div class="rb"><button data-wr="off">내리기</button><button data-wr="horn">빵빵!</button></div><button class="cl" data-wx="1">나가기</button><p>가고 싶은 곳을 누르거나 화살표를 꾹 눌러요</p><div class="wkl"><button data-wk="l" aria-label="왼쪽 보기">◀</button><button data-wk="r" aria-label="오른쪽 보기">▶</button></div><div class="wkr"><button data-wk="f" aria-label="앞으로">▲</button><button data-wk="b" aria-label="뒤로">▼</button></div>';
  document.body.appendChild(el);
  const cv = el.firstChild, g = cv.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!g) { document.body.removeChild(el); return false; }
  const sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); return x; }, pr = g.createProgram();
  g.attachShader(pr, sh(g.VERTEX_SHADER, VS)); g.attachShader(pr, sh(g.FRAGMENT_SHADER, FS)); g.bindAttribLocation(pr, 0, 'p'); g.bindAttribLocation(pr, 1, 'c'); g.linkProgram(pr); g.useProgram(pr);
  g.enableVertexAttribArray(0); g.enableVertexAttribArray(1); g.enable(g.DEPTH_TEST); g.enable(g.CULL_FACE); g.frontFace(g.CW); /* 땅의 x·y 방향 때문에 앞면이 시계 방향이다 */
  W = { el, cv, g, m: g.getUniformLocation(pr, 'm'), o: g.getUniformLocation(pr, 'o'), r: g.getUniformLocation(pr, 'r'), fog: g.getUniformLocation(pr, 'g'), tint: g.getUniformLocation(pr, 't'), press: o.press, back: 0, alt: 0, mesh: {}, held: {}, path: [], pitch: 0, last: 0, bub: [], out: o.out };
  const n = o.k.land; W.x = n - .5; W.y = n - .5; W.yaw = Math.PI * 1.25;
  cv.addEventListener('webglcontextlost', () => { if (W && W.g === g) leave(); });
  refresh(o); hands(el); W.raf = requestAnimationFrame(frame);
  return true;
}
/* 마을이 바뀌면 땅과 건물을 다시 쌓는다 */
export function refresh(o) {
  const k = o.k, w = k.tribe, t = TR[w], n = k.land, p = pile(), snow = o.d.snow, B = o.d.bg || (w === 'robot' ? [t.bg[0], '#3a2558'] : t.bg), c = (h, f) => rgb(shade(h, f || 1)), key = JSON.stringify([w, n, k.builds, o.box, o.d, o.prop]);
  W.k = k; W.tap = o.tap; W.box = o.box; W.tribe = w;
  if (W.key === key) return; W.key = key;
  const flat = (x, y, s, z, q, a) => p.quad([[x, y, z], [x + s, y, z], [x + s, y + s, z], [x, y + s, z]], q, a);
  for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) flat(x, y, 1, 0, c(tile(w, x, y, n, snow)));
  // 마을 둘레의 산책길과 그 바깥
  for (let i = -1; i <= n; i++) [[i, -1], [i, n], [-1, i], [n, i]].forEach((q, j) => { if (j > 1 && (i < 0 || i === n)) return; flat(q[0], q[1], 1, 0, c({ dino: '#e2c48c', sea: '#ffe9bd', robot: '#d5d8e4', forest: '#e6cd9a' }[w], (q[0] + q[1]) % 2 ? .95 : 1)); });
  const L = n + 1, out = snow && w !== 'sea' ? '#eef6fb' : { dino: '#5f9f3a', sea: '#2fa9c9', robot: '#6b6f8c', forest: '#6fb34d' }[w];
  for (let x = -14; x < n + 14; x += 2) for (let y = -14; y < n + 14; y += 2) flat(x, y, 2, w === 'sea' ? -.12 : -.03, c(out, (x + y) % 4 ? .96 : 1.02));
  [[-1, -1, L, -1], [L, -1, L, L], [L, L, -1, L], [-1, L, -1, -1]].forEach((q) => p.quad([[q[0], q[1], -.12], [q[2], q[3], -.12], [q[2], q[3], 0], [q[0], q[1], 0]], c(t.side[1])));
  W.top = {};
  const stand = (v, u, x, y, h) => { p.vox(v, u, x, y, 0); if (h) W.top[h] = (Math.max.apply(null, Array.from(v.keys()).map((q) => Number(q.split(',')[2]))) + 1) * u; };
  k.builds.forEach((b) => { if (!fine(b.i)) { const v = model(w, b.i, b.l); stand(snow ? snowcap(v) : v, U(b.i), b.x + .06, b.y + .06, b.x + ',' + b.y); } });
  if (o.d.tree) stand(tree(), .115, o.d.tree[0] + .06, o.d.tree[1] + .06, o.d.tree.join());
  if (o.d.gift) stand(gift(), .085, o.d.gift[0] + .16, o.d.gift[1] + .16, o.d.gift.join());
  if (o.prop) stand(prop(o.prop.p), .105, o.prop.x + .08, o.prop.y + .08, o.prop.x + ',' + o.prop.y);
  // 바깥에 드문드문 선 풍경과 하늘의 구름(우주는 별)
  for (let i = 0; i < 14; i++) { const a = i * 2.4 + 1, r = n / 2 * 1.42 + 2.2 + i % 4 * 1.3; if (w !== 'sea' || i % 2) stand(snow ? snowcap(model(w, 0, 1 + i % 3)) : model(w, 0, 1 + i % 3), .16, n / 2 + Math.cos(a) * r, n / 2 + Math.sin(a) * r); }
  for (let i = 0; i < (w === 'robot' ? 46 : 9); i++) { const a = i * 2.4, r = w === 'robot' ? 22 : 13 + i % 3 * 3, h = w === 'robot' ? 3 + i * 7 % 17 : 6 + i % 3, s = w === 'robot' ? .1 + i % 3 * .06 : 1; box(p, n / 2 + Math.cos(a) * r, n / 2 + Math.sin(a) * r, h, s * (w === 'robot' ? 1 : 2.6), s * (w === 'robot' ? 1 : 1.5), s * .6); if (w !== 'robot') box(p, n / 2 + Math.cos(a) * r + .6, n / 2 + Math.sin(a) * r + .3, h + .5, 1.3, .9, .5); }
  put('land', p);
  W.g.uniform3fv(W.fog, c(B[1]).map((v) => v / 255)); W.g.uniform3fv(W.tint, o.d.tint || [1, 1, 1]); W.el.style.background = `linear-gradient(${B[0]},${B[1]} 52%)`; W.el.querySelector('.fall').className = 'fall ' + (o.d.fall || '');
  // 서 있는 자리에 무언가 지어졌으면 둘레 길로 비켜선다
  if (!W.ride && !open(Math.floor(W.x), Math.floor(W.y))) { W.x = W.y = n + .5; }
}
function box(p, x, y, z, a, b, c) { CORNER.forEach((q, i) => p.quad(q.map((e) => [x + e[0] * a, y + e[1] * b, z + e[2] * c]), [255, 255, 255].map((v) => v * Math.min(1, SIDE[i][3] + .15)), 0)); p.quad([[x, y + b, z], [x + a, y + b, z], [x + a, y, z], [x, y, z]], [226, 236, 244], 0); }
function put(id, p) { const g = W.g, o = W.mesh[id]; if (o) g.deleteBuffer(o.b); const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, p.data(), g.STATIC_DRAW); return (W.mesh[id] = { b, n: p.n }); }
// 걸을 수 있는 칸: 마을 둘레 길까지. 건물, 트리, 상자가 있는 칸은 막힌다
const open = (x, y) => { const n = W.k.land, c = x + ',' + y; return x >= -1 && y >= -1 && x <= n && y <= n && !W.top[c] && !(W.box && W.box.join() === c); };
const fits = (x, y) => (W.ride && W.ride.air ? x > -3 && y > -3 && x < W.k.land + 3 && y < W.k.land + 3 : open(Math.floor(x - R), Math.floor(y - R)) && open(Math.floor(x + R), Math.floor(y - R)) && open(Math.floor(x - R), Math.floor(y + R)) && open(Math.floor(x + R), Math.floor(y + R)));
function step(s) {
  const d = s * (!W.ride ? 1.25 : W.ride.air ? 2.8 : 2.2), h = W.held, turn = (h.l ? -1 : 0) + (h.r ? 1 : 0), mv = (h.f ? 1 : 0) - (h.b ? 1 : 0);
  if (turn) { W.yaw += turn * s * 1.7; W.path = []; }
  if (mv) W.path = [];
  let dx = Math.cos(W.yaw) * mv * d, dy = Math.sin(W.yaw) * mv * d;
  if (W.path.length) {
    const c = W.path[0], x = c[0] + .5 - W.x, y = c[1] + .5 - W.y, l = Math.sqrt(x * x + y * y);
    if (l < d) { W.x += x; W.y += y; W.path.shift(); } else {
      let a = Math.atan2(y, x) - W.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); W.yaw += Math.sign(a) * Math.min(Math.abs(a), s * 2.6);
      if (Math.abs(a) < .9) { W.x += x / l * d; W.y += y / l * d; W.bob += d; }
    }
  } else if (mv) { if (fits(W.x + dx, W.y)) W.x += dx; if (fits(W.x, W.y + dy)) W.y += dy; W.bob += d; }
  if (W.look) { let a = Math.atan2(W.look[1] - W.y, W.look[0] - W.x) - W.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); W.yaw += Math.sign(a) * Math.min(Math.abs(a), s * 2.6); if (Math.abs(a) < .02 || turn || W.path.length) W.look = null; }
}
const eye = () => EYE + Math.abs(Math.sin((W.bob || 0) * 5)) * .018;
const calm = (v, to, s) => v + (to - v) * Math.min(1, s * 3);
function view() {
  const a = W.cv.width / W.cv.height, f = 1 / Math.tan(FOV / 2), cy = Math.cos(W.yaw), sy = Math.sin(W.yaw), pt = W.pitch - W.back * .2, cp = Math.cos(pt), sp = Math.sin(pt);
  // 앞(f), 오른쪽(r), 위(u). 화면에서 땅의 y가 앞쪽이라 오른쪽은 (-sin, cos)이다
  const F = [cy * cp, sy * cp, sp], Rr = [-sy, cy, 0], Up = [-cy * sp, -sy * sp, cp], e = [W.x - cy * W.back, W.y - sy * W.back, W.back > .02 ? EYE + W.back * .42 + W.alt : eye()], dot = (p) => -(p[0] * e[0] + p[1] * e[1] + p[2] * e[2]);
  W.E = e; W.F = F; W.Rr = Rr; W.Up = Up;
  return mul([f / a, 0, 0, 0, 0, f, 0, 0, 0, 0, (FAR + NEAR) / (NEAR - FAR), -1, 0, 0, 2 * FAR * NEAR / (NEAR - FAR), 0], [Rr[0], Up[0], -F[0], 0, Rr[1], Up[1], -F[1], 0, Rr[2], Up[2], -F[2], 0, dot(Rr), dot(Up), -dot(F), 1]);
}
function draw(m, x, y, z, a, s) { const g = W.g; g.bindBuffer(g.ARRAY_BUFFER, m.b); g.vertexAttribPointer(0, 3, g.FLOAT, false, 16, 0); g.vertexAttribPointer(1, 4, g.UNSIGNED_BYTE, true, 16, 12); g.uniform4f(W.o, x, y, z, s || 1); g.uniform2f(W.r, Math.cos(a), Math.sin(a)); g.drawArrays(g.TRIANGLES, 0, m.n); }
const ANG = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
function frame(t) {
  if (!W) return;
  W.raf = requestAnimationFrame(frame);
  if (document.hidden || t - W.last < 15) return;
  const s = Math.min(.1, W.last ? (t - W.last) / 1000 : 0), now = Date.now(), g = W.g, w = W.cv.clientWidth, h = W.cv.clientHeight; W.last = t;
  if (W.cv.width !== w || W.cv.height !== h) { W.cv.width = w; W.cv.height = h; }
  step(s);
  const l = world(W.k); if (W.ride && (!l || l.a.indexOf(W.ride) < 0)) ride(null);
  W.back = calm(W.back, W.ride ? 1.5 : 0, s); W.alt = calm(W.alt, W.ride && W.ride.air ? 1.5 : 0, s);
  const m = view(); W.frames = (W.frames || 0) + 1; W.vp = m;
  if (l) l.me = [W.x - .5, W.y - .5];
  g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.uniformMatrix4fv(W.m, false, new Float32Array(m));
  draw(W.mesh.land, 0, 0, 0, 0);
  let b = 0; W.seen = [];
  const pop = (e, x, y, z) => { const c = m[3] * x + m[7] * y + m[11] * z + m[15]; if (c < .2 || !e) return; const i = W.bub[b] || (W.bub[b] = W.el.querySelector('.bbs').appendChild(document.createElement('i'))), q = Math.max(.45, Math.min(1.8, 2 / c)); b++; if (i.textContent !== e) i.textContent = e; i.style.display = 'block'; i.style.transform = `translate3d(${((m[0] * x + m[4] * y + m[8] * z + m[12]) / c * .5 + .5) * w}px,${(.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / c * .5) * h}px,0) translate(-50%,-100%) scale(${q})`; };
  if (l) l.a.forEach((z) => {
    const on = W.ride === z, p = on ? [W.x - .5, W.y - .5] : at(z, now), id = z.id + look(z), d = z.car ? .72 : z.fly ? .4 : .5, go = z.t0 + z.d > now, j = (now - (z.jump || 0)) / 600;
    const e = W.mesh[id] || put(id, centered(shape(W.tribe, z, true), z.car ? CU : FU * (z.pet ? .86 : z.rare ? 1.2 : 1)));
    let a = ANG[z.dir]; if (z.fly && go) a = Math.atan2(z.y - z.fy, z.x - z.fx);
    if (z.av === undefined) z.av = a; let q = a - z.av; q = Math.atan2(Math.sin(q), Math.cos(q)); z.av += Math.sign(q) * Math.min(Math.abs(q), s * 5); if (on) z.av = W.yaw;
    const up = z.fly ? 1.15 + Math.sin(now / 500 + z.i) * .08  : on ? W.alt + (W.ride.air ? Math.sin(now / 400) * .03 : 0) : z.car ? high(z, now) * 1.9 : j < 2 ? Math.abs(Math.sin(j * Math.PI)) * .28 : go ? Math.abs(Math.sin(now / 160)) * .05 : 0, x = p[0] + .5, y = p[1] + .5;
    if (Math.abs(x - W.x) + Math.abs(y - W.y) < .55 && !z.fly && !on && !z.alt) return; // 바로 앞을 지나갈 때는 눈을 가리지 않는다
    draw(e, x, y, up, z.av); if (on) return; W.seen.push([z, x, y, up + d / 2, d]); pop(z.e, x, y, up + d + .08);
  });
  if (l && l.sign && l.sign.e) pop(l.sign.e, l.sign.x + .5, l.sign.y + .5, (W.top[l.sign.x + ',' + l.sign.y] || 1) + .15);
  if (W.box) { const e = W.mesh.box || put('box', centered(present(), .075)); draw(e, W.box[0] + .5, W.box[1] + .5, Math.abs(Math.sin(now / 350)) * .1, now / 1500); pop('🎁', W.box[0] + .5, W.box[1] + .5, .62); }
  for (; b < W.bub.length; b++) W.bub[b].style.display = 'none';
}
/* 누른 곳에 무엇이 있는지. 가까운 것부터 본다 */
function touch(px, py) {
  const w = W.cv.clientWidth, h = W.cv.clientHeight, f = Math.tan(FOV / 2), a = (px / w * 2 - 1) * f * w / h, b = (1 - py / h * 2) * f, D = [0, 1, 2].map((i) => W.F[i] + W.Rr[i] * a + W.Up[i] * b), E = W.E, n = W.k.land;
  let who = null, near = 99;
  (W.ride ? [] : W.seen || []).forEach((q) => { const v = [q[1] - E[0], q[2] - E[1], q[3] - E[2]], t = (v[0] * D[0] + v[1] * D[1] + v[2] * D[2]) / (D[0] * D[0] + D[1] * D[1] + D[2] * D[2]); if (t < .1 || t > near) return; const r = Math.sqrt([0, 1, 2].reduce((s, i) => s + (E[i] + D[i] * t - v[i] - E[i]) * (E[i] + D[i] * t - v[i] - E[i]), 0)); if (r < q[4] * .62 + t * .025) { near = t; who = q[0]; } });
  // 땅을 따라 잘게 나아가며 건물과 만나는지 본다
  // 탈것을 타는 동안에는 친구를 누르지 않고 그 자리로 간다. 비행기는 건물 위로도 난다
  let cell = null, hit = ''; const air = W.ride && W.ride.air;
  for (let t = .05; t < 26 && t < near; t += .03) {
    const x = E[0] + D[0] * t, y = E[1] + D[1] * t, z = E[2] + D[2] * t, c = Math.floor(x) + ',' + Math.floor(y);
    if (!air && W.box && W.box.join() === c && z < .55 && z > 0) { hit = 'box'; break; }
    if (!air && W.top[c] && z < W.top[c] && z > 0) { hit = c; break; }
    if (z <= 0) { cell = [Math.max(-1, Math.min(n, Math.floor(x))), Math.max(-1, Math.min(n, Math.floor(y)))]; break; }
  }
  if (hit === 'box') return W.tap('box');
  if (hit) { const c = hit.split(',').map(Number), d = W.k.builds.filter((q) => q.x === c[0] && q.y === c[1])[0]; W.look = [c[0] + .5, c[1] + .5]; return W.tap(d ? 'build' : 'deco', d || c); }
  if (who) { W.look = who.fly ? null : at(who, Date.now()).map((v) => v + .5); return W.tap(who.car ? 'car' : 'friend', who); }
  W.tap('go');
  if (cell && W.ride && W.ride.air) { W.path = [cell]; W.look = null; return; }
  if (cell && open(cell[0], cell[1])) { const r = route((c) => { const q = c.split(',').map(Number); return open(q[0], q[1]); }, Math.floor(W.x) + ',' + Math.floor(W.y), [cell.join()]); if (r && r.length) { W.path = r; W.look = null; } }
}
export const say = (t) => { if (W) { const e = W.el.querySelector('.wn'); e.textContent = t; e.className = 'wn on'; clearTimeout(W.st); W.st = setTimeout(() => { if (W) e.className = 'wn'; }, 2600); } };
// 대화창. 단추는 press로 넘긴다
export const panel = (h) => { if (!W) return null; const e = W.el.querySelector('.wc'); e.innerHTML = h; W.el.className = h ? 'talk' : W.ride ? 'ride' : ''; return e; };
/* 탈것 타기. null이면 내린다 */
export function ride(z) {
  if (!W) return;
  const l = world(W.k), now = Date.now(), o = W.ride;
  if (o) {
    const c = Object.keys((l && l.ok) || {}).filter((q) => !l.a.some((v) => v !== o && !v.fly && !v.alt && id2(v) === q)).map((q) => q.split(',').map(Number)).sort((a, b) => dist(a) - dist(b)), s = c[0] || [o.hx, o.hy], p = [[Math.floor(W.x), Math.floor(W.y)]].concat(c.slice(1), [[W.k.land, W.k.land]]).filter((q) => open(q[0], q[1]) && q.join() !== s.join())[0];
    o.off = 0; o.x = o.fx = s[0]; o.y = o.fy = s[1]; o.t0 = o.d = 0; o.alt = o.alt0 = 0; o.trips = 9; o.next = now + 3500; o.goal = ''; W.x = p[0] + .5; W.y = p[1] + .5; W.look = [s[0] + .5, s[1] + .5];
  }
  W.ride = z; W.path = []; W.el.className = z ? 'ride' : '';
  if (z) { z.off = 1; z.e = ''; W.look = null; W.x = z.x + .5; W.y = z.y + .5; W.yaw = Math.atan2(W.k.land / 2 - W.y, W.k.land / 2 - W.x); W.pitch = 0; }
}
const id2 = (v) => v.x + ',' + v.y, dist = (a) => Math.abs(a[0] + .5 - W.x) + Math.abs(a[1] + .5 - W.y);
/* 손가락: 화살표는 누르고 있는 동안, 화면은 밀어서 둘러보고 톡 눌러서 고른다 */
function hands(el) {
  const F = {}, key = (t) => { while (t && t !== el) { if (t.getAttribute('data-wk')) return t.getAttribute('data-wk'); if (t.getAttribute('data-wx')) return 'x'; if (t.tagName === 'BUTTON') return 'c'; if (t.className === 'wc') return '-'; t = t.parentNode; } return ''; };
  const down = (i, t, x, y) => { const k = key(t); F[i] = { k, t, x, y, sx: x, sy: y, at: Date.now() }; if (k && 'xc-'.indexOf(k) < 0) W.held[k] = 1; };
  const drag = (i, x, y) => { const f = F[i]; if (!f || f.k) return; if (!f.on && Math.abs(x - f.sx) + Math.abs(y - f.sy) < 12) return; f.on = 1; W.yaw -= (x - f.x) * .0045; W.pitch = Math.max(-.5, Math.min(.7, W.pitch + (y - f.y) * .003)); W.look = null; W.path = []; f.x = x; f.y = y; };
  const lift = (i) => { const f = F[i]; delete F[i]; if (!f || !W) return; if (f.k === 'x') return leave(); if (f.k === '-') return; if (f.k === 'c') { let b = f.t; while (b.tagName !== 'BUTTON') b = b.parentNode; if (b.getAttribute('data-wr')) return b.getAttribute('data-wr') === 'off' ? ride(null) : W.tap('horn', W.ride); if (i !== 'm') W.press(b); return; } if (f.k) { if (!Object.keys(F).some((j) => F[j].k === f.k)) delete W.held[f.k]; return; } if (!f.on && Date.now() - f.at < 600) { const r = W.cv.getBoundingClientRect(); touch(f.x - r.left, f.y - r.top); } };
  const each = (e, fn) => [].forEach.call(e.changedTouches, fn);
  el.addEventListener('touchstart', (e) => { e.preventDefault(); each(e, (t) => down(t.identifier, e.target, t.clientX, t.clientY)); }, { passive: false });
  el.addEventListener('touchmove', (e) => { e.preventDefault(); each(e, (t) => drag(t.identifier, t.clientX, t.clientY)); }, { passive: false });
  el.addEventListener('touchend', (e) => { e.preventDefault(); each(e, (t) => lift(t.identifier)); }, { passive: false });
  el.addEventListener('touchcancel', () => { Object.keys(F).forEach((i) => delete F[i]); if (W) W.held = {}; });
  el.addEventListener('mousedown', (e) => down('m', e.target, e.clientX, e.clientY)); el.addEventListener('mousemove', (e) => drag('m', e.clientX, e.clientY)); W.up = () => lift('m'); window.addEventListener('mouseup', W.up);
  W.keys = (e) => { const k = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'f', ArrowDown: 'b' }[e.key]; if (k && W) { if (e.type === 'keydown') W.held[k] = 1; else delete W.held[k]; e.preventDefault(); } };
  window.addEventListener('keydown', W.keys); window.addEventListener('keyup', W.keys);
}
export function leave() {
  if (!W) return;
  if (W.ride) ride(null);
  const w = W, l = world(w.k), x = w.g.getExtension('WEBGL_lose_context'); W = null;
  cancelAnimationFrame(w.raf); clearTimeout(w.st); window.removeEventListener('mouseup', w.up); window.removeEventListener('keydown', w.keys); window.removeEventListener('keyup', w.keys);
  if (l) l.me = null; Object.keys(w.mesh).forEach((k) => w.g.deleteBuffer(w.mesh[k].b)); if (x) x.loseContext();
  document.body.removeChild(w.el); w.out();
}
export const probe = () => W && { x: W.x, y: W.y, yaw: W.yaw, frames: W.frames, path: W.path.length, seen: (W.seen || []).length, box: W.box, ride: W.ride && W.ride.id, alt: W.alt, tris: W.mesh.land.n / 3 };
