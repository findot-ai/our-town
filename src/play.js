/* 오늘의 놀이: 날마다 바뀌는 퀴즈 세 문제와 룰렛 그림 */
import { KIDS, SCHOOL } from './trivia.js';
// 여덟 칸의 개수. 서버가 같은 비율로 뽑는다 (db/012-play.sql)
export const WHEEL = [1, 2, 3, 1, 5, 2, 3, 2];
const mix = (l) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t; } return l; };
// 그림 글자와 말을 나눈다. 글자가 한글·숫자로 시작하면 그림이 없는 답이다
const split = (s) => { const i = s.indexOf(' '), e = i > 0 && !/^[가-힣A-Za-z0-9,.]+$/.test(s.slice(0, i)); return e ? { e: s.slice(0, i), t: s.slice(i + 1) } : { e: '', t: s }; };
export function daily(day, who, lv) {
  const b = lv < 8 ? KIDS : SCHOOL, d = Math.round(Date.parse(day + 'T00:00:00Z') / 864e5) + who * 7;
  return b.map((l, i) => { const x = l[(d + i * 5) % l.length]; return { q: x[0], h: x[4], o: mix([1, 2, 3].map((j) => ({ ...split(x[j]), r: j === 1 }))) }; });
}
// 나온 개수가 적힌 칸 가운데 하나
export const slice = (n, r) => { const l = WHEEL.map((x, i) => i).filter((i) => WHEEL[i] === n); return l[Math.floor(r * l.length)]; };
// 그 칸이 위쪽 화살표에 오게 다섯 바퀴 넘게 돌린다. 칸 가장자리에는 서지 않는다
export const turn = (i, r) => 2160 - i * 45 + (r - .5) * 28;
const C = ['#ff8f7a', '#ffd76a', '#8fd9a0', '#ffb36b', '#ff6f91', '#8fc7f0', '#c3a4ec', '#9fe0d6'];
export function wheel(t) {
  const p = (a, r) => [(200 + r * Math.sin(a * Math.PI / 180)).toFixed(1), (200 - r * Math.cos(a * Math.PI / 180)).toFixed(1)].join(' ');
  return `<svg viewBox="0 0 400 400"><circle cx="200" cy="200" r="198" fill="#14304a"/>${WHEEL.map((n, i) => `<path d="M200 200L${p(i * 45 - 22.5, 186)}A186 186 0 0 1 ${p(i * 45 + 22.5, 186)}z" fill="${C[i]}" stroke="#fff" stroke-width="3"/><g transform="rotate(${i * 45} 200 200)"><text x="200" y="68" text-anchor="middle" font-size="46" font-weight="700" fill="#14304a">${n}</text><svg x="180" y="78" width="40" height="40" viewBox="0 0 40 40">${t.ic}</svg></g>`).join('')}<circle cx="200" cy="200" r="34" fill="#fff" stroke="#14304a" stroke-width="6"/></svg>`;
}
