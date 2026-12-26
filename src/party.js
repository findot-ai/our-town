/* 마을의 하루: 날씨, 해가 지는 때, 깜짝 이벤트. 언제 무엇이 열리는지만 정하고, 움직임은 life.js가 맡는다 */
const has = (k, i) => k.builds.some((b) => b.i === i);
const dry = (c) => c.wx !== 'rain' && c.wx !== 'storm', day = (c) => dry(c) && !c.night;
/* n 이름(@는 주인공), p 소품, how 움직임, ok 열리는 조건, a 모인 친구, s 주인공의 이모지.
   how: ring 둘러서기, run 달리기, hide 숨기, line 줄지어 행진, fire 불 끄기, help 도우러 가기 */
export const PARTY = {
  cake: { n: '@의 생일 파티', e: '🎂', p: 'cake', how: 'ring', ok: dry, a: ['🎉', '🎁', '👏', '🎵', '😋'], s: ['😍', '❤️', '😆'] },
  stage: { n: '@의 음악회', e: '🎤', p: 'stage', how: 'ring', ok: day, a: ['🎵', '👏', '🎶', '😆', '❤️'], s: ['🎤', '🎶', '🎸'] },
  picnic: { n: '마을 소풍', e: '🍎', p: 'mat', how: 'ring', ok: (c) => day(c) && !c.snow, a: ['🍎', '🍉', '😋', '🍪', '🍓'], s: ['🍞', '😋'] },
  run: { n: '달리기 시합', e: '🏁', p: '', how: 'run', ok: day, a: ['🏅', '💨', '💪', '😆'], s: ['🏆', '💨'] },
  hide: { n: '숨바꼭질', e: '🔍', p: '', how: 'hide', ok: (c, k) => day(c) && k.builds.length > 2, a: ['🤫', '🙈', '😶'], s: ['🔍', '❓', '👀'] },
  line: { n: '마을 행진', e: '🎺', p: '', how: 'line', ok: day, a: ['🎺', '🥁', '🎵', '🚩', '🎉'], s: ['🚩', '🎺'] },
  fire: { n: '소방 훈련', e: '🚒', p: '', how: 'fire', i: 8, ok: (c, k) => has(k, 8) && k.builds.length > 1, a: ['😮', '👏', '💪', '😊'], s: ['😮', '👏'] },
  lost: { n: '길 잃은 @', e: '🚓', p: '', how: 'help', i: 9, ok: (c, k) => has(k, 9), a: [], s: ['😢', '❓'] },
  sick: { n: '무릎을 다친 @', e: '🚑', p: '', how: 'help', i: 10, ok: (c, k) => has(k, 10), a: [], s: ['🤕', '😢'] },
  snow: { n: '눈사람 만들기', e: '⛄', p: 'man', how: 'ring', ok: (c) => c.snow && !c.night && dry(c), a: ['⛄', '❄️', '😆', '🧣', '👏'], s: ['🥕', '⛄'] },
  pool: { n: '물웅덩이 첨벙', e: '💦', p: 'pool', how: 'ring', ok: (c) => c.wx === 'rain' && !c.night, a: ['💦', '😆', '☔', '🎵'], s: ['💦', '😝'] },
  camp: { n: '별 보는 밤', e: '⭐', p: 'camp', how: 'ring', ok: (c) => c.night && dry(c), a: ['⭐', '✨', '🌙', '😊', '🎵'], s: ['🔭', '🌟'] }
};
export const hash = (s) => { let h = 7; String(s).split('').forEach((c) => { h = (h * 31 + c.charCodeAt(0)) % 1000003; }); for (let i = 0; i < 3; i++) h = (h * 7919 + 104729) % 1000003; return h; };
/* 10분마다 네 번에 세 번꼴로 하나씩, 4분 동안. 같은 때 같은 마을에는 어느 화면에서나 같은 이벤트가 열린다 */
export const LONG = 4;
const kept = {};
export function party(k, c, day, min, force) {
  const s = Math.floor(min / 10), r = hash(day + k.id + s), at = s * 10 + r % 6, on = force || (r % 4 !== 3 && min >= at && min < at + LONG);
  if (!on || c.bed || c.wx === 'storm') return null;
  const id = k.id + day + (force || s), old = kept[k.id], can = (t) => PARTY[t].ok(c, k);
  // 도중에 날씨가 바뀌어도 하던 것은 마저 한다
  if (old && old.id === id && k.builds.length === old.b) return old;
  const l = Object.keys(PARTY).filter(can), now = l.filter((t) => t === 'snow' || t === 'pool' || t === 'camp'), t = force || (now.length && r % 5 < 2 ? now[0] : l[Math.floor(r / 7) % l.length]);
  return t && PARTY[t] ? (kept[k.id] = { id, t, r, b: k.builds.length }) : null;
}
// 해 뜨고 지는 때(한국, 달마다 대강). 분으로 준다
const UP = [462, 440, 400, 355, 322, 312, 322, 347, 372, 398, 430, 455], DOWN = [1050, 1085, 1113, 1140, 1167, 1190, 1187, 1158, 1115, 1070, 1038, 1030];
export const night = (min, month) => min >= DOWN[month] || min < UP[month];
// 지금 눈이 오거나 오늘 온 눈이 쌓였는지
export const white = (w, d, h) => !!w && (w.k === 'snow' || w.hours.some((x) => x.d === d && x.h <= h && x.k === 'snow' && x.mm >= .3 && w.t <= 2));

