/* 마을의 움직임. 친구는 걷고 만나서 이야기하고, 탈것은 쉬지 않고 돌아다닌다.
   자리는 칸 단위로 정하고, 그리는 쪽(live.js, walk.js)이 앞뒤 칸 사이를 이어서 보여 준다. 기기에서만 기억한다 */
import { count, friend } from './friends.js';
import { fine } from './more.js';
const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]]; // 0 오른쪽 아래, 1 왼쪽 아래, 2 왼쪽 위, 3 오른쪽 위
const pick = (l) => l[Math.floor(Math.random() * l.length)], rnd = (a, b) => a + Math.random() * (b - a), id = (x, y) => x + ',' + y;
const ALONE = ['💤', '🎵', '😊', '🌸', '😋', '💭', '✨', '😴'];
// 둘이 만나서 나누는 이야기. [누가, 이모지, 뛰기]. a가 다가간 친구, b가 기다린 친구
const TALK = [
  [['a', '👋', 1], ['b', '👋', 1], ['ab', '😊']], [['a', '🍎'], ['b', '😋'], ['b', '❤️', 1]], [['a', '⚽', 1], ['b', '⚽', 1], ['a', '⚽', 1], ['ab', '😆']],
  [['a', '🎵'], ['b', '🎵', 1], ['ab', '🎶', 1]], [['a', '❓'], ['b', '💡', 1], ['a', '👍']], [['a', '🎁'], ['b', '😮', 1], ['b', '😍', 1]],
  [['a', '😢'], ['b', '🤗'], ['a', '😊', 1]], [['a', '✊'], ['b', '✋'], ['b', '😆', 1], ['a', '😝']], [['a', '🤫'], ['b', '😳'], ['ab', '😂', 1]], [['a', '🌻'], ['b', '❤️', 1], ['ab', '😊']]
];
const LIFE = {};
export const world = (k) => LIFE[k.id];
/* 상태가 바뀔 때마다 맞춘다. free는 비어 있는 칸인지, full은 트리나 상자가 놓인 칸 */
export function sync(k, free, full, now) {
  const o = LIFE[k.id], w = o && o.tribe === k.tribe ? o : LIFE[k.id] = { id: k.id, tribe: k.tribe, a: [], q: [], meet: now + 3000, me: null };
  w.n = k.land; w.ok = {};
  for (let x = 0; x < w.n; x++) for (let y = 0; y < w.n; y++) if (free(x, y) && full.indexOf(id(x, y)) < 0) w.ok[id(x, y)] = 1;
  const cells = Object.keys(w.ok), old = w.a, used = {}, a = [], tribe = k.tribe || 'dino';
  const seat = (z) => { z.fx = z.x; z.fy = z.y; z.t0 = z.d = 0; z.next = now + rnd(200, 2500); z.dir = z.dir === undefined ? pick([0, 1]) : z.dir; };
  k.builds.filter((b) => fine(b.i)).forEach((b) => {
    const z = old.filter((q) => q.id === 'c' + b.id)[0] || { id: 'c' + b.id, car: 1, dir: 0 }, moved = z.hx !== b.x || z.hy !== b.y;
    z.i = b.i; z.l = b.l; z.b = b.id; z.hx = b.x; z.hy = b.y;
    if (moved || (!w.ok[id(z.x, z.y)] && id(z.x, z.y) !== id(b.x, b.y)) || used[id(z.x, z.y)]) { z.x = b.x; z.y = b.y; seat(z); z.next = now + 700; }
    used[id(z.x, z.y)] = 1; a.push(z);
  });
  // 걷는 친구는 빈 칸의 절반까지만. 나머지는 땅이 넓어지면 나온다
  let room = Math.max(1, Math.floor(cells.length / 2));
  for (let i = 0; i < count(k); i++) {
    const fly = friend(tribe, i).fly, z = old.filter((q) => q.id === 'f' + i)[0] || { id: 'f' + i, i, fly };
    if (fly) { if (z.x === undefined) { z.x = rnd(0, w.n - 1); z.y = rnd(0, w.n - 1); seat(z); } a.push(z); continue; }
    if (room < 1) continue;
    if (z.x === undefined || !w.ok[id(z.x, z.y)] || used[id(z.x, z.y)]) { const l = cells.filter((c) => !used[c]); if (!l.length) continue; const c = pick(l).split(',').map(Number); z.x = c[0]; z.y = c[1]; z.path = []; z.pal = null; seat(z); }
    used[id(z.x, z.y)] = 1; room--; a.push(z);
  }
  w.a = a; w.q = w.q.filter((q) => a.indexOf(q.z) >= 0);
  return w;
}
// 지금 있는 자리(칸 단위 소수)
export const at = (z, now) => { const t = z.d ? Math.max(0, Math.min(1, (now - z.t0) / z.d)) : 1; return [z.fx + (z.x - z.fx) * t, z.fy + (z.y - z.fy) * t]; };
export const face = (z, x, y) => { const a = x - z.x, b = y - z.y; z.dir = Math.abs(a) > Math.abs(b) ? (a > 0 ? 0 : 2) : b > 0 ? 1 : 3; };
export const mood = (z, e, now, ms) => { z.e = e; z.eu = now + (ms || 1700); };
const go = (z, x, y, now, ms) => { face(z, x, y); z.fx = z.x; z.fy = z.y; z.x = x; z.y = y; z.t0 = now; z.d = ms; z.next = now + ms; z.stop = 0; };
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
  const l = w.a.filter((z) => !z.car && !z.fly && !z.pal && !(z.path && z.path.length) && now >= z.t0 + z.d);
  if (l.length < 2) return false;
  const a = pick(l), b = pick(l.filter((z) => z !== a)), near = DIR.map((d) => id(b.x + d[0], b.y + d[1]));
  const r = route((c) => w.ok[c] && !w.a.some((z) => z !== a && !z.fly && id(z.x, z.y) === c), id(a.x, a.y), near);
  if (!r || r.length > 9) return false;
  a.path = r; a.pal = b; b.pal = a; b.wait = now + 25000; a.wait = b.wait; a.lead = 1; b.lead = 0; a.next = Math.min(a.next, now);
  return true;
}
function talk(w, a, b, now) {
  const s = pick(TALK); let t = now + 150;
  face(a, b.x, b.y); face(b, a.x, a.y); a.lead = 0;
  s.forEach((q) => { q[0].split('').forEach((c) => w.q.push({ at: t, z: c === 'a' ? a : b, e: q[1], j: q[2] })); t += 1500; });
  a.next = b.next = t + rnd(0, 900); a.wait = b.wait = t;
}
/* 한 걸음. 새로 움직이거나 표정이 바뀐 것만 돌려준다 */
export function tick(w, now) {
  const out = [], put = (z) => { if (out.indexOf(z) < 0) out.push(z); }, mine = (x, y) => !!w.me && Math.abs(w.me[0] - x) < .8 && Math.abs(w.me[1] - y) < .8, busy = (x, y, z) => mine(x, y) || w.a.some((q) => q !== z && !q.fly && q.x === x && q.y === y);
  w.q = w.q.filter((q) => { if (q.at > now) return true; mood(q.z, q.e, now, 1400); if (q.j) q.z.jump = now; put(q.z); return false; });
  if (now > w.meet) w.meet = now + (meet(w, now) ? rnd(5000, 10000) : 800);
  w.a.forEach((z) => {
    if (z.e && now > z.eu) { z.e = ''; put(z); }
    // 1인칭으로 다가가면 멈춰서 인사한다
    if (w.me && !z.car && !z.fly && now >= z.t0 + z.d && !(now < z.hi) && Math.abs(w.me[0] - z.x) + Math.abs(w.me[1] - z.y) < 1.6) { z.hi = now + 15000; if (!z.pal || z.lead) { if (z.pal) z.pal.pal = null; z.pal = null; z.path = []; face(z, w.me[0], w.me[1]); mood(z, pick(['👋', '😊', '❤️', '😄']), now, 2200); z.jump = now; z.next = now + 2800; return put(z); } }
    if (z.pal && now > z.wait) { z.pal = null; z.path = []; }
    if (now < z.next) return;
    if (z.car) {
      const l = DIR.map((d, i) => [z.x + d[0], z.y + d[1], i]).filter((c) => (w.ok[id(c[0], c[1])] || (c[0] === z.hx && c[1] === z.hy)) && !busy(c[0], c[1], z));
      if (!l.length) { z.next = now + 700; if (!z.stop && Math.random() < .3) { mood(z, '🚨', now); put(z); } z.stop = 1; return; }
      // 되도록 곧게 가고, 막다른 곳에서만 되돌아온다
      const back = (z.dir + 2) % 4, fw = l.filter((c) => c[2] === z.dir)[0], turn = l.filter((c) => c[2] !== back), c = fw && Math.random() < .7 ? fw : pick(turn.length ? turn : l);
      go(z, c[0], c[1], now, 1050); if (Math.random() < .05) mood(z, '🚨', now, 2000); return put(z);
    }
    if (z.fly) { const x = rnd(-.3, w.n - .7), y = rnd(-.3, w.n - .7), d = Math.sqrt((x - z.x) * (x - z.x) + (y - z.y) * (y - z.y)); go(z, x, y, now, 900 + d * 1300); z.next += rnd(0, 1800); if (Math.random() < .25) mood(z, pick(['🎵', '✨', '😊']), now); return put(z); }
    if (z.pal && !z.lead) { z.next = now + 400; if (z.pal.pal !== z) z.pal = null; return; }
    if (z.path && z.path.length) {
      const c = z.path[0];
      if (!w.ok[id(c[0], c[1])] || busy(c[0], c[1], z)) { z.path = []; if (z.pal) { z.pal.pal = null; z.pal = null; } z.next = now + rnd(300, 1200); return; }
      z.path.shift(); go(z, c[0], c[1], now, 1250); return put(z);
    }
    if (z.pal) { const b = z.pal; if (Math.abs(b.x - z.x) + Math.abs(b.y - z.y) === 1 && b.pal === z) { talk(w, z, b, now); put(z); return put(b); } b.pal = null; z.pal = null; }
    if (Math.random() < .22) { mood(z, pick(ALONE), now, 2400); z.next = now + rnd(2400, 4500); return put(z); }
    // 한 방향으로 한 칸에서 세 칸
    const l = DIR.filter((d) => w.ok[id(z.x + d[0], z.y + d[1])] && !busy(z.x + d[0], z.y + d[1], z));
    if (!l.length) { z.next = now + 2000; return; }
    const d = pick(l), p = []; for (let i = 1; i <= 1 + Math.floor(Math.random() * 3) && w.ok[id(z.x + d[0] * i, z.y + d[1] * i)]; i++) p.push([z.x + d[0] * i, z.y + d[1] * i]);
    z.path = p; z.next = now + rnd(200, 2600);
  });
  return out;
}
