/* 미취학 아이 퍼즐: 조각 맞추기, 그림자 찾기, 짝 찾기. 할수록 조각과 카드가 늘어난다 */
import { mix, rnd } from './learn.js';
import { makeLine } from './lines.js';
export const PZ = { cut: ['조각 맞추기', '🧩'], shade: ['그림자 찾기', '🔦'], pair: ['같은 그림 찾기', '🃏'], trace: ['길 따라 긋기', '✏️'], link: ['짝 잇기', '🔗'], dots: ['점 잇기', '⭐'] };
// [이름, 하늘, 땅, 그림들]
export const SCENE = [
  ['농장', '#aee3f5', '#8ccf6b', '🐮🐷🐔🐑🐴🐥🏠🌳🌻🌽🚜🌞'], ['바다', '#59b8e6', '#2f7fc4', '🐳🐬🐟🐙🦀🐢🦈🐠🦑🦐⛵🐡'], ['숲', '#bfe8c5', '#5fa85a', '🐻🦊🐰🦌🦉🍄🌳🌲🦋🐿🐞🌷'],
  ['우주', '#2b2f6b', '#181b45', '🚀🌍🌙⭐👽🤖🛸🌞🌟👾🔭🌕'], ['동물원', '#cdeaf7', '#c9b76a', '🦁🐘🦒🦓🐵🐯🐼🦛🐨🐊🦘🌴'], ['과일 가게', '#ffe9b8', '#e6a85c', '🍎🍌🍇🍓🍊🍉🍑🍍🍒🥝🍋🍐'],
  ['도시', '#bcdcf2', '#8b97a3', '🚗🚌🚕🚒🚓🏠🏢🚲🚦🚚🏥🌳'], ['공룡 나라', '#ffd9a8', '#7fae5b', '🦕🦖🌋🌴🥚🌿🌞🦎🐢🌵🍃⛰'], ['생일잔치', '#ffd3e2', '#f08bb0', '🎂🎁🎈🎉🍰🍭🍬🧁🎀🍩🎵🎊'],
  ['겨울', '#d6ecfa', '#f3f8fc', '⛄🐧🎄🎿⛷🧤🧣🐻🏠🌲🎁⭐'], ['하늘', '#8fd0f5', '#cfeaf9', '✈️🚁🎈🌈🦅🐝🦋🌞☁️🚀🐦🌙'], ['놀이방', '#fff0c9', '#e7b97c', '🧸🎨🎲🎸🥁🚂⚽🎹📕🎳🎺🚗']
];
// 이모지를 하나씩 나눈다. 뒤에 붙는 모양 표시(FE0F)는 앞 글자에 붙인다
export const split = (s) => Array.from(s).reduce((a, c) => { if (c === '\uFE0F') a[a.length - 1] += c; else a.push(c); return a; }, []);
const SIZE = [[2, 2], [3, 2], [3, 3], [4, 3]], PAIRS = [3, 4, 6, 8];
const lv = (n) => Math.min(3, Math.floor(n / 3));
export function make(g, done, last) {
  const l = lv(done);
  if (g === 'trace' || g === 'link' || g === 'dots') return makeLine(g, l, last);
  if (g === 'cut') {
    let s = rnd(0, SCENE.length - 1); if (s === last) s = (s + 1) % SCENE.length;
    const c = SIZE[l][0], r = SIZE[l][1], e = mix(split(SCENE[s][3])), n = c * r;
    // 조각마다 그림이 하나는 들어가게 칸 가운데 가까이에 놓는다
    const art = []; for (let i = 0; i < n; i++) art.push([e[i % e.length], (i % c + .5 + rnd(-8, 8) / 100) / c, (Math.floor(i / c) + .5 + rnd(-8, 8) / 100) / r]);
    return { g, c, r, s, art, order: mix(art.map((x, i) => i)), put: [], sel: -1 };
  }
  const all = SCENE.filter((x) => x[0] !== '우주' && x[0] !== '도시').reduce((a, x) => a.concat(split(x[3])), []).filter((x, i, a) => a.indexOf(x) === i && '☁️🌕🌍🌙🍊🍑🌲🌿🍃⛰🎵🎊🌟⭐🐻🐡🍰'.indexOf(x) < 0);
  if (g === 'shade') { const n = [3, 4, 5, 6][l], e = mix(all).slice(0, n); return { g, e, order: mix(e.map((x, i) => i)), holes: mix(e.map((x, i) => i)), put: [], sel: -1 }; }
  const p = PAIRS[l], e = mix(all).slice(0, p); return { g, cards: mix(e.concat(e)), open: [], put: [], c: p === 3 ? 3 : 4 };
}
const FONT = '"Apple Color Emoji","Noto Color Emoji",sans-serif';
// 장면 전체를 그리고, i가 있으면 그 조각만 캔버스에 담는다
export function drawScene(cv, z, i) {
  const W = cv.clientWidth, H = cv.clientHeight, g = cv.getContext('2d'), one = i >= 0, fw = one ? W * z.c : W, fh = one ? H * z.r : H, d = SCENE[z.s];
  cv.width = W * 2; cv.height = H * 2; g.scale(2, 2);
  if (one) g.translate(-(i % z.c) * W, -Math.floor(i / z.c) * H);
  g.fillStyle = d[1]; g.fillRect(0, 0, fw, fh); g.fillStyle = d[2]; g.beginPath(); g.moveTo(0, fh * .55); g.quadraticCurveTo(fw * .3, fh * .42, fw * .6, fh * .55); g.quadraticCurveTo(fw * .8, fh * .63, fw, fh * .5); g.lineTo(fw, fh); g.lineTo(0, fh); g.closePath(); g.fill();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.font = `${Math.round(Math.min(fw / z.c, fh / z.r) * .66)}px ${FONT}`;
  z.art.forEach((a) => g.fillText(a[0], a[1] * fw, a[2] * fh));
}
export function drawShade(cv, e) {
  const W = cv.clientWidth, H = cv.clientHeight, g = cv.getContext('2d');
  cv.width = W * 2; cv.height = H * 2; g.scale(2, 2); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.font = `${Math.round(Math.min(W, H) * .74)}px ${FONT}`; g.fillText(e, W / 2, H / 2);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = '#3a5266'; g.fillRect(0, 0, W, H);
}