/* 소품. 가로세로 8칸 안에 블록으로 쌓는다 */
const put = (v, a, b, c, d, z, f) => { for (let x = a; x < b; x++) for (let y = c; y < d; y++) { const q = typeof f === 'string' ? f : f(x, y); if (q) v.set(x + ',' + y + ',' + z, q); } };
export const PROP = {
  cake(v) { put(v, 0, 8, 0, 8, 0, '#f7f9fb'); for (let z = 1; z < 4; z++) put(v, 1, 7, 1, 7, z, z === 2 ? '#ffe9c4' : '#ff9ab8'); put(v, 1, 7, 1, 7, 4, (x, y) => ((x + y) % 3 ? '#fffdf6' : '#ff6f91')); [[2, 2], [5, 2], [2, 5], [5, 5]].forEach((q) => { v.set(q + ',5', '#4aa8ff'); v.set(q + ',6', '#ffc31f'); }); },
  stage(v) { put(v, 0, 8, 0, 8, 0, '#8a5a36'); put(v, 0, 8, 0, 8, 1, (x, y) => ((x + y) % 2 ? '#c98f56' : '#d9a066')); [[0, 0], [7, 0], [0, 7]].forEach((q) => { for (let z = 2; z < 8; z++) v.set(q + ',' + z, '#8a63d2'); }); put(v, 0, 8, 0, 1, 8, (x) => (x % 2 ? '#ffc31f' : '#ff6f91')); put(v, 0, 1, 0, 8, 8, (x, y) => (y % 2 ? '#ffc31f' : '#ff6f91')); v.set('5,5,2', '#3b3f52'); v.set('5,5,3', '#3b3f52'); v.set('5,5,4', '#3b3f52'); v.set('5,5,5', '#dfe6ee'); },
  mat(v) { put(v, 0, 8, 0, 8, 0, (x, y) => ((x >> 1) + (y >> 1) & 1 ? '#ffffff' : '#e2503c')); put(v, 2, 5, 2, 4, 1, '#b5793f'); put(v, 2, 5, 2, 4, 2, (x) => (x % 2 ? '#e23b32' : '#8fd06a')); v.set('6,5,1', '#ffc31f'); v.set('5,6,1', '#ff9ab8'); v.set('2,6,1', '#8fd06a'); },
  man(v) { for (let z = 0; z < 4; z++) put(v, z === 0 || z === 3 ? 2 : 1, z === 0 || z === 3 ? 6 : 7, z === 0 || z === 3 ? 2 : 1, z === 0 || z === 3 ? 6 : 7, z, '#f8fcff'); put(v, 2, 6, 2, 6, 4, '#d0341f'); for (let z = 5; z < 8; z++) put(v, 2, 6, 2, 6, z, '#f8fcff'); v.set('3,5,7', '#141b28'); v.set('5,5,7', '#141b28'); v.set('4,6,6', '#ee8a35'); v.set('5,3,7', '#141b28'); put(v, 2, 6, 2, 6, 8, '#3b3f52'); put(v, 3, 5, 3, 5, 9, '#3b3f52'); },
  pool(v) { put(v, 0, 8, 0, 8, 0, (x, y) => ((x === 0 || x === 7) && (y === 0 || y === 7) ? '' : (x + y) % 5 ? '#5ab4ea' : '#a9dcf7')); },
  camp(v) { [[2, 3], [3, 2], [4, 5], [5, 4], [3, 4], [4, 3]].forEach((q) => v.set(q + ',0', '#7a4b2a')); put(v, 3, 5, 3, 5, 1, '#ee5a24'); put(v, 3, 5, 3, 5, 2, '#ff9f1c'); v.set('3,4,3', '#ffc93a'); v.set('4,3,3', '#ffc93a'); v.set('4,4,3', '#ff9f1c'); v.set('4,4,4', '#ffe27a'); [[0, 3], [0, 4], [7, 3], [7, 4], [3, 0], [4, 0], [3, 7], [4, 7]].forEach((q) => v.set(q + ',0', '#9aa3ad')); }
};
const made = {};
export const prop = (p) => { if (!made[p]) PROP[p](made[p] = new Map()); return made[p]; };

