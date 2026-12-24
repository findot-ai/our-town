/* 문제 만들기에 함께 쓰는 도우미 */
export const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const mix = (l) => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(0, i), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
export const some = (l) => l[rnd(0, l.length - 1)];
export const won = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
export const frac = (n, d, w) => `<span class="fc">${w ? `<i>${w}</i>` : ''}<span><u>${n}</u><u>${d}</u></span></span>`;
export const dec = (h) => (h / 100).toFixed(2).replace(/0$/, '').replace(/\.0$/, '');
// 보기 4개: 답과 겹치지 않는 오답 3개를 섞는다
export function pack(u, q, a, wrong, h, pic) {
  const o = [];
  wrong.forEach((x) => { if (x !== a && o.indexOf(x) < 0 && o.length < 3) o.push(x); });
  const l = mix(o.concat(a));
  return { key: u, q, o: l, a: l.indexOf(a), h, pic };
}
// 받침이 있으면 '이'를 붙여 부른다: 민준이, 지호
export const who = () => { const n = some(['민준', '서윤', '도윤', '하은', '지호', '수아']); return (n.charCodeAt(n.length - 1) - 0xAC00) % 28 ? n + '이' : n; };
