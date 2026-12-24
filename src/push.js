/* 부모 폰의 알림 켜기. 열쇠는 이 화면에서 만들어 한 번만 보여 주고, DB에는 해시만 보낸다 */
import { esc } from './api.js';
const b64 = (u) => btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const KINDS = [['wait', '확인이 필요한 일'], ['wish', '새 소원'], ['win', '소원 달성'], ['flow', '아침·저녁 순서를 다 했을 때'], ['day', '하루 요약']];
export let here = '', key = '', why = '';
export const clearKey = () => { key = ''; };
const can = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const reg = () => navigator.serviceWorker.register('/sw.js', { scope: '/phone' });
const body = (s) => { const j = s.toJSON(); return { url: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth }; };
export async function makeKey() {
  const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']), { d } = await crypto.subtle.exportKey('jwk', k.privateKey);
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(d)));
  key = d;
  return { pub: b64(await crypto.subtle.exportKey('raw', k.publicKey)), hash: [...h].map((x) => ('0' + x.toString(16)).slice(-2)).join(''), site: location.origin };
}
// 켜져 있는 폰의 주소가 바뀌었으면 다시 알린다
export async function sync(P, act) {
  if (!P || !can()) return;
  try {
    const r = await navigator.serviceWorker.getRegistration('/phone'), s = r && await r.pushManager.getSubscription();
    here = s ? s.endpoint : '';
    if (s && P.pub && Notification.permission === 'granted' && localStorage.getItem('town.push') === P.pub && !P.mine.includes(here)) await act('push_sub', body(s));
  } catch { here = ''; }
}
export async function turnOn(P) {
  if (await Notification.requestPermission() !== 'granted') return null;
  await reg(); const r = await navigator.serviceWorker.ready, old = await r.pushManager.getSubscription();
  if (old) await old.unsubscribe();
  const s = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(atob(P.pub.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)) });
  here = s.endpoint; localStorage.setItem('town.push', P.pub);
  return body(s);
}
export async function turnOff() {
  const url = here; localStorage.removeItem('town.push');
  try { const r = await navigator.serviceWorker.getRegistration('/phone'), s = r && await r.pushManager.getSubscription(); if (s) await s.unsubscribe(); } catch { /* DB에서만 지워도 된다 */ }
  here = ''; return { url };
}
const poke = () => fetch('/push', { method: 'POST' }).then((r) => r.json()).catch(() => ({ err: 'net' }));
export const nudge = () => { poke(); };
const ERR = { nokey: '실제 앱에 PUSH_KEY가 아직 없어요. Build가 아니라 Runtime variables and secrets에 넣고 Deploy를 눌렀는지 확인한 뒤, 1분쯤 뒤에 다시 해 주세요', key: 'Cloudflare의 PUSH_KEY가 이 열쇠와 달라요. 열쇠를 다시 만들어 넣어 주세요', net: '인터넷 연결을 확인해 주세요' };
export async function check(test) {
  const r = await poke();
  why = r.err ? ERR[r.err] || '알림 서버가 답하지 않아요. 잠시 뒤 다시 해 주세요' : test && !r.sent ? '보내지 못했어요. 알림을 껐다가 다시 켜 주세요' : '';
  return !why;
}
export function card(P, btn, sure) {
  if (!P) return '';
  const lost = btn('data-push="key" data-sure="1"', sure === 'push' ? '모든 폰의 알림이 꺼져요. 정말 다시 만들까요?' : '열쇠 다시 만들기', 'del');
  let h;
  if (key) h = `<p><b>1.</b> 아래 열쇠를 복사하세요. 이 화면을 닫으면 다시 볼 수 없어요.</p><input id="pk" readonly value="${esc(key)}" aria-label="알림 열쇠">${btn('data-push="copy"', '복사하기', 'pri')}<p><b>2.</b> Cloudflare에서 이 앱의 Worker를 열고 <b>Settings → Runtime variables and secrets → Add</b>를 누르세요. 바로 옆 Build 쪽에 넣으면 앱이 읽지 못해요. Type은 <b>Secret</b>, 이름은 <b>PUSH_KEY</b>, 값은 복사한 열쇠이고, 마지막에 <b>Deploy</b>를 눌러야 적용돼요. 열쇠는 메신저나 대화창에 붙이지 마세요.</p>${btn('data-push="put"', '넣었어요')}`;
  else if (!P.pub) h = `<p>아이가 할 일을 끝내거나 소원을 보내면 폰으로 알려 줘요. 처음 한 번만 열쇠를 만들어 Cloudflare에 넣어요. PC에서 하면 편해요.</p>${btn('data-push="key"', '알림 열쇠 만들기', 'pri')}`;
  else if (!can()) h = `<p>${/iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone ? '아이폰은 홈 화면에 추가한 앱에서만 알림을 켤 수 있어요. 사파리의 공유 버튼에서 <b>홈 화면에 추가</b>를 누르고 그 아이콘으로 열어 주세요. iOS 16.4부터 돼요.' : '이 브라우저는 알림을 받을 수 없어요.'}</p>${lost}`;
  else if (!here || !P.mine.includes(here)) h = `<p>${Notification.permission === 'denied' ? '알림이 막혀 있어요. 폰의 <b>설정 → 알림</b>에서 이 앱을 허용한 뒤 다시 열어 주세요.' : '엄마와 아빠가 각자 자기 폰에서 켜요.'}</p>${btn('data-push="on"', '이 폰에서 알림 켜기', 'pri')}${lost}`;
  else h = `<p>이 폰에서 켜져 있어요. 받을 소식을 고르세요.</p>${KINDS.map(([k, t]) => `<div class="row li"><span>${t}</span>${btn(`data-pk="${k}" role="switch" aria-checked="${!!P.on[k]}" aria-label="${t}"`, P.on[k] ? '켜짐' : '꺼짐', 'sm' + (P.on[k] ? ' yes' : ''))}</div>`).join('')}${P.on.day ? `<label for="pa">하루 요약 시각</label><input id="pa" type="time" max="21:59" value="${P.at}">` : ''}${btn('data-push="test"', '시험 알림 보내기', 'pri')}${btn('data-push="off"', '이 폰에서 끄기')}`;
  return `<h2>알림</h2><div class="card">${h}${why ? `<p class="er" role="alert">${why}</p>` : ''}</div>`;
}