/* 친구 옷: 비 오면 우산, 눈 오면 털모자, 잘 때는 잠자리 모자 */
const COLOR = ['#e2503c', '#ffc93a', '#4a8fe0', '#4fae5b', '#a06fd6', '#ff9ab8'];
export function wearing(v, kind, i) {
  const p = Array.from(v.keys()).map((k) => k.split(',').map(Number)), h = Math.max.apply(null, p.map((q) => q[2])), t = p.filter((q) => q[2] >= h - 1), mid = (a) => Math.round(t.reduce((s, q) => s + q[a], 0) / t.length), mx = mid(0), my = 1, r = new Map(v), c = COLOR[i % COLOR.length];
  const S = (x, y, z, q) => r.set((mx + x) + ',' + (my + y) + ',' + (h + z), q), sq = (a, b, d, e, z, q) => { for (let x = a; x < b; x++) for (let y = d; y < e; y++) S(x, y, z, q); };
  if (kind === 'umb') { S(0, 0, 1, '#dfe6ee'); S(0, 0, 2, '#dfe6ee'); for (let x = -4; x < 5; x++) for (let y = -3; y < 4; y++) if (Math.abs(x) + Math.abs(y) < 6) S(x, y, 3, x % 2 ? '#ffffff' : c); sq(-2, 3, -1, 2, 4, c); S(0, 0, 5, '#ffffff'); }
  else if (kind === 'wool') { sq(-2, 2, -1, 2, 1, '#ffffff'); sq(-2, 2, -1, 2, 2, c); sq(-1, 1, 0, 1, 3, c); S(0, 0, 4, '#ffffff'); }
  else { sq(-2, 2, -1, 2, 1, '#ffffff'); sq(-2, 1, 0, 1, 2, '#5b7fd6'); S(-2, 0, 3, '#5b7fd6'); S(-3, 0, 3, '#5b7fd6'); S(-4, 0, 2, '#ffc93a'); }
  return r;
}

/* 이웃 마을: 종족마다 하나씩 있고, 건물은 날마다 조금씩 다르다 */
export const NEAR = { dino: '티라노 계곡', sea: '산호 바다', robot: '달나라 기지', forest: '도토리 숲' };
const near = {};
export function village(w, day, steps) {
  if (near[w] && near[w].day === day) return near[w];
  const l = [], used = { '7,7': 1, '6,7': 1, '7,6': 1 }; let h = hash(day + w);
  [0, 1, 2, 3, 4, 5, 6, 7, 11, 12, 13, 8, 9, 10, 14, 15].filter((i) => i > 7 || hash(day + w + i) % 3).forEach((i) => { let x, y; do { h = hash(h + 1); x = h % 8; y = Math.floor(h / 8) % 8; } while (used[x + ',' + y] || used[(x + 1) + ',' + y] || used[(x - 1) + ',' + y]); used[x + ',' + y] = 1; l.push({ id: w + i, i, l: 1 + hash(w + i) % 3, x, y }); });
  return (near[w] = { id: 'n-' + w, nb: true, name: NEAR[w], tribe: w, land: 8, big: false, builds: l, bal: 0, total: steps[steps.length - 1] || 0, steps, tasks: [], day });
}
