import { DONE as GOT, WK, stageOf } from './write.js';
import { createClient } from '@supabase/supabase-js';
import { connect } from './rt.js';
import { config, esc, level, rpc, has, trim } from './api.js';
import * as setup from './setup.js';
import { TR, beastV, fitV, iconV, iso } from './engine.js';
import { LOOK, hat } from './season.js';
import * as push from './push.js';
import { NAME, link as sky7, read as readSky, wet } from './weather.js';
import { UNITS, card as isCard, subs, unitsOf } from './learn.js';
const SK = { han: '한글', word: '발음', num: '숫자', abc: '알파벳', puzzle: '퍼즐', math: '수학', news: '영어 신문', read: '독해', test: '주간 테스트', again: '다시 풀기', write: '따라 쓰기' };
const NK = { count: '세기', sum: '더하기', take: '빼기', more: '많고 적음', next: '숫자 차례', find: '숫자 읽기', rule: '규칙', shape: '모양', color: '색', size: '크기' };
// 최근 2주에 두 번 넘게 틀린 것 가운데 많은 순서로 셋
const hard = (k) => { const c = {}; S.learn[k.id].miss.forEach((m) => { const n = UNITS[m] || (m[0] === 'h' && m.length === 2 ? m[1] : m[0] === 'a' && m.length === 2 && m !== 'aw' ? m[1] : m[0] === '1' ? NK[m.slice(1)] : SK[m]); if (n) c[n] = (c[n] || 0) + 1; }); return Object.entries(c).filter((x) => x[1] > 1).sort((a, b) => b[1] - a[1]).slice(0, 3).map((x) => x[0]); };
// 미취학 아이가 무엇을 익혔나. 초록은 점선 없이 두 번 이상 쓴 것, 노랑은 써 본 것
function inkCard(k) {
  const L = S.learn[k.id];
  return `<h2>따라 쓰기</h2><div class="card">${Object.keys(WK).map((s) => { const l = WK[s][2], n = stageOf(s, L.ink, L.ws[s], k.lv), g = (c) => L.ink[c] || [0, 0]; return `<div class="row"><b>${WK[s][0]}</b><span>지금 ${n + 1}단계 · ${l[n][0]}</span></div>${l.map((x, i) => { const ok = x[1].filter((c) => g(c)[1] >= GOT).length, on = x[1].filter((c) => g(c)[0]).length; return `<details ${i === n ? 'open' : ''}><summary>${i + 1}단계 ${x[0]} <small>${ok ? `익힘 ${ok}/${x[1].length}` : on ? `써 본 것 ${on}/${x[1].length}` : '아직'}</small></summary><div class="ik">${x[1].map((c) => `<i class="${g(c)[1] >= GOT ? 'ok' : g(c)[0] ? 'on' : ''}" title="${g(c)[0]}번 씀">${c}${g(c)[0] ? `<sub>${g(c)[0]}</sub>` : ''}</i>`).join('')}</div></details>`; }).join('')}<div class="pick">${[['0', '자동']].concat(l.map((x, i) => [i + 1, `${i + 1}단계`])).map(([a, b]) => btn(`data-stg="${s},${a}" data-kid="${k.id}" aria-pressed="${(L.ws[s] || 0) === Number(a)}"`, b)).join('')}</div>`; }).join('')}<p><small>초록은 점선 없이 두 번 이상 쓴 것, 노랑은 써 본 것이고 작은 숫자는 쓴 횟수예요. 자동으로 두면 한 단계의 80%를 혼자 썼을 때 다음 단계가 열려요. 숫자 단계는 숫자 카드에도 함께 쓰여요.</small></p></div>`;
}
const dow = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x; };
function week(k) {
  const l = S.studies.filter((x) => x.kid === k.id), days = new Set(l.map((x) => x.day)), by = {}, h = hard(k), g = S.learn[k.id].again;
  l.forEach((x) => { const b = by[x.kind] = by[x.kind] || [0, 0, 0]; b[0]++; b[1] += x.score; b[2] += x.total; });
  return `<h2>이번 주 배우기</h2><div class="card"><div class="wk">${[-6, -5, -4, -3, -2, -1, 0].map((n) => { const x = dow(S.day, n), on = days.has(x.toISOString().slice(0, 10)); return `<i class="${on ? 'ok' : ''}"><small>${n ? WD[x.getUTCDay()] : '오늘'}</small><span role="img" aria-label="${on ? '했어요' : '안 했어요'}">${on ? '✓' : ''}</span></i>`; }).join('')}</div><p>${days.size ? `7일 중 ${days.size}일 했어요` : '아직 안 했어요'}</p>${Object.entries(by).map(([a, b]) => `<div class="row li"><span>${SK[a]} ${b[0]}번</span><small>${!isCard(a) ? `한 번에 맞힌 것 ${b[1]}/${b[2]}` : ''}</small></div>`).join('')}${h.length ? `<p><b>요즘 어려워해요</b><small>${h.map(esc).join(', ')}</small></p>` : ''}${g[1] ? `<p><small>다시 풀 문제 ${g[1]}개를 모아 두었어요. 맞힐 때까지 며칠 간격으로 다시 나와요.</small></p>` : ''}</div>`;
}
// 나이가 화면 방식과 과목의 처음 값을 정하고, 부모가 하나씩 바꿀 수 있다
const lvn = (n) => (n < 8 ? `${n}세` : `초${n - 7}`);
const ro = (n) => (n === 10 ? '으로' : '로');
function ageCard(k) {
  const on = subs(k), id = `data-kid="${k.id}"`;
  return `<h2>나이와 과목</h2><div class="card"><p>나이를 바꾸면 화면과 과목, 수학 단원이 그 나이에 맞게 바뀌어요. 모은 스티커와 마을은 그대로예요.</p><div class="pick">${[4, 5, 6, 7, 8, 9, 10, 11].map((n) => btn(`data-lv="${n}" ${id} aria-pressed="${k.lv === n}"`, sure === `lv${n}${k.id}` ? `${lvn(n)}${ro(n)} 바꿀까요?` : lvn(n))).join('')}</div><p><small>4~7세는 세는 나이예요.</small></p>
<b class="hd">배울 과목</b><div class="pick">${ORD.map((x) => btn(`data-subj="${x}" ${id} aria-pressed="${on.includes(x)}"`, SK[x])).join('')}</div><p><small>6개까지 고를 수 있어요. 과목마다 하루에 스티커 1개를 받아요. 독해는 초1~2와 초3~4 글이 따로 있고, 영어 신문은 초4에게 맞춘 글이에요.</small></p>
<b class="hd">아이패드 할 일 화면</b><div class="pick">${btn(`data-look="" ${id} aria-pressed="${!k.big}"`, '큰 그림과 소리')}${btn(`data-look="1" ${id} aria-pressed="${k.big}"`, '글 목록')}</div></div>`;
}
const ORD = ['han', 'word', 'num', 'write', 'abc', 'puzzle', 'math', 'read', 'news'];
const unitCard = (k) => `<h2>수학 단원</h2><div class="card"><p>${lvn(k.lv)} 단원이에요. 모두 섞기를 고르면 최근에 틀린 단원이 더 자주 나와요.</p><div class="pick unit">${[['mix', '모두 섞기']].concat(Object.entries(unitsOf(k.lv))).map(([a, b]) => btn(`data-unit="${a}" data-kid="${k.id}" aria-pressed="${S.learn[k.id].unit === a}"`, b)).join('')}</div></div>`;
// 가족: 아이 이름, 함께 쓰는 어른
const famCard = () => `<h2>우리 가족</h2><div class="card">${S.kids.map((k) => `<button type="button" class="row li tap" data-fam="kid" data-id="${k.id}"><span><b>${esc(k.name)}</b><small>${lvn(k.lv)}</small></span><i>이름 고치기</i></button>`).join('')}${(S.adults || []).map((a) => `${pm ? `<button type="button" class="row li tap" data-fam="who" data-id="${a.id}"><span><b>${esc(a.name)}</b><small>${a.me ? '나 · ' : ''}${a.n ? `이은 폰 ${a.n}대` : '아직 폰을 잇지 않았어요'}</small></span><i>폰 잇기</i></button>` : `<div class="row li"><span class="ml"><b>${esc(a.name)}</b><small>${a.me ? '나' : esc(a.email || '이메일 없음')}</small></span>${a.me ? '' : btn(`data-do="unadult" data-id="${a.id}" data-sure="1"`, sure === a.id ? '정말 뺄까요?' : '빼기', 'sm')}</div>`}`).join('')}<div class="two">${S.kids.length < 4 ? btn('data-fam="new"', '아이 넣기') : ''}${(S.adults || []).length < 4 ? btn('data-fam="adult"', '어른 넣기') : ''}</div></div>`;
function famForm() {
  const e = edit, a = e.fam === 'adult';
  if (e.fam === 'who') {
    const w = S.adults.find((x) => x.id === e.id); if (!w) return '';
    return `<h2>${esc(w.name)}의 폰</h2><div class="card">${num && num.of === w.id ? `<p><b>1.</b> ${w.me ? '새 폰' : `${esc(w.name)}의 폰`}에서 이 주소를 여세요.</p><b class="cp">${location.origin}/phone</b><p><b>2.</b> 공유 버튼에서 <b>홈 화면에 추가</b>를 누르고, 생긴 아이콘으로 여세요.</p><p><b>3.</b> 이 번호를 넣으세요.</p><output>${num.c.slice(0, 4)} ${num.c.slice(4)}</output><small>10분 동안, 한 번만 쓸 수 있어요. 가족에게만 알려 주세요.</small>${btn('data-num="1"', '새 번호 받기')}` : `<p>번호를 받아 ${w.me ? '새 폰' : '그 폰'}에 넣으면 이어져요.</p>${btn('data-num="1"', '번호 받기', 'pri')}`}</div>
${w.n > (w.me ? 1 : 0) ? btn('data-ncut="1"', sure === 'ncut' ? '정말 끊을까요?' : w.me ? '이 폰만 남기고 모두 끊기' : '이은 폰 모두 끊기', 'gap') : ''}${w.me ? '' : btn(`data-do="unadult" data-id="${w.id}" data-sure="1"`, sure === w.id ? '정말 뺄까요?' : '가족에서 빼기', 'gap')}`;
  }
  return `<h2>${a ? '함께 쓸 어른 넣기' : e.id ? '이름 고치기' : '아이 넣기'}</h2><form id="f" novalidate><label for="fn">${a ? '아이가 부르는 이름' : '이름이나 별명'}</label><input id="fn" maxlength="${a ? 10 : 6}" autocomplete="off" value="${esc(e.name)}">${a && pm ? '<p class="mut">저장하면 그 사람의 폰을 이을 번호가 나와요.</p>' : a ? `<label for="fe">Google 이메일</label><input id="fe" type="email" maxlength="200" autocomplete="off" value="${esc(e.email)}"><p class="mut">Google Cloud의 앱이 테스트 상태면 테스트 사용자에도 이 이메일을 넣고, Supabase에서 새 가입을 잠시 켜야 처음 로그인할 수 있어요.</p>` : e.id ? '<p class="mut">나이는 배우기 탭에서 바꿔요.</p>' : `<label>나이</label>${pick('lv', [4, 5, 6, 7, 8, 9, 10, 11].map((n) => [n, lvn(n)]), e.lv)}`}<div class="two">${btn('data-x="1"', '취소')}<button class="pri">저장</button></div></form>`;
}
// 설정을 마친 뒤: 아이패드를 잇는다
let fin = false;
const finish = () => `<h1>마을이 열렸어요!</h1><p class="mut">이제 아이패드를 이으면 아이들이 쓸 수 있어요.</p>${S.devices.length ? '<div class="card gold"><b>아이패드를 이었어요</b><p>아이패드에서 아이마다 종족을 고르면 시작이에요.</p></div>' : `<div class="card"><p><b>1.</b> 아이패드 사파리에서 이 주소를 여세요.</p><b class="cp">${location.origin}</b><p><b>2.</b> 공유 버튼에서 <b>홈 화면에 추가</b>를 누르고, 생긴 아이콘으로 여세요.</p><p><b>3.</b> 이 번호를 누르세요.</p>${code ? `<output>${code.slice(0, 4)} ${code.slice(4)}</output><small>10분 동안, 한 번만 쓸 수 있어요.</small>` : ''}${btn('data-fin="code"', '새 번호 받기')}</div>`}${S.flow.am && S.flow.pm ? `<div class="card"><p>아침 순서는 ${hm(S.flow.am.at)}, 저녁 순서는 ${hm(S.flow.pm.at)}에 시작해요. 계획에서 바꿀 수 있어요.</p></div>` : ''}${btn('data-fin="1"', S.devices.length ? '마을 보러 가기' : '나중에 잇기', S.devices.length ? 'pri' : '')}`;
setInterval(() => { if (((fin && S && !S.devices.length) || (S && num)) && !document.hidden && !busy) load(); }, 4000);
async function opened(r) {
  fin = true; setup.stop(); tab = 'ok'; if (!take(r)) return; render(); scrollTo(0, 0);
  if (has(S, 'flow')) for (const s of ['am', 'pm']) await act('flow', { slot: s, at: PF[s].at, every: PF[s].every, stars: 1, steps: Object.fromEntries(S.kids.map((k) => [k.id, PF[s][k.big].map((i) => ({ t: ST[i][0], i: ST[i][1] }))])) });
  await act('code', {}); render(); newLessons();
}
const $ = (s) => document.querySelector(s);
let cfg, sb, S = null, rt = null, room = '', tab = 'ok', edit = null, code = '', busy = false, google = false, pm = false, ptk = localStorage.getItem('town.phone') || '', num = null, sure = '', who = '', front = '', sub = 'task', lk = 0;
const WD = ['일', '월', '화', '수', '목', '금', '토'], ALL = [0, 1, 2, 3, 4, 5, 6];
const IC = { pen: '숙제', book: '책', bag: '가방', toy: '장난감', bath: '양치', wear: '옷' };
const MI = { book: '책', walk: '산책', dice: '놀이', meal: '식사', toy: '정리', talk: '이야기', love: '그 밖에' };
const MSG = { same: '이미 등록된 이메일이에요', kids: '아이는 4명까지 넣을 수 있어요', adults: '어른은 4명까지 넣을 수 있어요', many: '약속은 20개까지 넣을 수 있어요', net: '인터넷 연결을 확인해 주세요', gone: '이미 바뀐 내용이라 새로 불러왔어요', code: '번호가 달라요. 다시 확인해 주세요', busy: '여러 번 틀려서 잠시 막혔어요. 10분 뒤에 다시 해 주세요', family: '우리 가족으로 등록된 계정이 아니에요', sql: 'DB 준비가 아직이에요. 설치 SQL을 먼저 실행해 주세요', server: '저장하지 못했어요. 잠시 뒤 다시 해 주세요', off: 'Supabase 설정이 아직 없어요', secret: '비밀 키가 들어 있어 막았어요. 공개용 키로 바꿔 주세요' };
const kn = (id) => { const k = S.kids.find((x) => x.id === id); return k ? k.name : '우리 가족'; };
const btn = (d, t, c = '') => `<button type="button" class="${c}" ${d}>${t}</button>`;
let tt = 0;
const toast = (t) => { $('#toast').textContent = t; $('#toast').className = 'on'; clearTimeout(tt); tt = setTimeout(() => { $('#toast').className = ''; }, 3000); };

