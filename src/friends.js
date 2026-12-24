/* 마을 친구들. 종족마다 6마리, 건물을 지을 때마다 한 마리씩 온다. 마지막 값이 1이면 날아다니는 친구
   옆모습 그림을 두께 3으로 늘려 블록으로 만든다. 소문자 l은 다리(양옆만), K는 눈 */
const C = { G: '#4fae5b', g: '#2f7d3d', B: '#4a8fe0', b: '#2c5fa8', R: '#e2503c', O: '#ee8a35', Y: '#ffc93a', P: '#a06fd6', p: '#ff9ab8', W: '#f7f9fb', S: '#a9b2c3', D: '#3b3f52', N: '#9a6a3e', n: '#6b4527', T: '#35cfc6', K: '#141b28', C: '#ffe2b8' };
const F = {
  dino: [
    ['트리케라톱스', ['......OO.W.', '.....OOOOWW', 'OOOOOOOOKO.', 'OOOOOOOOOOO', '.OOOOOOO...', '.l..l......', '.l..l......'], 'O'],
    ['브라키오사우루스', ['.......BBB', '.......BKB', '.......BB.', '.......BB.', '.BBBBBBB..', 'BBBBBBBB..', 'B.BBBBBB..', '..l..l....', '..l..l....'], 'B'],
    ['스테고사우루스', ['...R.R....', '..RRRRR...', '.GGGGGGG..', 'GGGGGGGGGG', 'G.GGGGGGKG', '...l..l...', '...l..l...'], 'g'],
    ['아기 공룡', ['..YYY..', '..YKY..', '..YYYY.', '.WYYYW.', '.WWWWW.', '.WWpWW.', '..WWW..'], 'Y'],
    ['안킬로사우루스', ['...W.W.W...', 'DD.NNNNNN..', 'DDNNNNNNNKN', '..NNNNNNNNN', '...l...l...'], 'n'],
    ['익룡', ['....P....', 'PP..PP..Y', '.PPPPPPKP', '..PPPPPP.', '....P....'], 'P', 1]
  ],
  sea: [
    ['꽃게', ['R......R', 'RR....RR', '.RKRRKR.', '.RRRRRR.', 'RRRRRRRR', 'l.l..l.l'], 'R'],
    ['문어', ['..PPPP..', '.PPPPPP.', '.PKPPKP.', '.PPPPPP.', '.PPPPPP.', 'P.P..P.P', 'P.P..P.P'], 'P'],
    ['바다거북', ['..ggg....', '.gGgGg...', 'gGgGgGgGG', 'GGGGGGGKG', '.l...l...'], 'G'],
    ['펭귄', ['..DDD.', '..DKD.', '..DDOO', '.DDWW.', 'DDWWW.', '.DWWW.', '.DWWW.', '..OO..'], 'O'],
    ['돌고래', ['...b......', '..BBBBB...', '.BBBBBBKB.', 'BB.WWWWWBB', 'B.........'], 'B'],
    ['갈매기', ['..SSS....', '...SSS...', 'S.WWWWKW.', 'SSWWWWWOO', '..WWWW...'], 'S', 1]
  ],
  robot: [
    ['로봇 강아지', ['......S.S', 'S.....SSS', 'S.....SKS', 'SSSSSSSSS', '.SSSSSS..', '.l...l...', '.l...l...'], 'D'],
    ['바퀴 로봇', ['..Y...', '.WWWW.', '.WTTW.', '.WWWW.', 'SSSSSS', '.OOOO.', '.DDDD.', '..DD..'], 'D'],
    ['초록 외계인', ['Y....Y', '.G..G.', 'GGGGGG', 'GKGGKG', 'GGGGGG', '.GGGG.', '..GG..', '.l..l.'], 'G'],
    ['우주인', ['.WWWW.', '.WbbbW', '.WbbbW', '.WWWW.', 'SWWWW.', 'SWRWW.', '.WWWW.', '.l..l.'], 'W'],
    ['젤리 외계인', ['..pp..', '.pppp.', '.pWKp.', 'pppppp', 'pppppp', 'pppppp'], 'p'],
    ['비행접시', ['...TTT...', '..TTTTT..', '.SSSSSSS.', 'SYSSYSSYS', '..SSSSS..'], 'S', 1]
  ],
  forest: [
    ['토끼', ['...W.W', '...W.W', '...WWW', '...WKW', '.WWWWp', 'WWWWWW', '.WWWW.', '.l..l.'], 'W'],
    ['곰', ['.....N.N', '.....NNN', 'NNNNNNKN', 'NNNNNNNC', 'NNNNNNN.', 'NNNNNNN.', '.l..l...', '.l..l...'], 'n'],
    ['고슴도치', ['..n.n.n..', '.nnnnnn..', 'nnnnnnnCC', 'nnnnnnCKC', '.nnnnCCCD', '..l..l...'], 'C'],
    ['다람쥐', ['NN....', 'NNN.NN', 'NN..KN', '.NNNNN', '..NCC.', '.NNCC.', '..l.l.'], 'N'],
    ['사슴', ['.....n.n', '.....nnn', '......O.', '.....OKO', '.....OOO', 'OOOOOO..', 'WOOOOO..', '.l..l...', '.l..l...'], 'n'],
    ['파랑새', ['..bbb...', '...bbb..', 'b.BBBBKY', 'bbBBBBB.', '..OOO...'], 'b', 1]
  ]
};
export const MAX = 6;
export const count = (k) => Math.min(MAX, 1 + k.builds.length);
// 오는 차례. 날아다니는 친구가 두 번째로 온다
const who = (w, i) => F[w][[0, 5, 1, 2, 3, 4][i]];
export const friend = (w, i) => ({ name: who(w, i)[0], fly: who(w, i)[3] === 1 });
export function friendV(w, i) {
  const q = who(w, i), r = q[1], leg = C[q[2]], v = new Map();
  r.forEach((s, j) => s.split('').forEach((c, x) => {
    if (c === '.') return;
    // 눈은 앞쪽 면에만. 뒤쪽은 옆 칸의 몸 색으로 채운다
    const side = c === 'K' ? C[s[x - 1] === '.' ? s[x + 1] : s[x - 1]] : C[c];
    for (let y = 0; y < 3; y++) if (c !== 'l' || y !== 1) v.set(x + ',' + y + ',' + (r.length - 1 - j), c === 'l' ? leg : c === 'K' && y === 2 ? C.K : side);
  }));
  return v;
}
/* 자리. 앞에 건물이 있으면 가려져야 맞으므로 그런 칸에는 세우지 않는다. 자리는 기기에서만 기억한다 */
const POS = {};
export function places(k, free, d) {
  const n = k.land, at = (q, x, y) => q && q[0] === x && q[1] === y, b = (x, y) => k.builds.some((z) => z.x === x && z.y === y) || at(d.tree, x, y) || at(d.gift, x, y), ok = [];
  for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) if (free(x, y) && !b(x, y) && !b(x + 1, y + 1) && !b(x + 1, y) && !b(x, y + 1)) ok.push(x + ',' + y);
  const p = {}, old = POS[k.id] || {}, used = [];
  for (let i = 0; i < count(k); i++) {
    if (friend(k.tribe || 'dino', i).fly) { p[i] = 'fly'; continue; }
    const l = ok.filter((q) => used.indexOf(q) < 0), q = l.indexOf(old[i]) >= 0 ? old[i] : l[Math.floor(Math.random() * l.length)];
    if (q) { p[i] = q; used.push(q); }
  }
  POS[k.id] = p; return { p, ok };
}
// 한 마리를 빈 옆 칸으로 옮긴다. [번호, 새 자리]를 돌려준다
export function wander(k, ok) {
  const p = POS[k.id] || {}, l = Object.keys(p).filter((i) => p[i] !== 'fly');
  if (!l.length) return null;
  const i = l[Math.floor(Math.random() * l.length)], q = p[i].split(',').map(Number), used = l.map((j) => p[j]);
  const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].map((a) => (q[0] + a[0]) + ',' + (q[1] + a[1])).filter((c) => ok.indexOf(c) >= 0 && used.indexOf(c) < 0);
  if (!near.length) return null;
  p[i] = near[Math.floor(Math.random() * near.length)]; return [Number(i), p[i]];
}
