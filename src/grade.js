/* 초등 1~3학년 수학. 4학년은 learn.js에 있다. 단원 이름은 부모 폰에도 나온다 */
import { frac, mix, pack, rnd, some, who, won } from './num.js';
export const G1 = { n100: '100까지의 수', add1: '덧셈', sub1: '뺄셈', shp1: '여러 가지 모양', clk1: '시계 보기', pat1: '규칙 찾기' };
export const G2 = { n1000: '네 자리 수', add2: '두 자리 수 덧셈과 뺄셈', mul2: '곱셈구구', len2: '길이 재기', clk2: '시각과 시간', pat2: '규칙 찾기' };
export const G3 = { add3: '세 자리 수 덧셈과 뺄셈', mul3: '곱셈', div3: '나눗셈', fra3: '분수와 소수', tim3: '길이와 시간', wgt3: '들이와 무게' };
// 답 둘레의 수로 오답을 만든다. 음수는 뺀다
const near = (a, d, u) => mix(d).map((x) => a + x).filter((x) => x >= 0 && x !== a).map((x) => won(x) + (u || ''));
const n1 = [1, -1, 2, -2, 3], n10 = [10, -10, 1, -1, 2], n100 = [100, -100, 10, -10, 20];
const ask = (u, q, a, d, h, unit, pic) => pack(u, q, won(a) + (unit || ''), near(a, d, unit), h, pic);
const clock = (h, m) => { let t = ''; for (let i = 1; i <= 12; i++) { const r = i * Math.PI / 6; t += `<text x="${(150 + 112 * Math.sin(r)).toFixed(1)}" y="${(159 - 112 * Math.cos(r)).toFixed(1)}" font-size="26" font-weight="700" text-anchor="middle">${i}</text>`; } return `<svg class="gr" viewBox="0 0 300 300" fill="#14304a"><circle cx="150" cy="150" r="142" fill="#fff" stroke="#14304a" stroke-width="7"/>${t}<g stroke="#14304a" stroke-linecap="round"><path class="hh" d="M150 150V88" stroke-width="12" transform="rotate(${h % 12 * 30 + m / 2} 150 150)"/><path class="mm" d="M150 150V64" stroke-width="7" stroke-linejoin="round" transform="rotate(${m * 6} 150 150)"/></g><circle cx="150" cy="150" r="9"/></svg>`; };
const hm = (h, m) => `${(h + 11) % 12 + 1}시${m === 30 ? ' 30분' : m ? ` ${m}분` : ''}`;
const SH = { 동그라미: (x, y) => `<circle cx="${x}" cy="${y}" r="30" fill="#ff8a1f"/>`, 세모: (x, y) => `<path class="tri" d="M${x} ${y - 32}l35 62h-70z" fill="#2f74ea"/>`, 네모: (x, y) => `<rect x="${x - 28}" y="${y - 28}" width="56" height="56" fill="#2f9e4c"/>` };
export const M = {
  n100: [
    () => { const t = rnd(2, 9), o = rnd(1, 9); return ask('n100', `10개씩 묶음 ${t}개와 낱개 ${o}개는 모두 몇 개일까요?`, t * 10 + o, [10, -10, 1, -1].concat(t !== o ? [o * 10 + t - t * 10 - o] : []), '10개씩 묶음부터 10, 20, 30… 세어 보세요.'); },
    () => { const n = rnd(11, 98), k = rnd(0, 1); return ask('n100', `${n}보다 1 ${k ? '큰' : '작은'} 수는?`, n + (k ? 1 : -1), [k ? -2 : 2, 10, -10, 1, -1], '수를 차례로 세었을 때 바로 앞과 바로 뒤를 떠올려 보세요.'); },
    () => { const l = mix([rnd(11, 30), rnd(31, 55), rnd(56, 75), rnd(76, 99)]), b = rnd(0, 1), a = (b ? Math.max : Math.min).apply(null, l); return pack('n100', `가장 ${b ? '큰' : '작은'} 수를 고르세요`, String(a), l.map(String), '십의 자리 숫자부터 견주어 보세요.'); }
  ],
  add1: [
    () => { const a = rnd(2, 9), b = rnd(1, 9); return ask('add1', `${a} + ${b} = □`, a + b, n1, '큰 수에서 시작해 이어서 세어 보세요.'); },
    () => { const a = rnd(2, 9), b = rnd(2, 9); return ask('add1', `사탕이 ${a}개 있어요. ${b}개를 더 받으면 모두 몇 개일까요?`, a + b, n1, '더 받으면 늘어나요. 이어서 세어 보세요.', '개'); },
    () => { const a = rnd(1, 9); return ask('add1', `${a} + □ = 10`, 10 - a, n1, '10이 되려면 몇 개가 더 있어야 할까요? 손가락 열 개로 해 보세요.'); }
  ],
  sub1: [
    () => { const b = rnd(1, 9), r = rnd(1, 9); return ask('sub1', `${b + r} − ${b} = □`, r, n1, '앞의 수에서 거꾸로 세어 보세요.'); },
    () => { const b = rnd(2, 8), r = rnd(1, 9); return ask('sub1', `풍선이 ${b + r}개 있어요. ${b}개가 날아가면 몇 개가 남을까요?`, r, n1, '날아가면 줄어들어요.', '개'); },
    () => { const b = rnd(2, 8), r = rnd(1, 7); return ask('sub1', `${who()}는 구슬 ${b + r}개, 동생은 ${b}개를 가졌어요. 몇 개 더 많을까요?`, r, n1, '하나씩 짝을 지으면 몇 개가 남을까요?', '개'); }
  ],
  shp1: [
    () => { const c = { 동그라미: rnd(1, 4), 세모: rnd(1, 4), 네모: rnd(1, 4) }, k = some(Object.keys(c)), l = mix(Object.keys(c).reduce((a, x) => a.concat(new Array(c[x] + 1).join(x + ',').split(',').slice(0, -1)), [])); return ask('shp1', `${k} 모양은 몇 개일까요?`, c[k], n1, '세면서 하나씩 손가락으로 짚어 보세요.', '개', `<svg class="gr" viewBox="0 0 340 260">${l.map((x, i) => SH[x](45 + i % 4 * 83, 45 + Math.floor(i / 4) * 85)).join('')}</svg>`); },
    () => { const k = some([['뾰족한 곳이 3군데', '세모'], ['뾰족한 곳이 4군데', '네모'], ['뾰족한 곳이 없고 둥근', '동그라미']]); return pack('shp1', `${k[0]}${k[1] === '동그라미' ? '' : '인'} 모양은?`, k[1], ['세모', '네모', '동그라미', '별'], '모양을 손가락으로 그려 보세요.'); },
    () => { const k = some([['공', '축구공', ['주사위', '음료수 캔', '책']], ['상자', '주사위', ['축구공', '음료수 캔', '구슬']], ['둥근기둥', '음료수 캔', ['주사위', '축구공', '책']]]); return pack('shp1', `${k[0]} 모양인 물건은?`, k[1], k[2], '굴러가는지, 쌓을 수 있는지 떠올려 보세요.'); }
  ],
  clk1: [() => { const h = rnd(1, 12), m = some([0, 30]); return pack('clk1', '몇 시일까요?', hm(h, m), mix([hm(h + 1, m), hm(h + 11, m), hm(h, 30 - m), hm(m ? 6 : 12, m)]), '짧은바늘을 먼저 보세요. 긴바늘이 12면 정각, 6이면 30분이에요.', clock(h, m)); }],
  pat1: [
    () => { const d = some([2, 5, 10]), s = d === 10 ? rnd(1, 40) : d * rnd(1, 6), l = [0, 1, 2, 3].map((i) => s + d * i); return ask('pat1', `${l.join(', ')}, □`, s + d * 4, [1, -1, d, -d, 2], '몇씩 커지는지 살펴보세요.'); },
    () => { const s = rnd(12, 40), l = [0, 1, 2, 3].map((i) => s - i); return ask('pat1', `${l.join(', ')}, □`, s - 4, n1, '하나씩 거꾸로 가고 있어요.'); }
  ],
  n1000: [
    () => { const a = rnd(1, 9), b = rnd(1, 9), c = rnd(1, 9), d = rnd(0, 9), n = a * 1000 + b * 100 + c * 10 + d; return ask('n1000', `1000이 ${a}개, 100이 ${b}개, 10이 ${c}개, 1이 ${d}개인 수는?`, n, [100, -100, 10, -10, 1000], '큰 자리부터 차례로 써 보세요.'); },
    () => { const l = mix([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4), p = rnd(1, 3), n = Number(l.join('')), v = l[3 - p]; return pack('n1000', `${won(n)}에서 ${['일', '십', '백', '천'][p]}의 자리 숫자가 나타내는 값은?`, won(v * Math.pow(10, p)), [v, v * 10, v * 100, v * 1000].map(won), '오른쪽부터 일, 십, 백, 천이에요.'); },
    () => { const d = some([10, 100, 1000]), s = rnd(11, 49) * 100 + rnd(1, 5) * 10, l = [0, 1, 2, 3].map((i) => won(s + d * i)); return ask('n1000', `${l.join(' → ')} → □`, s + d * 4, [d, -d, d === 10 ? 100 : 10, d === 1000 ? 100 : 1000], '어느 자리 숫자가 바뀌는지 보세요.'); }
  ],
  add2: [
    () => { const a = rnd(15, 79), b = rnd(12, 79); return ask('add2', `${a} + ${b} = □`, a + b, n10, '일의 자리끼리 더해 10이 넘으면 십의 자리로 올려요.'); },
    () => { const b = rnd(12, 58), r = rnd(11, 39); return ask('add2', `${b + r} − ${b} = □`, r, n10, '일의 자리에서 뺄 수 없으면 십의 자리에서 10을 빌려요.'); },
    () => { const b = rnd(12, 38), r = rnd(13, 45); return ask('add2', `색종이가 ${b + r}장 있었어요. ${b}장을 쓰면 몇 장이 남을까요?`, r, n10, '쓰면 줄어들어요. 뺄셈으로 구해 보세요.', '장'); },
    () => { const a = rnd(14, 48), b = rnd(13, 47); return ask('add2', `${who()}는 줄넘기를 어제 ${a}번, 오늘 ${b}번 했어요. 모두 몇 번일까요?`, a + b, n10, '두 날의 수를 더해 보세요.', '번'); }
  ],
  mul2: [
    () => { const a = rnd(2, 9), b = rnd(2, 9); return ask('mul2', `${a} × ${b} = □`, a * b, [a, -a, b, -b, 1, -1, 2], `${a}씩 ${b}번 더한 것과 같아요.`); },
    () => { const a = rnd(2, 9), b = rnd(2, 9); return ask('mul2', `${a} × □ = ${a * b}`, b, n1, `${a}단을 차례로 외워 보세요.`); },
    () => { const a = rnd(2, 9), b = rnd(3, 6); return ask('mul2', `한 접시에 귤이 ${b}개씩 있어요. ${a}접시에는 모두 몇 개일까요?`, a * b, [a, -a, b, -b, 1, -1, 2], '몇씩 몇 묶음인지 곱셈으로 써 보세요.', '개'); }
  ],
  len2: [
    () => { const a = rnd(1, 9), b = rnd(5, 95); return ask('len2', `${a} m ${b} cm는 몇 cm일까요?`, a * 100 + b, [100, -100, 10, -10, 5], '1 m는 100 cm예요.', ' cm'); },
    () => { const a = rnd(1, 8), b = rnd(11, 89), t = (x, y) => `${x} m ${y} cm`; return pack('len2', `${a * 100 + b} cm는 몇 m 몇 cm일까요?`, t(a, b), mix([t(a + 1, b), t(b, a), t(a, b + 10), t(a, b === 11 ? 12 : b - 1)]), '100 cm를 1 m로 묶어 보세요.'); },
    () => { const a = rnd(12, 48), b = rnd(11, 45); return ask('len2', `${a} cm 끈과 ${b} cm 끈을 겹치지 않게 이으면 몇 cm일까요?`, a + b, n10, '두 길이를 더하면 돼요.', ' cm'); }
  ],
  clk2: [
    () => { const h = rnd(1, 12), m = rnd(1, 11) * 5; return pack('clk2', '몇 시 몇 분일까요?', `${h}시 ${m}분`, mix([`${h % 12 + 1}시 ${m}분`, `${h}시 ${m === 55 ? 50 : m + 5}분`, `${h}시 ${m / 5}분`, `${(h + 10) % 12 + 1}시 ${m}분`]), '긴바늘이 가리키는 숫자에 5를 곱하면 몇 분인지 알 수 있어요.', clock(h, m)); },
    () => { const h = rnd(1, 3), m = rnd(1, 11) * 5; return ask('clk2', `${h}시간 ${m}분은 몇 분일까요?`, h * 60 + m, [10, -10, 60, -60, 40, 5], '1시간은 60분이에요.', '분'); },
    () => { const h = rnd(1, 11), m = rnd(1, 4) * 5, d = rnd(2, 5) * 5; return pack('clk2', `지금은 ${h}시 ${m}분이에요. ${d}분 뒤는 몇 시 몇 분일까요?`, `${h}시 ${m + d}분`, mix([`${h}시 ${m + d + 5}분`, `${h}시 ${m + d - 5}분`, `${h + 1}시 ${m + d}분`, `${h}시 ${m + d + 10}분`]), '긴바늘이 앞으로 얼마나 움직일지 생각해 보세요.'); }
  ],
  pat2: [
    () => { const d = rnd(3, 9), s = d * rnd(1, 4), l = [0, 1, 2, 3].map((i) => s + d * i); return ask('pat2', `${l.join(', ')}, □`, s + d * 4, [1, -1, d, -d, 2], '곱셈구구의 몇 단인지 찾아보세요.'); },
    () => { const d = rnd(3, 9), s = rnd(60, 99), l = [0, 1, 2, 3].map((i) => s - d * i); return ask('pat2', `${l.join(', ')}, □`, s - d * 4, [1, -1, d, -d, 2], '몇씩 작아지는지 살펴보세요.'); }
  ],
  add3: [
    () => { const a = rnd(125, 689), b = rnd(118, 299); return ask('add3', `${a} + ${b} = □`, a + b, n100, '일의 자리부터 더하고 받아올림을 잊지 마세요.'); },
    () => { const b = rnd(118, 489), r = rnd(112, 489); return ask('add3', `${b + r} − ${b} = □`, r, n100, '일의 자리부터 빼고 모자라면 윗자리에서 10을 빌려요.'); },
    () => { const b = rnd(105, 290), r = rnd(115, 380); return ask('add3', `책 ${b + r}쪽 가운데 ${b}쪽을 읽었어요. 몇 쪽이 남았을까요?`, r, n100, '전체에서 읽은 쪽수를 빼세요.', '쪽'); }
  ],
  mul3: [
    () => { const a = rnd(12, 98), b = rnd(3, 9); return ask('mul3', `${a} × ${b} = □`, a * b, [10, -10, b, -b, 20], '십의 자리와 일의 자리를 따로 곱해 더해 보세요.'); },
    () => { const a = rnd(2, 9), b = rnd(2, 9); return ask('mul3', `${a * 10} × ${b * 10} = □`, a * b * 100, [a * 100, -b * 100, a * b * 10 - a * b * 100, a * b * 1000 - a * b * 100], '앞 숫자끼리 곱하고 0의 개수를 세어 붙여요.'); },
    () => { const a = rnd(12, 36), b = rnd(3, 8); return ask('mul3', `연필이 한 상자에 ${a}자루씩 들어 있어요. ${b}상자에는 모두 몇 자루일까요?`, a * b, [10, -10, b, -b, a], '한 상자의 수에 상자 수를 곱해요.', '자루'); }
  ],
  div3: [
    () => { const a = rnd(2, 9), b = rnd(2, 9); return ask('div3', `${a * b} ÷ ${a} = □`, b, n1, `${a}단에서 답이 ${a * b}인 곱셈을 찾아보세요.`); },
    () => { const d = rnd(3, 9), r = rnd(1, d - 1), q = rnd(4, 9), t = (x, y) => `몫 ${x}, 나머지 ${y}`; return pack('div3', `${d * q + r} ÷ ${d}의 몫과 나머지는?`, t(q, r), mix([t(q + 1, r), t(q - 1, r), t(q, r + 1), t(r === q ? q + 2 : r, q)]), '나머지는 나누는 수보다 작아야 해요.'); },
    () => { const a = rnd(3, 9), b = rnd(3, 9); return ask('div3', `딸기 ${a * b}개를 ${a}명이 똑같이 나누면 한 명이 몇 개씩 먹을까요?`, b, n1, '똑같이 나누면 나눗셈이에요.', '개'); }
  ],
  fra3: [
    () => { const d = rnd(4, 9), n = rnd(1, d - 1); return pack('fra3', `똑같이 ${d}로 나눈 것 가운데 ${n}을 분수로 쓰면?`, frac(n, d), mix([frac(d, n), frac(n, d + 1), frac(n === d - 1 ? n - 1 : n + 1, d), frac(n, d + 2)]), '전체를 나눈 수가 아래, 고른 수가 위로 가요.'); },
    () => { const d = rnd(6, 9), l = mix([1, 2, 3, 4, 5]).slice(0, 4); return pack('fra3', '가장 큰 분수를 고르세요', frac(Math.max.apply(null, l), d), l.map((x) => frac(x, d)), '아래 수가 같으면 위의 수를 견주어요.'); },
    () => { const l = mix([2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4); return pack('fra3', '가장 큰 분수를 고르세요', frac(1, Math.min.apply(null, l)), l.map((x) => frac(1, x)), '피자를 여럿이 나눌수록 한 조각은 작아져요.'); },
    () => { const n = rnd(2, 59); if (n % 10 === 0) return M.fra3[0](); const s = (x) => (x / 10).toFixed(1); return pack('fra3', `0.1이 ${n}개인 수는?`, s(n), mix([String(n), s(n + 10), s(n + 1), (n / 100).toFixed(2)]), '0.1이 10개면 1이에요.'); }
  ],
  tim3: [
    () => { const a = rnd(1, 9), b = rnd(1, 9) * 100 + rnd(0, 9) * 10; return ask('tim3', `${a} km ${b} m는 몇 m일까요?`, a * 1000 + b, [100, -100, 1000, 10, 200], '1 km는 1000 m예요.', ' m'); },
    () => { const a = rnd(2, 19), b = rnd(1, 9); return ask('tim3', `${a} cm ${b} mm는 몇 mm일까요?`, a * 10 + b, [10, -10, 1, -1, 90], '1 cm는 10 mm예요.', ' mm'); },
    () => { const a = rnd(1, 6), b = rnd(5, 55); return ask('tim3', `${a}분 ${b}초는 몇 초일까요?`, a * 60 + b, [10, -10, 60, 40 * a, 5], '1분은 60초예요.', '초'); }
  ],
  wgt3: [
    () => { const a = rnd(1, 9), b = rnd(1, 9) * 100, k = some([['L', 'mL', '1 L는 1000 mL예요.'], ['kg', 'g', '1 kg은 1000 g이에요.']]); return ask('wgt3', `${a} ${k[0]} ${b} ${k[1]}${k[1] === 'g' ? '은' : '는'} 몇 ${k[1]}일까요?`, a * 1000 + b, [100, -100, 1000, 10, 200], k[2], ' ' + k[1]); },
    () => { const a = rnd(1, 3), b = rnd(1, 9) * 100; return ask('wgt3', `물 ${a} L 가운데 ${b} mL를 마셨어요. 몇 mL가 남았을까요?`, a * 1000 - b, [100, -100, 200, 1000, -200], '먼저 L를 mL로 바꿔 보세요.', ' mL'); },
    () => { const k = some([['코끼리', '4 t', ['4 kg', '4 g', '40 g']], ['사과 한 개', '300 g', ['300 kg', '30 kg', '3 t']], ['초등학생', '30 kg', ['30 g', '300 g', '30 t']], ['연필 한 자루', '5 g', ['5 kg', '500 kg', '5 t']]]); return pack('wgt3', `${k[0]}의 무게로 알맞은 것은?`, k[1], k[2], '1 kg은 큰 우유 한 통쯤, 1 t은 1000 kg이에요.'); }
  ]
};