// 하루 평균 몇 개를 모을 수 있는지. 지금 넣은 할 일로 계산한다
const perDay = (kid) => S.all.filter((t) => !kid || t.kid === kid).reduce((a, t) => a + t.stars * t.days.length / 7, 0)
  + S.meets.reduce((a, m) => a + m.stars * m.days.length / 7 * S.kids.filter((k) => (!kid || k.id === kid) && m.who.includes(k.id)).length, 0);
const flowDay = (kid) => Object.values(S.flow).reduce((a, f) => a + f.stars * (f.every ? 1 : 5 / 7) * S.kids.filter((k) => (!kid || k.id === kid) && f.kids[k.id]).length, 0);
const est = (kid, need) => { const p = perDay(kid) + flowDay(kid); return p && need > 0 ? `지금 할 일과 약속, 순서를 다 하면 약 ${Math.ceil(need / p)}일 걸려요` : '할 일을 먼저 넣으면 며칠 걸리는지 알려 드려요'; };
const hm = (s) => { const h = Number(s.slice(0, 2)); return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${s.slice(3)}`; };
const pn = (ids) => S.people.filter((p) => ids.includes(p.id)).map((p) => p.name);
const when = (t) => (t.once ? day(t.once) : t.days.length === 7 ? '매일' : t.days.slice().sort((a, b) => (a + 6) % 7 - (b + 6) % 7).map((d) => WD[d]).join(' '));
const day = (d) => { const [, m, x] = d.split('-').map(Number); return d === S.day ? '오늘' : `${m}월 ${x}일`; };

const V = {
  ok() {
    if (drafts && S.drafts.length) return draftList();
    const k = S.kids.find((x) => x.id === who);
    return k ? kidPage(k) : `<h1 class="dt">${day0()}</h1>${waiting()}${S.kids.map(village).join('')}`;
  },
  learn() {
    if (drafts && S.drafts.length) return draftList();
    const k = S.kids[lk] || S.kids[0];
    return `${S.drafts.length ? `<div class="card"><small>승인한 글만 아이에게 보여요</small><b>영어 신문과 독해 ${S.drafts.length}편</b>${btn('data-drafts="1"', '읽고 승인하기', 'pri')}</div>` : S.stock ? '' : '<p class="mut">읽을 글을 다 읽었어요. 새 글이 들어오면 알려 드려요.</p>'}${seg(S.kids.map((x, i) => [`data-lk="${i}"`, x.name, x === k]))}${week(k)}${subs(k).includes('math') ? unitCard(k) : ''}${subs(k).includes('write') ? inkCard(k) : ''}${ageCard(k)}`;
  },
  task() {
    if (edit) return taskForm();
    return `${plans()}${btn('data-new="1"', '할 일 넣기', 'pri')}${S.kids.map((k) => { const l = S.all.filter((t) => t.kid === k.id); return `<h2>${esc(k.name)}</h2>${l.length ? `<div class="card">${l.map((t) => `<button type="button" class="row li tap" data-task="${t.id}"><span><b>${esc(t.title)}</b><small>${when(t)} · 스티커 ${t.stars}개${t.chk ? ' · 확인 필요' : ''}</small></span><i>고치기</i></button>`).join('')}</div>` : `<div class="card"><p class="mut">아직 없어요.</p>${btn(`data-pre="${k.id}"`, '추천 할 일 넣기')}<small>${PRE[k.big].map((p) => p[0]).join(', ')}</small></div>`}`; }).join('')}`;
  },
  flow() { return edit ? flowForm() : plans() + flowList(); },
  meet() {
    if (edit) return meetForm();
    const r = S.run, left = r && Math.ceil((r.until - r.at) / 60);
    return `${plans()}${r ? `<div class="card gold"><small>지금 하는 중 · ${left}분 · ${esc(pn(r.who).join(', '))}</small><b>${esc(r.title)}</b><div class="two">${btn(`data-do="run_no" data-id="${r.id}" data-sure="1"`, sure === r.id ? '정말 그만할까요?' : '그만하기')}${btn(`data-do="run_ok" data-id="${r.id}"`, '다 했어요', 'pri')}</div></div>` : ''}${btn('data-meet="new"', '약속 넣기', 'pri')}
<p class="mut">가족이 함께하기로 한 시간이에요. 시간이 되면 아이패드가 알려 줘요.</p>
${S.meets.length ? `<div class="card">${S.meets.map((m) => `<button type="button" class="row li tap" data-meet="${m.id}"><span><b>${esc(m.title)}</b><small>${when(m)} ${hm(m.start)} · ${m.mins}분</small><small>${esc(pn(m.who).join(', '))}${m.stars ? ` · 스티커 ${m.stars}개` : ''}</small></span><i>고치기</i></button>`).join('')}</div>` : ''}
<h2>지난 약속</h2>${S.logs.length ? `<div class="card">${S.logs.map((l) => `<div class="row li"><span><b>${esc(l.title)}</b><small>${day(l.day)} · ${esc(pn(l.who).join(', '))}</small>${S.people.filter((p) => l.notes[p.id]).map((p) => `<small>${esc(p.name)}: ${esc(l.notes[p.id])}</small>`).join('')}</span>${btn(`data-do="run_no" data-id="${l.id}" data-sure="1"`, sure === l.id ? '정말 되돌릴까요?' : '되돌리기', 'sm')}</div>`).join('')}</div>` : '<p class="mut">아직 없어요.</p>'}`;
  },
  wish() {
    if (edit) return wishForm();
    const L = [...S.kids.map((k) => k.id), null];
    return `${btn('data-wish="new"', '소원 넣기', 'pri')}${L.map((id) => { const l = S.wishes.filter((w) => w.kid === id); return `<h2>${esc(kn(id))}</h2>${l.length ? l.map((w) => `<div class="card"><b>${esc(w.title)}</b><small>${{ on: `모으는 중 ${w.got}/${w.need}`, win: '다 모았어요', next: `다음 차례 · ${w.need}개`, ask: '아이가 보낸 소원' }[w.st]}</small>${w.st === 'on' ? `<div class="bar"><i style="width:${w.got / w.need * 100}%"></i></div>` : ''}<div class="two">${w.st === 'win' ? btn(`data-do="grant" data-id="${w.id}"`, '이뤄 줬어요', 'pri') : btn(`data-do="unwish" data-id="${w.id}" data-sure="1"`, sure === w.id ? '정말 뺄까요?' : '빼기')}${w.st === 'ask' || w.st === 'next' ? btn(`data-wish="${w.id}"`, w.st === 'ask' ? '개수 정하기' : '고치기', 'pri') : ''}</div></div>`).join('') : '<p class="mut">아직 없어요.</p>'}`; }).join('')}<p class="mut">이뤄 준 소원 ${S.granted}개</p>`;
  },
  set() {
    if (edit) return famForm();
    return `${push.card(S.push, btn, sure)}${famCard()}<h2>쓸 기능</h2><div class="card"><p>끈 것은 아이패드와 이 폰에서 사라져요. 기록은 남아 있어서 다시 켜면 돌아와요.</p>${setup.feats(S.off || [], 'data-feat="1"')}</div>${has(S, 'cal') ? outForm() : ''}
<h2>시즌 꾸미기</h2><div class="card"><p>${S.deco ? `켜져 있어요. ${S.season ? `지금은 ${S.season.name} 마을이에요. ${S.season.left > 0 ? `선물은 ${S.season.left}일 뒤에 열려요` : '오늘 선물을 열 수 있어요'}(아이마다 스티커 3개).` : '크리스마스와 새해에 마을이 바뀌어요.'}` : '꺼져 있어요. 시즌 장식과 선물이 나오지 않아요.'}</p>${btn(`data-do="season" data-id="${S.deco ? '' : '1'}"`, S.deco ? '끄기' : '켜기')}</div>
<h2>아이패드 등록</h2><div class="card">${code ? `<p>아이패드에 이 번호를 눌러 주세요. 10분 동안, 한 번만 쓸 수 있어요.</p><output>${code.slice(0, 4)} ${code.slice(4)}</output>` : '<p>아이패드에 로그인하지 않고 번호로 등록해요. 사파리의 공유 버튼에서 ‘홈 화면에 추가’를 누르고 그 아이콘으로 열면 주소창 없이 나와요. 아이콘으로 처음 열면 등록을 한 번 더 해요.</p>'}${btn('data-do="code"', code ? '새 번호 받기' : '등록 번호 받기', code ? '' : 'pri')}</div>
<h2>등록된 아이패드</h2>${S.devices.length ? S.devices.map((d) => `<div class="card row"><span><b>${stamp(d.at)} 등록</b><small>${d.seen ? `마지막 접속 ${stamp(d.seen)}` : '아직 접속 전'}</small></span>${btn(`data-do="cut" data-id="${d.id}" data-sure="1"`, sure === d.id ? '정말 끊을까요?' : '끊기', 'sm')}</div>`).join('') : '<p class="mut">아직 없어요.</p>'}
<h2>계정</h2>${btn('data-out="1"', !pm ? '로그아웃' : sure === 'out' ? '정말 끊을까요? 다시 이으려면 번호가 필요해요' : '이 폰 연결 끊기')}`;
  }
};
const seg = (l) => `<div class="seg">${l.map(([d, t, on]) => btn(`${d} aria-pressed="${!!on}"`, esc(t))).join('')}</div>`;
const plans = () => seg([['task', '할 일'], ['flow', '아침·저녁 순서'], ['meet', '가족 약속']].filter((x) => has(S, x[0])).map(([a, b]) => [`data-sub="${a}"`, b, tab === a]));
const day0 = () => { const x = dow(S.day, 0); return `${x.getUTCMonth() + 1}월 ${x.getUTCDate()}일 ${WD[x.getUTCDay()]}요일`; };
const tw = (k) => k.tribe || 'dino';
const tok = (k, n) => `<span class="tk"><svg viewBox="0 0 40 40" aria-hidden="true">${TR[tw(k)].ic}</svg>${n}</span>`;
// 확인할 것. 맨 앞 하나는 바로 누르고, 나머지는 눌러서 앞으로 가져온다
function waiting() {
  const l = S.wishes.filter((w) => w.st === 'win').map((w) => ({ id: w.id, kid: w.kid, t: w.title, s: `${kn(w.kid)} 소원 달성`, i: 'gift', b: btn(`data-do="grant" data-id="${w.id}"`, '이뤄 줬어요', 'pri') }))
    .concat(S.waits.map((w) => ({ id: w.id, kid: w.kid, t: w.title, s: `${kn(w.kid)} · ${day(w.day)} 했어요`, b: `${btn(`data-do="ok" data-id="${w.id}"`, `스티커 ${w.n}개 주기`, 'pri')}${btn(`data-do="undo" data-id="${w.id}"`, '다시 하기', 'nw')}` })))
    .concat(S.wishes.filter((w) => w.st === 'ask').map((w) => ({ id: w.id, kid: w.kid, t: w.title, s: `${kn(w.kid)}의 새 소원`, b: btn(`data-wish="${w.id}"`, '개수 정하기', 'pri') })))
    .concat(S.kids.filter((k) => k.next).map((k) => ({ id: 'up' + k.id, kid: k.id, t: `${k.name}, 새 학년이 됐어요`, s: `${lvn(k.next)}에 맞게 화면과 과목을 바꿀까요? 스티커와 마을은 그대로예요`, b: btn(`data-up="${k.id}"`, `${lvn(k.next)}${ro(k.next)} 바꾸기`, 'pri') + btn(`data-up="${k.id}" data-no="1"`, '그대로 두기') })))
    .concat(S.drafts.length ? [{ id: 'les', t: `영어 신문과 독해 ${S.drafts.length}편`, s: '승인하면 아이에게 보여요', b: btn('data-drafts="1"', '읽고 승인하기', 'pri') }] : []);
  if (!l.length) return '<p class="none"><b>확인할 것</b> 기다리는 것이 없어요.</p>';
  const f = l.find((x) => x.id === front) || l[0], k = S.kids.find((x) => x.id === f.kid);
  return `<h2 class="wh">확인할 것 ${l.length}개</h2><div class="card wait"><div class="wl">${k ? `<canvas data-pet="${k.id}"></canvas>` : '<canvas data-ic="book"></canvas>'}<div><small>${esc(f.s)}</small><b>${esc(f.t)}</b></div></div><div class="two">${f.b}</div>${l.filter((x) => x !== f).map((x) => `<button type="button" class="row li tap" data-front="${x.id}"><span>${esc(x.t)}<small>${esc(x.s)}</small></span><i>보기</i></button>`).join('')}</div>`;
}
const did = (k) => subs(k).filter((x) => S.studies.some((y) => y.kid === k.id && y.day === S.day && y.kind === x));
// 오전에는 아침 순서, 오후에는 저녁 순서. 둘 다 없으면 소원
const slotSay = (k, s) => { const f = S.flow[s], q = f && f.kids[k.id]; return !q ? '' : !f.due ? '오늘은 쉬어요' : q.fin ? '다 했어요' : q.n ? `${q.n}/${q.steps.length}` : new Date().toTimeString().slice(0, 5) > f.at ? '아직' : hm(f.at); };
function third(k) {
  const o = new Date().getHours() < 12 ? ['am', 'pm'] : ['pm', 'am'], s = o.find((x) => slotSay(k, x)), w = S.wishes.find((x) => x.kid === k.id && x.st === 'on');
  return s ? [FN[s], slotSay(k, s)] : ['소원', w ? `${w.need - w.got}개 남음` : '없음'];
}
const frac = (a, b) => (b ? `<strong>${a}<u>/${b}</u></strong>` : '<strong class="s">없음</strong>');
const land = (k) => { const t = TR[tw(k)]; return `style="background:linear-gradient(${t.bg[0]},${t.bg[1]});color:${tw(k) === 'forest' ? '#14304a' : '#fff'}"`; };
function village(k) {
  const t = third(k);
  return `<button type="button" class="vil" data-who="${k.id}" ${land(k)}><span class="vh"><b>${esc(k.name)}</b>${tok(k, k.total)}</span><canvas class="land" data-land="${k.id}"></canvas><canvas class="pet" data-pet="${k.id}"></canvas><span class="vb"><span><small>할 일</small>${frac(k.tasks.filter((x) => x.st).length, k.tasks.length)}</span>${has(S, 'learn') ? `<span><small>배우기</small>${frac(did(k).length, subs(k).length)}</span>` : ''}<span><small>${t[0]}</small><strong class="s">${t[1]}</strong></span></span></button>`;
}
// 아이 한 명의 하루
function kidPage(k) {
  const left = k.tasks.filter((x) => !x.st), wt = S.waits.filter((x) => x.kid === k.id), ok = S.oks.filter((x) => x.kid === k.id), d = did(k), w = S.wishes.find((x) => x.kid === k.id && x.st === 'on'), l = level(k);
  const st = S.studies.filter((x) => x.kid === k.id && x.day === S.day), extra = st.filter((x) => !subs(k).includes(x.kind));
  return `<div class="kh" ${land(k)}><canvas data-pet="${k.id}"></canvas><div><b>${esc(k.name)}</b><small>레벨 ${l.n}${k.tribe ? '' : ' · 아이패드에서 종족을 골라 주세요'}</small></div>${tok(k, k.total)}</div>
<h2>할 일</h2><div class="card">${left.length + wt.length + ok.length ? '' : '<p class="mut">오늘 할 일이 없어요.</p>'}${left.map((x) => `<div class="row li"><span>${esc(x.title)}</span><small>아직</small></div>`).join('')}${wt.map((x) => `<div class="row li"><span>${esc(x.title)}</span><small class="wn">확인 기다려요</small></div>`).join('')}${ok.map((x) => `<div class="row li"><span>${esc(x.title)} <small class="an">했어요 +${x.n}</small></span>${btn(`data-do="undo" data-id="${x.id}" data-sure="1"`, sure === x.id ? '정말 되돌릴까요?' : '되돌리기', 'sm')}</div>`).join('')}</div>
${has(S, 'learn') ? `<h2>오늘 배우기</h2><div class="card chs">${subs(k).map((x) => { const y = st.find((z) => z.kind === x); return `<span class="${d.includes(x) ? 'ok' : ''}">${SK[x]}${y && !isCard(x) ? ` ${y.score}/${y.total}` : ''}</span>`; }).join('')}${extra.map((x) => `<span class="ok">${SK[x.kind]}${!isCard(x.kind) ? ` ${x.score}/${x.total}` : ''}</span>`).join('')}</div>` : ''}
${has(S, 'play') && k.play ? `<h2>오늘의 놀이</h2><div class="card chs"><span class="${k.play.quiz ? 'ok' : ''}">퀴즈${k.play.quiz ? ` +${k.play.quiz}` : ''}</span>${(k.play.spin.length ? k.play.spin : [0]).map((n) => `<span class="${n ? 'ok' : ''}">룰렛${n ? ` +${n}` : ''}</span>`).join('')}${k.boxed || k.box ? `<span class="${k.boxed ? 'ok' : ''}">선물 상자${k.boxed ? ` +${k.boxed}` : ''}</span>` : ''}</div><p class="mut">놀이로 받은 스티커는 마을에만 쓰고 소원에는 세지 않아요.</p>` : ''}
${['am', 'pm'].filter((s) => slotSay(k, s)).length ? `<h2>아침과 저녁 순서</h2><div class="card">${['am', 'pm'].filter((s) => slotSay(k, s)).map((s) => `<div class="row li"><span>${FN[s]}</span><small>${slotSay(k, s)}</small></div>`).join('')}</div>` : ''}
<h2>모으는 소원</h2><div class="card">${w ? `<b>${esc(w.title)}</b><small>${w.got}/${w.need} · ${w.need - w.got}개 남음</small><div class="bar"><i style="width:${w.got / w.need * 100}%"></i></div>` : '<p class="mut">아직 없어요.</p>'}</div>`;
}
// 마을과 동물은 아이패드와 같은 그림으로 그린다
const beast = (k) => { const v = beastV(tw(k), level(k).n); return S.season ? hat(v, LOOK[S.season.id].hat) : v; };
function paint() {
  const kid = (c, a) => S.kids.find((k) => k.id === c.getAttribute(a));
  document.querySelectorAll('[data-land]').forEach((c) => { const k = kid(c, 'data-land'), p = iso(c, tw(k), k.builds, 1, { snow: !!S.season && !!LOOK[S.season.id].snow, n: k.land, pad: 30 }), e = c.nextElementSibling, z = Math.round(Math.max(34, Math.min(70, p.T * 2))); e.style.width = e.style.height = z + 'px'; e.style.left = Math.round(c.offsetLeft + p.x - z / 2) + 'px'; e.style.top = Math.round(c.offsetTop + p.y - z * .86) + 'px'; });
  document.querySelectorAll('[data-pet]').forEach((c) => fitV(c, beast(kid(c, 'data-pet'))));
  document.querySelectorAll('[data-ic]').forEach((c) => fitV(c, iconV(c.getAttribute('data-ic'))));
}
const stamp = (x) => { const d = new Date(x); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${d.getHours()}:${('0' + d.getMinutes()).slice(-2)}`; };
const PRE = {
  true: [['학교 숙제', 'pen', 2, true, [1, 2, 3, 4, 5]], ['학원 숙제', 'pen', 2, true, [1, 2, 3, 4, 5]], ['책 읽기', 'book', 1, false, ALL], ['가방 챙기기', 'bag', 1, false, [0, 1, 2, 3, 4]]],
  false: [['장난감 정리', 'toy', 1, false, ALL], ['이 닦기', 'bath', 1, false, ALL], ['옷 바구니에 넣기', 'wear', 1, false, ALL]]
};
const pick = (n, list, v) => `<div class="pick ${n}" role="group">${list.map(([a, b]) => `<button type="button" data-f="${n}" data-val="${a}" aria-pressed="${Array.isArray(v) ? v.includes(a) : String(v) === String(a)}">${esc(b)}</button>`).join('')}</div>`;
function taskForm() {
  const e = edit;
  return `<h2>${e.id ? '할 일 고치기' : '할 일 넣기'}</h2><form id="f" novalidate><label for="t">할 일</label><input id="t" maxlength="20" value="${esc(e.title)}" placeholder="예: 수학 숙제" autocomplete="off">
<label>누구</label>${pick('kid', S.kids.map((k) => [k.id, k.name]).concat(e.id || S.kids.length < 2 ? [] : [['both', S.kids.length > 2 ? '모두' : '둘 다']]), e.kid)}<label>그림</label>${pick('icon', Object.entries(IC), e.icon)}<label>스티커</label>${pick('stars', [[1, '1개'], [2, '2개'], [3, '3개']], e.stars)}
<label>언제</label>${pick('today', [[false, '요일마다'], [true, '오늘만']], e.today)}${e.today ? '' : pick('days', [1, 2, 3, 4, 5, 6, 0].map((d) => [d, WD[d]]), e.days)}<label>스티커 주는 때</label>${pick('chk', [[false, '누르면 바로'], [true, '부모가 확인하고']], e.chk)}
<div class="two">${btn('data-x="1"', '취소')}<button class="pri">저장</button></div>${e.id ? btn(`data-do="untask" data-id="${e.id}" data-sure="1"`, sure === e.id ? '정말 지울까요?' : '이 할 일 지우기', 'del') : ''}</form>`;
}
// 아침과 저녁 순서
const FN = { am: '아침 순서', pm: '저녁 순서' };
const ST = [['일어나기', 'bed'], ['화장실 가기', 'wc'], ['세수하기', 'wash'], ['이 닦기', 'bath'], ['밥 먹기', 'meal'], ['옷 입기', 'wear'], ['가방 챙기기', 'bag'], ['신발 신기', 'shoe'], ['샤워하기', 'tub'], ['잠옷 입기', 'wear'], ['장난감 정리', 'toy'], ['내일 가방 싸기', 'bag'], ['숙제 확인', 'pen'], ['책 읽기', 'book'], ['잠자리 눕기', 'bed']];
const PF = { am: { at: '07:20', every: false, true: [1, 2, 4, 5, 3, 6], false: [1, 2, 4, 5, 3, 7] }, pm: { at: '20:00', every: true, true: [12, 11, 8, 3, 13, 14], false: [10, 8, 3, 9, 13, 14] } };
// 아이패드에 언제 나오는지. 시작 1시간 전부터 아침은 3시간 뒤까지, 저녁은 자정까지다
const shift = (t, m) => { const n = Math.max(0, Math.min(1439, Number(t.slice(0, 2)) * 60 + Number(t.slice(3)) + m)); return hm(('0' + Math.floor(n / 60)).slice(-2) + ':' + ('0' + n % 60).slice(-2)); };
const shown = (s, f) => `아이패드에는 ${f.every ? '매일' : '평일'} ${shift(f.at, -60)}부터 ${s === 'am' ? `${shift(f.at, 180)}까지` : '자정까지'} 나와요.${f.due ? '' : ' 오늘은 쉬는 날이라 나오지 않아요.'}`;
const flowList = () => `<p class="mut">시간이 되면 아이패드가 하나씩 크게 보여 줘요. 아이가 누르며 따라 해요.</p>${['am', 'pm'].map((s) => { const f = S.flow[s]; return `<div class="card">${f ? `<b>${FN[s]}</b><small>${f.every ? '매일' : '평일'} ${hm(f.at)}${f.stars ? ` · 다 하면 스티커 ${f.stars}개` : ''}</small><p class="mut">${shown(s, f)}</p>${S.kids.filter((k) => f.kids[k.id]).map((k) => `<p>${esc(k.name)}${f.due ? ` <b class="in">${f.kids[k.id].fin ? '오늘 다 했어요' : `오늘 ${f.kids[k.id].n}/${f.kids[k.id].steps.length}`}</b>` : ''}<small>${f.kids[k.id].steps.map((x) => esc(x.t)).join(' → ')}</small></p>`).join('')}${btn(`data-flow="${s}"`, '고치기')}` : `<b>${FN[s]}</b><small>추천 순서를 넣어 두었어요. 보고 고친 뒤 저장하세요.</small>${btn(`data-flow="${s}"`, `${FN[s]} 만들기`, 'pri')}`}</div>`; }).join('')}`;
function flowForm() {
  const e = edit;
  return `<h2>${FN[e.slot]}</h2><form id="f" novalidate><label for="st">시작 시각</label><input id="st" type="time" value="${e.start}"><label>언제</label>${pick('every', [[false, '평일'], [true, '매일']], e.every)}<label>다 하면 스티커</label>${pick('stars', [[0, '없음'], [1, '1개'], [2, '2개'], [3, '3개']], e.stars)}
${S.kids.map((k, z) => { const l = e.steps[k.id]; return `<h2>${esc(k.name)}</h2><div class="card">${l.length ? l.map((x, i) => `<div class="row li"><span><b>${i + 1}. ${esc(x.t)}</b></span><span class="mv">${btn(`data-fm="${k.id},${i},up" aria-label="${esc(x.t)} 위로" ${i ? '' : 'disabled'}`, '위로', 'sm')}${btn(`data-fm="${k.id},${i},no" aria-label="${esc(x.t)} 빼기"`, '빼기', 'sm')}</span></div>`).join('') : '<p class="mut">비워 두면 이 아이는 하지 않아요.</p>'}</div>
${l.length < 8 ? `<label>눌러서 넣기</label><div class="pick chips">${ST.map((x, i) => (l.some((y) => y.t === x[0]) ? '' : btn(`data-fa="${k.id},${i}"`, x[0]))).join('')}</div><label for="c${z}">직접 쓰기</label><div class="two"><input id="c${z}" maxlength="12" placeholder="예: 약 먹기" autocomplete="off">${btn(`data-fc="${k.id},${z}"`, '넣기')}</div>` : '<p class="mut">8개까지 넣을 수 있어요.</p>'}`; }).join('')}
<div class="two">${btn('data-x="1"', '취소')}<button class="pri">저장</button></div>${S.flow[e.slot] ? btn('data-funo="1" data-sure="1"', sure === 'flow' ? '정말 지울까요?' : `${FN[e.slot]} 지우기`, 'del') : ''}</form>`;
}
// 이름, 그림, 길이, 끝나고 적을 것. 고른 뒤 마음대로 고칠 수 있다
const PM = [['독서 시간', 'book', 20, '읽은 책'], ['저녁 산책', 'walk', 30, '걸은 곳'], ['다 같이 정리', 'toy', 10, ''], ['보드게임', 'dice', 40, '한 게임'], ['저녁 식사', 'meal', 30, ''], ['이야기 시간', 'talk', 15, '나눈 이야기']];
function meetForm() {
  const e = edit;
  return `<h2>${e.id ? '약속 고치기' : '약속 넣기'}</h2><form id="f" novalidate>${e.id ? '' : `<div class="pick icon">${PM.map((p, i) => btn(`data-pm="${i}" aria-pressed="${e.title === p[0]}"`, p[0])).join('')}</div>`}
<label for="t">약속 이름</label><input id="t" maxlength="20" value="${esc(e.title)}" placeholder="예: 영화 보는 밤" autocomplete="off"><label>그림</label>${pick('icon', Object.entries(MI), e.icon)}
<label>누가</label>${pick('who', S.people.map((p) => [p.id, p.name]), e.who)}<label>언제</label>${pick('today', [[false, '요일마다'], [true, '하루만']], e.today)}${e.today ? `<input id="od" type="date" min="${S.day}" value="${e.once}" aria-label="날짜">` : pick('days', [1, 2, 3, 4, 5, 6, 0].map((d) => [d, WD[d]]), e.days)}
<label for="st">시작 시각</label><input id="st" type="time" value="${e.start}"><label for="mi">몇 분 동안 (5~180)</label><input id="mi" type="number" inputmode="numeric" min="5" max="180" value="${e.mins}">
<label>아이 스티커</label>${pick('stars', [[0, '없음'], [1, '1개'], [2, '2개'], [3, '3개']], e.stars)}<label for="ak">끝나고 적을 것 (비워도 돼요)</label><input id="ak" maxlength="12" value="${esc(e.ask)}" placeholder="예: 읽은 책" autocomplete="off">
<div class="two">${btn('data-x="1"', '취소')}<button class="pri">저장</button></div>${e.id ? btn(`data-do="unmeet" data-id="${e.id}" data-sure="1"`, sure === e.id ? '정말 지울까요?' : '이 약속 지우기', 'del') : ''}</form>`;
}
function wishForm() {
  const e = edit;
  return `<h2>${e.id ? '소원 정하기' : '소원 넣기'}</h2><form id="f" novalidate><label for="t">소원</label><input id="t" maxlength="20" value="${esc(e.title)}" placeholder="예: 놀이공원 가기" autocomplete="off">${e.id ? `<p>${esc(kn(e.kid))}의 소원</p>` : `<label>누구</label>${pick('kid', S.kids.map((k) => [k.id, k.name]).concat([[null, '우리 가족']]), e.kid)}`}
<label for="n">스티커 개수 (5~500)</label><input id="n" type="number" inputmode="numeric" min="5" max="500" value="${e.need}"><p id="est" class="mut">${est(e.kid, e.need)}</p><p class="mut">시작한 뒤에는 개수를 바꿀 수 없어요. 앞선 소원이 있으면 그다음에 시작해요.</p><div class="two">${btn('data-x="1"', '취소')}<button class="pri">정하기</button></div></form>`;
}
// 가족 캘린더, 날씨, 우산 알림
let calSay = '', calErr = false, skySay = '';
const CAL = { none: '아직 연결하지 않았어요', cal: '이 주소로 일정을 읽지 못했어요. 주소를 새로 복사해 주세요', family: MSG.family };
async function checkCal() {
  const t = pm ? '' : await jwt(), r = await fetch('/cal', { method: 'POST', headers: { 'content-type': 'application/json', ...(t ? { authorization: 'Bearer ' + t } : {}) }, body: JSON.stringify(pm ? { token: ptk } : {}) }).then((x) => x.json()).catch(() => ({ err: 'net' }));
  calErr = !!r.err;
  calSay = r.err ? CAL[r.err] || MSG[r.err] || MSG.server : `잘 읽고 있어요. 앞으로 2주 일정 ${r.list.length}개${r.dday.length ? `, D-day ${r.dday.length}개(${r.dday.map((x) => x.title).join(', ')})` : ''}`;
}
async function checkSky() {
  if (!S.out.at) { skySay = ''; return; }
  try { const w = readSky(await (await fetch(sky7(S.out.at))).json()), r = wet(w, S.day, 0); skySay = `지금 ${NAME[w.k]} ${w.t}°. 오늘은 ${r ? `${r.snow ? '눈' : '비'} 소식이 있어요` : '비 소식이 없어요'}`; } catch { skySay = '날씨를 불러오지 못했어요. 잠시 뒤 다시 해 주세요'; }
}
function outForm() {
  const o = S.out;
  return `<h2>가족 캘린더</h2><div class="card">${o.cal ? `<p>연결했어요. 아이패드가 10분마다 새로 읽어요.</p>${calSay ? `<p class="${calErr ? 'er' : 'an'}">${esc(calSay)}</p>` : ''}<div class="two">${btn('data-cal="off" data-sure="1"', sure === 'cal' ? '정말 끊을까요?' : '연결 끊기')}${btn('data-cal="see"', '확인하기', 'pri')}</div>` : `<p>PC에서 구글 캘린더를 열고, 가족 캘린더의 <b>설정 → 캘린더 통합 → iCal 형식의 비공개 주소</b>를 복사해 붙여 주세요. 회사 일정이 있는 캘린더의 주소는 넣지 마세요.</p><label for="cu">비공개 주소</label><input id="cu" type="url" inputmode="url" autocomplete="off" placeholder="https://calendar.google.com/calendar/ical/…">${btn('data-cal="on"', '연결하기', 'pri')}`}</div>
<h2>날씨와 우산 알림</h2><div class="card">${o.at ? `<p>우리 집 위치를 저장했어요.${skySay ? ` ${esc(skySay)}` : ''}</p>${btn('data-geo="1"', '지금 있는 곳으로 바꾸기')}` : `<p>집에서 눌러 주세요. 약 1km 단위로만 저장하고 날씨를 물을 때만 써요.</p>${btn('data-geo="1"', '우리 집 위치 저장', 'pri')}`}
<label for="al">아침 우산 알림 시각</label><input id="al" type="time" value="${o.alarm || '07:50'}"><p class="mut">저녁 8시까지 비나 눈 소식이 있는 날에만 아이패드가 크게 알려 줘요.</p><div class="pick">${[['week', '평일'], ['all', '매일'], ['off', '안 함']].map(([a, b]) => btn(`data-al="${a}" aria-pressed="${(o.alarm ? (o.all ? 'all' : 'week') : 'off') === a}"`, b)).join('')}</div><p class="mut">날씨: <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a></p></div>`;
}
const place = () => new Promise((ok, no) => (navigator.geolocation ? navigator.geolocation.getCurrentPosition((p) => ok(p.coords), no, { timeout: 15000, maximumAge: 6e5 }) : no()));
// 글을 끝까지 읽고 고르도록 문제와 답, 출처를 함께 보여 준다
let drafts = false;
function draftList() {
  return `<h2>영어 신문과 독해 ${S.drafts.length}편</h2><p class="mut">AI가 쓴 글이에요. 내용과 답을 확인해 주세요. 뺀 글은 아이에게 나오지 않아요.</p>${S.drafts.map((l) => `<div class="card"><small>${l.kind === 'news' ? '영어 신문' : l.lv === 1 ? '독해 · 초1~2' : '독해'}</small><b>${esc(l.title)}</b><p>${esc(l.text)}</p>${l.qs.map((q, i) => `<div class="li"><span><b>${i + 1}. ${esc(q.q)}</b><small class="an">답: ${esc(q.o[0])}</small><small>다른 보기: ${q.o.slice(1).map(esc).join(' / ')}</small></span></div>`).join('')}${l.src.filter((x) => /^https:/.test(x)).map((x) => `<small><a href="${esc(x)}" target="_blank" rel="noopener noreferrer">참고한 곳: ${esc(x.split('/')[2])}</a></small>`).join('')}<div class="two">${btn(`data-les="no" data-id="${l.id}"`, '빼기')}${btn(`data-les="ok" data-id="${l.id}"`, '승인', 'pri')}</div></div>`).join('')}${btn('data-les="all" data-id="all" data-sure="1"', sure === 'all' ? `정말 ${S.drafts.length}편을 모두 승인할까요?` : '남은 글 모두 승인', 'pri')}<p></p>${btn('data-drafts=""', '나중에 하기')}`;
}
// 아이폰은 사파리와 홈 화면 앱이 저장한 것을 나누어 쓰지 않는다. 먼저 홈 화면에 추가해야 다시 잇지 않는다
const homeFirst = () => (/iPhone|iPad|iPod/.test(navigator.userAgent) && !navigator.standalone ? '<p class="tip"><b>아이폰이면 먼저</b> 공유 버튼에서 <b>홈 화면에 추가</b>를 누르고, 생긴 아이콘으로 열어 주세요. 여기서 이으면 나중에 한 번 더 이어야 해요.</p>' : '');
function login(m) {
  if (pm) { $('#app').innerHTML = `<div class="login"><h1>우리집 마을</h1><p>이 폰을 이을 번호 8자리를 넣어 주세요. 이미 이은 폰의 설정 → 우리 가족에서 받을 수 있어요.</p>${homeFirst()}<form id="pf" novalidate><label for="pc">잇기 번호</label><input id="pc" inputmode="numeric" autocomplete="off" maxlength="9" placeholder="0000 0000"><button class="pri">폰 잇기</button></form><p class="er" role="alert">${m || ''}</p><details><summary>이어 둔 폰이 없어요</summary><p class="mut">Supabase의 SQL Editor에서 이 줄을 실행하면 가족마다 번호가 나와요.</p><b class="cp">select * from town.phone_codes();</b></details></div>`; return; }
  $('#app').innerHTML = `<div class="login"><h1>우리집 마을</h1><p>가족으로 등록된 Google 계정만 들어올 수 있어요. 처음 설치했다면 로그인한 뒤 설정이 시작돼요.</p>${google ? btn('data-g="1"', 'Google로 로그인', 'pri') : btn('data-again="1"', '다시 확인하기', 'pri')}<p class="er" role="alert">${m || (google ? '' : 'Supabase에서 Google 로그인을 먼저 켜 주세요')}</p></div>`;
}
// 안쪽 화면에 들어가면 방문 기록을 하나 쌓아 스와이프와 뒤로 버튼으로 나올 수 있게 한다
let leaving = false;
const deep = () => !!(edit || (tab === 'ok' && who) || (drafts && S.drafts.length && (tab === 'ok' || tab === 'learn')));
const inside = () => !!(history.state && history.state.deep);
function trail() {
  if (leaving || deep() === inside()) return;
  if (deep()) history.pushState({ deep: 1 }, ''); else { leaving = true; history.back(); }
}
function out() { edit = null; num = null; who = ''; drafts = false; sure = ''; render(); scrollTo(0, 0); }
addEventListener('popstate', () => { if (leaving) { leaving = false; if (S) trail(); } else if (S && deep() && !inside()) out(); else if (S && !deep() && inside()) history.back(); });
function render() {
  if (!S) return;
  if (fin) { $('#app').innerHTML = `<main>${finish()}</main>`; return; }
  trail();
  const n = S.waits.length + (S.drafts.length ? 1 : 0) + S.kids.filter((k) => k.next).length + S.wishes.filter((w) => w.st === 'ask' || w.st === 'win').length;
  if (navigator.setAppBadge) navigator.setAppBadge(n).catch(() => {});
  $('#app').innerHTML = `<main>${deep() ? btn('data-back="1"', '‹ 뒤로', 'bk') : ''}${V[tab]()}</main><nav>${[['ok', '오늘'], ['learn', '배우기'], ['plan', '계획'], ['wish', '소원'], ['set', '설정']].filter((x) => has(S, x[0])).map(([a, b]) => `<button type="button" data-tab="${a}" ${tab === a || (a === 'plan' && ['task', 'flow', 'meet'].includes(tab)) ? 'aria-current="page"' : ''}>${b}${a === 'ok' && n ? `<em>${n}</em>` : ''}</button>`).join('')}</nav>`;
  paint();
}
const jwt = () => sb.auth.getSession().then((r) => r.data.session && r.data.session.access_token);
const keepTok = (t) => { ptk = t; if (t) localStorage.setItem('town.phone', t); else localStorage.removeItem('town.phone'); };
async function call(fn, a) {
  if (pm) { const r = await rpc(cfg, fn.replace('home_', 'phone_'), { p_token: ptk, ...a }); if (r.token) { keepTok(r.token); delete r.token; } return r; }
  const t = await jwt();
  if (!t) { S = null; login(); return { err: 'out' }; }
  return rpc(cfg, fn, a, t);
}
function take(r) {
  if (r.err === 'out') return false;
  if (r.err === 'start') { setup.start({ call, lvn, pm, tip: homeFirst, pre: PRE, mail: async () => String((await sb.auth.getSession()).data.session.user.email).toLowerCase(), lost: take, done: opened }); return false; }
  if (r.err === 'phone') { const was = !!ptk; S = null; edit = null; setup.stop(); keepTok(''); login(was ? '이 폰의 연결이 끊겼어요. 새 번호로 다시 이어 주세요' : ''); return false; }
  if (r.err === 'family') { S = null; setup.stop(); sb.auth.signOut(); login(MSG.family); return false; }
  if (r.err) { if (!S) $('#app').innerHTML = `<div class="login"><p>${MSG[r.err] || MSG.server}</p>${btn('data-re="1"', '다시 불러오기', 'pri')}</div>`; else toast(MSG[r.err] || MSG.server); return false; }
  S = trim(r);
  S.kids.forEach((k) => { S.learn[k.id] = { again: [0, 0], ink: {}, ws: {}, ...S.learn[k.id] }; });
  if (r.code) code = r.code;
  if (r.num) num = { c: r.num, of: r.num_of };
  if (room !== S.topic) { if (rt) rt.close(); room = S.topic; rt = connect(cfg, room, { state(s) { if (s === 'on') load(); }, msg(e) { if (e === 'changed') load(); } }); }
  return true;
}
// 적는 중인 양식은 새 소식이 와도 지우지 않는다
// 앱에 실려 온 새 글을 한 번만 넣는다. 실패하면 다음에 다시
let sent = false, synced = false;
async function newLessons() {
  if (!has(S, 'learn')) return;
  // 우리 아이에게 필요한 글만 넣는다: 초1~2 독해, 초3~4 독해, 영어 신문
  const need = (x, f) => S.kids.some((k) => subs(k).includes(x) && f(k)), w = [need('read', (k) => k.lv < 10) && 'read1', need('read', (k) => k.lv > 9) && 'read3', need('news', () => true) && 'news3'].filter(Boolean), id = ['LESSON_ID'].concat(w).join();
  if (!w.length || sent === id || localStorage.getItem('town.les') === id) return; sent = id;
  try { const list = (await (await fetch('/lessons.json')).json()).filter((x) => w.includes(x.kind + (x.lv || 3))); const r = await call('home_act', { p_do: 'lessons', p: { list } }); if (r.err) return; localStorage.setItem('town.les', id); if (take(r) && !edit && !drafts) render(); } catch { sent = false; }
}
async function load() { const n = S && S.devices.length, p = S && num && S.adults.find((a) => a.id === num.of), r = await call('home_state'); if (!take(r)) return; if (n !== null && S.devices.length > n && code) { code = ''; toast('아이패드를 등록했어요'); } if (p && num) { const q = S.adults.find((a) => a.id === num.of); if (!q || q.n > p.n) { num = null; if (edit && edit.fam === 'who') edit = null; toast('폰을 이었어요'); } } if (!edit && !($('#cu') && $('#cu').value) && !(document.activeElement && ['al', 'pa'].includes(document.activeElement.id))) render(); newLessons(); if (!synced) { synced = true; await push.sync(S.push, act); if (tab === 'set' && !edit) render(); } }
async function act(d, p, msg) {
  if (busy) return false;
  busy = true;
  const r = await call('home_act', { p_do: d, p });
  busy = false;
  if (!take(r)) { if (r.err === 'gone') { edit = null; load(); } return false; }
  if (rt) rt.send('changed');
  if (['ok', 'task', 'wish', 'run_ok'].includes(d)) push.nudge();
  if (msg) toast(msg);
  return true;
}
const keep = () => { if (edit.fam && $('#fn')) { edit.name = $('#fn').value; if ($('#fe')) edit.email = $('#fe').value; } for (const [i, k] of [['od', 'once'], ['st', 'start'], ['ak', 'ask'], ['mi', 'mins']]) if ($('#' + i)) edit[k] = k === 'mins' ? Number($('#mi').value) : $('#' + i).value; if ($('#t')) edit.title = $('#t').value; if ($('#n')) edit.need = Number($('#n').value); };
const DONE = { unadult: '뺐어요. 이제 들어올 수 없어요', ok: '스티커를 줬어요', grant: '이뤄 준 소원으로 남겼어요', undo: '되돌렸어요', unwish: '소원을 뺐어요', untask: '지웠어요. 받은 스티커는 그대로예요', season: '바꿨어요', unmeet: '약속을 지웠어요. 지난 기록은 그대로예요', run_ok: '약속을 지킨 것으로 남겼어요', run_no: '되돌렸어요', cut: '아이패드 연결을 끊었어요' };
document.addEventListener('click', async (ev) => {
  const b = ev.target.closest('button'), d = b && b.dataset;
  if (!b) return;
  if (d.drafts !== undefined) { drafts = !!d.drafts; sure = ''; render(); scrollTo(0, 0); }
  else if (d.les) { if (d.sure && sure !== 'all') { sure = 'all'; return render(); } sure = ''; await act('lesson', { ids: d.les === 'all' ? S.drafts.map((l) => l.id) : [d.id], ok: d.les !== 'no' }, d.les === 'no' ? '뺐어요' : '승인했어요'); if (!S.drafts.length) { drafts = false; scrollTo(0, 0); } render(); }
  else if (d.cal) {
    if (d.cal === 'on') {
      const u = $('#cu').value.trim();
      if (!/^https:\/\/calendar\.google\.com\/calendar\/ical\/[^/?#\s]+\/(public|private-[0-9a-zA-Z]+)\/basic\.ics$/.test(u)) return toast('구글 캘린더의 iCal 비공개 주소가 아니에요. basic.ics로 끝나는 주소를 붙여 주세요');
      if (!await act('cal', { url: u })) return;
      calErr = false; calSay = '읽는 중이에요'; render(); await checkCal(); render();
    } else if (d.cal === 'see') { await checkCal(); render(); }
    else { if (sure !== 'cal') { sure = 'cal'; return render(); } sure = ''; calSay = ''; await act('cal', { url: '' }, '연결을 끊었어요'); render(); }
  }
  else if (d.push) {
    if (d.push === 'key') {
      if (d.sure && sure !== 'push') { sure = 'push'; return render(); }
      sure = ''; const k = await push.makeKey(); if (!await act('push_key', k)) push.clearKey();
    } else if (d.push === 'copy') { try { await navigator.clipboard.writeText(push.key); toast('복사했어요'); } catch { $('#pk').select(); toast('길게 눌러 복사해 주세요'); } return; }
    else if (d.push === 'put') { if (await push.check()) { push.clearKey(); toast('열쇠가 맞아요. 이제 알림을 켜 주세요'); } }
    else if (d.push === 'on') {
      let s; try { s = await push.turnOn(S.push); } catch { return toast('알림을 켜지 못했어요. 잠시 뒤 다시 해 주세요'); }
      if (!s) toast('알림을 허용해야 켤 수 있어요'); else await act('push_sub', s, '알림을 켰어요');
    } else if (d.push === 'off') await act('push_off', await push.turnOff(), '이 폰의 알림을 껐어요');
    else if (await act('push_test', {}) && await push.check(true)) toast('보냈어요. 곧 알림이 떠요');
    render();
  }
  else if (d.pk) { await act('push_set', { k: d.pk, on: !S.push.on[d.pk] }); render(); }
  else if (d.geo) {
    let c; try { c = await place(); } catch { return toast('위치를 알 수 없어요. 브라우저의 위치 권한을 켜 주세요'); }
    const r = (x) => Math.round(x * 100) / 100;
    if (!(c.latitude >= 33 && c.latitude <= 39 && c.longitude >= 124 && c.longitude <= 132)) return toast('한국 안에서만 쓸 수 있어요');
    if (await act('place', { lat: r(c.latitude), lon: r(c.longitude) }, '위치를 저장했어요')) { await checkSky(); render(); }
  }
  else if (d.al) { await act('alarm', { time: d.al === 'off' ? null : $('#al').value || '07:50', all: d.al === 'all' }, d.al === 'off' ? '우산 알림을 껐어요' : '우산 알림을 저장했어요'); render(); }
  else if (d.stg) { const [s, n] = d.stg.split(','); await act('stage', { kid: d.kid, set: s, n: Number(n) }, n === '0' ? '익힌 만큼 저절로 올라가요' : '단계를 바꿨어요'); render(); }
  else if (d.up) { const k = S.kids.find((x) => x.id === d.up); await act('kid', { kid: k.id, lv: d.no ? k.lv : k.next }, d.no ? '그대로 두었어요' : `${lvn(k.next)}에 맞게 바꿨어요`); render(); newLessons(); }
  else if (d.lv) { const n = Number(d.lv), t = `lv${n}${d.kid}`; if (S.kids.find((x) => x.id === d.kid).lv === n) return; if (sure !== t) { sure = t; return render(); } sure = ''; await act('kid', { kid: d.kid, lv: n }, `${lvn(n)}에 맞게 바꿨어요`); render(); newLessons(); }
  else if (d.subj) { const o = subs(S.kids.find((x) => x.id === d.kid)), l = o.includes(d.subj) ? o.filter((x) => x !== d.subj) : o.concat(d.subj); if (!l.length) return toast('과목은 하나 이상 골라 주세요'); if (l.length > 6) return toast('과목은 6개까지예요. 하나를 먼저 빼 주세요'); await act('kid', { kid: d.kid, subs: l }, '과목을 바꿨어요'); render(); newLessons(); }
  else if (d.look !== undefined) { await act('kid', { kid: d.kid, big: !!d.look }, '화면을 바꿨어요'); render(); }
  else if (d.unit) { await act('unit', { kid: d.kid, unit: d.unit }, '단원을 바꿨어요'); render(); }
  else if (d.back) out();
  else if (d.front) { front = d.front; render(); }
  else if (d.who !== undefined) { who = d.who; sure = ''; render(); scrollTo(0, 0); }
  else if (d.lk) { lk = Number(d.lk); render(); }
  else if (d.feat) { const o = S.off || []; await act('feat', { off: o.includes(d.i) ? o.filter((x) => x !== d.i) : o.concat(d.i) }, o.includes(d.i) ? '켰어요' : '껐어요'); sub = 'task'; render(); }
  else if (d.fam) { const k = S.kids.find((x) => x.id === d.id); edit = { fam: d.fam, id: d.id, name: k ? k.name : '', lv: k ? k.lv : 0, email: '' }; render(); scrollTo(0, 0); }
  else if (d.num) { await act('phone_num', { id: edit.id }); render(); }
  else if (d.ncut) { if (sure !== 'ncut') { sure = 'ncut'; return render(); } sure = ''; await act('phone_cut', { id: edit.id }, '끊었어요'); render(); }
  else if (d.fin) { if (d.fin === 'code') await act('code', {}); else { fin = false; code = ''; } render(); scrollTo(0, 0); }
  else if (d.sub) { tab = sub = d.sub; edit = null; sure = ''; render(); }
  else if (d.tab) { drafts = false; who = ''; tab = d.tab === 'plan' ? sub : d.tab; edit = null; sure = ''; code = ''; render(); scrollTo(0, 0); if (tab === 'set') { const v = S.out.cal; Promise.all([v && checkCal(), checkSky()]).then(() => { if (tab === 'set' && !($('#cu') && $('#cu').value) && !(document.activeElement && ['al', 'pa'].includes(document.activeElement.id))) render(); }); } }
  else if (d.new) { edit = { title: '', kid: S.kids[0].id, icon: 'pen', stars: 1, chk: false, days: ALL.slice(), today: false }; render(); scrollTo(0, 0); }
  else if (d.task) { const t = S.all.find((x) => x.id === d.task); edit = { ...t, days: t.days.length ? t.days.slice() : ALL.slice(), today: !!t.once }; render(); scrollTo(0, 0); }
  else if (d.meet) { const m = S.meets.find((x) => x.id === d.meet); edit = m ? { ...m, who: m.who.slice(), days: m.days.length ? m.days.slice() : ALL.slice(), today: !!m.once, once: m.once || S.day } : { title: '', icon: 'love', who: S.people.map((p) => p.id), days: ALL.slice(), today: false, once: S.day, start: '20:00', mins: 30, stars: 1, ask: '' }; render(); scrollTo(0, 0); }
  else if (d.pm) { keep(); [edit.title, edit.icon, edit.mins, edit.ask] = PM[d.pm]; render(); }
  else if (d.wish) { const w = S.wishes.find((x) => x.id === d.wish); tab = 'wish'; edit = w ? { id: w.id, title: w.title, kid: w.kid, need: w.need || 30 } : { title: '', kid: S.kids[0].id, need: 30 }; render(); scrollTo(0, 0); }
  else if (d.flow) { const s = d.flow, f = S.flow[s], st = {}; S.kids.forEach((k) => { st[k.id] = f ? (f.kids[k.id] ? f.kids[k.id].steps.slice() : []) : PF[s][k.big].map((i) => ({ t: ST[i][0], i: ST[i][1] })); }); edit = { slot: s, start: f ? f.at : PF[s].at, every: f ? f.every : PF[s].every, stars: f ? f.stars : 1, steps: st }; sure = ''; render(); scrollTo(0, 0); }
  else if (d.fa) { keep(); const [k, i] = d.fa.split(','); edit.steps[k].push({ t: ST[i][0], i: ST[i][1] }); render(); }
  else if (d.fc) { keep(); const [k, z] = d.fc.split(','), t = $('#c' + z).value.trim(); if (!t) return toast('할 것을 적어 주세요'); edit.steps[k].push({ t, i: 'love' }); render(); }
  else if (d.fm) { keep(); const [k, i, w] = d.fm.split(','), l = edit.steps[k], n = Number(i); if (w === 'no') l.splice(n, 1); else l.splice(n - 1, 0, l.splice(n, 1)[0]); render(); }
  else if (d.funo) { if (sure !== 'flow') { keep(); sure = 'flow'; return render(); } sure = ''; if (await act('unflow', { slot: edit.slot }, '지웠어요. 받은 스티커는 그대로예요')) edit = null; render(); }
  else if (d.x) { edit = null; sure = ''; render(); }
  else if (d.f) { keep(); const v = d.val; if (d.f === 'who') edit.who = edit.who.includes(v) ? edit.who.filter((x) => x !== v) : edit.who.concat(v); else if (d.f === 'days') { const n = Number(v); edit.days = edit.days.includes(n) ? edit.days.filter((x) => x !== n) : edit.days.concat(n); } else edit[d.f] = v === 'true' ? true : v === 'false' ? false : v === 'null' ? null : d.f === 'stars' ? Number(v) : v; render(); }
  else if (d.pre) { const k = S.kids.find((x) => x.id === d.pre); for (const [title, icon, stars, chk, days] of PRE[k.big]) if (!await act('task', { kid: k.id, title, icon, stars, chk, days, today: false })) break; render(); toast('넣었어요. 눌러서 고칠 수 있어요'); }
  else if (d.do) {
    if (edit) keep();
    if (d.sure && sure !== d.id) { sure = d.id; return render(); }
    sure = '';
    if (await act(d.do, d.do === 'season' ? { on: !!d.id } : { id: d.id || '' }, DONE[d.do])) edit = null;
    render();
  } else if (d.out && pm && S && sure !== 'out') { sure = 'out'; render(); }
  else if (d.out) { sure = ''; setup.stop(); if (rt) rt.close(); rt = null; room = ''; if (pm) { await call('home_act', { p_do: 'phone_out', p: {} }); keepTok(''); } S = null; if (!pm) await sb.auth.signOut(); login(); }
  else if (d.g) {
    const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + '/phone', queryParams: { prompt: 'select_account' } } });
    if (error) login('로그인을 시작하지 못했어요. 잠시 뒤 다시 해 주세요');
  } else if (d.again) location.reload();
  else if (d.re) load();
});

