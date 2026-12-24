/* Supabase 함수 부르기. key는 공개용이고, 권한은 DB 함수가 따로 확인한다 */
export const config = () => fetch('/config.json', { cache: 'no-store' }).then((r) => r.json()).catch(() => ({ why: 'net' }));
export const rpc = (cfg, fn, args, jwt) => {
  const h = { apikey: cfg.key, 'content-type': 'application/json' };
  if (jwt) h.authorization = 'Bearer ' + jwt;
  return fetch(cfg.url.replace(/\/$/, '') + '/rest/v1/rpc/' + fn, { method: 'POST', headers: h, body: JSON.stringify(args || {}) })
    .then((r) => r.json().then((j) => {
      if (r.ok) return j;
      // 함수를 못 찾으면 DB 준비가 안 된 것
      return { err: j.code === 'PGRST202' ? 'sql' : 'server', status: r.status };
    }), () => ({ err: 'net' })).catch(() => ({ err: 'net' }));
};
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
export const level = (k) => {
  const a = k.steps, n = a.filter((x) => k.total >= x).length;
  return { n, from: n ? a[n - 1] : 0, to: a[n] || null };
};
// 끈 기능은 상태에서 비운다. 그러면 화면과 알림이 함께 사라지고, 다시 켜면 그대로 돌아온다
export const has = (S, f) => !S.off || S.off.indexOf(f) < 0;
export function trim(S) {
  if (!has(S, 'flow')) S.flow = {};
  if (!has(S, 'meet')) { S.meets = []; S.run = null; }
  if (!has(S, 'cal')) S.out = { cal: null, at: null, alarm: null, all: false };
  if (!has(S, 'learn') && S.drafts) { S.drafts = []; S.stock = 1; }
  return S;
}
