/* 체험판 만들기: dist-demo. 앱을 먼저 빌드한 뒤 돌린다. 우리 집 배포(dist)에는 들어가지 않는다 */
import { build } from 'esbuild';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { install } from './sql.mjs';
const O = 'dist-demo', L = 'node_modules/@electric-sql/pglite/';
// 브라우저에서는 안 쓰는 Node 전용 부분을 빈 모듈로 바꾼다
const none = { name: 'none', setup(b) { b.onResolve({ filter: /^(node:.*|fs|fs\/promises|path|url|crypto|module|util|ws|worker_threads)$/ }, (a) => ({ path: a.path, namespace: 'none' })); b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'module.exports = {}', loader: 'js' })); } };
rmSync(O, { recursive: true, force: true }); mkdirSync(O);
await build({ entryPoints: ['demo/demo.js'], bundle: true, minify: true, charset: 'utf8', format: 'esm', platform: 'browser', target: ['es2022'], plugins: [none], outdir: O });
await build({ entryPoints: ['demo/shim.js'], minify: true, charset: 'utf8', outdir: O });
for (const f of ['pglite.wasm', 'initdb.wasm', 'pglite.data']) cpSync(L + 'dist/' + f, `${O}/${f}`);
cpSync(L + 'LICENSE', O + '/PGLITE-LICENSE.txt');
for (const f of ['pad.js', 'phone.js', 'lessons.json', 'chime.wav', 'icon.png', 'phonics']) cpSync('dist/' + f, `${O}/${f}`, { recursive: true });
for (const [a, b] of [['index', 'pad'], ['phone', 'phone']]) writeFileSync(`${O}/${b}.html`, readFileSync(`dist/${a}.html`, 'utf8').replace(/<link rel="manifest"[^>]*>/, '').replace('href="/icon.png"', 'href="icon.png"').replace(`<script src="/${b}.js`, `<script src="shim.js"></script><script src="${b}.js`));
cpSync('demo/index.html', O + '/index.html'); writeFileSync(O + '/install.sql', install()); writeFileSync(O + '/.nojekyll', '');
console.log('체험판을 dist-demo에 만들었어요');