// 알림 시각은 바꾸면 바로 저장한다. 꺼 둔 동안에는 켤 때 저장한다
document.addEventListener('change', async (e) => { if (e.target.id !== 'al' || !e.target.value || !S.out.alarm) return; e.target.blur(); await act('alarm', { time: e.target.value, all: S.out.all }, '우산 알림을 저장했어요'); render(); });
document.addEventListener('change', async (e) => { if (e.target.id !== 'pa' || !e.target.value) return; const at = e.target.value; e.target.blur(); await act('push_set', { at }, '하루 요약 시각을 바꿨어요'); render(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', (e) => { if (e.data !== 'today' || !S || edit) return; tab = 'ok'; who = ''; drafts = false; render(); scrollTo(0, 0); load(); });
document.addEventListener('input', (e) => { if (e.target.id === 'n') $('#est').textContent = est(edit.kid, Number(e.target.value)); });
document.addEventListener('submit', async (ev) => {
  if (ev.target.id === 'pf') {
    ev.preventDefault(); if (busy) return;
    const c = $('#pc').value.replace(/\D/g, ''), er = (m) => { $('.er').textContent = m; };
    if (c.length !== 8) return er('번호 8자리를 넣어 주세요');
    busy = true; const x = await rpc(cfg, 'phone_pair', { p_code: c }); busy = false;
    if (x.err) return er(MSG[x.err] || MSG.server);
    keepTok(x.token); return load();
  }
  ev.preventDefault();
  keep();
  const e = edit;
  if (e.fam) {
    e.name = $('#fn').value.trim(); if (!e.name) return toast('이름을 넣어 주세요');
    if (e.fam === 'adult' && pm) { if (!await act('adult', { name: e.name })) return; edit = { fam: 'who', id: num.of }; render(); scrollTo(0, 0); return; }
    if (e.fam === 'adult') { e.email = $('#fe').value.trim(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e.email)) return toast('이메일을 다시 확인해 주세요'); if (!await act('adult', { name: e.name, email: e.email }, '넣었어요. 이제 자기 폰에서 로그인하면 돼요')) return; }
    else { if (!e.lv) return toast('나이를 골라 주세요'); if (S.kids.some((k) => k.id !== e.id && k.name === e.name)) return toast('이름이 같아요. 서로 다르게 불러 주세요'); if (!await act(e.id ? 'kid_name' : 'kid_new', { kid: e.id, name: e.name, lv: Number(e.lv) }, e.id ? '이름을 바꿨어요' : '넣었어요. 할 일은 계획에서 넣어 주세요')) return; newLessons(); }
    edit = null; render(); return scrollTo(0, 0);
  }
  if (e.slot) {
    if (!e.start) return toast('시작 시각을 정해 주세요');
    if (!S.kids.some((k) => e.steps[k.id].length)) return toast('할 것을 하나 이상 넣어 주세요');
    if (!await act('flow', { slot: e.slot, at: e.start, every: e.every, stars: e.stars, steps: e.steps }, '저장했어요')) return;
    edit = null; sure = ''; render(); return scrollTo(0, 0);
  }
  e.title = e.title.trim();
  if (!e.title) return toast(tab === 'task' ? '할 일을 적어 주세요' : tab === 'meet' ? '약속 이름을 적어 주세요' : '소원을 적어 주세요');
  if (tab === 'task') {
    if (!e.today && !e.days.length) return toast('요일을 하나 이상 골라 주세요');
    for (const kid of e.kid === 'both' ? S.kids.map((k) => k.id) : [e.kid]) if (!await act('task', { ...e, kid, days: e.today ? [] : e.days }, '저장했어요')) return;
  } else if (tab === 'meet') {
    if (!e.who.length) return toast('함께할 사람을 골라 주세요');
    if (e.today ? !e.once : !e.days.length) return toast(e.today ? '날짜를 골라 주세요' : '요일을 하나 이상 골라 주세요');
    if (e.today && e.once < S.day) return toast('지난 날짜예요. 다시 골라 주세요');
    if (!e.start) return toast('시작 시각을 정해 주세요');
    if (!(Number.isInteger(e.mins) && e.mins >= 5 && e.mins <= 180)) return toast('길이는 5분에서 180분 사이로 정해 주세요');
    if (!await act('meet', { ...e, days: e.today ? [] : e.days, once: e.today ? e.once : '' }, '약속을 저장했어요')) return;
  } else {
    if (!(Number.isInteger(e.need) && e.need >= 5 && e.need <= 500)) return toast('개수는 5에서 500 사이로 정해 주세요');
    if (!await act('wish', e, '소원을 정했어요')) return;
  }
  edit = null; sure = ''; render(); scrollTo(0, 0);
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && S) load(); });
(async () => {
  cfg = await config();
  if (!cfg.url) { $('#app').innerHTML = `<div class="login"><p>${MSG[cfg.why] || MSG.server}</p></div>`; return; }
  // Google에서 돌아올 때 주소에 실린 실패 이유
  const back = new URLSearchParams(location.search), why = back.get('error') && (back.get('error_code') || back.get('error'));
  sb = createClient(cfg.url, cfg.key, { auth: { flowType: 'pkce' } });
  const t = await jwt();
  if (why || back.get('code')) history.replaceState(null, '', '/phone');
  try { google = !!(await (await fetch(cfg.url.replace(/\/$/, '') + '/auth/v1/settings', { headers: { apikey: cfg.key } })).json()).external.google; } catch { if (!t) return login(MSG.net); google = true; }
  pm = !t && (!!ptk || !google);
  if (t || pm) return load();
  login(!why ? (back.get('code') ? '로그인을 마치지 못했어요. 다시 해 주세요' : '') : why === 'signup_disabled' ? '처음 들어오는 계정이라 막혔어요. Supabase에서 새 가입을 잠시 켜 주세요' : why === 'access_denied' ? '로그인을 취소했어요' : '로그인하지 못했어요. 다시 해 주세요');
})();
