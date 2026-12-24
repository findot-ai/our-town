/* 초등 1~3학년 수학: 문제 글과 그림에서 수를 읽어 답을 따로 계산한다 */
import assert from 'node:assert/strict';
import { UNITS, math, test, unitsOf } from '../src/learn.js';
const T = (h) => h.replace(/<[^>]+>/g, ' '), N = (h) => (T(h).replace(/,(?=\d{3})/g, '').match(/\d+(\.\d+)?/g) || []).map(Number);
const F = (h) => [...h.matchAll(/<u>(\d+)<\/u><u>(\d+)<\/u>/g)].map((x) => [Number(x[1]), Number(x[2])]);
const eq = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ${b}`), one = (f) => (q, a) => eq(N(a)[0], f(N(q.q), q));
const hand = (q) => { const [h, m] = ['hh', 'mm'].map((c) => Number(new RegExp(`class="${c}"[^>]*rotate\\(([\\d.]+) `).exec(q.pic)[1])), min = m / 6; return [Math.round((h - min / 2) / 30) || 12, min]; };
const big = (q, a) => { const v = q.o.map((o) => { const f = F(o)[0]; return f ? f[0] / f[1] : N(o)[0]; }), x = F(a)[0], y = x ? x[0] / x[1] : N(a)[0]; eq(y, (q.q.includes('작은') ? Math.min : Math.max)(...v)); assert.equal(v.filter((z) => z === y).length, 1); };
const seq = one((v, q) => { const d = v[1] - v[0]; assert.ok(v[2] - v[1] === d && v[3] - v[2] === d); return v[3] + d; });
const R = [
  [/^10개씩 묶음/, one((v) => 10 * v[1] + v[2])], [/보다 1 (큰|작은) 수는/, one((v, q) => v[0] + (q.q.includes('큰') ? 1 : -1))], [/^가장 (큰|작은) (수|분수)를/, big],
  [/^\d+ \+ \d+ = □/, one((v) => v[0] + v[1])], [/^\d+ − \d+ = □/, one((v) => v[0] - v[1])], [/^\d+ × \d+ = □/, one((v) => v[0] * v[1])], [/^\d+ ÷ \d+ = □/, one((v) => v[0] / v[1])], [/^\d+ \+ □/, one((v) => v[1] - v[0])], [/^\d+ × □/, one((v) => v[1] / v[0])],
  [/더 받으면/, one((v) => v[0] + v[1])], [/날아가면/, one((v) => v[0] - v[1])], [/몇 개 더 많을까요/, one((v) => v[0] - v[1])], [/쓰면 몇 장/, one((v) => v[0] - v[1])], [/모두 몇 번일까요/, one((v) => v[0] + v[1])], [/겹치지 않게 이으면/, one((v) => v[0] + v[1])], [/가운데 \d+쪽을/, one((v) => v[0] - v[1])],
  [/모양은 몇 개일까요/, one((v, q) => q.pic.split({ 동: '<circle', 세: 'class="tri"', 네: '<rect' }[q.q[0]]).length - 1)],
  [/^뾰족한/, (q, a) => assert.equal(a, q.q.includes('3군데') ? '세모' : q.q.includes('4군데') ? '네모' : '동그라미')], [/모양인 물건은/, (q, a) => assert.equal(a, { 공: '축구공', 상: '주사위', 둥: '음료수 캔' }[q.q[0]])],
  [/^몇 시일까요/, (q, a) => { const [h, m] = hand(q); assert.equal(a, `${h}시${m ? ' 30분' : ''}`); assert.ok(m === 0 || m === 30); }], [/^몇 시 몇 분/, (q, a) => assert.deepEqual(N(a), hand(q))],
  [/^\d+, \d+, \d+, \d+, □/, seq], [/→ □/, seq],
  [/^1000이/, one((v) => v[0] * v[1] + v[2] * v[3] + v[4] * v[5] + v[6] * v[7])], [/자리 숫자가 나타내는/, one((v, q) => { const p = { 일: 1, 십: 10, 백: 100, 천: 1000 }[/([일십백천])의 자리/.exec(q.q)[1]]; return Math.floor(v[0] / p) % 10 * p; })],
  [/접시에는 모두|상자에는 모두/, one((v) => v[0] * v[1])], [/ m \d+ cm는/, one((v) => v[0] * 100 + v[1])], [/^\d+ cm는 몇 m/, (q, a) => { const v = N(a); eq(v[0] * 100 + v[1], N(q.q)[0]); assert.ok(v[1] < 100); }],
  [/시간 \d+분은/, one((v) => v[0] * 60 + v[1])], [/분 뒤는/, (q, a) => { const v = N(q.q), w = N(a); eq(w[0] * 60 + w[1], v[0] * 60 + v[1] + v[2]); q.o.forEach((o) => assert.ok(N(o)[1] < 60, o)); }],
  [/몫과 나머지는/, (q, a) => { const v = N(q.q); assert.deepEqual(N(a), [Math.floor(v[0] / v[1]), v[0] % v[1]]); }], [/똑같이 나누면/, one((v) => v[0] / v[1])],
  [/분수로 쓰면/, (q, a) => { const v = N(q.q); assert.deepEqual(F(a)[0], [v[1], v[0]]); }], [/^0\.1이/, one((v) => v[1] / 10)],
  [/ km \d+ m는/, one((v) => v[0] * 1000 + v[1])], [/ cm \d+ mm는/, one((v) => v[0] * 10 + v[1])], [/분 \d+초는/, one((v) => v[0] * 60 + v[1])], [/( L \d+ mL는| kg \d+ g은)/, one((v) => v[0] * 1000 + v[1])], [/마셨어요/, one((v) => v[0] * 1000 - v[1])],
  [/무게로 알맞은/, (q, a) => { const g = N(a)[0] * { g: 1, kg: 1e3, t: 1e6 }[a.split(' ')[1]], r = { 코: [2e6, 7e6], 사: [150, 500], 초: [15e3, 6e4], 연: [2, 15] }[q.q[0]]; const ok = (x) => x >= r[0] && x <= r[1]; assert.ok(ok(g)); assert.equal(q.o.filter((o) => ok(N(o)[0] * { g: 1, kg: 1e3, t: 1e6 }[o.split(' ')[1]])).length, 1); }]
];
export function grade() {
  const hit = new Set(); let n = 0;
  for (const lv of [8, 9, 10]) {
    for (const u of Object.keys(unitsOf(lv))) for (let i = 0; i < 3000; i++) {
      const [q] = math(u, [], 1, lv), m = R.findIndex((x) => x[0].test(q.q));
      try { assert.ok(m >= 0, '모르는 유형'); assert.equal(q.key, u); assert.equal(new Set(q.o).size, 4); assert.ok(q.h && !/NaN|undefined|-\d/.test(q.q + q.o + T(q.h))); R[m][1](q, q.o[q.a]); } catch (e) { console.log(u, q); throw e; }
      hit.add(m); n++;
    }
    // 한 단원만 골라도 5문제가 다 나오고, 그 학년 단원만 섞인다
    for (const u of ['mix', ...Object.keys(unitsOf(lv))]) for (let i = 0; i < 100; i++) { const l = math(u, ['fra', 'big'], 5, lv); assert.equal(l.length, 5, u); assert.ok(l.every((q) => unitsOf(lv)[q.key])); assert.equal(new Set(l.map((q) => q.q + q.pic)).size, 5, u); }
    assert.equal(test('mix', [], [], lv).length, 8);
  }
  assert.equal(hit.size, R.length, '안 나온 유형: ' + R.filter((x, i) => !hit.has(i)).map((x) => x[0])); assert.equal(Object.keys(UNITS).length, 26);
  return n;
}
