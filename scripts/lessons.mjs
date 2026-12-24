/* 글 묶음 점검: 형식, 길이, 겹치는 제목, 보기, 낱말이 본문에 있는지. 하나라도 어긋나면 빌드를 멈춘다 */
import { readdirSync, readFileSync } from 'node:fs';
export function checkLessons() {
  const bad = [], seen = new Set();
  for (const f of readdirSync('lessons').filter((x) => x.endsWith('.json')).sort()) JSON.parse(readFileSync('lessons/' + f, 'utf8')).forEach((x, i) => {
    const no = (t) => bad.push(`${f} ${i + 1}번째 "${x.title}": ${t}`), key = x.kind + x.title, body = String(x.text).toLowerCase();
    if (!['news', 'read'].includes(x.kind)) no('kind');
    if (seen.has(key)) no('제목이 겹침'); seen.add(key);
    if (!x.title || x.title.length > 80) no('제목 길이');
    // lv 1은 초등 1~2학년 글. 없으면 3~4학년 글
    if (x.lv !== undefined && (x.lv !== 1 || x.kind !== 'read')) no('lv');
    if (!(body.length >= (x.lv ? 60 : 80) && body.length <= (x.lv ? 160 : 420))) no(`본문 길이 ${body.length}`);
    if (JSON.stringify(x).length > 6000) no('너무 큼');
    if (!Array.isArray(x.src) || x.src.some((u) => !/^(https:\/\/|직접 쓴 글)/.test(u)) || (x.kind === 'news' && !x.src.length)) no('출처');
    if (!Array.isArray(x.qs) || x.qs.length !== 3) no('문제는 3개');
    else x.qs.forEach((q) => { if (!q.q || !q.h || !Array.isArray(q.o) || q.o.length !== 4 || new Set(q.o).size !== 4 || q.o.some((o) => !o)) no('보기 4개와 힌트: ' + q.q); });
    const w = x.words ? Object.keys(x.words) : [];
    if (x.kind === 'news' && (w.length < 6 || new Set(Object.values(x.words)).size < 4)) no('낱말 뜻 6개 이상');
    for (const y of w) if (y !== y.toLowerCase() || !(body.match(/[a-z']+/g) || []).includes(y)) no(`본문에 없는 낱말 ${y}`);
  });
  if (bad.length) throw new Error('글 점검에서 걸림\n' + bad.join('\n'));
}
