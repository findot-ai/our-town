/* 설치를 끝까지 이어서 한다. 몇 번을 다시 실행해도 끝난 단계는 건너뛴다.
   사람이 할 것이 나오면 무엇을 할지 알려 주고 멈춘다(끝 번호 2). 하고 나서 같은 명령을 다시 실행하면 이어진다.
   node scripts/install.mjs [--org 조직] [--project 프로젝트] [--account 계정] [--name 앱이름]
   node scripts/install.mjs --update   새 코드를 받은 뒤: 새 SQL을 차례로 실행하고 다시 올린다
   비밀번호와 로그인 열쇠는 화면에도 파일에도 남기지 않는다. */
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { steps } from './sql.mjs';

const SB = 'supabase@3.8.0', FILE = '.town.json', tty = process.stdin.isTTY && process.stdout.isTTY, arg = (k) => { const i = process.argv.indexOf('--' + k); return i < 0 ? '' : process.argv[i + 1] || ''; }, update = process.argv.includes('--update');
const st = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : {}, save = (o) => writeFileSync(FILE, JSON.stringify(Object.assign(st, o), null, 1) + '\n');
const say = (t) => console.log(t), wait = (s) => new Promise((r) => setTimeout(r, s * 1000)), again = '끝나면 이 명령을 다시 실행하세요: node scripts/install.mjs';
const stop = (t, code = 2) => { say(`\n${code === 2 ? '[사람이 할 것]' : '[멈춤]'} ${t}`); process.exit(code); };
// 윈도우의 npx는 셸을 거쳐야 실행된다. 그래서 셸에서 뜻이 달라지는 글자는 막는다
const env = { ...process.env, SUPABASE_TELEMETRY_DISABLED: '1', WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true' };
function run(cmd, a, show) {
  if (a.some((x) => !/^[\w@./:=-]+$/.test(x))) stop(`쓸 수 없는 글자가 있어요: ${a.find((x) => !/^[\w@./:=-]+$/.test(x))}`, 1);
  return spawnSync(cmd, a, { env, encoding: 'utf8', shell: process.platform === 'win32', maxBuffer: 1e8, stdio: show ? 'inherit' : ['ignore', 'pipe', 'pipe'] });
}
const last = (r) => (r.stderr || r.stdout || String(r.error || '')).trim().split('\n').slice(-6).join('\n');
const pick = (t) => { const i = t.search(/[[{]/); try { return i < 0 ? null : JSON.parse(t.slice(i)); } catch { return null; } };
function sb(...a) {
  const r = run('npx', ['--yes', SB, ...a, '--output-format', 'json']), j = pick(r.stdout || '');
  return r.status === 0 && j ? j : { fail: /AccessTokenRequired|Access token not provided|Unauthorized|401/.test(r.stdout + r.stderr) ? 'login' : (j && j.error && j.error.message) || last(r) };
}
const wr = (a, show) => run('npx', ['wrangler', ...a], show);
function sql(file) { const j = sb('db', 'query', `--remote=${st.ref}`, '--file', file, '--yes'); return j.fail ? j : { rows: j.rows || [] }; }
function ask1(text) { const f = 'node_modules/.town.sql'; writeFileSync(f, text + '\n'); return sql(f); }
async function choose(what, list, key, tip) {
  if (list.length === 1 && !tip) return list[0].id;
  say(`\n${what}\n${list.map((x, i) => `  ${i + 1}. ${x.name}  (${x.id})`).join('\n')}`);
  if (!tty) stop(`${tip ? tip + ' ' : ''}고른 뒤 이렇게 실행하세요: node scripts/install.mjs --${key} <괄호 안의 값>`);
  const q = createInterface({ input: process.stdin, output: process.stdout }), n = Number(await q.question(`${tip ? tip + '\n' : ''}번호를 고르세요: `)); q.close();
  return list[n - 1] ? list[n - 1].id : stop('목록에 있는 번호를 골라 주세요', 1);
}

// 0. 준비
const [M, m] = process.versions.node.split('.').map(Number);
if (M < 22 || (M === 22 && m < 19)) stop(`Node.js 22.19 이상이 필요해요(지금 ${process.versions.node}). https://nodejs.org 에서 LTS를 설치해 주세요. ${again}`);
if (!existsSync('db/install.sql')) stop('저장소 폴더 안에서 실행해 주세요', 1);
if (!existsSync('node_modules/wrangler')) { say('필요한 파일을 받는 중이에요'); if (run('npm', ['ci', '--no-audit', '--no-fund'], true).status) stop('파일을 받지 못했어요. 인터넷 연결을 확인하고 다시 실행해 주세요', 1); }
const name = arg('name') || st.name || 'our-town';
if (!/^[a-z][a-z0-9-]{1,40}$/.test(name)) stop('앱 이름은 영어 소문자, 숫자, 줄표로 지어 주세요', 1);

// 1. Supabase
let orgs = sb('orgs', 'list');
if (orgs.fail === 'login') {
  if (!tty) stop(`Supabase에 로그인해 주세요. 계정이 없으면 먼저 https://supabase.com/dashboard/sign-up 에서 가입하세요.\n새 터미널 창에서 아래 한 줄을 실행하고, 브라우저에 나온 확인 번호를 그 창에 넣으면 돼요. 확인 번호를 대화창에 붙이지는 마세요.\n\n  npx ${SB} login\n\n${again}`);
  if (run('npx', ['--yes', SB, 'login'], true).status) stop('Supabase 로그인을 마치지 못했어요', 1);
  orgs = sb('orgs', 'list');
}
if (orgs.fail) stop('Supabase에 연결하지 못했어요.\n' + orgs.fail, 1);
say('통과: Supabase 로그인');
if (arg('project')) save({ ref: arg('project') });
if (!st.ref) {
  if (update) stop('이 폴더에서 설치한 기록이 없어요. --project 로 Supabase 프로젝트를 알려 주세요', 1);
  const all = sb('projects', 'list'); if (all.fail) stop(all.fail, 1);
  const same = all.projects.find((p) => p.name === name); if (same) stop(`이름이 ${name}인 Supabase 프로젝트가 이미 있어요. 그것을 쓰려면 --project ${same.ref}, 새로 만들려면 --name 으로 다른 이름을 주세요`);
  if (!orgs.organizations.length) stop(`https://supabase.com/dashboard/new 에서 조직(Organization)을 무료(Free)로 하나 만들어 주세요. ${again}`);
  const org = arg('org') || await choose('프로젝트를 만들 Supabase 조직', orgs.organizations, 'org', '무료(Free) 요금제인지 https://supabase.com/dashboard/organizations 에서 확인하고 고르세요. 유료 조직에 만들면 요금이 더 나올 수 있어요.');
  const p = sb('projects', 'create', name, '--org-id', org, '--region', 'ap-northeast-2', '--db-password', randomBytes(24).toString('hex'), '--yes');
  if (p.fail) stop(`프로젝트를 만들지 못했어요. 무료 요금제는 켜진 프로젝트가 두 개까지예요. 안 쓰는 것을 멈추거나 docs/help.md를 보세요.\n${p.fail}`);
  save({ ref: p.ref, name }); say('통과: 서울에 새 프로젝트를 만들었어요');
}
let ready = false;
for (let i = 0; i < 9 && !ready; i++) { const l = sb('projects', 'list'), p = l.projects && l.projects.find((x) => x.ref === st.ref); if (l.projects && !p) stop('이 계정에서 설치한 프로젝트를 찾지 못했어요. 로그인한 계정을 확인해 주세요. 처음부터 하려면 .town.json 파일을 지우세요', 1); ready = !!p && p.status === 'ACTIVE_HEALTHY'; if (!ready) { say('데이터베이스가 켜지기를 기다리는 중이에요'); await wait(8); } }
if (!ready) stop('데이터베이스가 아직 켜지지 않았어요. 1분쯤 뒤에 다시 실행해 주세요: node scripts/install.mjs');
const look = () => ask1("select to_regnamespace('town') is not null as town, to_regprocedure('public.phone_state(text)') is not null as phone;");
let db = look(); for (let i = 0; i < 3 && db.fail; i++) { await wait(6); db = look(); }
if (db.fail) stop('데이터베이스에 물어보지 못했어요. 조금 뒤 다시 실행해 주세요.\n' + db.fail, 1);
const top = steps[steps.length - 1];
if (!db.rows[0].town) {
  const r = sql('db/install.sql'); if (r.fail) stop('데이터베이스 준비가 실패했어요. 중간에 멈추면 전부 취소되니 다시 실행해도 돼요.\n' + r.fail, 1);
  save({ db: top }); say('통과: 데이터베이스 준비');
} else if (update) {
  if (!st.db || !steps.includes(st.db)) stop('마지막으로 실행한 SQL을 알 수 없어요. docs/extend.md를 보고 새 SQL을 직접 실행해 주세요', 1);
  for (const f of steps.slice(steps.indexOf(st.db) + 1)) { const r = sql('db/' + f); if (r.fail) stop(`${f}이 실패했어요. 이 파일은 취소됐고 앞의 것은 그대로예요.\n${r.fail}`, 1); save({ db: f }); say('통과: ' + f); }
} else if (!db.rows[0].phone) stop('예전에 설치한 데이터베이스예요. node scripts/install.mjs --update 로 새 SQL을 실행해 주세요', 1);
else say('통과: 데이터베이스는 이미 준비돼 있어요');
const keys = sb('projects', 'api-keys', `--remote=${st.ref}`); if (keys.fail) stop(keys.fail, 1);
// 공개용 키만 고른다. 비밀 키는 앱에 넣지 않는다
const key = (keys.keys.find((k) => k.type === 'publishable') || {}).api_key || '';
if (!key.startsWith('sb_publishable_')) stop(`Supabase의 Project Settings → API Keys에서 Publishable key를 하나 만들어 주세요. ${again}`);
const url = `https://${st.ref}.supabase.co`;

// 2. Cloudflare
const me = () => { const j = pick(wr(['whoami', '--json']).stdout || ''); return j && j.loggedIn ? j : null; };
let who = me();
if (!who) {
  say('\nCloudflare 로그인 창을 열어요. 계정이 없으면 그 화면에서 가입하고, 허용(Allow)을 누르면 이어져요.');
  wr(['login'], true); who = me();
  if (!who) stop(`Cloudflare 로그인을 마치지 못했어요. 새 터미널 창에서 이 줄을 실행해 주세요: npx wrangler login\n${again}`);
}
say('통과: Cloudflare 로그인');
const acc = arg('account') || st.account || await choose('앱을 올릴 Cloudflare 계정', who.accounts || [], 'account'); env.CLOUDFLARE_ACCOUNT_ID = acc;
const tk = pick(wr(['auth', 'token', '--json']).stdout || ''), base = process.env.CLOUDFLARE_API_BASE_URL || 'https://api.cloudflare.com/client/v4';
if (!tk || !tk.token) stop('Cloudflare 로그인을 다시 해 주세요: npx wrangler login', 1);
const cf = (p, o = {}) => fetch(`${base}/accounts/${acc}/workers/${p}`, { ...o, headers: { authorization: 'Bearer ' + tk.token, 'content-type': 'application/json' } }).then((r) => r.json()).catch((e) => ({ success: false, errors: [{ message: String(e.message) }] }));
const why = (r) => (r.errors || []).map((e) => e.message).join(', ');
if (st.app !== name) {
  const l = await cf('scripts'); if (!l.success) stop('Cloudflare에 연결하지 못했어요. ' + why(l), 1);
  if (l.result.some((x) => x.id === name)) stop(`Cloudflare에 ${name} 앱이 이미 있어요. 덮어쓰지 않으려고 멈췄어요. --name 으로 다른 이름을 주세요`);
}
let sub = await cf('subdomain');
if (!sub.success && (sub.errors || []).some((e) => e.code === 10007)) sub = await cf('subdomain', { method: 'PUT', body: JSON.stringify({ subdomain: 'town-' + randomBytes(4).toString('hex') }) });
if (!sub.success) stop(`앱 주소를 준비하지 못했어요(${why(sub)}). https://dash.cloudflare.com 의 Workers & Pages를 한 번 열어 주소를 정하고, 가입 메일의 확인도 마쳐 주세요. ${again}`);
say('앱을 올리는 중이에요');
const up = wr(['deploy', '--name', name, '--var', 'SUPABASE_URL:' + url, '--var', 'SUPABASE_KEY:' + key]);
if (up.status) stop('앱을 올리지 못했어요.\n' + last(up), 1);
const app = `https://${name}.${sub.result.subdomain}.workers.dev`; save({ app: name, name, account: acc, url: app }); say('통과: 앱을 올렸어요');

// 3. 이어졌는지 확인
let ok = false;
for (let i = 0; i < 10 && !ok; i++) { ok = await fetch(app + '/config.json').then((r) => r.json()).then((c) => c.url === url && c.key === key, () => false); if (!ok) await wait(5); }
const rpc = await fetch(url + '/rest/v1/rpc/phone_state', { method: 'POST', headers: { apikey: key, 'content-type': 'application/json' }, body: '{"p_token":""}' }).then((r) => r.json()).catch(() => ({}));
say(ok ? '통과: 앱 주소가 열려요' : '확인 못 함: 새 주소는 열리기까지 몇 분 걸릴 수 있어요');
say(rpc.err === 'start' || rpc.err === 'phone' ? '통과: 앱과 데이터베이스가 이어졌어요' : '확인 못 함: 데이터베이스가 아직 답하지 않아요. 몇 분 뒤 이 명령을 다시 실행해 보세요');
const fam = ask1('select exists (select 1 from town.family) as yes;');
if (fam.fail || fam.rows[0].yes) say(`\n${update ? '업데이트' : '설치'}가 끝났어요.\n부모 폰: ${app}/phone\n아이패드: ${app}`);
else { const c = ask1('select town.start_code() as r;'), n = /(\d{4} \d{4})/.exec((c.rows && c.rows[0].r) || ''); say(`\n설치가 끝났어요. 이제 폰에서 이어 가세요.\n\n  1. 폰에서 열 주소: ${app}/phone\n     아이폰은 사파리에서 열어 홈 화면에 추가하고, 생긴 아이콘으로 여세요.\n  2. 설치 번호: ${n ? n[1] : '(Supabase SQL Editor에서 select town.start_code(); 를 실행하세요)'}  (7일 동안 한 번만)\n  3. 아이 이름과 나이를 넣으면 아이패드를 이을 번호가 나와요.\n     아이패드에서 열 주소: ${app}`); }
