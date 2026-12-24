/* 시험용 Realtime 서버: 규격 1.0.0으로 받아 같은 방에 돌려 준다 */
import { WebSocketServer } from 'ws';
export function mock() {
  const wss = new WebSocketServer({ noServer: true }), all = new Set(), log = { join: 0, beat: 0 };
  let mute = false;
  wss.on('connection', (ws) => {
    const c = { ws, topics: new Map() };
    all.add(c);
    c.out = (m) => ws.send(JSON.stringify(m));
    ws.on('close', () => all.delete(c));
    ws.on('message', (d) => {
      if (mute) return;
      const m = JSON.parse(d);
      if (m.topic === 'phoenix') { log.beat++; return c.out({ topic: 'phoenix', event: 'phx_reply', ref: m.ref, payload: { status: 'ok', response: {} } }); }
      if (m.event === 'phx_join') { log.join++; c.topics.set(m.topic, m.join_ref); return c.out({ topic: m.topic, event: 'phx_reply', ref: m.ref, join_ref: m.join_ref, payload: { status: 'ok', response: { postgres_changes: [] } } }); }
      if (m.event === 'broadcast') all.forEach((o) => { if (o !== c && o.topics.has(m.topic)) o.out({ topic: m.topic, event: 'broadcast', ref: null, join_ref: o.topics.get(m.topic), payload: m.payload }); });
    });
  });
  return { log, upgrade: (q, s, h) => wss.handleUpgrade(q, s, h, (ws) => wss.emit('connection', ws, q)), kick: () => all.forEach((c) => c.ws.terminate()), mute: (x) => { mute = x; }, close: () => { all.forEach((c) => c.ws.terminate()); wss.close(); } };
}
