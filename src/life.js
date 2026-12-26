/* 마을의 움직임. 친구는 걷고 만나서 이야기하고, 탈것은 쉬지 않고 돌아다닌다.
   자리는 칸 단위로 정하고, 그리는 쪽(live.js, walk.js)이 앞뒤 칸 사이를 이어서 보여 준다. 기기에서만 기억한다 */
import { count, friend } from './friends.js';
import { fine, flies } from './more.js';
import { PARTY } from './party.js';
const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]]; // 0 오른쪽 아래, 1 왼쪽 아래, 2 왼쪽 위, 3 오른쪽 위
const pick = (l) => l[Math.floor(Math.random() * l.length)], rnd = (a, b) => a + Math.random() * (b - a), id = (x, y) => x + ',' + y;
const ALONE = ['💤', '🎵', '😊', '🌸', '😋', '💭', '✨', '😴'];
// 둘이 만나서 나누는 이야기. [누가, 이모지, 뛰기]. a가 다가간 친구, b가 기다린 친구
const TALK = [
  [['a', '👋', 1], ['b', '👋', 1], ['ab', '😊']], [['a', '🍎'], ['b', '😋'], ['b', '❤️', 1]], [['a', '⚽', 1], ['b', '⚽', 1], ['a', '⚽', 1], ['ab', '😆']],
  [['a', '🎵'], ['b', '🎵', 1], ['ab', '🎶', 1]], [['a', '❓'], ['b', '💡', 1], ['a', '👍']], [['a', '🎁'], ['b', '😮', 1], ['b', '😍', 1]],
  [['a', '😢'], ['b', '🤗'], ['a', '😊', 1]], [['a', '✊'], ['b', '✋'], ['b', '😆', 1], ['a', '😝']], [['a', '🤫'], ['b', '😳'], ['ab', '😂', 1]], [['a', '🌻'], ['b', '❤️', 1], ['ab', '😊']]
];
// 날씨와 밤에 맞춘 혼잣말과 이야기. 이모지는 iOS 12에 있는 것만
const MOOD = {
  rain: ['☔', '💦', '🎵', '😊', '☂️'], storm: ['😨', '😳', '☔', '🤗'], snow: ['❄️', '⛄', '😆', '🧣', '✨'], hot: ['💦', '🍉', '😎', '🍦'], cold: ['🥶', '🧣', '☕', '🧤'], fog: ['👀', '❓', '😶'], night: ['🌙', '⭐', '😊', '✨'],
  bath: ['🦷', '🧼', '✨', '😁'], toy: ['🧸', '📦', '🧹', '✨'], bag: ['🎒', '📚', '✏️'], bed: ['😴', '🌙'], wear: ['👕', '🧦'], book: ['📖', '⭐'], tub: ['🛁', '🧼', '💦'], wash: ['💦', '🧼'], pen: ['✏️', '📖'], wc: ['🚽', '🧻'], other: ['🌙', '😊']
};
const SAY = {
  rain: [[['a', '☔'], ['b', '😊'], ['ab', '🎵', 1]], [['a', '💦', 1], ['b', '😝', 1], ['ab', '😂', 1]], [['b', '😢'], ['a', '☂️'], ['b', '❤️', 1]]],
  storm: [[['a', '😨', 1], ['b', '🤗'], ['a', '😊']]],
  snow: [[['a', '⛄'], ['b', '🥕'], ['ab', '👏', 1]], [['a', '❄️', 1], ['b', '😝', 1], ['b', '❄️', 1], ['a', '😂', 1]]],
  hot: [[['a', '🍉'], ['b', '😋'], ['ab', '😎']]], cold: [[['a', '🥶'], ['b', '🧣'], ['a', '😊', 1]]], fog: [[['a', '👀'], ['b', '👋', 1], ['ab', '😊']]],
  night: [[['a', '⭐'], ['b', '🌙'], ['ab', '✨']]], bed: [[['a', '🦷'], ['b', '👍'], ['ab', '✨']], [['a', '🧸'], ['b', '📦'], ['ab', '👏', 1]], [['a', '😴'], ['b', '😴'], ['ab', '👋']]]
};
const LIFE = {};
export const world = (k) => LIFE[k.id];
/* 상태가 바뀔 때마다 맞춘다. free는 비어 있는 칸인지, full은 트리나 상자가 놓인 칸 */
export function sync(k, free, full, now, env) {
  const o = LIFE[k.id], w = o && o.tribe === k.tribe ? o : LIFE[k.id] = { id: k.id, tribe: k.tribe, a: [], q: [], meet: now + 3000, me: null };
  const E = w.env = env || {}, ev = E.ev; w.n = k.land; w.ok = {};
  for (let x = 0; x < w.n; x++) for (let y = 0; y < w.n; y++) if (free(x, y) && full.indexOf(id(x, y)) < 0) w.ok[id(x, y)] = 1;
  const cells = Object.keys(w.ok), old = w.a, used = {}, a = [], tribe = k.tribe || 'dino';
  const seat = (z) => { z.fx = z.x; z.fy = z.y; z.t0 = z.d = 0; z.next = now + rnd(200, 2500); z.dir = z.dir === undefined ? pick([0, 1]) : z.dir; };
  k.builds.filter((b) => fine(b.i)).forEach((b) => {
    const z = old.filter((q) => q.id === 'c' + b.id)[0] || { id: 'c' + b.id, car: 1, dir: 0 }, moved = z.hx !== b.x || z.hy !== b.y;
    z.i = b.i; z.l = b.l; z.b = b.id; z.hx = b.x; z.hy = b.y; z.air = flies(b.i);
    if (z.off || (z.air && !moved && z.x !== undefined)) { used[id(b.x, b.y)] = 1; a.push(z); return; }
    if (z.air) z.alt = z.alt0 = 0;
    if (moved || (!w.ok[id(z.x, z.y)] && id(z.x, z.y) !== id(b.x, b.y)) || used[id(z.x, z.y)]) { z.x = b.x; z.y = b.y; seat(z); z.next = now + 700; }
    used[id(z.x, z.y)] = 1; a.push(z);
  });
  // 걷는 친구는 빈 칸의 절반까지만. 나머지는 땅이 넓어지면 나온다
  let room = Math.max(1, Math.floor(cells.length / 2));
  const here = [E.rare || 0].filter((i) => i > 99); for (let i = 0; i < count(k); i++) here.push(i);
  here.concat(E.callers || []).forEach((i) => {
    const fly = friend(tribe, i).fly, z = old.filter((q) => q.id === 'f' + i)[0] || { id: 'f' + i, i, fly, rare: i > 99 };
    if (fly) { if (z.x === undefined) { z.x = rnd(0, w.n - 1); z.y = rnd(0, w.n - 1); seat(z); } a.push(z); return; }
    if (room < 1) return;
    if (z.x === undefined || !w.ok[id(z.x, z.y)] || used[id(z.x, z.y)]) { const l = cells.filter((c) => !used[c]); if (!l.length) return; const c = pick(l).split(',').map(Number); z.x = c[0]; z.y = c[1]; z.path = []; z.pal = null; seat(z); }
    used[id(z.x, z.y)] = 1; room--; a.push(z);
  });
  // 놀러 온 아이의 대장과 친구들
  (E.guests || []).forEach((g) => { let z = old.filter((q) => q.id === g.id)[0]; if (!z || !w.ok[id(z.x, z.y)] || used[id(z.x, z.y)]) { const l = cells.filter((c) => !used[c]).map((c) => c.split(',').map(Number)).sort((p, q) => q[0] + q[1] - p[0] - p[1]); if (!l.length) return; z = Object.assign(z || {}, g); z.x = l[0][0]; z.y = l[0][1]; seat(z); } used[id(z.x, z.y)] = 1; a.push(z); });
  w.a = a; w.q = w.q.filter((q) => a.indexOf(q.z) >= 0);
  a.forEach((z) => { z.zz = !z.car && !z.guest && !!E.bed && (z.i < E.asleep || (z.i >= count(k) && E.asleep >= count(k))); z.wear = z.car || z.pet || z.fly || z.rare ? '' : z.zz ? 'cap' : E.wx === 'rain' || E.wx === 'storm' ? 'umb' : E.snow ? 'wool' : ''; });
  const sig = [ev && ev.id + ev.spot, E.bed ? 1 : 0, E.wx === 'storm' ? 1 : 0, a.map((z) => z.id).join()].join('|');
  if (sig !== w.sig) { w.sig = sig; plan(w, k, now); }
  return w;
}
// 지금 있는 자리(칸 단위 소수)
export const at = (z, now) => { const t = z.d ? Math.max(0, Math.min(1, (now - z.t0) / z.d)) : 1; return [z.fx + (z.x - z.fx) * t, z.fy + (z.y - z.fy) * t]; };
export const face = (z, x, y) => { const a = x - z.x, b = y - z.y; z.dir = Math.abs(a) > Math.abs(b) ? (a > 0 ? 0 : 2) : b > 0 ? 1 : 3; };
export const mood = (z, e, now, ms) => { z.e = e; z.eu = now + (ms || 1700); };
export const high = (z, now) => { const t = z.d ? Math.max(0, Math.min(1, (now - z.t0) / z.d)) : 1; return (z.alt0 || 0) + ((z.alt || 0) - (z.alt0 || 0)) * t; }; // 비행기 높이 0~1
const horn = (z) => (z.i === 14 ? '✈️' : z.i === 15 ? '⛵' : '🚨');
const go = (z, x, y, now, ms) => { face(z, x, y); z.fx = z.x; z.fy = z.y; z.x = x; z.y = y; z.t0 = now; z.d = ms; z.next = now + ms; z.stop = 0; };
/* 이벤트, 잘 시간, 천둥에 맞춰 저마다 갈 곳을 정한다 */
const far = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
function plan(w, k, now) {
  const E = w.env, ev = E.ev, P = ev && PARTY[ev.t], cells = Object.keys(w.ok).map((c) => c.split(',').map(Number)), folk = w.a.filter((z) => !z.car && !z.fly);
  w.a.forEach((z) => { z.goal = ''; z.miss = 0; z.star = 0; z.park = 0; z.found = 0; }); w.sign = null; w.done = 0; w.row = null;
  const loose = (z) => { if (z.pal) z.pal.pal = null; z.pal = null; z.path = []; z.next = Math.min(z.next, now + rnd(0, 900)); };
  const seats = (l, who) => who.forEach((z) => { const c = l.shift(); if (!c) return; loose(z); z.goal = id(c[0], c[1]); });
  if (E.bed) return w.a.forEach((z) => { if (z.car) { z.goal = id(z.hx, z.hy); z.park = 1; } });
  const wall = () => cells.filter((c) => k.builds.some((b) => !fine(b.i) && far(c, [b.x, b.y]) === 1));
  if (E.wx === 'storm') return seats(wall(), folk);
  if (!P) return;
  const s = ev.spot, star = folk.filter((z) => z.id === 'f' + ev.star)[0] || folk[0], rest = folk.filter((z) => z !== star), by = (l) => l.sort((a, b) => far(a, s) - far(b, s) || a[0] - b[0]);
  if (star) star.star = 1;
  if (P.how === 'ring') { seats(by(cells), (star ? [star] : []).concat(rest)); }
  else if (P.how === 'run') { w.lane = [cells.filter((c) => c[0] === 0), cells.filter((c) => c[0] === w.n - 1)]; if (!w.lane[0].length || !w.lane[1].length) w.lane = [cells.slice(0, Math.ceil(cells.length / 4)), cells.slice(-Math.ceil(cells.length / 4))]; folk.forEach((z) => { z.lap = 0; }); seats(w.lane[0].slice(), folk); }
  else if (P.how === 'hide') seats(wall().sort((a, b) => a[0] + a[1] - b[0] - b[1]), rest);
  else if (P.how === 'line') { w.row = w.a.filter((z) => z.car && !z.air).concat(star ? [star] : [], rest); w.row.forEach(loose); }
  else if (P.how === 'fire') { w.sign = { x: s[0], y: s[1], e: '🔥' }; const c = w.a.filter((z) => z.car && z.i === P.i)[0], l = by(cells.slice()); if (c && l.length) c.goal = id(l[0][0], l[0][1]); seats(l.filter((q) => far(q, s) > 1).slice(1), folk); }
  else if (P.how === 'help' && star) { loose(star); star.goal = id(star.x, star.y); const c = w.a.filter((z) => z.car && z.i === P.i)[0], l = cells.filter((q) => far(q, [star.x, star.y]) === 1); if (c && l.length) { l.sort((a, b) => far(a, [c.x, c.y]) - far(b, [c.x, c.y])); c.goal = id(l[0][0], l[0][1]); } }
}
/* 비행기: 떠서 곧게 날다가 가끔 제자리로 돌아와 쉰다 */
function flight(w, z, now) {
  const to = (x, y, alt, ms) => { const d = z.dir, a = z.alt || 0; go(z, x, y, now, ms); if (z.fx === x && z.fy === y) z.dir = d; z.alt0 = a; z.alt = alt; }, rest = z.park || z.trips > 6;
  if (!z.alt) { if (z.park) { z.next = now + 3000; return; } z.trips = 0; return to(z.x, z.y, 1, 1400); }
  if (rest) { if (z.x !== z.hx) return to(z.hx, z.y, 1, 500 + Math.abs(z.x - z.hx) * 480); if (z.y !== z.hy) return to(z.x, z.hy, 1, 500 + Math.abs(z.y - z.hy) * 480); to(z.x, z.y, 0, 1700); z.trips = 0; z.next += rnd(5000, 9000); return; }
  z.trips = (z.trips || 0) + 1; const side = z.trips % 2, from = side ? z.x : z.y; let v; do { v = Math.round(rnd(-1, w.n)); } while (Math.abs(v - from) < 1.5);
  to(side ? v : z.x, side ? z.y : v, 1, 500 + Math.abs(v - from) * 480); if (Math.random() < .2) mood(z, pick(['☁️', '👋', '✨']), now, 1800);
}
// 갈 곳으로 한 칸. 닿았으면 2, 움직였으면 1, 길이 막혔으면 0
function toward(w, z, goal, now, ms, busy) {
  const here = id(z.x, z.y); if (here === goal) return 2;
  const r = route((c) => { const q = c.split(','); return (w.ok[c] || (z.car && c === id(z.hx, z.hy))) && !busy(Number(q[0]), Number(q[1]), z); }, here, [goal]);
  if (!r || !r.length) { z.miss = (z.miss || 0) + 1; z.next = now + rnd(600, 1300); return 0; }
  z.miss = 0; go(z, r[0][0], r[0][1], now, ms); return 1;
}
/* 이벤트에 맞춘 한 걸음. 할 것이 없으면 false를 돌려주고 평소처럼 지낸다 */
function act(w, z, now, busy) {
  const E = w.env, ev = E.ev, P = ev && !E.bed && PARTY[ev.t], show = (l, ms) => { mood(z, pick(l), now, ms || 1500); z.next = now + rnd(1700, 3600); };
  if (P && P.how === 'line' && w.row) {
    const i = w.row.indexOf(z); if (i < 0) return false;
    if (Math.random() < .08) mood(z, pick(z.star ? P.s : P.a), now, 1600);
    if (!i) { if (!z.way || z.way === id(z.x, z.y) || z.miss > 2) { const l = Object.keys(w.ok).filter((c) => { const q = c.split(','), e = w.n - 1; return (Number(q[0]) === 0 || Number(q[1]) === 0 || Number(q[0]) === e || Number(q[1]) === e); }); z.way = pick(l.length ? l : Object.keys(w.ok)); z.miss = 0; } toward(w, z, z.way, now, 1100, busy); return true; }
    const p = w.row[i - 1], g = id(p.fx, p.fy); if (far([z.x, z.y], [p.x, p.y]) <= 1) { z.next = now + 200; return true; }
    if (toward(w, z, w.ok[g] ? g : id(p.x, p.y), now, 950, busy) === 0) { const l = DIR.map((d) => id(p.x + d[0], p.y + d[1])).filter((c) => w.ok[c]); if (l.length) toward(w, z, pick(l), now, 950, busy); z.next = Math.max(z.next, now + 200); }
    return true;
  }
  if (!z.goal) return false;
  const quick = P && (P.how === 'run' || (z.car && P.i === z.i)), r = toward(w, z, z.goal, now, z.car ? 620 : quick ? 640 : 1000, busy);
  if (r === 1) { if (z.car && P && Math.random() < .5) mood(z, horn(z), now, 900); else if (quick && Math.random() < .2) mood(z, '💨', now, 700); return true; }
  if (r === 0) {
    if (z.miss < 5) return true;
    // 도우러 가는 차는 옆자리로 돌아가고, 나머지는 평소처럼 논다
    const q = z.car && P && P.i === z.i && !w.done && (P.how === 'fire' ? ev.spot : (w.a.filter((v) => v.star).map((v) => [v.x, v.y])[0]));
    z.goal = ''; z.miss = 0;
    if (q) z.goal = pick(Object.keys(w.ok).filter((c) => { const p = c.split(',').map(Number); return !busy(p[0], p[1], z) && far(p, q) > 0; }).sort((a, b) => far(a.split(','), q) - far(b.split(','), q)).slice(0, 6)) || '';
    return true;
  }
  // 도착한 뒤
  if (z.park) { z.next = now + 3000; return true; }
  if (!P) { if (E.wx === 'storm') { show(MOOD.storm); return true; } return false; }
  if (z.car) {
    if (!w.done) { w.done = now; mood(z, P.how === 'fire' ? '💦' : '💙', now, 3000); }
    const t = now - w.done; if (w.sign) w.sign.e = t < 5000 ? '💦' : t < 9000 ? '✨' : '';
    z.next = now + 500; if (t > 12000) { z.goal = ''; if (w.sign) w.sign = null; }
    return true;
  }
  if (P.how === 'run') { z.lap++; const l = w.lane[z.lap % 2].filter((c) => !busy(c[0], c[1], z)); show(z.star ? P.s : P.a, 1100); if (l.length) { const c = pick(l); z.goal = id(c[0], c[1]); } z.next = now + rnd(500, 1500); return true; }
  if (P.how === 'help') { if (w.done) { show(['😊', '❤️', '😆']); z.jump = now; } else show(P.s); return true; }
  if (P.how === 'hide') { show(z.found ? ['😆', '😝'] : P.a, 1200); z.next = now + rnd(2500, 6000); return true; }
  face(z, ev.spot[0], ev.spot[1]); show(P.how === 'fire' ? (w.done ? ['👏', '😊', '👍'] : ['😮', '😳']) : z.star ? P.s : P.a); if (Math.random() < .5 && P.how !== 'fire') z.jump = now;
  return true;
}
// 단추를 누르면 모인 친구들이 한꺼번에 신나한다
export function cheer(w, now) { const P = w.env.ev && PARTY[w.env.ev.t]; w.a.forEach((z) => { if (z.zz || z.car) return; mood(z, pick(P && P.a.length ? P.a : ['😆', '🎉', '❤️']), now, 1700); if (!z.fly) z.jump = now; }); return w.a; }
// 빈 칸만 밟고 가는 가장 짧은 길. 도착은 goal 가운데 아무 칸
export function route(ok, from, goal) {
  const prev = {}, q = [from]; prev[from] = '';
  for (let i = 0; i < q.length; i++) {
    if (goal.indexOf(q[i]) >= 0) { const r = []; let c = q[i]; while (c !== from) { r.unshift(c.split(',').map(Number)); c = prev[c]; } return r; }
    const c = q[i].split(',').map(Number);
    DIR.forEach((d) => { const n = id(c[0] + d[0], c[1] + d[1]); if (ok(n) && prev[n] === undefined) { prev[n] = q[i]; q.push(n); } });
  }
  return null;
}
function meet(w, now) {
  const l = w.a.filter((z) => !z.car && !z.fly && !z.pal && !z.goal && !z.zz && !w.row && z.id !== w.hold && !(z.path && z.path.length) && now >= z.t0 + z.d);
  if (l.length < 2) return false;
  const a = pick(l), b = pick(l.filter((z) => z !== a)), near = DIR.map((d) => id(b.x + d[0], b.y + d[1]));
  const r = route((c) => w.ok[c] && !w.a.some((z) => z !== a && !z.fly && !z.alt && !z.off && id(z.x, z.y) === c), id(a.x, a.y), near);
  if (!r || r.length > 9) return false;
  a.path = r; a.pal = b; b.pal = a; b.wait = now + 25000; a.wait = b.wait; a.lead = 1; b.lead = 0; a.next = Math.min(a.next, now);
  return true;
}
function talk(w, a, b, now) {
  const E = w.env || {}, m = SAY[E.bed ? 'bed' : E.wx] || SAY[E.feel] || (E.night && SAY.night), s = pick(m && Math.random() < .6 ? m : TALK); let t = now + 150;
  face(a, b.x, b.y); face(b, a.x, a.y); a.lead = 0;
  s.forEach((q) => { q[0].split('').forEach((c) => w.q.push({ at: t, z: c === 'a' ? a : b, e: q[1], j: q[2] })); t += 1500; });
  a.next = b.next = t + rnd(0, 900); a.wait = b.wait = t;
}
/* 한 걸음. 새로 움직이거나 표정이 바뀐 것만 돌려준다 */
export function tick(w, now) {
  const E = w.env || {}, slow = E.wx === 'snow' || E.wx === 'rain' || E.wx === 'storm' ? 1.35 : 1, own = E.bed ? MOOD[E.job] || MOOD.other : MOOD[E.wx] || MOOD[E.feel] || (E.night && MOOD.night), alone = () => pick(own && (E.bed || Math.random() < .65) ? own : ALONE);
  const out = [], put = (z) => { if (out.indexOf(z) < 0) out.push(z); }, mine = (x, y) => !!w.me && Math.abs(w.me[0] - x) < .8 && Math.abs(w.me[1] - y) < .8, busy = (x, y, z) => mine(x, y) || w.a.some((q) => q !== z && !q.fly && !q.alt && !q.off && q.x === x && q.y === y);
  w.q = w.q.filter((q) => { if (q.at > now) return true; mood(q.z, q.e, now, 1400); if (q.j) q.z.jump = now; put(q.z); return false; });
  if (now > w.meet) w.meet = now + (meet(w, now) ? rnd(5000, 10000) : 800);
  w.a.forEach((z) => {
    if (z.e && now > z.eu) { z.e = ''; put(z); }
    // 1인칭으로 다가가면 멈춰서 인사한다
    if (z.off) return; // 아이가 타고 있다
    // 이야기하는 동안에는 그 자리에 선다
    if (w.hold === z.id) { if (now >= z.t0 + z.d) z.next = now + 600; return; }
    if (z.rare && !z.zz && !z.e && Math.random() < .02) { mood(z, pick(['✨', '🌟', '💫']), now, 2200); put(z); }
    if (z.zz) { if (now < z.next) return; mood(z, '💤', now, 3600); z.next = now + rnd(4000, 6500); return put(z); }
    if (w.me && !z.car && !z.fly && now >= z.t0 + z.d && !(now < z.hi) && Math.abs(w.me[0] - z.x) + Math.abs(w.me[1] - z.y) < 1.6) { z.hi = now + 15000; if (!z.pal || z.lead) { if (z.pal) z.pal.pal = null; z.pal = null; z.path = []; face(z, w.me[0], w.me[1]); mood(z, pick(['👋', '😊', '❤️', '😄']), now, 2200); z.jump = now; z.next = now + 2800; return put(z); } }
    if (z.pal && now > z.wait) { z.pal = null; z.path = []; }
    if (now < z.next) return;
    if (z.air) { flight(w, z, now); return put(z); }
    if (!z.fly && !(z.path && z.path.length && !w.row && !z.goal) && act(w, z, now, busy)) return put(z);
    if (z.car) {
      const l = DIR.map((d, i) => [z.x + d[0], z.y + d[1], i]).filter((c) => (w.ok[id(c[0], c[1])] || (c[0] === z.hx && c[1] === z.hy)) && !busy(c[0], c[1], z));
      if (!l.length) { z.next = now + 700; if (!z.stop && Math.random() < .3) { mood(z, horn(z), now); put(z); } z.stop = 1; return; }
      // 되도록 곧게 가고, 막다른 곳에서만 되돌아온다
      const back = (z.dir + 2) % 4, fw = l.filter((c) => c[2] === z.dir)[0], turn = l.filter((c) => c[2] !== back), c = fw && Math.random() < .7 ? fw : pick(turn.length ? turn : l);
      go(z, c[0], c[1], now, 1050 * slow); if (Math.random() < .05) mood(z, horn(z), now, 2000); return put(z);
    }
    if (z.fly) { const x = rnd(-.3, w.n - .7), y = rnd(-.3, w.n - .7), d = Math.sqrt((x - z.x) * (x - z.x) + (y - z.y) * (y - z.y)); go(z, x, y, now, 900 + d * 1300); z.next += rnd(0, 1800); if (Math.random() < .25) mood(z, own ? alone() : pick(['🎵', '✨', '😊']), now); return put(z); }
    if (z.pal && !z.lead) { z.next = now + 400; if (z.pal.pal !== z) z.pal = null; return; }
    if (z.path && z.path.length) {
      const c = z.path[0];
      if (!w.ok[id(c[0], c[1])] || busy(c[0], c[1], z)) { z.path = []; if (z.pal) { z.pal.pal = null; z.pal = null; } z.next = now + rnd(300, 1200); return; }
      z.path.shift(); go(z, c[0], c[1], now, 1250); return put(z);
    }
    if (z.pal) { const b = z.pal; if (Math.abs(b.x - z.x) + Math.abs(b.y - z.y) === 1 && b.pal === z) { talk(w, z, b, now); put(z); return put(b); } b.pal = null; z.pal = null; }
    if (Math.random() < (E.bed ? .55 : own ? .3 : .22)) { mood(z, alone(), now, 2400); z.next = now + rnd(2400, 4500); return put(z); }
    // 한 방향으로 한 칸에서 세 칸
    const l = DIR.filter((d) => w.ok[id(z.x + d[0], z.y + d[1])] && !busy(z.x + d[0], z.y + d[1], z));
    if (!l.length) { z.next = now + 2000; return; }
    const d = pick(l), p = []; for (let i = 1; i <= 1 + Math.floor(Math.random() * 3) && w.ok[id(z.x + d[0] * i, z.y + d[1] * i)]; i++) p.push([z.x + d[0] * i, z.y + d[1] * i]);
    z.path = p; z.next = now + rnd(200, 2600);
  });
  return out;
}
