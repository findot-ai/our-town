/* 배우기 문제 만들기. 화면과 상관없는 계산만 둔다 */
import { ABC, CAT, HAN, HEAR, RID, SAME } from './words.js';
import { G1, G2, G3, M as MG } from './grade.js';
import { dec, frac, mix, pack, rnd, some, who, won } from './num.js';
export { mix, rnd };
const G4 = { big: '큰 수', mul: '곱셈과 나눗셈', ang: '각도', fra: '분수의 덧셈과 뺄셈', dec: '소수의 덧셈과 뺄셈', pat: '규칙 찾기', fig: '사각형과 다각형', gra: '그래프 읽기' };
export const UNITS = Object.assign({}, G1, G2, G3, G4);
// 그 나이의 수학 단원. lv는 세는 나이이고 8이 초등 1학년
export const unitsOf = (lv) => (lv < 9 ? G1 : lv === 9 ? G2 : lv === 10 ? G3 : G4);
const M0 = {
  big() {
    if (rnd(0, 1)) { const d = mix([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 8), p = rnd(3, 6), n = Number(d.join('')), v = d[7 - p], t = v * Math.pow(10, p); return pack('big', `${won(n)}에서 숫자 ${v}가 나타내는 값은?`.replace(/([136780])가 나/, '$1이 나').replace(/([2459])이 나/, '$1가 나'), won(t), [won(t * 10), won(t / 10), won(t * 100), won(v)], '일, 십, 백, 천, 만… 오른쪽부터 자리를 세어 보세요.'); }
    const h = rnd(3, 8), l = [0, 0, 0, 0].map((_, i) => h * 1e6 + [9, 7, 4, 1][i] * 1e5 + rnd(1000, 99999)); return pack('big', '가장 큰 수는?', won(l[0]), l.slice(1).map(won), '백만의 자리가 같으면 바로 다음 자리를 견주어 보세요.');
  },
  mul() {
    if (rnd(0, 1)) { const a = rnd(121, 489), b = rnd(12, 48), r = a * b; return pack('mul', `${a} × ${b} = ?`, won(r), mix([won(r + a), won(r - a), won(r + 10 * b), won(r - 100)]), `${a} × ${b % 10 ? b % 10 : 0}과 ${a} × ${b - b % 10}을 따로 구해 더해 보세요.`); }
    const b = rnd(13, 45), q = rnd(12, 29), r = rnd(1, b - 2), s = (x, y) => `몫 ${x}, 나머지 ${y}`; return pack('mul', `${b * q + r} ÷ ${b} = ?`, s(q, r), mix([s(q + 1, r), s(q - 1, r), s(q, r + 1), s(q - 1, r + 1)]), `${b} × ${q - q % 10}은 ${b * (q - q % 10)}이에요. 남은 수를 다시 나누어 보세요.`);
  },
  ang() {
    const n = (x) => x + '°';
    if (rnd(0, 1)) { const a = rnd(6, 16) * 5, b = rnd(6, 16) * 5, r = 180 - a - b; return pack('ang', `삼각형의 두 각이 ${a}°, ${b}°예요. 나머지 한 각은?`, n(r), mix([n(r + 10), n(r + 5), n(r > 10 ? r - 10 : r + 20), n(180 - a)]), '삼각형의 세 각을 더하면 180°예요.'); }
    const a = rnd(14, 22) * 5, b = rnd(14, 22) * 5, c = rnd(13, 20) * 5, r = 360 - a - b - c; return pack('ang', `사각형의 세 각이 ${a}°, ${b}°, ${c}°예요. 나머지 한 각은?`, n(r), mix([n(r + 10), n(r - 10), n(r + 20), n(r + 5)]), '사각형의 네 각을 더하면 360°예요.');
  },
  fra() {
    const d = rnd(6, 12);
    if (rnd(0, 1)) { const a = rnd(1, d - 3), b = rnd(1, d - 1 - a), r = a + b; return pack('fra', `${frac(a, d)} + ${frac(b, d)} = ?`, frac(r, d), mix([frac(r, d * 2), frac(r + 1, d), frac(Math.abs(a - b) || r + 2, d), frac(r + 3, d)]), '분모는 그대로 두고 분자끼리 더해요.'); }
    const w = rnd(3, 6), v = rnd(1, w - 2), a = rnd(1, d - 3), b = rnd(a + 1, d - 1), n = a + d - b, k = w - v - 1; return pack('fra', `${frac(a, d, w)} − ${frac(b, d, v)} = ?`, frac(n, d, k), mix([frac(n, d, k + 1), frac(b - a, d, k + 1), frac(n + 1 < d ? n + 1 : n - 1, d, k), frac(b - a, d, k), frac(n, d, k + 2), frac(n, d, k + 3)]), `${a}에서 ${b}를 뺄 수 없으니 자연수에서 1을 ${frac(d, d)}로 바꾸어요.`);
  },
  dec() {
    const a = rnd(215, 890), b = rnd(108, a - 60), p = rnd(0, 1), r = p ? a + b : a - b; return pack('dec', `${dec(a)} ${p ? '+' : '−'} ${dec(b)} = ?`, dec(r), mix([dec(r + 10), dec(r + 100), dec(r + 1), dec(r > 20 ? r - 10 : r + 20)]), '소수점끼리 줄을 맞추어 쓰고 계산해 보세요.');
  },
  pat() {
    if (rnd(0, 2)) { const s = rnd(3, 40), d = rnd(4, 15), n = (i) => s + d * i; return pack('pat', `${[0, 1, 2, 3].map(n).join(', ')}, □<br>□에 알맞은 수는?`, String(n(4)), mix([n(4) + 1, n(4) - 1, n(4) + d, n(4) + 2].map(String)), '옆의 수와 얼마씩 차이 나는지 보세요.'); }
    const s = rnd(2, 5), k = rnd(2, 3), n = (i) => s * Math.pow(k, i); return pack('pat', `${[0, 1, 2, 3].map(n).join(', ')}, □<br>□에 알맞은 수는?`, won(n(4)), mix([n(4) + k, n(3) + n(1), n(4) - s, n(3) * (k + 1)].map(won)), '앞의 수에 몇을 곱했는지 보세요.');
  },
  fig() {
    const N = { 5: '오각형', 6: '육각형', 7: '칠각형', 8: '팔각형' }, t = rnd(0, 2);
    if (!t) { const n = rnd(5, 7), r = n * (n - 3) / 2; return pack('fig', `${N[n]}에 그을 수 있는 대각선은 모두 몇 개?`, r + '개', mix([n, r + 1, r - 1, r * 2].map((x) => x + '개')), '한 꼭짓점에서 몇 개를 그을 수 있는지 먼저 세어 보세요. 같은 선을 두 번 세지 않아요.'); }
    if (t === 1) { const n = rnd(5, 8), s = rnd(4, 15); return pack('fig', `한 변이 ${s} cm인 정${N[n]}의 모든 변의 길이를 더하면?`, n * s + ' cm', mix([(n - 1) * s, (n + 1) * s, n + s, n * s + n].map((x) => x + ' cm')), '정다각형은 변의 길이가 모두 같아요.'); }
    const l = some([['마주 보는 두 쌍의 변이 서로 평행한 사각형', '평행사변형', ['사다리꼴', '정삼각형', '오각형'], '평행한 변이 몇 쌍인지 보세요.'], ['네 변의 길이가 모두 같은 사각형', '마름모', ['사다리꼴', '직사각형', '평행사변형'], '변의 길이를 떠올려 보세요.'], ['네 각이 모두 직각이고 네 변의 길이도 모두 같은 사각형', '정사각형', ['마름모', '직사각형', '사다리꼴'], '각과 변을 모두 확인해 보세요.']]); return pack('fig', `${l[0]}은 무엇일까요?`, l[1], l[2], l[3]);
  },
  gra() {
    const n = ['사과', '귤', '배', '포도'], v = mix([3, 4, 5, 6, 7, 8, 9, 10, 11]).slice(0, 4), hi = Math.max.apply(null, v), lo = Math.min.apply(null, v), sum = v.reduce((a, b) => a + b, 0), t = rnd(0, 1), a = t ? hi - lo : sum;
    let s = ''; for (let i = 0; i <= 12; i += 2) s += `<path d="M44 ${230 - i * 17}H390" stroke="#c5d6e0"/><text x="34" y="${236 - i * 17}" text-anchor="end" font-size="17" fill="#14304a">${i}</text>`;
    v.forEach((x, i) => { s += `<rect x="${66 + i * 82}" y="${230 - x * 17}" width="46" height="${x * 17}" fill="#1c6b8f"/><text x="${89 + i * 82}" y="256" text-anchor="middle" font-size="19" fill="#14304a">${n[i]}</text>`; });
    return pack('gra', t ? '가장 많은 과일은 가장 적은 과일보다 몇 개 더 많을까요?' : '과일은 모두 몇 개일까요?', a + '개', mix([a + 1, a - 1, a + 2, a + 3].filter((x) => x > 0).map((x) => x + '개')), '눈금 한 칸은 2개예요. 칸 가운데에서 끝나면 1개를 더해요.', `<svg class="gr" viewBox="0 0 400 264">${s}</svg>`);
  }
};
// 더한 유형. 각 함수가 한 유형이고, 한 묶음 안에서는 같은 유형을 되도록 두 번 내지 않는다
const cm = (l, u) => mix(l).map((x) => won(x) + u);
const M1 = {
  big: [
    () => { const a = rnd(2, 9), b = rnd(2, 9), c = rnd(2, 9), n = a * 1e4 + b * 1e3 + c * 100; return pack('big', `10000이 ${a}개, 1000이 ${b}개, 100이 ${c}개인 수는?`, won(n), mix([a * 1e5 + b * 1e3 + c * 100, a * 1e4 + b * 100 + c * 10, a * 1e4 + c * 1e3 + b * 100 + (b === c ? 50 : 0), n + 1e4].map(won)), '만의 자리부터 차례대로 숫자를 써 보세요.'); },
    () => { const n = rnd(12, 80) * 1e4 + rnd(1, 9) * 1e3, m = rnd(3, 6); return pack('big', `${won(n)}에서 10000씩 ${m}번 뛰어 세면?`, won(n + m * 1e4), cm([n + m * 1e3, n + m * 1e5, n + (m + 1) * 1e4, n + (m - 1) * 1e4], ''), '만의 자리 숫자가 한 번에 1씩 커져요.'); },
    () => { const n = rnd(1201, 9899), k = some([10, 100, 1000]); return pack('big', `${won(n)}의 ${won(k)}배는?`, won(n * k), cm([n * k * 10, n * k / 10, (n + 1) * k, n * k * 100], ''), '뒤에 0을 몇 개 붙이면 되는지 생각해 보세요.'); },
    () => { const p = rnd(5, 40) * 1000, m = rnd(4, 9); return pack('big', `매달 ${won(p)}원씩 ${m}달 동안 저금하면 모두 얼마?`, won(p * m) + '원', cm([p * (m + 1), p * (m - 1), p * m + 1000, p * m * 10], '원'), '한 달에 모으는 돈에 달 수를 곱해요.'); }
  ],
  mul: [
    () => { const a = rnd(112, 385), b = rnd(12, 36); return pack('mul', `한 상자에 구슬이 ${a}개씩 들어 있어요. ${b}상자에는 모두 몇 개?`, won(a * b) + '개', cm([a * b + a, a * b - a, a * b + 100, a + b], '개'), '한 상자의 개수에 상자 수를 곱해요.'); },
    () => { const b = rnd(12, 28), q = rnd(11, 24), r = rnd(1, b - 2), s = (x, y) => `${x}개씩, ${y}개 남음`; return pack('mul', `사탕 ${b * q + r}개를 ${b}명에게 똑같이 나누어 주면?`, s(q, r), mix([s(q + 1, r), s(q - 1, r), s(q, r + 1), s(q - 1, r + 1)]), '나눗셈의 몫이 한 명이 받는 개수예요.'); },
    () => { const b = rnd(12, 45), q = rnd(12, 38); return pack('mul', `□ × ${b} = ${won(b * q)}<br>□에 알맞은 수는?`, String(q), cm([q + 1, q - 1, q + 10, q + 2], ''), '곱셈을 나눗셈으로 바꾸어 보세요.'); },
    () => { const a = rnd(2, 9) * 100, b = rnd(2, 9) * 10; return pack('mul', `${a} × ${b} = ?`, won(a * b), cm([a * b * 10, a * b / 10, a * b + 1000, a * b + a], ''), '0을 뺀 수끼리 곱하고, 0의 개수만큼 0을 붙여요.'); },
    () => { const b = rnd(12, 30), q = rnd(5, 12), r = rnd(1, b - 1); return pack('mul', `학생 ${b * q + r}명이 ${b}명씩 버스에 타요. 모두 타려면 버스는 적어도 몇 대?`, q + 1 + '대', cm([q, q + 2, q - 1, q + 3], '대'), '남은 학생이 탈 버스도 필요해요.'); }
  ],
  ang: [
    () => { const a = rnd(5, 31) * 5, r = 180 - a; return pack('ang', `일직선 위에 두 각이 나란히 있어요. 한 각이 ${a}°면 다른 각은?`, r + '°', mix([r + 10, r > 10 ? r - 10 : r + 15, r + 5, 360 - a].map((x) => x + '°')), '일직선이 이루는 각은 180°예요.'); },
    () => { const h = rnd(1, 5), r = h * 30; return pack('ang', `시계가 ${h}시 정각이에요. 두 바늘이 이루는 작은 각은?`, r + '°', mix([r + 30, r + 15, r > 30 ? r - 30 : r + 45, r + 60].map((x) => x + '°')), '숫자와 숫자 사이는 30°예요.'); },
    () => { const o = rnd(19, 34) * 5, a = rnd(3, 17) * 5, t = rnd(0, 1); return pack('ang', t ? '둔각은 어느 것일까요?' : '예각은 어느 것일까요?', (t ? o : a) + '°', [(t ? a : o) + '°', '90°', '180°'], '예각은 90°보다 작고, 둔각은 90°보다 크고 180°보다 작아요.'); },
    () => { const a = rnd(4, 14) * 5, b = rnd(4, 14) * 5, p = rnd(0, 1), x = Math.max(a, b) + 20, y = Math.min(a, b), r = p ? x + y : x - y; return pack('ang', `${x}° ${p ? '+' : '−'} ${y}° = ?`, r + '°', mix([r + 10, r - 5, r + 5, r + 20].map((v) => v + '°')), '각도의 계산은 자연수의 계산과 같아요.'); }
  ],
  fra: [
    () => { const d = rnd(5, 12), a = rnd(1, d - 1); return pack('fra', `1 − ${frac(a, d)} = ?`, frac(d - a, d), [frac(a === d - a ? a + 1 : a, d), frac(d - a + 1, d), frac(d - a, d + 1), frac(d - a + 2, d)], `1은 ${frac(d, d)}과 같아요.`); },
    () => { const d = rnd(7, 12), a = rnd(1, 3), b = rnd(1, 3), r = d - a - b; return pack('fra', `${who()}네 가족이 피자를 어제 ${frac(a, d)}, 오늘 ${frac(b, d)}만큼 먹었어요. 남은 피자는?`, frac(r, d), [frac(a + b === r ? r + 2 : a + b, d), frac(r + 1, d), frac(r, d * 2), frac(r + 3, d)], '먼저 먹은 양을 더하고 1에서 빼 보세요.'); },
    () => { const d = rnd(6, 11), w = rnd(1, 4), v = rnd(1, 4), a = rnd(2, d - 1), b = rnd(d - a + 1, d - 1), n = a + b - d, k = w + v + 1; return pack('fra', `${frac(a, d, w)} + ${frac(b, d, v)} = ?`, frac(n, d, k), [frac(n, d, k - 1), frac(n + 1, d, k), frac(n, d, k + 1), frac(n + 1, d, k - 1)], '분수끼리 더한 값이 1보다 크면 자연수로 1을 올려요.'); },
    () => { const d = rnd(4, 9), w = rnd(2, 5), a = rnd(1, d - 1); return pack('fra', `${frac(w * d + a, d)}을 대분수로 나타내면?`, frac(a, d, w), [frac(a, d, w + 1), frac(a + 1, d, w), frac(a, d, w - 1), frac(a + 1, d, w - 1)], '분자 안에 분모가 몇 번 들어가는지 세어 보세요.'); }
  ],
  dec: [
    () => { const a = rnd(215, 890), b = rnd(108, a - 80), r = a - b; return pack('dec', `리본 ${dec(a)} m에서 ${dec(b)} m를 썼어요. 남은 리본은?`, dec(r) + ' m', mix([r + 10, r + 100, r + 1, a + b].map((x) => dec(x) + ' m')), '남은 길이는 뺄셈으로 구해요.'); },
    () => { const n = rnd(101, 989), k = n % 10 ? n : n + 3; return pack('dec', `0.01이 ${k}개인 수는?`, dec(k), [dec(k * 10), String(k), dec(k + 100), dec(k + 10)], '0.01이 100개면 1이에요.'); },
    () => { const a = rnd(2, 8), l = mix([a * 100 + rnd(71, 99), a * 100 + rnd(41, 69), a * 100 + rnd(11, 39), a * 100 + rnd(1, 9)]), h = Math.max.apply(null, l); return pack('dec', '가장 큰 수는?', dec(h), l.filter((x) => x !== h).map(dec), '자연수 부분이 같으면 소수 첫째 자리를 견주어요.'); },
    () => { const n = rnd(101, 989), k = n % 10 ? n : n + 7, p = rnd(0, 1); return pack('dec', p ? `${dec(k)}의 10배는?` : `${dec(k * 10)}의 ${frac(1, 10)}은?`, p ? dec(k * 10) : dec(k), [p ? dec(k) : dec(k * 10), dec(k * 100), dec(k * 1000), String(k * 100)], '10배 하면 소수점이 오른쪽으로 한 칸 옮겨 간 것과 같아요.'); }
  ],
  pat: [
    () => { const d = rnd(3, 12), s = d * 5 + rnd(5, 60), n = (i) => s - d * i; return pack('pat', `${[0, 1, 2, 3].map(n).join(', ')}, □<br>□에 알맞은 수는?`, String(n(4)), mix([n(4) + 1, n(4) - 1, n(4) + d, n(4) + 2].map(String)), '수가 얼마씩 작아지는지 보세요.'); },
    () => { const s = rnd(1, 9), k = rnd(1, 3), n = (i) => s + k * i * (i + 1) / 2; return pack('pat', `${[0, 1, 2, 3].map(n).join(', ')}, □<br>늘어나는 수도 점점 커져요. □는?`, String(n(4)), mix([n(4) + 1, n(4) - k, n(3) + 3 * k, n(4) + k + 1, n(4) + 2 * k + 2].map(String)), '옆의 수와의 차이를 차례로 써 보세요.'); },
    () => { const n = rnd(5, 12); return pack('pat', `성냥개비로 정사각형을 옆으로 이어 붙여요. 1개는 4개비, 2개는 7개비, 3개는 10개비. 정사각형 ${n}개는?`, 3 * n + 1 + '개비', cm([4 * n, 3 * n, 3 * n + 2, 3 * n + 4], '개비'), '정사각형이 하나 늘 때마다 몇 개비가 더 필요한지 보세요.'); },
    () => { const s = rnd(2, 9), d = rnd(3, 9), k = rnd(8, 12), n = (i) => s + d * (i - 1); return pack('pat', `${[1, 2, 3, 4].map(n).join(', ')}, …<br>이 규칙으로 ${k}번째 수는?`, String(n(k)), cm([n(k) + d, n(k) - d, n(k) + 1, d * k], ''), `첫 수에 ${d}씩 몇 번 더해야 하는지 세어 보세요.`); }
  ],
  fig: [
    () => { const a = rnd(8, 16) * 5, r = 180 - a; return pack('fig', `평행사변형의 한 각이 ${a}°예요. 바로 옆의 각은?`, r + '°', mix([r + 10, r - 10, r + 20, 360 - a].map((x) => x + '°')), '평행사변형에서 이웃한 두 각을 더하면 180°예요.'); },
    () => { const N = { 5: '오각형', 6: '육각형', 8: '팔각형' }, n = some([5, 6, 8]), s = rnd(3, 14); return pack('fig', `정${N[n]}의 모든 변의 길이를 더하면 ${n * s} cm예요. 한 변은?`, s + ' cm', cm([s + 1, s - 1, s + 2, n * s - n], ' cm'), '정다각형은 변의 길이가 모두 같으니 변의 수로 나누어요.'); },
    () => { const a = rnd(5, 15), b = rnd(4, 14) + (a > 9 ? 0 : 1), r = 2 * (a + b); return pack('fig', `이웃한 두 변이 ${a} cm, ${b} cm인 평행사변형의 네 변의 길이를 모두 더하면?`, r + ' cm', cm([a + b, r + 2, r - 2, r + 4], ' cm'), '평행사변형은 마주 보는 변의 길이가 같아요.'); },
    () => { const n = rnd(5, 8), N = { 5: '오각형', 6: '육각형', 7: '칠각형', 8: '팔각형' }; return pack('fig', `${N[n]}의 변과 꼭짓점의 수를 더하면?`, 2 * n + '개', cm([n, 2 * n + 1, 2 * n - 1, 2 * n + 2], '개'), '다각형은 변의 수와 꼭짓점의 수가 같아요.'); }
  ]
};
const GR = [['사과', '귤', '배', '포도'], ['축구', '농구', '야구', '수영'], ['봄', '여름', '가을', '겨울'], ['동화', '만화', '과학', '역사'], ['빨강', '노랑', '파랑', '초록'], ['월', '화', '수', '목']];
function graph(q) {
  const n = some(GR), v = mix([3, 4, 5, 6, 7, 8, 9, 10, 11]).slice(0, 4);
  let s = ''; for (let i = 0; i <= 12; i += 2) s += `<path d="M44 ${230 - i * 17}H390" stroke="#c5d6e0"/><text x="34" y="${236 - i * 17}" text-anchor="end" font-size="17" fill="#14304a">${i}</text>`;
  v.forEach((x, i) => { s += `<rect x="${66 + i * 82}" y="${230 - x * 17}" width="46" height="${x * 17}" fill="#1c6b8f"/><text x="${89 + i * 82}" y="256" text-anchor="middle" font-size="19" fill="#14304a">${n[i]}</text>`; });
  const r = q(n, v); return pack('gra', r[0], r[1], r[2], r[3], `<svg class="gr" viewBox="0 0 400 264">${s}</svg>`);
}
const near4 = (a, u) => mix([a + 1, a > 1 ? a - 1 : a + 4, a + 2, a + 3]).map((x) => x + u);
M1.gra = [
  () => graph((n, v) => { const o = v.slice().sort((a, b) => b - a); return [`두 번째로 큰 막대는 무엇일까요?`, n[v.indexOf(o[1])], n.filter((x, i) => v[i] !== o[1]), '막대의 높이를 큰 것부터 차례로 세워 보세요.']; }),
  () => graph((n, v) => { const i = rnd(0, 3), j = (i + rnd(1, 3)) % 4, a = v[i] + v[j]; return [`‘${n[i]}’ 막대와 ‘${n[j]}’ 막대의 수를 더하면?`, a + '개', near4(a, '개'), '눈금 한 칸은 2개예요. 칸 가운데에서 끝나면 1개를 더해요.']; }),
  () => graph((n, v) => { const k = rnd(5, 9), a = v.filter((x) => x > k).length; return [`${k}개보다 많은 막대는 몇 개일까요?`, a + '개', mix([0, 1, 2, 3, 4].filter((x) => x !== a)).map((x) => x + '개'), `${k}개 높이에 자를 대듯이 견주어 보세요.`]; }),
  () => graph((n, v) => { const i = rnd(0, 3); return [`‘${n[i]}’ 막대는 몇 개를 나타낼까요?`, v[i] + '개', near4(v[i], '개'), '눈금 한 칸은 2개예요. 칸 가운데에서 끝나면 1개를 더해요.']; })
];
// 단원을 정하지 않으면 섞어서 내고, 최근에 틀린 단원을 더 자주 낸다
export function math(unit, miss, n, lv) {
  const G = unitsOf(lv || 11), all = Object.keys(G), pool = UNITS[unit] ? [unit] : all.concat(miss.filter((x) => G[x])), r = [], bag = {};
  // 단원마다 유형을 섞어 하나씩 꺼내 쓴다. M0은 유형 두세 개가 한 함수에 들어 있다
  const draw = (u) => { if (!bag[u] || !bag[u].length) bag[u] = mix(MG[u] || M1[u].concat(M0[u], M0[u])); return bag[u].pop()(); };
  for (let i = 0; r.length < n && i < 300; i++) { const u = some(pool), x = draw(u), t = (y) => y.q.replace(/[\d,.]+/g, '#'); if (x.o.length === 4 && !r.some((y) => (i < 60 ? t(y) === t(x) : y.q === x.q && y.pic === x.pic)) && (pool.length === 1 || i > 60 || !r.length || r[r.length - 1].key !== x.key)) r.push(x); }
  return r;
}
// 며칠 뒤 다시 낼 것: 틀린 문제와 눌러 본 낱말. 이름은 문제 글로 만들어 같은 문제가 두 번 쌓이지 않게 한다
const tag = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) >>> 0; return h.toString(36) + s.length; };
export function keep(log, look, text) {
  const r = log.filter((x) => !x[1]).map((x) => ({ k: x[0].key + ':' + tag((x[0].text ? x[0].text.title : '') + x[0].q + x[0].o[x[0].a]), q: x[0] }));
  const w = text && text.words ? Object.keys(text.words) : [];
  look.filter((x) => w.indexOf(x) >= 0).slice(0, 5).forEach((x) => {
    const a = text.words[x], o = mix(w.map((y) => text.words[y]).filter((y, i, l) => y !== a && l.indexOf(y) === i)).slice(0, 3).concat(a), s = (text.text.match(/[^.!?]+[.!?]+/g) || []).filter((y) => y.toLowerCase().match(/[a-z']+/g).indexOf(x) >= 0)[0];
    if (o.length === 4) r.push({ k: 'w:' + x, q: { key: 'word', q: `‘${x}’의 뜻은?`, o, a: 3, h: (s || '글에서 읽은 낱말이에요.').trim() } });
  });
  return r.slice(0, 12);
}
export const again = (l) => l.map((q) => { const o = mix(q.o); return Object.assign({}, q, { o, a: o.indexOf(q.o[q.a]) }); });
export const ask = (l) => l.qs.map((q) => { const o = mix(q.o); return { key: l.kind, q: q.q, o, a: o.indexOf(q.o[0]), h: q.h, text: l }; });
export function test(unit, miss, week, lv) {
  const w = [], r = [];
  week.forEach((l) => {
    if (l.kind === 'news') { const k = Object.keys(l.words); mix(k).slice(0, 2).forEach((x) => { w.push(pack('news', `<b class="en">${x}</b>의 뜻은?`, l.words[x], mix(k.map((y) => l.words[y])), '')); }); }
    else r.push(some(ask(l)));
  });
  const a = mix(w).slice(0, 2), b = mix(r).slice(0, 2);
  return math(unit, miss, 8 - a.length - b.length, lv).concat(a, b);
}

/* 미취학 아이 카드
   show: 글자와 낱말 보기, syl: 따라 말하기, q: 고르기
   q의 왼쪽(left)은 pic 그림 / ch 글자 / cnt 세기 / seq 줄, 보기(ot)는 t 글자 / p 그림 / g 묶음 */
const NAME = { ㄱ: '기역', ㄴ: '니은', ㄷ: '디귿', ㄹ: '리을', ㅁ: '미음', ㅂ: '비읍', ㅅ: '시옷', ㅇ: '이응', ㅈ: '지읒', ㅊ: '치읓', ㅋ: '키읔', ㅌ: '티읕', ㅍ: '피읖', ㅎ: '히읗' };
export const COUNT = ['하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
const READ = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구', '십'];
export const letter = (c) => NAME[c] || c;
const ALLH = Object.keys(HAN).reduce((a, c) => a.concat(HAN[c].map((x) => ({ c, w: x[0], pic: x[1], k: x[2] }))), []);
const ALLE = Object.keys(ABC).reduce((a, c) => a.concat(ABC[c].map((x) => ({ c, w: x[0], pic: x[1] }))), []);
const ALLL = ALLE.concat(HEAR.map((x) => ({ c: x[0][0].toUpperCase(), w: x[0], pic: x[1] })));
const byW = (w) => ALLH.filter((x) => x.w === w)[0];
// 최근에 본 것을 뒤로 미룬다. seen은 오래된 것부터 쌓인 낱말 목록
const fresh = (l, seen, f) => mix(l).map((x) => [x, seen.lastIndexOf(f(x))]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
const three = (a, l) => mix(mix(l.filter((x, i) => x !== a && l.indexOf(x) === i)).slice(0, 2).concat(a));
// 그림 보기: 답 하나와 그림이 다른 둘
const pics = (a, l) => { const r = [a]; mix(l).forEach((x) => { if (r.length < 3 && r.every((y) => y.pic !== x.pic && y.w !== x.w)) r.push(x); }); return mix(r); };
const pickP = (a, l, q) => { const o = pics(a, l); return Object.assign({ card: 'q', ot: 'p', o: o.map((x) => x.pic), names: o.map((x) => x.w), a: o.indexOf(a), use: a.w }, q); };
const pickT = (a, l, q) => { const o = three(a, l); return Object.assign({ card: 'q', ot: 't', o, a: o.indexOf(a) }, q); };
// 받침을 뗀 첫 글자. 고 → 고, 강 → 가
const open = (ch) => { const n = ch.charCodeAt(0) - 0xAC00; return String.fromCharCode(0xAC00 + n - n % 28); };
function letters(all, src, miss, seen, k) {
  // 자주 틀린 글자부터 둘까지
  const cnt = (c) => miss.filter((x) => x === k + c).length, bad = mix(all.filter(cnt)).sort((a, b) => cnt(b) - cnt(a)).slice(0, 2), rest = fresh(all.filter((c) => bad.indexOf(c) < 0), seen, (c) => k + c);
  return mix(bad.concat(rest.slice(0, 3 - bad.length)));
}
const ro = (c) => (c === 'ㄹ' ? '로' : '으로');
function han(miss, seen) {
  const cs = Object.keys(HAN), l = letters(cs, HAN, miss, seen, 'h'), pick = (c, n) => fresh(ALLH.filter((x) => x.c === c), seen, (x) => x.w)[n];
  const show = l.map((c) => { const x = pick(c, 0); return { card: 'show', ch: c, word: x.w, pic: x.pic, use: x.w, mark: 'h' + c, say: `${NAME[c]}. ${x.w}` }; });
  const one = (c, m) => {
    const x = pick(c, 1);
    if (m === 0) return pickT(c, cs, { key: 'h' + c, left: 'pic', pic: x.pic, word: x.w, text: '첫소리는 무엇일까?', say: `${x.w}. 첫소리는 무엇일까?`, yes: NAME[c], use: x.w });
    if (m === 1) return pickP(x, ALLH.filter((y) => y.c !== c), { key: 'h' + c, left: 'ch', ch: c, text: `${NAME[c]}${ro(c)} 시작하는 그림은?`, say: `${NAME[c]}${ro(c)} 시작하는 그림은 무엇일까?`, yes: `${NAME[c]}, ${x.w}` });
    if (m === 2) return pickT(c, cs, { key: 'h' + c, left: 'ear', text: '잘 듣고 글자를 찾아요', say: `${NAME[c]}은 어느 것일까?`, yes: NAME[c] });
    // 받침 없는 글자로 시작하는 낱말만: 가방 → 가
    const z = fresh(ALLH.filter((y) => y.c === c && y.w.length > 1 && open(y.w[0]) === y.w[0]), seen, (y) => y.w)[0], s = z.w[0], o = ALLH.map((y) => open(y.w[0])).filter((y, i, a) => y !== s && a.indexOf(y) === i);
    return pickT(s, o, { key: 'h' + c, left: 'pic', pic: z.pic, word: z.w, text: '무슨 글자로 시작할까?', say: `${z.w}. 무슨 글자로 시작할까?`, yes: s, use: z.w });
  };
  const m = mix([0, 1, 2, 3]);
  return show.concat(mix(l).map((c, i) => one(c, m[i])), one(l[0], m[3]));
}
function abc(miss, seen) {
  const cs = Object.keys(ABC), l = letters(cs, ABC, miss, seen, 'a'), pick = (c, n) => { const r = fresh(ALLE.filter((x) => x.c === c), seen, (x) => x.w); return r[Math.min(n, r.length - 1)]; };
  const show = l.map((c) => { const x = pick(c, 0); return { card: 'show', en: true, ch: c, word: x.w, pic: x.pic, use: x.w, mark: 'a' + c, say: x.w }; });
  const one = (c, m) => {
    const x = pick(c, 1), base = { en: true, ch: c, key: 'a' + c };
    if (m === 0) return pickT(c, cs, Object.assign(base, { left: 'pic', pic: x.pic, word: x.w, text: '무슨 글자로 시작할까?', say: x.w, yes: x.w, ph: 1, use: x.w }));
    if (m === 1) return pickP(x, ALLL.filter((y) => y.c !== c && !(c === 'S' && y.c === 'C') && !(c === 'F' && y.c === 'P')), Object.assign(base, { left: 'ch', text: '이 소리로 시작하는 그림은?', say: '', yes: x.w, ph: 1 }));
    if (m === 2) return pickT(c.toLowerCase(), cs.map((y) => y.toLowerCase()), Object.assign(base, { left: 'ch', text: '작은 글자 짝을 찾아요', say: '', yes: '', ph: 1 }));
    return hear(seen);
  };
  const m = mix([0, 1, 2, 3]);
  return show.concat(mix(l).map((c, i) => one(c, m[i])), one(l[0], m[3]));
}
function hear(seen) { const x = fresh(ALLL, seen, (y) => y.w)[0]; return pickP(x, ALLL, { en: true, key: 'aw', left: 'ear', text: '잘 듣고 그림을 찾아요', say: x.w, yes: x.w }); }
function word(seen) {
  const rid = fresh(RID, seen, (x) => 'r' + x[0]), syl = fresh(ALLH.filter((x) => x.w.length > 1), seen, (x) => 's' + x.w).slice(0, 2);
  const riddle = (r) => { const x = byW(r[0]), no = SAME.filter((g) => g.indexOf(x.w) >= 0).reduce((a, g) => a.concat(g), []); return pickP(x, ALLH.filter((y) => y.k === x.k && no.indexOf(y.w) < 0), { key: 'wr', left: 'ear', text: r[1], say: `${r[1]}. 무엇일까?`, yes: x.w, use: 'r' + x.w }); };
  const k = some(Object.keys(CAT)), c = fresh(ALLH.filter((x) => x.k === k), seen, (x) => 'c' + x.w)[0], z = fresh(ALLH.filter((x) => x.w.length > 1 && x.w.length < 5), seen, (x) => 'n' + x.w)[0];
  const cat = pickP(c, ALLH.filter((y) => (k === 'a' ? y.k !== 'a' : (y.k === 't' || (k === 'v' && y.k === 'f')) && y.w !== '스키')), { key: 'wc', left: 'ear', text: `${CAT[k]}은 어느 것일까?`, say: `${CAT[k]}은 어느 것일까?`, yes: c.w, use: 'c' + c.w });
  const len = pickT(z.w.length, [2, 3, 4], { key: 'wn', left: 'pic', pic: z.pic, word: z.w, text: '몇 글자일까? 손뼉 치며 말해 봐', say: `${z.w}. 몇 글자일까?`, yes: `${COUNT[z.w.length - 1]}. ${z.w}`, use: 'n' + z.w });
  return syl.map((x) => ({ card: 'syl', word: x.w, pic: x.pic, say: x.w, use: 's' + x.w })).concat(mix([riddle(rid[0]), riddle(rid[1]), cat, len]));
}
const THING = ['🍎', '🍓', '🐥', '🐟', '⭐', '🎈', '🚗', '🍪', '🌷', '🐞', '⚽', '🍊', '🐸', '🦋', '🍇', '🐰', '🍄', '🐢'];
const SHAPE = { 동그라미: 'cir', 세모: 'tri', 네모: 'squ', 별: 'sta', 하트: 'hea' }, COLOR = { 빨간색: '#e23b2e', 노란색: '#ffc31f', 파란색: '#2f74ea', 초록색: '#2f9e4c', 주황색: '#ff8a1f', 보라색: '#8a4fd0', 분홍색: '#ff8fb8', 검은색: '#22272e' };
const D1 = ' 일이삼사오육칠팔구', T1 = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'], O1 = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉'];
export const sino = (n) => (n >= 100 ? '백' : n ? (n > 19 ? D1[Math.floor(n / 10)] : '') + (n > 9 ? '십' : '') + D1[n % 10].trim() : '영');
export const nat = (n) => T1[Math.floor(n / 10)] + O1[n % 10];
// 미취학 아이가 배우는 가장 큰 수. 따라 쓰기 단계를 따라간다
let top = 10;
const NUM = {
  count(b) { const n = b(2, 9), e = some(THING), l = []; for (let i = 0; i < n; i++) l.push(e); return pickT(n, [n - 2, n - 1, n + 1, n + 2].filter((x) => x > 0 && x < 10), { left: 'cnt', items: l, n, text: '몇 개일까?', say: '몇 개일까? 하나씩 눌러서 세어 봐', yes: COUNT[n - 1] }); },
  sum(b) { const n = b(3, 9), p = rnd(1, n - 1), t = mix(THING), l = []; for (let i = 0; i < n; i++) l.push(i < p ? t[0] : t[1]); return pickT(n, [n - 2, n - 1, n + 1, n + 2].filter((x) => x > 0 && x < 10), { left: 'cnt', items: l, n, text: '모두 몇 개일까?', say: '모두 몇 개일까? 하나씩 눌러서 세어 봐', yes: `모두 ${COUNT[n - 1]}` }); },
  take(b) { const n = b(2, 6), g = rnd(1, 3), e = some(['🍎', '🍓', '🍪', '🍊', '🍇', '🍩']), l = []; for (let i = 0; i < n + g; i++) l.push(e); return pickT(n, [n - 1, n + 1, n + 2, n + g].filter((x) => x > 0 && x < 10 && x !== n), { left: 'cnt', items: l, n, text: `${COUNT[g - 1].replace('하나', '한').replace('둘', '두').replace('셋', '세')} 개를 먹었어. 몇 개 남았을까?`, say: `${COUNT[g - 1].replace('하나', '한').replace('둘', '두').replace('셋', '세')} 개를 먹었어. 몇 개 남았을까?`, yes: `${COUNT[n - 1]} 남았어` }); },
  more() { const e = some(THING), l = mix([rnd(1, 2), rnd(4, 5), rnd(7, 9)]), t = rnd(0, 1), v = (t ? Math.max : Math.min).apply(null, l), s = `가장 ${t ? '많은' : '적은'} 것은 어느 것일까?`; return { card: 'q', ot: 'g', left: 'ear', text: s, say: s, o: l.map((x) => [e, x]), names: l.map((x) => COUNT[x - 1]), a: l.indexOf(v), yes: COUNT[v - 1] }; },
  next(b) { const s = b(Math.max(1, top > 10 ? top / 2 - 4 : 1), top - 3), t = rnd(0, 3), l = [s, s + 1, s + 2, s + 3], n = l[t]; return pickT(n, [s - 2, s - 1, s + 4, s + 5, n + 10, n - 10].filter((x) => x > 0 && x <= top && l.indexOf(x) < 0), { left: 'seq', seq: l.map((x) => (x === n ? '?' : String(x))), text: '빈 곳에 올 숫자는?', say: '빈 곳에 올 숫자는 무엇일까?', yes: sino(n) }); },
  find(b) { const n = b(1, top), w = n > 9 ? [n - 1, n + 1, n - 10, n + 10, n % 10 * 10 + Math.floor(n / 10)].filter((x) => x > 0 && x <= top && x !== n) : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]; return pickT(n, w, { left: 'ear', text: '잘 듣고 숫자를 찾아요', say: `${sino(n)}! 어느 숫자일까?`, yes: sino(n) }); },
  rule() { const t = mix(THING).slice(0, 3), k = rnd(0, 2), q = [[0, 1, 0, 1, 0], [0, 0, 1, 0, 0], [0, 1, 2, 0, 1]][k], a = [1, 1, 2][k], o = mix(t); return { card: 'q', ot: 'p', left: 'seq', seq: q.map((i) => t[i]).concat('?'), text: '다음에는 무엇이 올까?', say: '차례대로 보고, 다음에는 무엇이 올까?', o: o.map((x) => x), a: o.indexOf(t[a]), yes: '맞아, 그 차례야' }; },
  shape() { const k = some(Object.keys(SHAPE)), c = some(Object.keys(COLOR)), o = three(k, Object.keys(SHAPE)); return { card: 'q', ot: 'p', left: 'ear', text: `${k}${k === '별' ? '은' : '는'} 어느 것일까?`, say: `${k} 모양은 어느 것일까?`, o: o.map((x) => `s:${SHAPE[x]},${COLOR[c]}`), names: o, a: o.indexOf(k), yes: k }; },
  color() { const k = some(Object.keys(COLOR)), z = some(['cir', 'squ', 'sta', 'hea']), o = three(k, Object.keys(COLOR)); return { card: 'q', ot: 'p', left: 'ear', text: `${k}은 어느 것일까?`, say: `${k}은 어느 것일까?`, o: o.map((x) => `s:${z},${COLOR[x]}`), names: o, a: o.indexOf(k), yes: k }; },
  size() { const x = some(ALLH.filter((y) => y.k === 'a' && y.pic.length < 4)), z = mix([60, 100, 150]), t = rnd(0, 1), s = `가장 ${t ? '큰' : '작은'} 것은 어느 것일까?`; return { card: 'q', ot: 'p', left: 'ear', text: s, say: s, o: z.map((v) => `z:${v},${x.pic}`), a: z.indexOf(t ? 150 : 60), yes: t ? '가장 커' : '가장 작아' }; }
};
function num(miss, seen) {
  const used = [], b = (lo, hi) => { let n = rnd(lo, hi); for (let i = 0; i < 20 && used.indexOf(n) >= 0; i++) n = rnd(lo, hi); used.push(n); return n; };
  const l = fresh(Object.keys(NUM), seen, (x) => 'm' + x).slice(0, 5), cnt = (k) => miss.filter((x) => x === '1' + k).length;
  // 자주 틀린 놀이 하나는 꼭 넣는다
  const bad = Object.keys(NUM).filter(cnt).sort((a, b) => cnt(b) - cnt(a))[0]; if (bad && l.indexOf(bad) < 0) l[1] = bad;
  if (l.indexOf('count') < 0) l[0] = 'count';
  return l.map((k) => Object.assign({ key: '1' + k, use: 'm' + k }, NUM[k](b)));
}
export function cards(kind, miss, seen, max) { top = max || 10; const s = seen || []; return kind === 'han' ? han(miss, s) : kind === 'abc' ? abc(miss, s) : kind === 'word' ? word(s) : num(miss, s); }
// 하루에 스티커를 주는 과목. 부모가 고른 것이나 나이에 맞춘 것을 DB가 알려 준다. 기기에 남은 예전 상태에는 없을 수 있다
export const subs = (k) => k.subs || (k.big ? ['math', 'news', 'read'] : ['han', 'word', 'num', 'write', 'abc', 'puzzle']);
// 그림 카드로 하는 과목. 나머지는 글로 푸는 문제
export const card = (x) => ['han', 'word', 'num', 'abc', 'write', 'puzzle'].indexOf(x) >= 0;
