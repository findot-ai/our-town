/* Supabase Realtime broadcast 최소 클라이언트.
   공식 라이브러리는 오래된 아이패드에 무거워서 필요한 부분만 쓴다. */
export function connect(cfg, room, on) {
  let ws = null, ref = 0, beat = 0, wait = 1000, joinRef = '', alive = true, joined = false, timer = 0, stop = false;
  const topic = 'realtime:town-' + room;
  const raw = (t, event, payload) => {
    const r = String(++ref);
    ws.send(JSON.stringify({ topic: t, event, payload, ref: r, join_ref: joinRef || r }));
    return r;
  };
  const state = (s) => on.state && on.state(s);
  function drop() {
    if (!ws) return;
    const old = ws;
    ws = null;
    clearInterval(beat);
    old.onopen = old.onmessage = old.onclose = old.onerror = null;
    try { old.close(); } catch (e) { /* 이미 닫힘 */ }
    if (joined && on.lost) on.lost();
    joined = false;
    joinRef = '';
    if (stop) return;
    state('retry');
    clearTimeout(timer);
    timer = setTimeout(open, wait);
    wait = Math.min(wait * 2, 30000);
  }
  function open() {
    if (stop || ws) return;
    try {
      ws = new WebSocket(cfg.url.replace(/^http/, 'ws').replace(/\/$/, '') + '/realtime/v1/websocket?apikey=' + encodeURIComponent(cfg.key) + '&vsn=1.0.0');
    } catch (e) { state('error'); return; }
    alive = true;
    ws.onopen = () => {
      joinRef = raw(topic, 'phx_join', { config: { broadcast: { ack: false, self: false }, presence: { key: '' }, postgres_changes: [], private: false } });
      beat = setInterval(() => {
        // 지난 신호에 답이 없으면 끊긴 것으로 보고 다시 잇는다
        if (!alive || !joined) return drop();
        alive = false;
        raw('phoenix', 'heartbeat', {});
      }, cfg.beat || 25000);
    };
    ws.onmessage = (e) => {
      let m;
      try { m = JSON.parse(e.data); } catch (x) { return; }
      if (m.topic === 'phoenix') { alive = true; return; }
      if (m.topic !== topic) return;
      if (m.event === 'phx_reply' && m.ref === joinRef) {
        if (m.payload.status !== 'ok') return drop();
        joined = true;
        wait = 1000;
        state('on');
      } else if (m.event === 'phx_close' || m.event === 'phx_error') drop();
      else if (m.event === 'broadcast') on.msg(m.payload.event, m.payload.payload || {});
    };
    ws.onclose = ws.onerror = drop;
  }
  open();
  return {
    send(event, payload) {
      if (!joined) return false;
      raw(topic, 'broadcast', { type: 'broadcast', event, payload: payload || {} });
      return true;
    },
    close() { stop = true; clearTimeout(timer); drop(); }
  };
}
