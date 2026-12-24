import { checkLessons } from './lessons.mjs';
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
mkdirSync('dist', { recursive: true });
await build({ entryPoints: ['src/pad.js', 'src/phone.js'], bundle: true, minify: true, charset: 'utf8', target: ['es2018'], format: 'iife', outdir: 'dist' });
checkLessons();
// 글 묶음을 한 파일로 싣는다. 부모 폰이 처음 보는 묶음이면 DB에 넣고 승인을 기다린다
const les = JSON.stringify(readdirSync('lessons').filter((f) => f.endsWith('.json')).sort().reduce((a, f) => a.concat(JSON.parse(readFileSync('lessons/' + f, 'utf8'))), []));
writeFileSync('dist/lessons.json', les); writeFileSync('dist/phone.js', readFileSync('dist/phone.js', 'utf8').split('LESSON_ID').join(createHash('sha256').update(les).digest('hex').slice(0, 12)));
for (const [html, js] of [['index', 'pad'], ['phone', 'phone']]) {
  const v = createHash('sha256').update(readFileSync(`dist/${js}.js`)).digest('hex').slice(0, 8);
  writeFileSync(`dist/${html}.html`, readFileSync(`src/${html}.html`, 'utf8').replace(`/${js}.js`, `/${js}.js?v=${v}`));
}
for (const f of ['icon.png', 'sw.js', 'phone.webmanifest']) cpSync('src/' + f, 'dist/' + f);
cpSync('src/phonics', 'dist/phonics', { recursive: true, filter: (x) => !x.endsWith('.md') });
writeFileSync('dist/_headers', '/*\n  X-Robots-Tag: noindex\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n');
// 도-미-솔 효과음
const R = 22050, N = R * .9 | 0, b = Buffer.alloc(44 + N * 2);
b.write('RIFF', 0); b.writeUInt32LE(36 + N * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
b.writeUInt32LE(R, 24); b.writeUInt32LE(R * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(N * 2, 40);
for (let i = 0; i < N; i++) {
  let s = 0;
  [523.25, 659.25, 783.99].forEach((f, k) => { const t = i / R - k * .12; if (t > 0) s += Math.sin(2 * Math.PI * f * t) * Math.min(1, t * 200) * Math.exp(-t * 6); });
  b.writeInt16LE(s * 9000 | 0, 44 + i * 2);
}
writeFileSync('dist/chime.wav', b);
