/* 처음 설정. 이름을 넣으면 위쪽에 그 아이의 마을이 생긴다. 적던 것은 이 폰에만 남기고 끝나면 지운다 */
import { esc } from './api.js';
import { TR, beastV, fitV, iso } from './engine.js';
import { subs } from './learn.js';
export const FEAT = [['learn', '배우기', '나이에 맞는 과목'], ['flow', '아침·저녁 순서', '양치, 가방 챙기기를 하나씩'], ['meet', '가족 약속', '함께 책 읽는 시간 같은 것'], ['cal', '일정과 날씨', '구글 캘린더와 우산 알림'], ['play', '오늘의 놀이', '하루 한 번 퀴즈와 룰렛. 받은 것은 마을에만 써요']];
const TOWN = ['dino', 'sea', 'forest', 'robot'], LV = [4, 5, 6, 7, 8, 9, 10, 11];
const $ = (s) => document.querySelector(s), blank = () => ({ name: '', lv: 0, no: [] });
const btn = (d, t, c = '') => `<button type="button" class="${c}" ${d}>${t}</button>`;
let N = null, X = null, bad = '', busy = false;
const keep = () => { for (const [i, o, k] of [['nc', N, 'code'], ['nm', N, 'name'], ['nk', N.kids[N.cur], 'name'], ['na', N, 'an'], ['ne', N, 'ae']]) if ($('#' + i)) o[k] = $('#' + i).value; };
// 설치 번호는 남기지 않는다
const save = () => { const { code, ...r } = N; localStorage.setItem('town.new', JSON.stringify(r)); };
const kd = (k) => ({ lv: k.lv, big: k.lv > 7, subs: null }), tasks = (k) => X.pre[k.lv > 7], picked = (k) => tasks(k).filter((_, i) => !k.no.includes(i));
const many = (k) => (k.lv ? subs({ ...kd(k), subs: k.lv < 8 ? null : k.lv < 10 ? ['math', 'read', 'abc', 'puzzle'] : null }).length : 0);
const say = (k) => (!k.lv ? '나이를 골라 주세요' : N.step < 2 ? '첫 집이 생겼어요' : `할 일 ${picked(k).length}개${N.off.includes('learn') ? '' : ` · 과목 ${many(k)}개`}`);
const top = () => { const l = N.step ? N.kids : [{ name: '우리집 마을', lv: 9 }]; return `<div class="nt n${l.length}">${l.map((k, i) => { const t = TR[TOWN[i]]; return `<button type="button" class="nv ${N.step === 1 && i === N.cur && l.length > 1 ? 'on' : ''}" data-nu="cur" data-i="${i}" style="background:linear-gradient(${t.bg[0]},${t.bg[1]});color:${TOWN[i] === 'forest' ? '#14304a' : '#fff'}"><span class="nh"><b id="nn${i}">${esc(k.name || '새 친구')}</b>${N.step && k.lv ? `<em>${X.lvn(k.lv)}</em>` : ''}</span><canvas class="land"></canvas><canvas class="pet"></canvas><span class="nc">${N.step ? say(k) : '블록 마을이 기다리고 있어요'}</span></button>`; }).join('')}</div>`; };
const two = (l, r) => `<div class="two">${l}${r}</div>`, back = btn('data-nu="back"', '이전', 'nw');
const P = [
  () => `<h1>마을을 열어 볼까요?</h1>${X.pm ? X.tip() : ''}<label for="nc">설치 번호 8자리</label><input id="nc" inputmode="numeric" autocomplete="off" maxlength="9" value="${esc(N.code)}" placeholder="0000 0000"><small>설치를 마치면 나오는 번호예요. 잃어버렸으면 Supabase의 SQL Editor에서 이 줄을 실행하세요.<b class="cp">select town.start_code();</b></small><label for="nm">아이가 나를 부르는 이름</label><input id="nm" maxlength="10" autocomplete="off" value="${esc(N.name)}" placeholder="예: 엄마, 아빠, 할머니">${btn('data-nu="next"', '시작하기', 'pri')}${X.pm ? '' : btn('data-out="1"', '다른 계정으로 로그인', 'ln')}`,
  () => { const k = N.kids[N.cur]; return `<h1>누가 살까요?</h1><label for="nk">이름이나 별명</label><input id="nk" maxlength="6" autocomplete="off" value="${esc(k.name)}" placeholder="예: 하린"><label>나이</label><div class="pick ag">${LV.map((n) => btn(`data-nu="lv" data-i="${n}" aria-pressed="${k.lv === n}"`, X.lvn(n))).join('')}</div><small>4~7세는 세는 나이예요.</small>${N.kids.length > 1 ? btn('data-nu="less"', '이 아이 빼기', 'ln') : ''}${N.kids.length < 4 ? two(btn('data-nu="more"', '아이 더 넣기'), btn('data-nu="next"', '다음', 'pri')) : btn('data-nu="next"', '다음', 'pri')}`; },
  () => `<h1>무엇을 할까요?</h1><p class="mut">끈 것은 화면에서 사라져요. 설정에서 언제든 다시 켤 수 있어요.</p><div class="row li"><span><b>할 일과 소원</b><small>스티커를 모아 마을을 지어요</small></span><small>늘 켜짐</small></div>${feats(N.off, 'data-nu="feat"')}${two(back, btn('data-nu="next"', '다음', 'pri'))}`,
  () => `<h1>첫 할 일을 골라요</h1><p class="mut">나이에 맞춰 골라 두었어요. 나중에 계획에서 고치고 더할 수 있어요.</p>${N.kids.map((k, j) => `<b class="hd">${esc(k.name)}</b><div class="pick chips">${tasks(k).map((t, i) => btn(`data-nu="task" data-i="${j},${i}" aria-pressed="${!k.no.includes(i)}"`, t[0])).join('')}</div>`).join('')}${two(back, btn('data-nu="next"', '다음', 'pri'))}`,
  () => `<h1>함께 쓸 어른이 있나요?</h1><p class="mut">${X.pm ? '이름만 넣으면 돼요. 마을을 연 뒤 설정 → 우리 가족에서 번호를 받아 그 사람의 폰을 이어요. 비워 두어도 돼요.' : '그 사람의 Google 이메일을 넣으면 자기 폰에서 들어올 수 있어요. 나중에 설정에서 넣어도 돼요.'}</p><label for="na">아이가 부르는 이름</label><input id="na" maxlength="10" autocomplete="off" value="${esc(N.an)}" placeholder="예: 아빠">${X.pm ? '' : `<label for="ne">Google 이메일</label><input id="ne" type="email" autocomplete="off" maxlength="200" value="${esc(N.ae)}" placeholder="name@example.com">`}${two(back, btn('data-nu="open"', '마을 열기', 'pri'))}`
];
// 켜고 끄는 줄. 설정 화면도 함께 쓴다
export const feats = (off, d) => FEAT.map(([k, t, s]) => `<div class="row li"><span><b>${t}</b><small>${s}</small></span>${btn(`${d} data-i="${k}" role="switch" aria-checked="${!off.includes(k)}" aria-label="${t}"`, off.includes(k) ? '꺼짐' : '켜짐', 'sm' + (off.includes(k) ? '' : ' yes'))}</div>`).join('');
function draw() {
  $('#app').innerHTML = `<div class="su">${top()}<div class="sh">${P[N.step]()}<p class="er" role="alert">${bad}</p></div></div>`;
  document.querySelectorAll('.nv').forEach((b, i) => { const c = b.querySelector('.land'), e = b.querySelector('.pet'), p = iso(c, TOWN[i], N.step && !N.kids[i].lv ? [] : [{ id: 0, x: 3, y: 2, i: 1, l: 1 }].concat(N.step === 1 ? [] : [{ id: 1, x: 1, y: 3, i: 0, l: 1 }]), 1, { snow: false, n: 5, pad: 16 }), z = Math.round(Math.max(34, Math.min(72, p.T * 2))); e.style.width = e.style.height = z + 'px'; e.style.left = Math.round(c.offsetLeft + p.x - z / 2) + 'px'; e.style.top = Math.round(c.offsetTop + p.y - z * .86) + 'px'; fitV(e, beastV(TOWN[i], 1)); });
}
const go = (n) => { N.step = n; bad = ''; save(); draw(); scrollTo(0, 0); };
const no = (t) => { bad = t; save(); draw(); $('.er').scrollIntoView({ block: 'nearest' }); };
export const on = () => !!N;
export function start(x) {
  X = x; if (N) return draw();
  N = { step: 0, code: '', name: '', kids: [blank()], cur: 0, off: ['cal'], an: '', ae: '' };
  try { Object.assign(N, JSON.parse(localStorage.getItem('town.new') || '{}'), { step: 0, cur: 0 }); } catch { /* 처음부터 */ }
  draw();
}
export const stop = () => { N = null; };
const ERR = { code: '설치 번호가 달라요. 다시 확인해 주세요', door: '설치 번호가 지났거나 여러 번 틀려 막혔어요. SQL Editor에서 새 번호를 받아 주세요', net: '인터넷 연결을 확인해 주세요' };
async function send(p) { if (busy) return null; busy = true; const r = await X.call('home_act', { p_do: 'start', p: { code: N.code.replace(/\D/g, ''), ...p } }); busy = false; if (r.err === 'out' || r.err === 'family') { X.lost(r); return null; } if (r.err) { if (r.err === 'code' || r.err === 'door') N.step = 0; no(ERR[r.err] || '저장하지 못했어요. 잠시 뒤 다시 해 주세요'); return null; } return r; }
document.addEventListener('click', async (ev) => {
  const b = ev.target.closest('[data-nu]'); if (!b || !N || busy) return;
  const d = b.dataset.nu, i = b.dataset.i, k = N.kids[N.cur]; keep();
  if (d === 'cur') { if (N.step === 1) { N.cur = Number(i); go(1); } }
  else if (d === 'lv') { k.lv = Number(i); k.no = []; go(1); }
  else if (d === 'more') { if (!k.name.trim() || !k.lv) return no('이 아이의 이름과 나이를 먼저 넣어 주세요'); N.kids.push(blank()); N.cur = N.kids.length - 1; go(1); $('#nk').focus(); }
  else if (d === 'less') { N.kids.splice(N.cur, 1); N.cur = 0; go(1); }
  else if (d === 'feat') { N.off = N.off.includes(i) ? N.off.filter((x) => x !== i) : N.off.concat(i); go(2); }
  else if (d === 'task') { const [j, n] = i.split(',').map(Number), q = N.kids[j]; q.no = q.no.includes(n) ? q.no.filter((x) => x !== n) : q.no.concat(n); go(3); }
  else if (d === 'back') go(N.step - 1);
  else if (d === 'open') {
    const an = N.an.trim(), ae = X.pm ? '' : N.ae.trim();
    if (ae && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(ae)) return no('이메일을 다시 확인해 주세요');
    if (!X.pm && !an !== !ae) return no('이름과 이메일을 함께 넣거나 둘 다 비워 주세요');
    if (ae && ae.toLowerCase() === (await X.mail())) return no('지금 로그인한 내 이메일이에요. 다른 사람의 이메일을 넣어 주세요');
    const r = await send({ name: N.name, off: N.off, adult: X.pm ? (an ? { name: an } : {}) : ae ? { name: an, email: ae } : {}, kids: N.kids.map((q) => ({ name: q.name, lv: q.lv, tasks: picked(q).map(([title, icon, stars, chk, days]) => ({ title, icon, stars, chk, days })) })) });
    if (r) { N = null; localStorage.removeItem('town.new'); X.done(r); }
  } else if (N.step === 0) {
    if (N.code.replace(/\D/g, '').length !== 8) return no('설치 번호 8자리를 넣어 주세요');
    if (!N.name.trim()) return no('아이가 부르는 이름을 넣어 주세요');
    if (await send({ check: true })) go(1);
  } else if (N.step === 1) {
    const j = N.kids.findIndex((q) => !q.name.trim() || !q.lv); if (j >= 0) { N.cur = j; return no(N.kids[j].name.trim() ? '나이를 골라 주세요' : '이름을 넣어 주세요'); }
    if (new Set(N.kids.map((q) => q.name.trim())).size < N.kids.length) return no('이름이 같아요. 서로 다르게 불러 주세요');
    go(2);
  } else go(N.step + 1);
});
document.addEventListener('input', (e) => { if (N && e.target.id === 'nk') $('#nn' + N.cur).textContent = e.target.value.trim() || '새 친구'; });
