/* 화면 파일은 Cloudflare가 바로 내보내고, 여기서는 설정을 알려 주고 가족 캘린더를 대신 읽고 부모 폰에 알림을 보낸다.
   SUPABASE_URL, SUPABASE_KEY(공개용)는 Cloudflare 설정에 넣는다. 저장소에 적지 않는다.
   PUSH_KEY(알림 열쇠)는 부모 폰 설정에서 만들어 Secret으로 넣는다. */
import { read } from './calendar.js';
import { push } from './push.js';
const isSecret = (k) => {
  if (k.startsWith('sb_secret_')) return true;
  try { return JSON.parse(atob(k.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role === 'service_role'; } catch { return false; }
};
const js = (v) => Response.json(v, { headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
const conf = (env) => {
  const url = (env.SUPABASE_URL || '').trim(), key = (env.SUPABASE_KEY || '').trim();
  return !url || !key ? { why: 'off' } : isSecret(key) ? { why: 'secret' } : { url, key };
};
const OK = /^https:\/\/calendar\.google\.com\/calendar\/ical\/[^/?#\s]+\/(public|private-[0-9a-zA-Z]+)\/basic\.ics$/;
// 등록된 아이패드(번호)나 로그인한 부모인지 DB에 물은 뒤에만 읽는다
async function cal(req, c) {
  if (!c.url) return { err: c.why };
  const auth = req.headers.get('authorization'), { token } = await req.json().catch(() => ({}));
  const r = await fetch(c.url.replace(/\/$/, '') + '/rest/v1/rpc/pad_cal', { method: 'POST', headers: { apikey: c.key, 'content-type': 'application/json', ...(auth ? { authorization: auth } : {}) }, body: JSON.stringify({ p_token: String(token || '') }) });
  const w = await r.json();
  if (!r.ok) return { err: 'server' };
  if (w.err) return { err: w.err };
  if (!w.url) return { err: 'none' };
  if (!OK.test(w.url)) return { err: 'cal' };
  const g = await fetch(w.url, { redirect: 'manual' });
  if (g.status !== 200) return { err: 'cal' };
  const t = await g.text();
  if (t.length > 3e6 || !t.startsWith('BEGIN:VCALENDAR')) return { err: 'cal' };
  return read(t, w.day);
}
export default {
  async fetch(req, env) {
    const p = new URL(req.url).pathname;
    if (p === '/config.json') return js(conf(env));
    if (p === '/cal' && req.method === 'POST') return js(await cal(req, conf(env)).catch(() => ({ err: 'server' })));
    // 누가 불러도 적어 둔 것을 정해진 폰에 보낼 뿐이고, 내용은 돌려주지 않는다
    if (p === '/push' && req.method === 'POST') return js(await push(conf(env), env.PUSH_KEY).catch(() => ({ err: 'server' })));
    return new Response('없는 주소입니다', { status: 404 });
  },
  // 5분마다: 못 보낸 것과 하루 요약
  async scheduled(ev, env) { await push(conf(env), env.PUSH_KEY); }
};
