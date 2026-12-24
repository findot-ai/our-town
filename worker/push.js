/* 웹 알림. 내용은 받는 폰만 풀 수 있게 암호화하고(RFC 8291), PUSH_KEY로 서명한다(RFC 8292) */
const te = new TextEncoder(), S = crypto.subtle;
export const b64 = (u) => btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const un = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const cat = (...a) => { const r = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { r.set(x, i); i += x.length; } return r; };
const hkdf = async (salt, key, info, n) => new Uint8Array(await S.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await S.importKey('raw', key, 'HKDF', false, ['deriveBits']), n * 8));
const EC = { name: 'ECDH', namedCurve: 'P-256' };
// salt와 me는 시험에서만 정해 준다
export async function seal(text, p256dh, auth, salt = crypto.getRandomValues(new Uint8Array(16)), me) {
  const k = me || await S.generateKey(EC, true, ['deriveBits']), mine = new Uint8Array(await S.exportKey('raw', k.publicKey)), to = un(p256dh);
  const ec = new Uint8Array(await S.deriveBits({ name: 'ECDH', public: await S.importKey('raw', to, EC, false, []) }, k.privateKey, 256));
  const ikm = await hkdf(un(auth), ec, cat(te.encode('WebPush: info\0'), to, mine), 32);
  const cek = await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16), iv = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const c = new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv }, await S.importKey('raw', cek, 'AES-GCM', false, ['encrypt']), cat(te.encode(text), Uint8Array.of(2))));
  return cat(salt, Uint8Array.of(0, 0, 16, 0, mine.length), mine, c);
}
export async function sign(aud, site, pub, key, now = Date.now()) {
  const q = un(pub), k = await S.importKey('jwk', { kty: 'EC', crv: 'P-256', d: key, x: b64(q.slice(1, 33)), y: b64(q.slice(33)) }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const t = [{ typ: 'JWT', alg: 'ES256' }, { aud, exp: Math.floor(now / 1000) + 43200, sub: site }].map((x) => b64(te.encode(JSON.stringify(x)))).join('.');
  return `vapid t=${t}.${b64(await S.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, te.encode(t)))}, k=${pub}`;
}
// 받침이 있으면 '이', 없으면 '가'
const ga = (s) => { const c = s.charCodeAt(s.length - 1) - 0xAC00; return s + (c >= 0 && c < 11172 && c % 28 ? '이' : '가'); };
const FN = { am: '아침', pm: '저녁' };
export function say(kind, b, todo) {
  const who = b.who || '우리 가족', more = todo > 1 ? ` · 확인할 것 ${todo}개` : '';
  if (kind === 'wait') return [`${ga(who)} ‘${b.t}’ 했어요`, `확인하면 스티커 ${b.n}개를 받아요${more}`];
  if (kind === 'wish') return [`${who}의 새 소원`, `‘${b.t}’ · 스티커 개수를 정해 주세요`];
  if (kind === 'win') return [`${who} 소원 달성!`, `‘${b.t}’ 스티커를 다 모았어요`];
  if (kind === 'flow') return [`${ga(who)} ${FN[b.t]} 순서를 다 했어요`, b.n ? `스티커 ${b.n}개를 받았어요` : '끝까지 해냈어요'];
  if (kind === 'day') return ['오늘 하루', b.kids.map((k) => `${k.who}: ${[k.all && `할 일 ${k.did}/${k.all}`, k.learn && `배우기 ${k.learn}과목`, k.flow && `순서 ${k.flow}번`].filter(Boolean).join(', ')}`).join('\n')];
  return ['알림이 잘 와요', '이 폰으로 마을 소식을 보낼게요'];
}
const HOST = /^(web\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)$/;
async function send(s, text, w, key, soon) {
  try {
    const u = new URL(s.url); if (u.protocol !== 'https:' || !HOST.test(u.hostname)) return 410;
    const r = await fetch(s.url, { method: 'POST', redirect: 'manual', headers: { authorization: await sign(u.origin, w.site, w.pub, key), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '21600', urgency: soon ? 'high' : 'normal' }, body: await seal(text, s.p256dh, s.auth) });
    return r.status;
  } catch { return 0; }
}
// 적어 둔 것을 가져와 보낸다. 한 대라도 받으면 끝난 것으로 치고, 사라진 폰은 지운다
export async function push(c, key) {
  key = (key || '').trim();
  if (!c.url) return { err: c.why };
  if (!key) return { err: 'nokey' };
  const rpc = async (fn, a) => { const r = await fetch(`${c.url.replace(/\/$/, '')}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: c.key, 'content-type': 'application/json' }, body: JSON.stringify({ p_key: key, ...a }) }); return r.ok ? r.json() : { err: 'server' }; };
  const w = await rpc('push_take', {});
  if (w.err) return { err: w.err };
  if (!w.list.length) return { sent: 0, bad: 0 };
  const ok = [], gone = new Set(); let sent = 0, bad = 0;
  for (const n of w.list) {
    const [title, body] = say(n.kind, n.b, w.todo), text = JSON.stringify({ title, body, tag: n.kind + (n.b.who || ''), todo: w.todo });
    const st = await Promise.all(n.subs.map((s) => send(s, text, w, key, n.kind !== 'day')));
    st.forEach((x, i) => { if (x >= 200 && x < 300) sent++; else { bad++; if (x === 404 || x === 410) gone.add(n.subs[i].id); } });
    if (!st.length || st.some((x) => (x >= 200 && x < 300)) || st.every((x) => x === 404 || x === 410)) ok.push(n.id);
  }
  await rpc('push_done', { p_ok: ok, p_gone: [...gone] });
  return { sent, bad };
}
