/* 앱 화면이 서버 대신 체험판 안의 DB와 이야기하게 한다. 앱 코드보다 먼저 실행된다. 밖으로 나가는 요청은 없다 */
(() => {
  const T = parent.town, URL0 = 'https://demo.invalid', real = window.fetch.bind(window), box = new Map(), b64 = (o) => btoa(JSON.stringify(o)).replace(/=+$/, '');
  const js = (v, s) => Promise.resolve(new Response(JSON.stringify(v), { status: s || 200, headers: { 'content-type': 'application/json' } }));
  // 이 화면에만 남는 저장소. 새로 고치면 처음으로 돌아간다
  const store = { getItem: (k) => (box.has(k) ? box.get(k) : null), setItem: (k, v) => { box.set(k, String(v)); }, removeItem: (k) => { box.delete(k); }, clear: () => box.clear(), key: (i) => [...box.keys()][i] || null, get length() { return box.size; } };
  Object.defineProperty(window, 'localStorage', { configurable: true, value: store });
  store.setItem('town.token', T.token);
  const exp = 4102444800, user = { id: T.uid, aud: 'authenticated', email: 'mom@example.com' };
  store.setItem('sb-demo-auth-token', JSON.stringify({ access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: T.uid, exp, role: 'authenticated' })}.x`, token_type: 'bearer', expires_in: 1e9, expires_at: exp, refresh_token: 'demo', user }));
  window.fetch = (u, o) => {
    const s = String(u && u.url || u), rpc = s.split('/rest/v1/rpc/')[1];
    if (rpc) return T.rpc(rpc, JSON.parse(o.body)).then((r) => js(r), () => js({ code: 'X' }, 400));
    if (s === '/config.json') return js({ url: URL0, key: 'demo' });
    if (s === '/cal') return js(T.cal());
    if (s === '/push') return js({ sent: 0 });
    if (s.startsWith('https://api.open-meteo.com/')) return js(T.sky());
    if (s.startsWith(URL0 + '/auth/v1/logout')) { setTimeout(() => location.reload(), 300); return Promise.resolve(new Response(null, { status: 204 })); }
    if (s.startsWith(URL0)) return js(s.endsWith('/settings') ? { external: { google: true } } : user);
    return s[0] === '/' ? real('.' + s, o) : Promise.reject(new Error('체험판은 밖으로 나가지 않아요'));
  };
  // 두 화면을 잇는 실시간 연결
  window.WebSocket = class {
    constructor() { this.off = T.join((topic, m) => { if (topic === this.topic && this.onmessage) this.onmessage({ data: JSON.stringify(m) }); }, this); setTimeout(() => this.onopen && this.onopen(), 0); }
    send(d) { const m = JSON.parse(d); if (m.event === 'phx_join') this.topic = m.topic; if (m.event === 'broadcast') T.cast(this, m); else setTimeout(() => this.onmessage && this.onmessage({ data: JSON.stringify({ topic: m.topic, event: 'phx_reply', ref: m.ref, payload: { status: 'ok' } }) }), 0); }
    close() { this.off(); }
  };
  try { Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { getCurrentPosition: (ok) => ok({ coords: { latitude: 37.57, longitude: 126.98 } }) } }); } catch { /* 그대로 둔다 */ }
  // 옆 화면을 보는 동안 아이패드가 잠들지 않게
  if (T.pad(window)) setInterval(() => document.dispatchEvent(new Event('mousedown')), 60000);
})();
