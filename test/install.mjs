/* 설치 프로그램: 진짜 Supabase·Cloudflare 명령줄 도구를 가짜 서버에 이어 처음부터 끝까지 돌린다. DB는 진짜 Postgres다.
   명령줄 도구를 받아야 해서 인터넷이 필요하다 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { base, calls } from '../demo/db.js';
let n = 0; const ok = (t) => { n++; console.log('통과:', t); };
const P = 4495, REF = 'abcdefghijklmnopqrst', KEY = 'sb_publishable_test', db = new PGlite(); await db.exec(base([['00000000-0000-4000-8000-000000000002', 'google', 'mom@example.com', true]])); const { rpc } = calls(db);
const o = { projects: [], limit: true, status: 'COMING_UP', scripts: [], sub: null, form: '', log: [], fail: '' };
const srv = createServer(async (q, r) => {
  const bs = []; for await (const c of q) bs.push(c); const body = Buffer.concat(bs).toString(), p = q.url.split('?')[0], js = (v, s = 200) => { r.statusCode = s; r.setHeader('content-type', 'application/json'); r.end(JSON.stringify(v)); }, cf = (v) => js({ success: true, errors: [], messages: [], result: v }), no = (code, message, s = 404) => js({ success: false, errors: [{ code, message }], messages: [], result: null }, s);
  o.log.push(q.method + ' ' + p);
  if (p === '/v1/organizations') return js([{ id: 'org1', slug: 'org1', name: '우리집' }]);
  if (p === '/v1/projects' && q.method === 'POST') { if (o.limit) return js({ message: 'maximum limits for the number of active free projects' }, 400); const b = JSON.parse(body); assert.equal(b.region, 'ap-northeast-2'); assert.ok(b.db_pass.length > 30); o.pass = b.db_pass; o.projects.push({ id: REF, ref: REF, organization_id: 'org1', organization_slug: 'org1', name: b.name, region: b.region, created_at: '2026-01-01T00:00:00Z', status: o.status, database: { host: 'x', version: '17', postgres_engine: '17', release_channel: 'ga' } }); return js(o.projects[0], 201); }
  if (p === '/v1/projects') { const l = o.projects; if (l[0] && ++o.polls > 1) l[0].status = 'ACTIVE_HEALTHY'; return js(l); }
  if (p.endsWith('/api-keys')) return js([{ name: 'default', api_key: 'sb_secret_x', type: 'secret', id: '2' }, { name: 'anon', api_key: 'eyJx', type: 'legacy', id: 'anon' }, { name: 'default', api_key: KEY, type: 'publishable', id: '1' }]);
  if (p.endsWith('/database/query')) { const { query } = JSON.parse(body); if (o.fail && query.includes(o.fail)) return js({ message: 'boom' }, 400); try { return js((await db.exec(query)).at(-1).rows, 201); } catch (e) { await db.exec('rollback'); return js({ message: e.message }, 400); } }
  if (p === '/v1/projects/' + REF) return js(o.projects[0]);
  if (p === `/rest/v1/rpc/phone_state`) return js(await rpc(null, 'phone_state', JSON.parse(body)));
  if (p === '/config.json') return js(o.vars || {});
  const w = '/accounts/acc1/workers';
  if (p === '/user/tokens/verify') return cf({ id: 't', status: 'active' });
  if (p === '/user') return cf({ id: 'u', email: 'a@example.com' }); if (p === '/accounts') return cf([{ id: 'acc1', name: '우리집' }]); if (p === '/memberships') return cf([{ id: 'm', account: { id: 'acc1', name: '우리집' }, roles: [] }]);
  if (p === w + '/scripts') return cf(o.scripts.map((id) => ({ id })));
  if (p === w + '/subdomain') { if (q.method === 'PUT') o.sub = JSON.parse(body).subdomain; return o.sub ? cf({ subdomain: o.sub }) : no(10007, 'no subdomain'); }
  if (p.endsWith('/assets-upload-session')) return cf({ jwt: 'done', buckets: [] });
  if (q.method === 'PUT' && p === w + '/scripts/our-town' || q.method === 'POST' && p.endsWith('/versions')) { const meta = JSON.parse(/name="metadata"\r\n(?:.*\r\n)?\r\n(.*)\r\n/.exec(body)[1]); o.vars = Object.fromEntries(meta.bindings.filter((b) => b.type === 'plain_text').map((b) => [b.name, b.text])); o.vars = { url: o.vars.SUPABASE_URL, key: o.vars.SUPABASE_KEY }; o.scripts = ['our-town']; return cf({ id: 'our-town', etag: 'e', pipeline_hash: 'x', tag: 't', startup_time_ms: 1, mutable_pipeline_id: 'm', deployment_id: 'd' }); }
  if (p.endsWith('/schedules')) { o.cron = JSON.parse(body); return cf({ schedules: [] }); }
  if (p.endsWith('/subdomain')) return cf({ enabled: true, previews_enabled: true });
  if (p.startsWith(w + '/workers/')) return cf({ id: 'our-town', name: 'our-town', subdomain: { enabled: true, previews_enabled: true } });
  if (p.startsWith(w)) return o.scripts.length && !p.includes('/services/') ? cf(p.endsWith('/deployments') ? { deployments: [] } : {}) : no(10007, 'not found');
  no(7003, 'no route');
});
srv.listen(P);
const box = mkdtempSync(join(tmpdir(), 'town-')); let code = 1;
try {
  for (const f of ['db', 'lessons', 'scripts', 'src', 'worker', 'package.json', 'wrangler.jsonc']) cpSync(f, join(box, f), { recursive: true });
  symlinkSync(resolve('node_modules'), join(box, 'node_modules'));
  // 설치 프로그램이 확인하는 두 주소만 가짜 서버로 돌린다
  writeFileSync(join(box, 'shim.mjs'), `const f = globalThis.fetch; globalThis.fetch = (u, x) => f(String(u).replace(/^https:\\/\\/[\\w-]+\\.supabase\\.co|^https:\\/\\/our-town\\.[\\w-]+\\.workers\\.dev/, 'http://localhost:${P}'), x);`);
  writeFileSync(join(box, 'p.yaml'), `name: mock\napi_url: http://localhost:${P}\ndashboard_url: http://localhost:${P}\nproject_host: localhost\n`);
  const env = { ...process.env, SUPABASE_PROFILE: join(box, 'p.yaml'), CLOUDFLARE_API_BASE_URL: `http://localhost:${P}`, NO_PROXY: 'localhost', HOME: join(box, 'home'), npm_config_cache: process.env.npm_config_cache || join(process.env.HOME, '.npm') };
  const go = (a = [], more = { SUPABASE_ACCESS_TOKEN: 'sbp_' + '0'.repeat(40), CLOUDFLARE_API_TOKEN: 'cftoken' }) => new Promise((done) => { let t = ''; const c = spawn('node', ['--import', './shim.mjs', 'scripts/install.mjs', ...a], { cwd: box, env: { ...env, ...more } }); c.stdout.on('data', (d) => { t += d; }); c.stderr.on('data', (d) => { t += d; }); c.on('close', (s) => { if (process.env.LOG) console.log(a, s, t); done({ s, t }); }); });
  o.polls = 0; let r;
  r = await go([], {}); assert.equal(r.s, 2); assert.match(r.t, /supabase@\S+ login/); ok('로그인 전에는 할 일을 알려 주고 멈춤');
  r = await go(); assert.equal(r.s, 2); assert.match(r.t, /우리집 {2}\(org1\)[\s\S]*Free[\s\S]*--org/); assert.ok(!o.log.includes('POST /v1/projects')); ok('조직이 하나여도 묻지 않고 만들지 않음');
  r = await go(['--org', 'org1']); assert.equal(r.s, 2); assert.match(r.t, /두 개까지/); assert.ok(!existsSync(join(box, '.town.json'))); ok('무료 프로젝트가 가득 차면 알려 줌');
  o.limit = false; o.fail = 'create table town.phone '; r = await go(['--org', 'org1']); assert.equal(r.s, 1, r.t); assert.match(r.t, /준비가 실패/); assert.equal((await db.query("select to_regnamespace('town') as t")).rows[0].t, null); assert.equal(JSON.parse(readFileSync(join(box, '.town.json'))).ref, REF);
  o.fail = ''; o.scripts = ['our-town']; r = await go(); assert.equal(r.s, 2, r.t); assert.match(r.t, /데이터베이스 준비[\s\S]*덮어쓰지 않으려고/); assert.equal(o.projects.length, 1); ok('실패한 자리에서 이어지고, 같은 이름의 앱은 덮어쓰지 않음');
  o.scripts = []; r = await go(); assert.equal(r.s, 0, r.t); assert.match(r.t, /이미 준비돼[\s\S]*앱 주소가 열려요[\s\S]*이어졌어요/); assert.match(o.sub, /^town-/); assert.deepEqual(o.vars, { url: `https://${REF}.supabase.co`, key: KEY }); assert.equal(o.cron[0].cron, '*/5 * * * *'); const c = /설치 번호: (\d{4}) (\d{4})/.exec(r.t); assert.ok(c, r.t); assert.ok(r.t.includes(`https://our-town.${o.sub}.workers.dev/phone`));
  const all = r.t + readFileSync(join(box, '.town.json')); assert.ok(!all.includes(o.pass) && !all.includes('cftoken') && !all.includes('sbp_') && !all.includes('sb_secret')); ok('끝까지 설치하고 주소와 설치 번호를 알려 줌. 비밀 값은 안 남음');
  const s = await rpc(null, 'phone_act', { p_token: '', p_do: 'start', p: { code: c[1] + c[2], name: '엄마', off: [], adult: {}, kids: [{ name: '하나', lv: 5, tasks: [] }] } }); assert.match(s.token, /^[0-9a-f]{64}$/); ok('그 번호로 폰에서 마을이 열림');
  r = await go(); assert.equal(r.s, 0, r.t); assert.ok(!r.t.includes('설치 번호')); assert.ok((await rpc(null, 'phone_state', { p_token: s.token })).kids); ok('다시 실행해도 기록이 그대로');
  writeFileSync(join(box, 'db/900-next.sql'), 'begin;\ncreate table town.zz (i int);\ncommit;\n'); writeFileSync(join(box, 'db/901-bad.sql'), 'begin;\ncreate table town.yy (i int);\nselect nope;\ncommit;\n');
  r = await go(['--update']); assert.equal(r.s, 1); assert.match(r.t, /통과: 900-next\.sql[\s\S]*901-bad\.sql이 실패[\s\S]*nope/); assert.equal((await db.query("select to_regclass('town.yy') as t")).rows[0].t, null); writeFileSync(join(box, 'db/901-bad.sql'), 'begin;\ncreate table town.yy (i int);\ncommit;\n'); r = await go(['--update']); assert.equal(r.s, 0, r.t); assert.ok(!r.t.includes('900-next')); ok('업데이트는 새 SQL만 한 번씩 실행함');
  console.log(`설치 프로그램 ${n}개 모두 통과`); code = 0;
} catch (e) { console.log('멈춤:', e, o.log.slice(-25)); }
srv.close(); rmSync(box, { recursive: true, force: true }); process.exit(code);
