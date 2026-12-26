/* iOS 12에서 못 쓰는 문법과 기능이 아이패드 화면에 들어갔는지 본다. 부모 폰은 대상이 아니다 */
import { parse } from 'acorn';
import { readFileSync } from 'node:fs';
const bad = [];
const JS = { replaceAll: /\.replaceAll\(/, matchAll: /\.matchAll\(/, 'at()': /\.at\(/, allSettled: /allSettled/, 'Promise.any': /Promise\.any/, globalThis: /globalThis/, ResizeObserver: /ResizeObserver/, structuredClone: /structuredClone/, queueMicrotask: /queueMicrotask/, randomUUID: /randomUUID/, pointer: /pointer(down|up|move)/, wakeLock: /wakeLock/, BigInt: /BigInt/, roundRect: /roundRect/, replaceChildren: /replaceChildren/, '뒤로 보는 정규식': /\(\?<[=!]/ };
const CSS = { gap: /[;{\s](row-)?gap:/, inset: /[;{\s]inset:/, 'aspect-ratio': /aspect-ratio:/, 'clamp/min/max': /[:\s(](clamp|min|max)\(/, 'is/where/has': /:(is|where|has|focus-visible)\b/, dvh: /\d[dsl]v[hw]/, 'backdrop-filter': /[^-]backdrop-filter/, 'logical': /(padding|margin)-(inline|block)/ };
for (const f of ['pad.js']) {
  const s = readFileSync('dist/' + f, 'utf8');
  try { parse(s, { ecmaVersion: 2018 }); } catch (e) { bad.push(`${f}: 문법 ${e.message}`); }
  for (const k in JS) if (JS[k].test(s)) bad.push(`${f}: ${k}`);
}
for (const f of ['index.html']) {
  const s = readFileSync('dist/' + f, 'utf8').match(/<style>([\s\S]*?)<\/style>/)[1];
  for (const k in CSS) if (CSS[k].test(s)) bad.push(`${f}: CSS ${k}`);
}
// 이모지는 iOS 12에 있는 것(이모지 11)까지만. 새 이모지는 네모로 나온다
const NEW = /[\u{1FA70}-\u{1FAFF}\u{1F7E0}-\u{1F7F0}\u{1F90C}-\u{1F90F}\u{1F93F}\u{1F971}\u{1F972}\u{1F977}-\u{1F979}\u{1F97B}\u{1F9A3}-\u{1F9AF}\u{1F9BA}-\u{1F9BF}\u{1F9C3}-\u{1F9CF}\u{1F6D5}-\u{1F6D7}\u{1F6DC}-\u{1F6DF}\u{1F6FA}-\u{1F6FC}]/u;
for (const f of ['words.js', 'learn.js', 'puzzle.js', 'lines.js', 'write.js', 'friends.js', 'life.js', 'walk.js', 'party.js', 'talk.js', 'trivia.js', 'play.js', 'pad.js']) { const m = NEW.exec(readFileSync('src/' + f, 'utf8')); if (m) bad.push(`${f}: 새 이모지 ${m[0]}`); }
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log('iOS 12 문법 점검 통과');
