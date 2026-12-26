/* 마을을 지키는 건물과 탈것, 가게·학교·놀이터. 5번부터이고 번호와 값은 db/012-play.sql과 같다.
   하는 일은 어느 종족이나 같고, 이름과 재료와 지붕 장식이 종족마다 다르다. 바다는 배로, 로봇은 떠서 다닌다 */
export const MORE = {
  dino: ['화산 소방서', '공룡 경찰서', '공룡 병원', '공룡 소방차', '공룡 경찰차', '공룡 구급차', '과일 가게', '공룡 학교', '뼈 놀이터', '익룡 비행기', '화산섬 뗏목'],
  sea: ['고래 소방서', '상어 경찰서', '조개 병원', '소방 배', '경찰 보트', '구급 잠수함', '진주 가게', '바다 학교', '파도 놀이터', '물새 비행기', '돛단배'],
  robot: ['우주 소방서', '우주 경찰서', '로봇 병원', '소방 비행선', '경찰 우주선', '구급 비행선', '부품 가게', '로봇 학교', '달 놀이터', '은하 비행기', '별빛 유람선'],
  forest: ['숲속 소방서', '숲속 경찰서', '숲속 병원', '숲속 소방차', '숲속 경찰차', '숲속 구급차', '도토리 빵집', '숲속 학교', '숲속 놀이터', '나뭇잎 비행기', '호두 배']
};
// 가게에 놓는 차례. 초등학생은 한 번에 5개, 그 아래는 3개씩 본다
export const ORDER = { 5: [0, 1, 2, 3, 4, 5, 6, 7, 11, 12, 8, 9, 10, 14, 15, 13], 3: [0, 1, 2, 3, 4, 11, 5, 6, 7, 8, 9, 10, 14, 15, 12, 13] };
const RED = '#e0402f', BLUE = '#2f6fdc', WHITE = '#f4f7fa', YEL = '#ffc31f', DARK = '#2a2d45', GLASS = '#bfeaf7';
// g 바닥, w 벽(학교·가게), r 지붕, d 장식
const M = {
  dino: { g: '#8a5a36', w: '#e2c48c', r: '#3fae58', d: '#fff6e0', goods: ['#ff7a45', '#ffc31f', '#8fd06a'] },
  sea: { g: '#e8cc89', w: '#ffd9c4', r: '#23a3c7', d: '#ff8f9c', goods: ['#ffffff', '#ffd0da', '#8fe6f0'] },
  robot: { g: '#5e5f7a', w: '#c6cade', r: '#4a4d6a', d: '#25d0c8', goods: ['#25d0c8', '#ffc31f', '#ff7a45'] },
  forest: { g: '#7d5330', w: '#e2a868', r: '#4f9f5a', d: '#ff6f7d', goods: ['#d9964a', '#ffe2b8', '#8a5a36'] }
};
/* 탈것은 두 배로 촘촘한 블록이다. 옆모습 그림을 두께 7로 늘리고, 아랫부분과 꼬리·지느러미는 종족마다 다르게 붙인다 */
export const fine = (i) => (i > 7 && i < 11) || i > 13;
export const flies = (i) => i === 14;
const P = { R: RED, B: BLUE, W: WHITE, Y: YEL, G: '#7cc4e0', S: '#dfe6ee', D: DARK, K: '#3b3f52', H: '#c8d2dc' };
const BODY = [
  ['.......RRRRR.', '.......RGGRGG', 'RRRRRRRRGGRGG', 'YYYYYYYRRRRRR', 'RSSRSSRRRRRRR', 'RRRRRRRRRRRRY'],
  ['...WWWWWW....', '..WGGWGGGW...', '.WGGGWGGGGW..', 'WWWWWWWWWWWWW', 'BBBBBBBBBBBBY', 'BBBBBBBBBBBBB'],
  ['WWWWWWWWWW...', 'WWWWWWWWGGW..', 'WWWRWWWWGGGW.', 'WWRRRWWWWWWWW', 'WWWRWWWWWWWWY', 'RRRRRRRRRRRRR']
];
function ride(w, n, l) {
  const v = new Map(), B = (x, y, z, a, b, c, k) => { for (let X = x; X < x + a; X++) for (let Y = y; Y < y + b; Y++) for (let Z = z; Z < z + c; Z++) v.set(X + ',' + Y + ',' + Z, k); };
  const c = [RED, BLUE, WHITE][n], r = BODY[n].slice(), hub = { dino: '#8f887a', forest: '#a8713c' }[w];
  if (n === 2 && l > 1) r.splice(1, 0, 'WWWWWWWWWW...');
  const top = 2 + r.length; // 지붕 위 높이
  r.forEach((s, j) => s.split('').forEach((q, x) => { if (q !== '.') B(x + 2, 4, top - j, 1, 7, 1, P[q]); }));
  // 아랫부분
  if (w === 'sea') { B(0, 2, 0, 16, 11, 1, '#58c9dd'); B(2, 4, 1, 12, 7, 1, WHITE); B(2, 4, 2, 13, 7, 1, c); B(15, 5, 3, 1, 5, 2, n === 2 ? RED : c); B(14, 5, 1, 1, 5, 1, WHITE); }
  else if (w === 'robot') { B(2, 4, 2, 13, 7, 1, '#9aa0bb'); for (const x of [3, 11]) B(x, 5, 1, 2, 5, 1, '#25d0c8'); B(3, 11, 3, 5, 3, 1, '#9aa0bb'); B(3, 13, 3, 5, 1, 1, '#25d0c8'); B(3, 1, 3, 5, 3, 1, '#9aa0bb'); }
  else { B(2, 5, 2, 13, 5, 1, P.K); for (const x of [3, 11]) for (const y of [4, 9]) { B(x, y, 0, 3, 2, 3, P.K); B(x + 1, y, 1, 1, 2, 1, hub); } }
  const z = top + 1;
  // 꼬리와 머리 장식
  if (w === 'dino') { B(1, 6, 4, 1, 3, 3, '#3fae58'); B(0, 7, 5, 1, 1, 4, '#3fae58'); for (const x of [9, 11]) if (v.has(x + ',7,' + (z - 1)) || n) B(x, 7, n === 1 ? z - 1 : n === 2 && x > 10 ? z - 1 : z, 1, 1, n === 1 && x > 10 ? 1 : 2, '#3fae58'); B(15, 5, 4, 1, 1, 1, '#fff3d0'); B(15, 9, 4, 1, 1, 1, '#fff3d0'); }
  if (w === 'forest') { B(1, 6, 4, 1, 3, 3, '#ee8434'); B(0, 6, 5, 1, 3, 3, '#ee8434'); B(0, 6, 8, 1, 3, 1, '#fff6ea'); const x = n === 0 ? 12 : 9; for (const y of [4, 9]) { B(x, y, z, 1, 2, 1, '#ee8434'); B(x, y + (y > 4 ? 1 : 0), z + 1, 1, 1, 1, '#5a3526'); } }
  if (w === 'sea') { const x = n === 0 ? 10 : 6; B(x, 7, z, 3, 1, 1, '#4a8fe0'); B(x, 7, z + 1, 2, 1, 1, '#4a8fe0'); B(x, 7, z + 2, 1, 1, 1, '#4a8fe0'); }
  if (w === 'robot') { const x = n === 0 ? 12 : 5; B(x, 7, z, 1, 1, 2, '#9aa0bb'); B(x, 7, z + 2, 1, 1, 1, '#25d0c8'); }
  // 경광등과 단계마다 늘어나는 것
  if (n === 0) { B(9, 4, z, 1, 2, 1, BLUE); B(9, 9, z, 1, 2, 1, BLUE); for (let x = 0; x < 8; x++) { const h = 7 + Math.round(x * (l - 1) * .5); for (const y of [5, 9]) B(8 - x, y, h, 1, 1, l > 1 ? 2 : 1, P.S); if (x % 2) B(8 - x, 6, h, 1, 3, 1, '#aab6c4'); } }
  if (n === 1) { B(7, 4, z, 2, 3, 1, RED); B(7, 8, z, 2, 3, 1, BLUE); if (l > 1) { B(2, 4, 7, 1, 7, 1, BLUE); B(2, 5, 6, 1, 1, 1, BLUE); B(2, 9, 6, 1, 1, 1, BLUE); } if (l > 2) { B(5, 5, z, 1, 1, 4, '#9aa0bb'); B(5, 5, z + 4, 1, 1, 1, YEL); B(12, 5, 6, 2, 5, 1, YEL); } }
  if (n === 2) { B(10, 4, z, 1, 2, 1, RED); B(10, 9, z, 1, 2, 1, RED); if (l > 2) { B(2, 4, z, 1, 2, 1, BLUE); B(2, 9, z, 1, 2, 1, BLUE); B(3, 4, z - 1, 7, 7, 1, '#ffd2cb'); } }
  return v;
}
// 비행기: 단계가 오르면 줄무늬와 윗날개가 생긴다. 배: 물결을 타고 다니며 돛이 늘어난다
const HULL = { dino: ['#3fae58', '#ff7a45', '#9a6234'], sea: ['#4a8fe0', '#ffc31f', '#f4f7fa'], robot: ['#dfe6ee', '#25d0c8', '#8d90a6'], forest: ['#6fc06f', '#ee8434', '#a8713c'] };
function plane(w, l) {
  const v = new Map(), B = (x, y, z, a, b, c, k) => { for (let X = x; X < x + a; X++) for (let Y = y; Y < y + b; Y++) for (let Z = z; Z < z + c; Z++) v.set(X + ',' + Y + ',' + Z, k); }, [c, d] = HULL[w];
  B(3, 6, 0, 2, 1, 2, P.K); B(3, 8, 0, 2, 1, 2, P.K); B(11, 7, 0, 2, 1, 2, P.K); B(4, 7, 2, 1, 1, 1, P.K); B(11, 7, 2, 1, 1, 1, P.K);
  B(1, 6, 3, 13, 3, 3, c); B(14, 6, 3, 1, 3, 2, d); B(0, 6, 4, 1, 3, 2, c); B(9, 6, 6, 3, 3, 1, P.G); B(8, 6, 6, 1, 3, 1, c);
  B(5, 0, 4, 4, 15, 1, d); B(6, 0, 4, 2, 15, 1, c); B(0, 3, 6, 2, 9, 1, d); B(0, 7, 6, 2, 1, 3, d); B(0, 7, 9, 1, 1, 1, c);
  B(15, 7, 4, 1, 1, 1, YEL); B(15, 7, 2, 1, 1, 2, '#dfe6ee'); B(15, 7, 5, 1, 1, 2, '#dfe6ee'); for (const x of [3, 5, 7]) { B(x, 8, 5, 1, 1, 1, P.G); }
  if (l > 1) { B(3, 6, 3, 1, 3, 3, WHITE); B(12, 6, 3, 1, 3, 3, WHITE); B(5, 0, 5, 4, 1, 1, RED); B(5, 14, 5, 4, 1, 1, RED); }
  if (l > 2) { B(5, 1, 9, 4, 13, 1, d); for (const y of [2, 12]) B(6, y, 5, 1, 1, 4, '#dfe6ee'); B(6, 7, 7, 1, 1, 2, '#dfe6ee'); }
  return v;
}
function ship(w, l) {
  const v = new Map(), B = (x, y, z, a, b, c, k) => { for (let X = x; X < x + a; X++) for (let Y = y; Y < y + b; Y++) for (let Z = z; Z < z + c; Z++) v.set(X + ',' + Y + ',' + Z, k); }, [c, d, h] = HULL[w];
  B(0, 3, 0, 16, 9, 1, '#58c9dd'); B(1, 2, 0, 13, 11, 1, '#8fe0ee'); B(2, 5, 1, 12, 5, 1, h); B(1, 4, 2, 14, 7, 1, h); B(1, 4, 3, 14, 7, 1, c); B(2, 5, 3, 12, 5, 1, '#e2c48c'); B(15, 6, 3, 1, 3, 1, c);
  B(8, 7, 4, 1, 1, 9 + l, '#7a4b2a'); for (let z = 0; z < 6; z++) B(8 - 5 + Math.floor(z * .8), 7, 6 + z, 5 - Math.floor(z * .8), 1, 1, z % 3 === 1 ? d : WHITE); B(9, 7, 13 + l - 1, 2, 1, 1, RED);
  if (l > 1) for (let z = 0; z < 5; z++) B(9, 7, 6 + z, 5 - z, 1, 1, z % 2 ? d : WHITE);
  if (l > 2) { B(2, 5, 4, 3, 5, 2, WHITE); B(2, 5, 6, 3, 5, 1, d); B(4, 9, 4, 1, 1, 1, P.G); B(14, 5, 4, 1, 5, 1, YEL); }
  return v;
}
export function more(w, i, l) {
  if (i === 14) return plane(w, l);
  if (i === 15) return ship(w, l);
  if (fine(i)) return ride(w, i - 8, l);
  const v = new Map(), m = M[w];
  const B = (x, y, z, a, b, c, k) => { for (let X = x; X < x + a; X++) for (let Y = y; Y < y + b; Y++) for (let Z = z; Z < z + c; Z++) v.set(X + ',' + Y + ',' + Z, k); };
  const plus = (x, y, z, k) => { B(x - 1, y, z, 3, 1, 1, k); B(x, y, z - 1, 1, 1, 3, k); };
  // 지붕. z는 지붕이 놓일 높이, 건물은 y 1~5를 쓴다
  const roof = (z) => {
    if (w === 'dino') { B(0, 1, z, 7, 5, 1, '#c99a5c'); for (const x of [1, 3, 5]) { B(x, 3, z + 1, 1, 1, x === 3 ? 2 : 1, m.r); } B(0, 5, z + 1, 1, 1, 1, m.d); B(6, 5, z + 1, 1, 1, 1, m.d); }
    if (w === 'sea') { B(0, 1, z, 7, 5, 1, m.r); B(1, 2, z + 1, 5, 3, 1, '#58c9dd'); B(6, 5, z + 1, 1, 1, 2, m.d); B(0, 5, z + 1, 1, 1, 1, m.d); }
    if (w === 'robot') { B(0, 1, z, 7, 5, 1, m.r); for (const x of [0, 2, 4, 6]) B(x, 5, z, 1, 1, 1, m.d); B(5, 2, z + 1, 1, 1, 2, '#9aa0bb'); B(5, 2, z + 3, 1, 1, 1, m.d); }
    if (w === 'forest') { B(0, 0, z, 7, 7, 1, m.r); B(1, 1, z + 1, 5, 5, 1, '#6fc06f'); B(5, 5, z + 1, 1, 1, 1, m.d); B(1, 5, z + 1, 1, 1, 1, '#fff'); }
  };
  const lamp = (x, y, z) => { B(x, y, z, 1, 1, 1, RED); B(x + 1, y, z, 1, 1, 1, BLUE); };
  [() => { // 소방서: 차고 문 둘, 종탑
    const h = 3 + (l > 2 ? 1 : 0); B(0, 1, 0, 7, 5, h, RED); B(0, 5, h - 1, 7, 1, 1, WHITE); for (const x of [1, 4]) { B(x, 5, 0, 2, 1, 2, '#dfe6ee'); B(x, 5, 1, 2, 1, 1, '#aab6c4'); } B(6, 2, 1, 1, 1, 1, GLASS); B(6, 4, 1, 1, 1, 1, GLASS); roof(h);
    const t = h + 2 + l; B(0, 1, 0, 3, 3, t, '#c93223'); B(0, 3, t - 1, 3, 1, 1, YEL); B(0, 1, t, 3, 3, 1, WHITE); B(1, 2, t + 1, 1, 1, 1, YEL);
  }, () => { // 경찰서: 파란 벽, 별, 경광등
    const h = 3 + l; B(0, 1, 0, 7, 5, h, BLUE); B(0, 5, 2, 7, 1, 1, WHITE); B(6, 1, 2, 1, 5, 1, WHITE); B(3, 5, 0, 1, 1, 2, DARK); B(1, 6, 0, 1, 1, 2, WHITE); B(5, 6, 0, 1, 1, 2, WHITE); B(1, 6, 2, 5, 1, 1, WHITE); B(3, 6, 2, 1, 1, 1, YEL);
    for (let z = 3; z < h; z++) for (const x of [1, 3, 5]) B(x, 5, z, 1, 1, 1, z % 2 ? GLASS : BLUE); roof(h); lamp(2, 3, h + 2); if (l > 2) lamp(4, 3, h + 2);
  }, () => { // 병원: 흰 벽, 빨간 십자
    const h = 4 + l; B(0, 1, 0, 7, 5, h, WHITE); B(0, 1, 0, 7, 5, 1, w === 'robot' ? m.d : '#bfe0ee'); B(5, 5, 0, 1, 1, 2, '#6d8492'); plus(2, 5, h - 2, RED); for (let z = 2; z < h; z += 2) for (const y of [2, 4]) B(6, y, z, 1, 1, 1, '#8fd3ea'); if (l > 1) B(5, 5, 3, 1, 1, 1, '#8fd3ea');
    roof(h); if (l > 2) plus(3, 5, h + 2, RED);
  }, 0, 0, 0, () => { // 가게: 줄무늬 차양과 물건
    const h = 3 + l; B(0, 0, 0, 7, 4, h, m.w); B(0, 0, h, 7, 4, 1, m.r); B(1, 3, 1, 5, 1, 2, DARK); for (let x = 0; x < 7; x++) { B(x, 4, 3, 1, 2, 1, x % 2 ? WHITE : RED); B(x, 6, 2, 1, 1, 1, x % 2 ? WHITE : RED); } B(0, 5, 0, 7, 1, 1, m.g); for (let x = 0; x < 7; x++) B(x, 5, 1, 1, 1, 1, m.goods[x % 3]);
    B(2, 2, h + 1, 3, 1, 1, m.d); if (l > 1) B(3, 2, h + 2, 1, 1, 1, m.goods[0]); if (l > 2) for (const x of [1, 3, 5]) B(x, 3, 4, 1, 1, 1, GLASS);
  }, () => { // 학교: 시계와 깃발
    const h = 2 + l; B(0, 1, 0, 7, 5, h, m.w); for (let z = 1; z < h; z += 2) { for (const x of [0, 2, 4, 6]) if (x < 6) B(x, 5, z, 1, 1, 1, GLASS); B(6, 2, z, 1, 1, 1, GLASS); B(6, 4, z, 1, 1, 1, GLASS); } B(3, 5, 0, 1, 1, 2, '#3a2c28'); roof(h);
    B(2, 2, h, 3, 3, 3, m.w); B(3, 4, h + 1, 1, 1, 1, WHITE); B(4, 3, h + 1, 1, 1, 1, WHITE); B(2, 2, h + 3, 3, 3, 1, m.r); B(3, 3, h + 4, 1, 1, 3, '#9aa0bb'); B(4, 3, h + 6, 2, 1, 1, RED);
  }, () => { // 놀이터: 미끄럼틀, 그네, 모래밭
    B(0, 0, 0, 7, 7, 1, m.g); B(4, 4, 0, 3, 3, 1, '#f3dc9c'); const h = 2 + l; for (const x of [0, 2]) for (const y of [0, 2]) B(x, y, 1, 1, 1, h + 2, m.w); B(0, 0, h, 3, 3, 1, m.d); B(0, 0, h + 3, 3, 3, 1, m.r); for (let k = 0; k <= h - 1; k++) B(0 + 1, 3 + Math.min(3, k), h - k, 1, 1, 1, YEL);
    B(4, 1, 1, 1, 1, 4, BLUE); B(6, 1, 1, 1, 1, 4, BLUE); B(4, 1, 5, 3, 1, 1, BLUE); B(5, 1, 2, 1, 1, 1, RED); B(5, 1, 3, 1, 1, 2, '#dfe6ee'); B(5, 5, 1, 1, 1, l > 1 ? 2 : 1, m.goods[0]);
  }][i - 5]();
  return v;
}
