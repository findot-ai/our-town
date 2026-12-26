import { TR, TK, beastV, fitV, iconV, iso, model, sky } from './engine.js';
import { FLAKES, gift, LIGHTS, LOOK, SNOW, hat } from './season.js';
import { COUNT, card as isCard, UNITS, again, ask, keep, cards, letter, math, test, subs } from './learn.js';
import { MAX, callers, count, friend, friendV, rare } from './friends.js';
import { NEAR, PARTY, night, party, village, white } from './party.js';
import { bed, cues, hello as hello2 } from './talk.js';
import { cheer, face, mood, sync, tick as live, world } from './life.js';
import { mount, update } from './live.js';
import * as walk from './walk.js';
import { DOT, dot, drawDone, drawInk, drawLinks, drawPen, drawRoad, trace } from './lines.js';
import { ORDER, fine } from './more.js';
import { WHEEL, daily, slice, turn, wheel } from './play.js';
import { WK, label, load as ink, makeWrite, pic, stageOf, told, under, word } from './write.js';
import { PZ, SCENE, drawScene, drawShade, make } from './puzzle.js';
import { NAME, icon, link as sky7, read as readSky, wet } from './weather.js';
import { connect } from './rt.js';
import { config, esc, level, rpc, has, trim } from './api.js';

const $ = (s) => document.querySelector(s), $$ = (s) => [].slice.call(document.querySelectorAll(s));
const mem = {
  get(k) { try { return localStorage.getItem('town.' + k) || ''; } catch (e) { return ''; } },
  set(k, v) { try { localStorage.setItem('town.' + k, v); } catch (e) { /* 저장 공간 없음 */ } }
};
let cfg = {}, tok = mem.get('token'), S = null, rt = null, room = '', view = 'home', kid = 0, page = 0, who = 0, wait = false, num = '', mode = '', pick = 0, sel = '', shop = 0, G = null, spin = 0, gt = 0, mt = '', ps = null, np = 0, stop = false;
let off = Number(mem.get('off')) || 0; // 서버 시계와의 차이(초)
try { S = JSON.parse(mem.get('state')); } catch (e) { S = null; }
if (!tok || (S && !S.flow)) S = null; // 예전 모양으로 저장된 내용은 버린다

const WD = ['일', '월', '화', '수', '목', '금', '토'];
const K = () => S.kids[kid], T = (k) => TR[k.tribe || 'dino'];
const tk = (k, n) => `<i class="tk"><svg viewBox="0 0 40 40">${T(k).ic}</svg></i>${n === undefined ? k.bal : n}`;
const rank = (k) => T(k).rank[Math.max(0, level(k).n - 1)];
const left = (k) => k.tasks.filter((t) => !t.st).length;
const cur = (id) => S.wishes.filter((w) => w.kid === id && (w.st === 'on' || w.st === 'win'))[0];

/* 소리: 첫 터치 뒤에 풀린다 */
const AC = window.AudioContext || window.webkitAudioContext;
let ac = null, chime = null;
function unlock() {
  if (!AC) return;
  if (!ac) {
    ac = new AC();
    fetch('/chime.wav').then((r) => r.arrayBuffer()).then((b) => ac.decodeAudioData(b, (x) => { chime = x; }, () => {})).catch(() => {});
  }
  if (ac.state !== 'running') ac.resume();
}
document.addEventListener('touchend', unlock);
document.addEventListener('click', unlock);
const ding = () => { if (ac && chime) { const s = ac.createBufferSource(); s.buffer = chime; s.connect(ac.destination); s.start(0); } };
// 글자 소리(파닉스)는 녹음한 파일을 쓴다. 파일이 없거나 늦으면 건너뛰고 낱말만 읽는다
const PH = {};
let run = 0;
function loadSounds(l) {
  l.forEach((c) => { if (!PH[c]) fetch(`/phonics/${c.toLowerCase()}.mp3`).then((r) => { if (!r.ok) throw r; return r.arrayBuffer(); }).then((b) => { if (ac) ac.decodeAudioData(b, (x) => { PH[c] = x; }, () => {}); }).catch(() => {}); });
}
function sound(c, times, word, wait) {
  const me = ++run;
  if (window.speechSynthesis) speechSynthesis.cancel();
  const one = (n) => { if (me !== run || !Q) return; const b = PH[c]; if (!b || !ac || !n) { if (word) say(word, true); return; } const s = ac.createBufferSource(); s.buffer = b; s.connect(ac.destination); s.start(0); setTimeout(() => one(n - 1), (b.duration + .25) * 1000); };
  setTimeout(() => one(times), wait || 0);
}
function say(t, en) {
  run++;
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(t);
  u.lang = en ? 'en-US' : 'ko-KR'; u.rate = en ? .8 : .9;
  speechSynthesis.speak(u);
}
let tt = 0;
function hush() { clearTimeout(tt); $('#toast').className = ''; }
function toast(t) { $('#toast').textContent = t; $('#toast').className = 'on'; clearTimeout(tt); tt = setTimeout(() => { $('#toast').className = ''; }, 3000); }

/* 화면 조각 */
const seg = (list, on, a) => `<div class="seg ${list.length > 3 ? 'many' : ''}">${list.map((x, i) => `<button data-${a}="${i}" class="${i === on ? 'on' : ''}">${esc(x)}</button>`).join('')}</div>`;
const bar = (v) => `<div class="bar"><i style="width:${Math.round(v * 100)}%"></i></div>`;
const scene = (i, c) => `<div class="scene ${c || ''}" data-i="${i}"><canvas class="land"></canvas><canvas class="pet"></canvas></div>`;
const grad = (k) => { const t = tone(k); return `background:linear-gradient(${t.bg[0]},${t.bg[1]});color:${t.dark ? '#fff' : '#14304a'}`; };
const now = () => { const d = new Date(); return { t: d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2), d: `${d.getMonth() + 1}월 ${d.getDate()}일 ${WD[d.getDay()]}요일` }; };

const tabs = () => [['home', '홈'], ['cal', '일정'], ['todo', '할 일'], ['town', '마을'], ['meet', '약속'], ['learn', '배우기'], ['wish', '소원']].filter((x) => has(S, x[0]));
const V = {
  home() {
    const w = cur(null), n = now();
    const s = S.season, g = days()[0], c = g && (!s || g.n < s.left) ? `${esc(g.title)} ${g.n ? `D-${g.n}` : '오늘!'}` : s ? (s.left > 0 ? `${s.name}까지 ${s.left}일` : LOOK[s.id].open) : '';
    return `${s ? LIGHTS : ''}<div class="top"><b id="clock">${n.t}</b><span id="date">${n.d}</span>${outside()}${c ? `<b class="dd">${c}</b>` : ''}</div>
<div class="cards">${S.kids.map((k, i) => { const x = cur(k.id), l = left(k); return `<button class="kc" data-go="${i}" style="${grad(k)}">${s && !air() ? FLAKES : ''}<span class="r"><b class="nm">${esc(k.name)}</b><span class="n">${tk(k)}</span></span>${scene(i)}${over2(k)}
<span class="ft"><b>${!k.tasks.length ? '오늘은 할 일이 없어요' : l ? `할 일 ${l}개 남음` : '오늘 할 일 끝!'}</b>${x ? `<span class="wl"><span>${esc(x.title)}</span><span>${x.got}/${x.need}</span></span>${bar(x.got / x.need)}` : '<span class="wl"><span>소원을 정해 볼까요?</span></span>'}</span></button>`; }).join('')}</div>
<div class="fr">${has(S, 'cal') ? `<button class="fw" data-v="cal">${plan()}</button>` : ''}${slot() && !flowEnd(slot()) ? flowCell(slot()) : has(S, 'meet') ? `<button class="fw" data-v="meet">${soon()}</button>` : ''}<button class="fw" data-v="wish">${w ? `<span class="r"><b class="el">가족 소원 · ${esc(w.title)}</b><span>${w.got}/${w.need}</span></span>${bar(w.got / w.need)}` : '<b>우리 가족 소원을 정해 볼까요?</b>'}</button></div>`;
  },
  todo() {
    const k = K(), per = k.big ? 6 : 3, pages = Math.max(1, Math.ceil(k.tasks.length / per));
    page = Math.min(page, pages - 1);
    const list = k.tasks.slice(page * per, page * per + per);
    const st = (t) => (t.st === 'ok' ? '<span class="ok">다 했어요</span>' : t.st ? '<span class="wt">부모님 확인 중</span>' : `<button class="do" data-done="${t.id}">다 했어요!</button>`);
    return `<div class="top">${seg(S.kids.map((x) => x.name), kid, 'kid')}<span class="r">${slot() ? `<button class="w" data-v="flow">${FN[slot()]}</button>` : ['am', 'pm'].some((s) => S.flow[s] && S.flow[s].kids[k.id]) ? '<button class="w" data-fw="1">순서 보기</button>' : ''}<span class="n big">${tk(k)}</span></span></div>
${!list.length ? `<div class="none"><b>오늘은 할 일이 없어요</b></div>` : k.big ? `<div class="list">${list.map((t) => `<div class="li ${t.st ? 'fin' : ''}"><canvas class="ic" data-ic="${t.icon}"></canvas><span><b>${esc(t.title)}</b><small>${tk(k, '+' + t.stars)}${t.chk ? ' · 부모님 확인' : ''}</small></span>${st(t)}</div>`).join('')}</div>`
    : `<div class="big3">${list.map((t) => `<div class="bc ${t.st ? 'fin' : ''}"><button class="sp" data-say="${esc(t.title)}"><canvas class="ic" data-ic="${t.icon}"></canvas><b>${esc(t.title)}</b><small>눌러서 듣기</small></button><small class="n">${tk(k, '+' + t.stars)}</small>${st(t)}</div>`).join('')}</div>`}
${pages > 1 ? `<div class="pg"><button data-pg="-1" ${page ? '' : 'disabled'}>이전</button><b>${page + 1} / ${pages}</b><button data-pg="1" ${page < pages - 1 ? '' : 'disabled'}>다음</button></div>` : ''}`;
  },
  town() {
    const k = K(), l = level(k);
    if (!k.tribe) return V.tribe();
    return `<div class="town" style="${grad(k)}"><div class="sky">${sky(k.tribe)}${under2(k)}${S.season && !air() ? SNOW : ''}</div><div class="top">${seg(S.kids.map((x) => x.name), kid, 'kid')}<span class="r"><span class="have n">${tk(k)}</span><button class="w" data-v="tribe">종족 바꾸기</button></span></div>${mode && mode !== 'chat' ? '' : chip(k) + '<button class="chp gt" data-v="trip"><i>🚌</i>놀러 가기</button>'}${scene(kid, mode && mode !== 'chat' ? 'xl up' : 'xl')}${over2(k)}
${mode === 'chat' && H ? `<div class="lv tk1">${talkBox()}</div>` : mode ? panel(k) : `<div class="lv"><span class="r"><b>${l.n ? `Lv.${l.n} ${rank(k)}` : '이제 막 시작했어요'}</b><span>${openable(k) ? `<button class="go gf" data-gift="${k.id}">선물 열기</button>` : ''}${boxFull(k) ? '<button class="go gf" data-bo="1">상자 열기</button>' : ''}${strolls(k) ? '<button class="go wb" data-wa="1">마을 산책</button>' : ''}${can(k) ? `<button class="go pb" data-v="play">오늘의 놀이${more(k) ? ` ${more(k)}` : ''}</button>` : ''}<button class="go" data-m="shop">건물 짓기</button></span></span>${bar(l.to ? (k.total - l.from) / (l.to - l.from) : 1)}<small>${k.grow ? `${T(k).tk} ${k.grow - k.total}개를 더 모으면 땅이 넓어져요` : l.to ? `다음 레벨까지 ${T(k).tk} ${l.to - k.total}개` : '마을이 끝까지 자랐어요'} · 지금까지 ${k.total}개 · 친구 ${count(k)}마리${ready(k) || !walk.can() ? '' : ` · 건물 ${NEED - k.builds.length}개를 더 지으면 마을 산책`}</small></div>`}</div>`;
  },
  play() {
    const k = K(), p = k.play, t = T(k).tk, l = left(k), n = has(S, 'learn') ? subs(k).filter((x) => !L().today[x]).length : 0;
    if (G && G.k === 'quiz') return quizDay();
    if (G) return roulette();
    const card = (e, h, s, b) => `<div><h2>${h}</h2><span class="em">${e}</span><p>${s}</p>${b}</div>`, sum = (a) => a.reduce((x, y) => x + y, 0);
    return `<div class="top">${seg(S.kids.map((x) => x.name), kid, 'kid')}<span class="r"><span class="n big">${tk(k)}</span><button class="w" data-v="town">마을로</button></span></div>
<div class="pl">${card('💡', '오늘의 퀴즈', '세 문제를 풀어요. 한 번에 맞힌 만큼 받아요', p.quiz ? `<span class="ok">${p.quiz}개 받았어요</span>` : '<button class="do" data-py="quiz">퀴즈 풀기</button>')}
${card('🎡', '오늘의 룰렛', p.all ? '할 일을 다 해서 두 번 돌릴 수 있어요' : '하루 한 번. 할 일을 다 하면 한 번 더!', p.left ? `<button class="do" data-py="spin">룰렛 돌리기${p.left > 1 ? ' 2번' : ''}</button>` : `<span class="ok">${sum(p.spin)}개 받았어요</span>`)}
${l || !n ? card('✅', '할 일', l ? `${l}개가 남았어요` : '오늘 할 일이 끝났어요', l ? '<button class="do" data-v="todo">하러 가기</button>' : '<span class="ok">다 했어요</span>') : card('📖', '배우기', `과목마다 1개씩, ${n}개를 더 받을 수 있어요`, '<button class="do" data-v="learn">하러 가기</button>')}</div>
<p class="pn">놀이로 받은 ${t}${josa(t)} 마을을 지을 때 써요. 소원은 할 일과 배우기로 채워요.</p>`;
  },
  tribe() {
    const k = K();
    return `<div class="top">${seg(S.kids.map((x) => x.name), kid, 'kid')}<b class="ti">${esc(k.name)}, 어느 종족으로 살까?</b></div>
<div class="tr4">${TK.map((x) => { const t = TR[x]; return `<button data-tribe="${x}" class="${k.tribe === x ? 'on' : ''}" style="background:linear-gradient(${t.bg[0]},${t.bg[1]});color:${x === 'forest' ? '#14304a' : '#fff'}"><b>${t.n}</b><small>${t.land}</small><canvas class="ic" data-pet="${x}"></canvas><span class="n"><i class="tk"><svg viewBox="0 0 40 40">${t.ic}</svg></i>${t.tk}</span><em>${k.tribe === x ? '지금 우리 종족' : '고르기'}</em></button>`; }).join('')}</div><p class="hint">언제든 바꿀 수 있어요. 모은 스티커와 레벨은 그대로예요.</p>`;
  },
  wish() {
    const p = S.kids.map((k) => ({ id: k.id, n: k.name })).concat([{ id: null, n: '우리 가족' }]), ask = S.wishes.filter((w) => w.st === 'ask');
    return `<form class="wf" id="wf">${seg(p.map((x) => x.n), who, 'who')}<input id="wi" maxlength="20" placeholder="이루고 싶은 소원" aria-label="소원" autocomplete="off"><button>소원 보내기</button></form>
<div class="w3">${p.map((x) => { const w = cur(x.id), C = 2 * Math.PI * 80; return `<div><b>${esc(x.n)}</b>${w ? `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="80" fill="none" stroke="#dfeaf0" stroke-width="20"/><circle cx="100" cy="100" r="80" fill="none" stroke="${w.st === 'win' ? '#1c7d45' : '#e2a100'}" stroke-width="20" stroke-dasharray="${C * w.got / w.need} ${C}" transform="rotate(-90 100 100)"/><text x="100" y="110" text-anchor="middle" font-size="50" font-weight="700" fill="#14304a">${w.got}</text><text x="100" y="138" text-anchor="middle" font-size="20" fill="#14304a">/ ${w.need}</text></svg><strong>${esc(w.title)}</strong><small>${w.st === 'win' ? '다 모았어요! 부모님께 말해요' : `${w.need - w.got}개 남았어요`}</small>` : '<strong class="no">아직 소원이 없어요</strong>'}</div>`; }).join('')}</div>
<div class="as"><b>기다리는 소원</b>${ask.length ? ask.slice(0, 3).map((w) => `<span>${esc(w.title)}</span>`).join('') + (ask.length > 3 ? `<b>+${ask.length - 3}</b>` : '') : '<em>없어요</em>'}<small>부모님이 개수를 정하면 시작해요</small></div>`;
  },
  meet() {
    const l = today(), pages = Math.max(1, Math.ceil(l.length / 4)), m = picked(), log = S.logs.slice(0, 3);
    page = Math.min(page, pages - 1);
    return `<div class="top"><b class="ti">우리 약속</b><span>${S.times ? `지금까지 함께한 약속 ${S.times}번` : ''}</span></div>
${!m ? `<div class="mb none"><span><b>오늘은 약속이 없어요</b><small>${next() || '부모님 폰에서 함께할 시간을 정해요'}</small></span></div>` : `<div class="mb"><div class="ml">${l.slice(page * 4, page * 4 + 4).map((x) => `<button data-mt="${x.id}" class="${x.id === m.id ? 'on' : ''}"><b>${esc(x.title)}</b><small>${x.done ? '함께했어요' : hm(x.start)}</small></button>`).join('')}${pages > 1 ? `<button class="mo" data-pg="${page < pages - 1 ? 1 : -page}">${page < pages - 1 ? '다음 약속' : '처음으로'}</button>` : ''}</div>
<div class="md"><div class="mh"><canvas class="ic" data-ic="${m.icon}"></canvas><span><b>${esc(m.title)}</b><small>${hm(m.start)} · ${m.mins}분${m.stars ? ` · 스티커 ${m.stars}개` : ''}</small></span></div>${m.done ? after(m) : `<p>누가 함께하나요?</p><div class="pp">${ppl(m.who).map((x) => `<button data-ps="${x.id}" class="${going(m).indexOf(x.id) < 0 ? '' : 'on'}">${esc(x.name)}</button>`).join('')}</div><button class="do" data-goes="${m.id}" ${going(m).length ? '' : 'disabled'}>시작하기</button>`}</div></div>`}
<div class="lg"><b>지난 약속</b>${log.length ? log.map((x) => { const t = ppl(x.who).map((p) => x.notes[p.id]).filter(Boolean).join(', '); return `<span><b>${esc(x.title)}</b><small>${x.day === S.day ? '오늘' : x.day.split('-').slice(1).map(Number).join('/')}${t ? ' · ' + esc(t) : ''}</small></span>`; }).join('') : '<small>함께한 약속이 여기에 쌓여요</small>'}</div>`;
  }
};

/* 오늘의 놀이. G가 있으면 하는 중. 답은 여기서 보고, 하루 한 번과 룰렛 결과는 서버가 정한다 */
const can = (k) => has(S, 'play') && !!k.play;
const more = (k) => (k.play.quiz ? 0 : 1) + k.play.left;
const josa = (w) => ((w.charCodeAt(w.length - 1) - 44032) % 28 ? '은' : '는');
const loud = () => K().lv < 10;
const saySum = () => { const q = G.l[G.i]; say(`${q.q} ${q.o.map((x) => x.t).join(', ')}`); };
function play(w) {
  const k = K();
  G = w === 'quiz' ? { k: w, l: daily(S.day, kid, k.lv), i: 0, good: 0, bad: [], ok: false } : { k: w, n: 0 };
  hush(); render(); if (w === 'quiz' && loud()) saySum();
}
const leave = () => { clearTimeout(gt); spin = 0; G = null; };
function quizDay() {
  const k = K(), q = G.l[G.i], back = '<button class="cl" data-py="out">그만하기</button>';
  if (G.end) return `<div class="rs"><h1>오늘의 퀴즈 끝!</h1><p>세 문제 중 <b>${G.good}개</b>를 한 번에 맞혔어요</p><p>${T(k).tk} ${k.play.quiz}개를 받았어요</p><button class="do" data-py="out">좋아요!</button></div>`;
  return `<div class="top"><b class="ti">오늘의 퀴즈</b><div class="dt">${G.l.map((x, i) => `<i class="${i < G.i || (G.ok && i === G.i) ? 'on' : i === G.i ? 'nw' : ''}"></i>`).join('')}</div>${loud() ? '<button class="cl" data-py="say">문제 듣기</button>' : ''}${back}</div>
<div class="py"><h2>${q.q}</h2><div class="o3">${q.o.map((o, i) => `<button data-pa="${i}" class="${o.e ? '' : 'tx0'} ${G.ok && o.r ? 'yes' : G.bad.indexOf(i) >= 0 ? 'no' : ''}">${o.e ? `<span class="em">${o.e}</span>` : ''}${o.t}</button>`).join('')}</div><div class="pf"><p>${G.ok ? q.h : G.bad.length ? '다시 골라 볼까요?' : ''}</p>${G.ok ? `<button class="do" data-py="next">${G.i < 2 ? '다음' : '끝내기'}</button>` : ''}</div></div>`;
}
function reply(i) {
  const q = G.l[G.i];
  if (G.ok || G.bad.indexOf(i) >= 0) return;
  if (!q.o[i].r) { G.bad.push(i); render(); if (loud()) say('다시 골라 볼까?'); return; }
  if (!G.bad.length) G.good++;
  G.ok = true; ding(); render(); if (loud()) say(`맞았어! ${q.h}`);
}
function nextQ() {
  if (G.i < 2) { G.i++; G.bad = []; G.ok = false; render(); if (loud()) saySum(); return; }
  act('quiz', { kid: K().id, good: G.good }, () => { if (G) G.end = true; });
}
function roulette() {
  const k = K(), t = T(k).tk, busy = spin === 1, won = G.n && !busy;
  return `<div class="top"><b class="ti">오늘의 룰렛</b><button class="cl" data-py="out" ${busy ? 'disabled' : ''}>다른 놀이</button></div>
<div class="wh"><div class="wr"><div class="rot still" style="-webkit-transform:rotate(${G.n ? G.deg : 0}deg);transform:rotate(${G.n ? G.deg : 0}deg)">${wheel(T(k))}</div><svg class="pt" viewBox="0 0 64 64"><path d="M8 6h48L32 60z" fill="#14304a" stroke="#fff" stroke-width="4" stroke-linejoin="round"/></svg></div>
<div class="wt2">${busy ? '<h1>두근두근!</h1><p>어디에서 멈출까요?</p>' : won ? `<h1>${t} ${G.n}개!</h1><p>${k.play.left ? '한 번 더 돌릴 수 있어요' : k.play.all ? '내일 또 만나요' : '할 일을 다 하면 한 번 더 돌려요'}</p>` : `<h1>무엇이 나올까요?</h1><p>빈칸은 없어요. ${t} 1개부터 5개까지!</p>`}
${busy || k.play.left ? `<button class="do" data-py="go" ${busy ? 'disabled' : ''}>${won ? '한 번 더!' : '돌리기'}</button>` : ''}${won ? '<button class="cl" data-v="town">마을로 가기</button>' : ''}</div></div>`;
}
function roll() {
  const k = K();
  act('spin', { kid: k.id, c: k.play.spin.length }, (r) => {
    const n = r.kids.filter((x) => x.id === k.id)[0].play.spin.slice(-1)[0], from = G.n ? G.deg % 360 : 0;
    // 화면을 한 번만 바꿔 두고 도는 동안에는 다시 그리지 않는다
    G.n = n; G.deg = from; spin = 1; render(true);
    const e = $('.rot'); G.deg = turn(slice(n, Math.random()), Math.random());
    setTimeout(() => { e.className = 'rot'; e.style.webkitTransform = e.style.transform = `rotate(${G ? G.deg : 0}deg)`; }, 60);
    gt = setTimeout(() => { spin = 0; ding(); render(true); say(`${T(K()).tk} ${n}개!`); }, 4400);
  });
}

/* 가족 캘린더와 날씨. C는 일정, W는 날씨, cd는 고른 날 */
let C = JSON.parse(mem.get('cal') || 'null'), W = JSON.parse(mem.get('sky') || 'null'), cd = 0, seen = '', calBad = false;
const day = (n) => new Date(Date.parse(S.day + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const dn = (d) => WD[new Date(d + 'T00:00:00Z').getUTCDay()];
const md = (d) => d.split('-').slice(1).map(Number).join('월 ') + '일';
const on = (d) => (C && S.out.cal ? C.list.filter((e) => e.from <= d && e.to >= d) : []);
const days = () => (C && S.out.cal ? C.dday.map((x) => ({ title: x.title, n: Math.round((Date.parse(x.day) - Date.parse(S.day)) / 864e5) })).filter((x) => x.n >= 0) : []);
// 6시간 넘게 못 받은 날씨는 보여 주지 않는다
const fresh = () => (W && S.out.at && W.at === S.out.at.join() && sec() - W.got < 21600 && W.days.some((x) => x.d === S.day) ? W : null);
const hour = () => Math.floor(kst().min / 60);
const ap = (h) => `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}시`;
const when = (e, d) => (!e.at ? (e.from === e.to ? '하루 종일' : `${md(e.from)}부터 ${md(e.to)}까지`) : e.from < d ? '이어지는 일정' : hm(e.at));
function outside() {
  const w = fresh(), t = w && w.days.filter((x) => x.d === S.day)[0];
  return w ? `<button class="wx" data-v="cal">${icon(w.k)}<b>${w.t}°</b><small>${wet(w, S.day, hour()) ? '<em>우산 챙기기</em>' : NAME[w.k]}<br>${t.lo}° / ${t.hi}°</small></button>` : '';
}
function plan() {
  const n = kst().min, l = on(S.day), e = l.filter((x) => !x.at || x.from < S.day || mins(x.at) >= n - 30), x = e.filter((y) => y.at)[0] || e[0];
  if (!S.out.cal) return '<b>가족 일정</b><small class="el">부모님 폰에서 연결해요</small>';
  if (x) return `<b class="el">${esc(x.title)}</b><small class="el">오늘 ${when(x, S.day)}${e.length > 1 ? ` · 모두 ${e.length}개` : ''}</small>`;
  if (!C) return `<b>가족 일정</b><small class="el">${calBad ? '캘린더를 읽지 못했어요' : '일정을 불러오는 중이에요'}</small>`;
  // 오늘 남은 일정이 없으면 2주 안의 다음 일정
  const y = C.list.filter((q) => q.from > S.day)[0];
  return `<b class="el">${y ? esc(y.title) : l.length ? '오늘 일정이 끝났어요' : '오늘은 일정이 없어요'}</b><small class="el">${y ? `${y.from === day(1) ? '내일' : `${Number(y.from.slice(8))}일 ${dn(y.from)}요일`} ${when(y, y.from)}` : '2주 안에 다른 일정이 없어요'}</small>`;
}
V.cal = () => {
  const w = fresh(), d = day(cd), l = on(d), pages = Math.max(1, Math.ceil(l.length / 4)), g = days().slice(0, 2);
  page = Math.min(page, pages - 1);
  const hs = w ? w.hours.filter((x) => x.d === d && [8, 11, 14, 17, 20].indexOf(x.h) >= 0) : [];
  return `<div class="top"><b class="ti">가족 일정</b><span class="r">${g.map((x) => `<b class="dd">${esc(x.title)} ${x.n ? `D-${x.n}` : '오늘!'}</b>`).join('')}</span></div>
<div class="cl2"><div class="c1"><h2>${cd ? '' : '오늘 · '}${md(d)} ${dn(d)}요일</h2>${hs.length ? `<div class="hs">${hs.map((x) => `<span><small>${ap(x.h)}</small>${icon(x.k)}<b>${x.t}°</b><small class="${x.p >= 50 ? 'wp' : ''}">비 ${x.p}%</small></span>`.replace('비 ', x.k === 'snow' ? '눈 ' : '비 ')).join('')}</div>` : ''}
<div class="ev">${!S.out.cal ? '<p>부모님 폰의 설정에서 가족 캘린더를 연결하면 여기에 보여요</p>' : l.length ? l.slice(page * 4, page * 4 + 4).map((e) => `<div><small>${when(e, d)}</small><b class="el">${esc(e.title)}</b>${e.where ? `<small class="el">${esc(e.where)}</small>` : ''}</div>`).join('') : `<p>${C ? '일정이 없어요' : calBad ? '캘린더를 읽지 못했어요. 2분마다 다시 읽어 볼게요' : '일정을 불러오는 중이에요'}</p>`}</div>
${pages > 1 ? `<button class="cl" data-pg="${page < pages - 1 ? 1 : -page}">${page < pages - 1 ? `일정 ${l.length - page * 4 - 4}개 더 보기` : '처음으로'}</button>` : ''}${calBad && C ? '<small class="bad">캘린더를 새로 읽지 못해 지난번 내용을 보여 주고 있어요</small>' : ''}</div>
<div class="c2">${[0, 1, 2, 3, 4, 5, 6].map((i) => { const y = day(i), z = on(y), k = w && w.days.filter((x) => x.d === y)[0]; return `<button data-cd="${i}" class="${i === cd ? 'on' : ''}"><b>${i ? dn(y) : '오늘'}<small>${Number(y.slice(8))}일</small></b>${k ? `${icon(k.k)}<small class="tp">${k.lo}°<br>${k.hi}°</small>` : ''}<span class="el">${z.length ? esc(z[0].title) : S.out.cal && C ? '<i>일정 없음</i>' : ''}</span>${z.length > 1 ? `<em>+${z.length - 1}</em>` : ''}</button>`; }).join('')}</div></div>`;
};
let skyAt = 0, calAt = 0;
function gather() {
  if (!S || !S.out || !tok || !cfg.url) return;
  const k = JSON.stringify([S.out.cal, S.out.at]), n = Date.now();
  if (k !== seen) { seen = k; skyAt = calAt = 0; }
  if (S.out.at && n - skyAt > 18e5) {
    skyAt = n; const at = S.out.at.join();
    fetch(sky7(S.out.at)).then((r) => { if (!r.ok) throw r; return r.json(); }).then((j) => { W = readSky(j); W.at = at; W.got = sec(); mem.set('sky', JSON.stringify(W)); render(); bell(); }).catch(() => { skyAt = n - 18e5 + 12e4; });
  }
  if (S.out.cal && n - calAt > 6e5) {
    calAt = n; const v = S.out.cal;
    fetch('/cal', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: tok }) }).then((r) => r.json()).then((j) => { if (!S || S.out.cal !== v) return; calBad = !!j.err; if (j.err) calAt = n - 6e5 + 12e4; else { C = j; mem.set('cal', JSON.stringify(j)); } render(); }).catch(() => { calBad = true; calAt = n - 6e5 + 12e4; });
  }
}
/* 아침 우산 알림: 정한 시각부터 1시간 동안, 저녁 8시까지 비나 눈 소식이 있을 때만 */
let umb = mem.get('umb') || '', umbSaid = '';
const took = () => (umb.slice(0, 10) === S.day ? umb.slice(10) : '');
function rainy() {
  if (!S || !S.out || !S.out.alarm || S.run || Q || Z) return null;
  const n = kst(), d = n.min - mins(S.out.alarm), w = fresh(), g = new Date(S.day + 'T00:00:00Z').getUTCDay();
  if (S.day !== n.day || d < 0 || d >= 60 || !w || (!S.out.all && (g === 0 || g === 6)) || took().indexOf('x') >= 0 || S.kids.every((k) => took().indexOf(k.id) >= 0)) return null;
  return wet(w, S.day, hour());
}
const wetText = (r) => `${r.h <= hour() ? '오늘' : `오늘 ${ap(r.h)}부터`} ${r.snow ? '눈' : '비'} 소식이 있어요`;
function umbrella(r) {
  return `<div class="um"><canvas class="ic" data-ic="umb"></canvas><h1>우산 챙겼나요?</h1><p>${wetText(r)}. ${r.snow ? '눈' : '비'} 올 확률 ${r.p}%</p><div class="r">${S.kids.map((k) => `<button class="do" data-um="${k.id}" ${took().indexOf(k.id) >= 0 ? 'disabled' : ''}>${esc(k.name)} ${took().indexOf(k.id) >= 0 ? '완료' : '챙겼어요!'}</button>`).join('')}</div><button class="cl" data-um="x">닫기</button></div>`;
}
// 10분마다 세 번까지 소리로 알린다
function nag() {
  const r = rainy(), f = document.activeElement;
  if (f && f.id === 'wi') return;
  if (r || $('.um')) render();
  if (!r) return;
  const i = Math.floor((kst().min - mins(S.out.alarm)) / 10), k = S.day + i;
  if (i < 3 && umbSaid !== k) { umbSaid = k; ding(); say(`${wetText(r)}. 우산을 챙기세요`); }
}

/* 아침과 저녁 순서. 시작 1시간 전부터 아침은 3시간 뒤까지, 저녁은 자정까지 연다 */
const FN = { am: '아침 순서', pm: '저녁 순서' };
function slot() {
  const n = kst();
  if (!S || !S.flow || S.day !== n.day) return '';
  return ['pm', 'am'].filter((x) => { const f = S.flow[x], d = f && n.min - mins(f.at); return f && f.due && Object.keys(f.kids).length && d >= -60 && (x === 'pm' || d < 180); })[0] || '';
}
const flowKids = (s) => S.kids.filter((k) => S.flow[s].kids[k.id]);
const flowEnd = (s) => flowKids(s).every((k) => S.flow[s].kids[k.id].fin);
V.flow = () => {
  const s = slot(); if (!s) return V.home();
  const f = S.flow[s];
  return `<div class="top"><b class="ti">${FN[s]}</b><span class="r"><button class="cl" data-v="home">홈으로</button></span></div><div class="fz ${flowKids(s).length > 2 ? 'many' : ''}">${flowKids(s).map((k) => {
    const x = f.kids[k.id], t = x.steps[x.n], y = x.steps[x.n + 1];
    return `<div class="fk"><div class="r"><b class="nm">${esc(k.name)}</b><div class="dt">${x.steps.map((_, i) => `<i class="${i < x.n ? 'on' : i === x.n ? 'nw' : ''}"></i>`).join('')}</div></div>${x.fin ? `<canvas class="ic" data-px="b:${k.tribe || 'dino'}"></canvas><h2>다 했어요!</h2><p>${f.stars ? `${T(k).tk} ${f.stars}개를 받았어요` : s === 'am' ? '오늘도 잘 다녀와요' : '잘 자요'}</p>`
      : `<button class="fi" data-say="${esc(t.t)}"><canvas class="ic" data-ic="${t.i}"></canvas><h2>${esc(t.t)}</h2></button><p class="el">${y ? `다음은 ${esc(y.t)}` : '마지막이에요!'}</p><button class="do" data-fs="${k.id}">했어요!</button><button class="bk" data-fb="${k.id}" ${x.n ? '' : 'disabled'}>하나 앞으로</button>`}</div>`;
  }).join('')}</div>`;
};
function flowCell(s) { return `<button class="fw hot" data-v="flow"><b>${FN[s]}</b><small class="el">${flowKids(s).map((k) => { const x = S.flow[s].kids[k.id]; return `${esc(k.name)} ${x.fin ? '끝' : `${x.n}/${x.steps.length}`}`; }).join(' · ')}</small></button>`; }
// 다음 할 것을 읽어 준다. 글을 못 읽는 미취학 아이 것만
const flowSay = (s) => flowKids(s).filter((k) => !k.big && !S.flow[s].kids[k.id].fin).map((k) => { const x = S.flow[s].kids[k.id]; return `${k.name}, ${x.steps[x.n].t}`; }).join('. ');
function flowGo(id, d) {
  const s = slot(), k = s && S.kids.filter((x) => x.id === id)[0]; if (!k) return render();
  act(d, { kid: id, slot: s, n: S.flow[s].kids[id].n }, () => { const x = S.flow[s].kids[id]; if (d === 'back') return; ding(); if (x.fin) say(`${k.name}, 다 했어요!`); else if (!k.big) say(x.steps[x.n].t); });
}

/* 마을의 하루: 바깥 날씨와 시각에 맞춰 마을이 바뀌고, 밤에는 친구들이 잘 준비를 같이 한다 */
// 화면을 미리 볼 때만 쓴다: localStorage['town.look'] = {"wx":"snow","t":-2,"min":1200,"ev":"cake","rare":1}
const peek = (() => { try { return JSON.parse(mem.get('look') || '{}') || {}; } catch (e) { return {}; } })();
const clock = () => (peek.min === undefined ? kst().min : peek.min);
const air = () => { if (peek.wx) return { k: peek.wx, t: peek.t === undefined ? 12 : peek.t, days: [], hours: [] }; return fresh(); };
let trip = '', H = null; // 놀러 간 마을, 지금 나누는 이야기
const place = () => { if (!trip) return null; if (trip.slice(0, 2) === 'n-') return village(trip.slice(2), S.day, K().steps); return S.kids.filter((k) => k.id === trip && k.tribe && k !== K())[0] || null; };
const here = () => (view === 'visit' && place()) || K();
const kof = (e) => (e.getAttribute('data-i') === 'v' ? place() : S.kids[e.getAttribute('data-i')]);
const live2 = () => view === 'town' || view === 'visit';
// 잘 준비. 저녁 순서가 있으면 그것을, 없으면 이 닦기와 정리를 챙긴다
let chores = mem.get('bed') || '';
const JOB = { bath: '🦷', toy: '🧸', bag: '🎒', wear: '👕', book: '📖', tub: '🛁', wash: '💦', pen: '✏️', wc: '🚽', bed: '😴' };
function bedOf(k) {
  const n = clock(), f = slot() === 'pm' && S.flow.pm.kids[k.id];
  if (n < 360) return { list: [], step: null, done: 1 };
  if (n < (f ? 1020 : 1170)) return null;
  let l;
  if (f) l = f.steps.map((x, i) => ({ t: x.t, i: x.i, by: 'flow', done: f.fin || i < f.n }));
  else l = [['이 닦기', 'bath', /이 ?닦|양치/], ['장난감 정리', 'toy', /정리|치우/]].map((q) => { const t = k.tasks.filter((x) => q[2].test(x.title))[0]; return t ? { t: t.title, i: q[1], by: 'task', id: t.id, chk: t.chk, done: !!t.st } : { t: q[0], i: q[1], by: 'me', done: chores.indexOf(S.day + k.id + q[1]) >= 0 }; });
  const step = l.filter((x) => !x.done)[0] || null; if (step) step.e = JOB[step.i] || '🌙';
  return { list: l, step, done: step ? l.filter((x) => x.done).length / l.length : 1 };
}
const bare = (k) => { const d = deco(k), b = boxAt(k, d); return { d, b, full: [d.tree, d.gift, b].filter((q) => q).map((q) => q.join()) }; };
function env(k) {
  const w = air(), n = clock(), wet1 = w && ['rain', 'storm', 'snow', 'fog'].indexOf(w.k) >= 0 ? w.k : w ? w.k : '', nt = night(n, Number(S.day.slice(5, 7)) - 1), bed = bedOf(k.nb ? K() : k), d = deco(k);
  const c = { wx: wet1, t: w ? w.t : 15, night: nt, snow: !!d.snow, bed: !!bed, feel: w && w.t >= 30 ? 'hot' : w && w.t <= 0 ? 'cold' : '', rare: k.tribe ? (peek.rare ? 99 + peek.rare : rare(k, S.day)) : -1, callers: k.tribe ? callers(k, S.day) : [] };
  if (bed) { c.job = bed.step ? bed.step.i : 'bed'; c.asleep = bed.done === 1 ? count(k) : Math.floor(bed.done * count(k)); }
  let ev = k.tribe && !bed ? party(k, c, S.day, n, peek.ev) : null;
  if (ev) { const s = spotOf(k, ev); if (s) { ev = Object.assign({}, ev, s); } else ev = null; }
  c.ev = ev;
  if (view === 'visit' && k === place()) { const m = K(), o = callers(m, S.day); c.guests = [{ id: 'g0', guest: 1, pet: 1, w: m.tribe, l: level(m).n, i: 0 }, { id: 'g1', guest: 1, w: m.tribe, i: 0 }, { id: 'g2', guest: 1, w: m.tribe, i: m.builds.length > 1 ? 2 : o[0] }].filter((g) => !friend(g.w, g.i).fly || g.pet); }
  return c;
}
// 이벤트가 열릴 칸과 주인공. 넓게 빈 자리를 고른다
function spotOf(k, ev) {
  const f = isFree(k), b = bare(k), ok = (x, y) => f(x, y) && b.full.indexOf(x + ',' + y) < 0, P = PARTY[ev.t], l = [], m = (k.land - 1) / 2, walkers = [];
  for (let i = 0; i < count(k); i++) if (!friend(k.tribe, i).fly) walkers.push(i);
  const star = walkers[ev.r % walkers.length], r = { star, name: friend(k.tribe, star).name };
  if (P.how === 'fire') { const h = k.builds.filter((x) => !fine(x.i)); if (!h.length) return null; const q = h[ev.r % h.length]; r.spot = [q.x, q.y]; return r; }
  for (let x = 0; x < k.land; x++) for (let y = 0; y < k.land; y++) if (ok(x, y)) { let n = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if ((i || j) && ok(x + i, y + j)) n++; l.push([x, y, n - (Math.abs(x - m) + Math.abs(y - m)) * .6]); }
  if (l.length < 5) return null;
  l.sort((p, q) => q[2] - p[2]); r.spot = P.how === 'ring' ? l[0].slice(0, 2) : [0, 0]; return r;
}
const evName = (ev) => PARTY[ev.t].n.replace('@', ev.name);
const propOf = (e) => (e.ev && PARTY[e.ev.t].p ? { p: PARTY[e.ev.t].p, x: e.ev.spot[0], y: e.ev.spot[1] } : null);
// 바뀌면 다시 그려야 하는 것
const sign2 = () => (S && S.kids && S.day ? (['home', 'town', 'visit'].indexOf(view) < 0 ? '' : (view === 'home' ? S.kids : [here()]).map((k) => { const e = env(k); return [e.wx, e.night, e.snow, e.asleep, e.job, e.rare, e.ev && e.ev.id + e.ev.spot].join(); }).join('|')) : '');
// 하늘빛과 내리는 것
function tone(k) {
  const w = air(), nt = night(clock(), Number(S.day.slice(5, 7)) - 1), r = w && (w.k === 'rain' || w.k === 'storm' || w.k === 'fog'), t = T(k);
  return { fall: w ? (w.k === 'storm' ? 'rain' : w.k === 'rain' || w.k === 'snow' ? w.k : '') : '', night: nt, wet: r, bg: nt ? ['#081029', '#2b3f73'] : r ? (k.tribe === 'forest' ? ['#8ba3b3', '#c9d6dc'] : k.tribe === 'robot' ? t.bg : ['#365063', '#6b8696']) : t.bg, dark: nt || k.tribe !== 'forest' };
}
const MOON = '<svg viewBox="0 0 1000 768" preserveAspectRatio="xMidYMid slice"><g fill="#fff">' + Array(34).fill(0).map((_, i) => `<circle cx="${(i * 197 + 60) % 1000}" cy="${i * 113 % 430}" r="${1.5 + i % 3}" opacity="${.5 + i % 3 * .2}"/>`).join('') + '</g><circle cx="215" cy="205" r="42" fill="#ffeeb0"/><circle cx="199" cy="193" r="8" fill="#ecd68c"/><circle cx="229" cy="219" r="11" fill="#ecd68c"/></svg>';
const under2 = (k) => { const t = tone(k); return t.night ? `<div class="dim nt">${MOON}</div>` : t.wet ? '<div class="dim wt"></div>' : ''; };
const over2 = (k) => { const t = tone(k); return (t.night ? '<div class="dim nt"></div>' : t.wet ? '<div class="dim wt"></div>' : '') + (t.fall ? `<div class="fall ${t.fall}"></div>` : ''); };
function chip(k) {
  const e = env(k), b = bedOf(K()), w = { rain: ['☔', '밖에 비가 와요'], storm: ['⚡', '밖에 천둥이 쳐요'], snow: ['❄️', '밖에 눈이 와요'] }[e.wx];
  if (b && b.list.length) return `<button class="chp bed" data-ch="bed"><i>🌙</i>${b.step ? `잘 준비 · ${esc(b.step.t)}` : '잘 준비 끝! 잘 자요'}</button>`;
  if (e.ev) return `<button class="chp ev" data-ch="ev"><i>${PARTY[e.ev.t].e}</i>${esc(evName(e.ev))}! 같이 놀기</button>`;
  if (e.rare > 0) return `<button class="chp" data-ch="rare"><i>✨</i>유니크 친구가 놀러 왔어요</button>`;
  return w ? `<button class="chp" data-ch="wx"><i>${w[0]}</i>${w[1]}</button>` : '';
}
function chipTap(c) {
  const k = here(), w = world(k), t = Date.now(), e = env(k); if (!w) return;
  if (c === 'ev' && e.ev) { cheer(w, t); const h = $('.xl'); if (h) update(h, w.a, t, w); ding(); return toast(e.ev.t === 'hide' ? '숨은 친구를 눌러서 찾아봐요!' : '친구들이 신나해요!'); }
  if (c === 'rare') return toast(`${friend(k.tribe, e.rare).name}, 어디에 있을까요?`);
  // 깨어 있는 친구에게 말을 건다
  const l = w.a.filter((z) => !z.car && !z.pet && !z.rare && !z.guest && (c !== 'bed' || !z.zz)); if (l.length) talkTo(l[Math.floor(Math.random() * l.length)]); else if (c === 'bed') toast('친구들이 모두 잠들었어요. 잘 자요!');
}

/* 친구와 이야기하기 */
function ctxOf(z) {
  const k = here(), e = env(k), b = bedOf(K()), t = K().tasks.filter((x) => !x.st)[0];
  return { name: friend(z.w || k.tribe, z.i).name, kid: K().name, wx: e.wx, t: e.t, night: e.night, bed: !!b && b.list.length > 0, step: b && b.step, sleep: z.zz, ev: e.ev && e.ev.t, task: t && t.title, rare: z.rare, place: view === 'visit' && !z.guest ? (k.nb ? k.name : k.name + ' 마을') : '' };
}
let bt = 0;
function talkTo(z) {
  const k = here(), w = world(k), t = Date.now(); if (!w) return;
  if (z.pet) { greet(z, t); return says(`${K().name}의 대장`); }
  // 숨바꼭질 중이면 찾기 놀이
  const e = env(k); if (e.ev && e.ev.t === 'hide' && z.goal && !z.found && !z.star) { z.found = 1; mood(z, '😆', t, 2000); z.jump = t; const l = w.a.filter((q) => q.goal && !q.car && !q.star), n = l.filter((q) => q.found).length; ding(); return says(n === l.length ? '모두 찾았어요!' : `찾았다! ${friend(k.tribe, z.i).name} (${n}/${l.length})`); }
  if (z.rare) { const id = k.tribe + z.i, had = mem.get('rare'); if (had.indexOf(id) < 0) { mem.set('rare', had + id + ' '); ding(); $('#win').innerHTML = `<div><small>유니크 친구를 만났어요!</small><h1>${friend(k.tribe, z.i).name}</h1><canvas class="ic" data-fv="${k.tribe},${z.i}" style="width:200px;height:160px;margin:8px auto 18px"></canvas><button data-x="1">와!</button></div>`; $('#win').style.display = 'flex'; faces(); } }
  clearTimeout(bt); H = { id: z.id, w: z.w || k.tribe, i: z.i, c: ctxOf(z), k: k.id }; w.hold = z.id; if (z.pal) { z.pal.pal = null; z.pal = null; } z.path = [];
  if (w.me && !z.fly) face(z, w.me[0], w.me[1]);
  if (!walk.walking()) mode = 'chat';
  turnTo(hello2(H.c));
}
const says = (t) => { if (walk.walking()) walk.say(t); else toast(t); say(t); };
function turnTo(n) {
  if (!H) return;
  const w = world(here()), z = w && w.a.filter((q) => q.id === H.id)[0], t = Date.now();
  if (!n || n.d === 'x') return hangUp();
  if (n.d === 'done') return didStep();
  if (n.d === 'together') { const q = H.c.step; H.t = { end: t + 12e4, i: q && cues[q.i] ? q.i : 'toy', said: -1 }; H.n = { s: '', o: [] }; return bar2(); }
  H.t = null; H.n = n;
  if (z && n.e) { mood(z, n.e, t, 2600); if (!z.zz) z.jump = t; const h = $('.xl'); if (h) update(h, [z], t, w); }
  if (n.d === 'ding') ding(); if (n.d === 'cheer' && w) cheer(w, t);
  bar2(); if (!K().big) say(n.s);
  if (n.d === 'todo') bt = setTimeout(() => { if (walk.walking()) walk.leave(); hangUp(); view = 'todo'; page = 0; render(true); }, 1300);
  if (n.d === 'bye') bt = setTimeout(hangUp, 1900);
}
// 이야기 창만 바꾼다. 마을을 통째로 다시 그리면 오래된 아이패드에서 끊긴다
const talkBox = () => { const q = H.t; return `<canvas class="ic" data-${H.car ? 'fc' : 'fv'}="${H.w},${H.i}${H.car ? ',' + H.car : ''}"></canvas><div class="tx1"><b>${esc(H.c.name)}</b><p id="hs">${q ? cues[q.i][0] : esc(H.n.s)}</p>${q ? '<button data-co="done">다 했어!</button><button class="b2" data-co="x">그만하기</button>' : H.n.o ? H.n.o.map((o, i) => `<button class="${o[0] === '안녕!' || o[0] === '조금 있다가' ? 'b2' : ''}" data-co="${i}">${esc(o[0])}</button>`).join('') : ''}</div>${q ? '<div class="tm" id="ht">2:00</div>' : ''}`; };
const faces = () => $$('[data-fc]').forEach((c) => { const a = c.getAttribute('data-fc').split(','); fitV(c, model(a[0], Number(a[1]), Number(a[2]))); }) || $$('[data-fv]').forEach((c) => { const a = c.getAttribute('data-fv').split(','); fitV(c, friendV(a[0], Number(a[1]))); });
function bar2() {
  if (walk.walking()) walk.panel(H ? talkBox() : ''); else { const e = $('.lv'); if (!e || !H) return render(true); e.className = 'lv tk1'; e.innerHTML = talkBox(); }
  faces();
}
function hangUp() {
  clearTimeout(bt); if (!H) return; const w = world(here()); if (w) w.hold = ''; S.kids.forEach((k) => { if (world(k)) world(k).hold = ''; }); H = null;
  if (walk.walking()) return walk.panel(''); if (mode === 'chat') { mode = ''; render(true); }
}
function reply2(v) {
  if (!H) return;
  if (v === 'x') return hangUp(); if (v === 'done') return didStep();
  const o = H.n && H.n.o && H.n.o[Number(v)]; if (o) turnTo(o[1](H.c));
}
// 했다고 하면 저녁 순서나 할 일에 바로 적는다
function didStep() {
  const k = K(), b = bedOf(k), q = b && b.step; if (!q) { H.c.step = null; return turnTo(bed(H.c)); }
  const after2 = () => setTimeout(() => { if (!H) return; const n = bedOf(K()); H.c.step = n && n.step; ding(); const w = world(here()); if (w) { settle(here()); cheer(w, Date.now()); } turnTo(bed(H.c, q.chk ? '부모님께도 알렸어! ' : '잘했어! ')); }, 0);
  if (q.by === 'flow') act('step', { kid: k.id, slot: 'pm', n: S.flow.pm.kids[k.id].n }, after2);
  else if (q.by === 'task') act('done', { task: q.id }, after2);
  else { chores = (chores.slice(0, 10) === S.day ? chores : S.day) + '|' + S.day + k.id + q.i; mem.set('bed', chores); after2(); }
}
// 같이 이 닦기, 같이 정리하기: 2분 동안 차례를 알려 준다
function together() {
  if (!H || !H.t) return;
  const q = H.t, l = Math.max(0, Math.ceil((q.end - Date.now()) / 1000)), i = Math.min(5, Math.floor((120 - l) / 20)); hand = Date.now();
  if ($('#ht')) $('#ht').textContent = Math.floor(l / 60) + ':' + ('0' + l % 60).slice(-2);
  if (i !== q.said) { q.said = i; if ($('#hs')) $('#hs').textContent = cues[q.i][i]; say(cues[q.i][i]); }
  const w = world(here()), z = w && w.a.filter((x) => x.id === H.id)[0], t = Date.now(); if (z && (!z.e || t > z.eu - 300)) { mood(z, q.i === 'bath' ? ['🦷', '🧼', '✨'][l % 3] : ['🧸', '📦', '✨'][l % 3], t, 2200); z.jump = t; const h = $('.xl'); if (h) update(h, [z], t, w); }
  if (!l) { ding(); turnTo({ s: '와, 2분 동안 정말 잘했어! 다 됐지?', e: '🎉', o: [['다 했어!', () => ({ d: 'done' })], ['조금만 더', () => ({ d: 'together' })]] }); }
}
setInterval(together, 500);

/* 다른 마을에 놀러 가기 */
V.trip = () => {
  const k = K(), l = S.kids.filter((x) => x !== k && x.tribe).map((x) => ({ id: x.id, n: `${x.name} 마을`, w: x.tribe, s: `Lv.${level(x).n} · 건물 ${x.builds.length}개`, l: level(x).n })).concat(TK.filter((w) => w !== k.tribe).map((w) => ({ id: 'n-' + w, n: NEAR[w], w, s: '이웃 마을', l: 5 })));
  return `<div class="top"><b class="ti">어느 마을에 놀러 갈까?</b><span class="r"><button class="w" data-v="town">내 마을로</button></span></div><div class="trp${l.length === 4 ? " f4" : ""}">${l.map((x) => `<button data-to="${x.id}" style="background:linear-gradient(${TR[x.w].bg[0]},${TR[x.w].bg[1]});color:${x.w === 'forest' ? '#14304a' : '#fff'}"><b>${esc(x.n)}</b><canvas data-pl="${x.w},${x.l}"></canvas><small>${x.s}</small></button>`).join('')}</div>`;
};
V.visit = () => {
  const k = place(); if (!k) return V.trip(); const t = tone(k);
  return `<div class="town" style="${grad(k)}"><div class="sky">${sky(k.tribe)}${under2(k)}</div><div class="top"><b class="ti">${esc(k.nb ? k.name : `${k.name} 마을`)}</b><span class="r"><button class="w" data-v="trip">다른 마을</button><button class="w" style="margin-left:12px" data-v="town">집으로</button></span></div>${chip(k)}<div class="scene xl" data-i="v"><canvas class="land"></canvas><canvas class="pet"></canvas></div>${over2(k)}
${mode === 'chat' && H ? `<div class="lv tk1">${talkBox()}</div>` : `<div class="lv"><span class="r"><b>${esc(k.nb ? k.name : `${k.name} 마을`)}에 놀러 왔어요</b><span>${walk.can() ? '<button class="go wb" data-wa="1">마을 산책</button>' : ''}</span></span><small style="display:block;margin-top:16px">대장과 친구들도 같이 왔어요. 친구를 누르면 이야기할 수 있어요</small></div>`}</div>`;
};
function flowSee() {
  const k = K(), l = ['am', 'pm'].filter((s) => S.flow[s] && S.flow[s].kids[k.id]);
  $('#win').innerHTML = `<div><small>${esc(k.name)}</small>${l.map((s) => { const f = S.flow[s]; return `<h1>${FN[s]}</h1><p class="ls"><b>${f.every ? '매일' : '월요일부터 금요일까지'} ${hm(f.at)}</b>에 시작해요.${f.due ? '' : ' 오늘은 쉬는 날이에요.'}<br>${f.kids[k.id].steps.map((x) => esc(x.t)).join(' → ')}</p>`; }).join('')}<button data-x="1">알겠어요</button></div>`;
  $('#win').style.display = 'flex';
}

/* 배우기. Q는 지금 푸는 묶음, LS는 오늘의 글 */
// want는 글을 받는 동안 눌러 둔 과목. 받으면 바로 연다
let Q = null, LS = null, want = '';
const KIND = { han: ['한글', 'i:book', '글자와 첫소리'], word: ['발음', 'b:forest', '따라 말하기, 수수께끼'], num: ['숫자', 'i:dice', '세기, 모양, 색깔'], abc: ['알파벳', 'b:sea', '영어 소리와 낱말'], puzzle: ['퍼즐', 'g:', '조각 맞추기, 선긋기'], write: ['따라 쓰기', 'i:pen', '숫자와 글자를 손가락으로'], again: ['다시 풀기', 'i:bag', '틀린 문제와 눌러 본 낱말'], math: ['수학', 'i:dice', '5문제'], news: ['영어 신문', 'i:book', '읽고 3문제'], read: ['독해', 'i:pen', '읽고 3문제'], test: ['주간 테스트', 'i:love', '8문제'] };
// 기기에 남은 예전 상태에는 새 칸이 없을 수 있다
const L = () => Object.assign({ again: [0, 0], ink: {}, ws: {} }, S.learn[K().id]);
const weekend = () => { const d = new Date(S.day + 'T00:00:00Z').getUTCDay(); return !d || d === 6; };
const tiles = (k) => { const l = subs(k), q = l.some((x) => !isCard(x)); return l.concat(q ? 'again' : [], l.indexOf('math') >= 0 ? 'test' : []); };
V.learn = () => {
  const k = K(), n = L();
  if (Z) return Z.wr || Z.g === 'write' ? writing() : puzzle();
  if (Q) return Q.end ? result() : isCard(Q.kind) ? card() : quiz();
  return `<div class="top">${seg(S.kids.map((x) => x.name), kid, 'kid')}<b class="ti">${subs(k).every((x) => n.today[x]) ? '오늘 배우기 스티커를 다 받았어요' : `과목마다 하루에 ${T(k).tk} 1개!`}</b></div>
<div class="tl five ${tiles(k).length > 6 ? 'nine' : ''}">${tiles(k).map((x) => { const d = n.today[x], no = x === 'again' ? (n.again[0] ? '' : n.again[1] ? `${n.again[1]}개를 모아 두었어요. 때가 되면 열려요` : '틀린 문제가 생기면 여기 모여요') : x === 'test' ? (weekend() ? '' : '토요일과 일요일에 열려요') : (x === 'news' || x === 'read') && !n[x] ? (d ? '내일 새 글이 열려요' : '부모님이 글을 확인하면 열려요') : ''; return `<button data-lk="${x}" ${no ? 'disabled' : ''}><canvas class="ic" data-px="${KIND[x][1]}"></canvas><span><b>${KIND[x][0]}</b><small>${no || (x === 'math' && UNITS[n.unit]) || (x === 'again' && `오늘 ${Math.min(8, n.again[0])}개`) || KIND[x][2]}</small>${d ? `<em>${!isCard(x) ? `오늘 ${d[1]}문제 중 ${d[0]}개` : '오늘 했어요'}</em>` : ''}</span></button>`; }).join('')}</div>`;
};
function fetchLessons() {
  if (subs(K()).every(isCard)) return;
  const id = K().id;
  rpc(cfg, 'pad_learn', { p_token: tok, p_kid: id }).then((r) => { if (r.err) return r.err === 'device' ? fail(r) : null; if (K().id === id) { LS = r; LS.day = S.day; const w = want; want = ''; if (w && view === 'learn' && !Q && !Z) study(w, true); else render(); } });
}
function study(k, tried) {
  if (k === 'write') { Z = { wr: 1 }; render(); return say('무엇을 써 볼까?'); }
  if (k === 'puzzle') { Z = {}; render(); return say('무슨 퍼즐을 할까?'); }
  const n = L();
  if ((k === 'news' || k === 'read' || k === 'test' || k === 'again') && !(LS && LS.day === S.day && (k === 'test' || (k === 'again' ? LS.again.length : LS[k])))) { if (tried) { render(); return toast('아직 볼 글이 없어요. 잠시 뒤 다시 눌러 주세요'); } want = k; LS = null; fetchLessons(); return toast('불러오는 중이에요'); }
  const l = k === 'math' ? math(n.unit, n.miss, 5, K().lv) : k === 'test' ? test(n.unit, n.miss, LS.week, K().lv) : k === 'again' ? again(LS.again) : !isCard(k) ? ask(LS[k]) : cards(k, n.miss, seenBy(), [10, 20, 50, 100][stg('num')]);
  Q = { kind: k, l, i: -1, good: 0, miss: [], log: [], look: [], lesson: LS && LS[k] ? LS[k].id : null };
  if (k === 'abc') loadSounds(l.map((x) => x.ch).filter(Boolean));
  step();
}
// 아이마다 최근에 본 낱말과 놀이를 기억해 덜 본 것부터 낸다
const seenBy = () => (JSON.parse(mem.get('seen') || '{}')[K().id] || []);
function mark(q) {
  const l = [q.use, q.mark].filter(Boolean); if (!l.length) return;
  const all = JSON.parse(mem.get('seen') || '{}'), id = K().id;
  all[id] = (all[id] || []).filter((x) => l.indexOf(x) < 0).concat(l).slice(-600); mem.set('seen', JSON.stringify(all));
}
function step() { Q.i++; if (isCard(Q.kind)) mark(Q.l[Q.i]); Q.bad = []; Q.ok = false; Q.cnt = 0; Q.gl = ''; render(); if (isCard(Q.kind)) speakQ(); }
function speakQ() {
  const q = Q.l[Q.i];
  if (q.card === 'show' && q.en) return PH[q.ch] || !Q.i ? sound(q.ch, 2, q.word, PH[q.ch] ? 0 : 700) : say(q.word, true);
  if (q.ph && q.left === 'ch') return sound(q.ch, 2);
  say(q.say, q.en);
}
function answer(i) {
  const q = Q.l[Q.i], tt = Q.kind === 'test', small = isCard(Q.kind);
  if (Q.ok || Q.bad.indexOf(i) >= 0) return;
  if (i === q.a || tt) {
    const first = i === q.a && !Q.bad.length;
    if (first) Q.good++; else Q.miss.push(q.key);
    Q.log.push([q, first]);
    Q.ok = true;
    if (tt) return Q.i < Q.l.length - 1 ? step() : finish();
    ding(); if (small && q.ph) sound(q.ch, 1, q.yes, 900); else if (small) say(q.en ? q.yes : `맞았어! ${q.yes}`, q.en);
    render();
  } else { Q.bad.push(i); render(); if (small) say(q.names && !q.en ? `그건 ${q.names[i]}. 다시 골라 볼까?` : '다시 골라 볼까?'); }
}
function finish() {
  const n = Q.l.filter((x) => x.o).length, first = !L().today[Q.kind];
  act('study', { kid: K().id, kind: Q.kind, score: n ? Q.good : 1, total: n || 1, miss: Q.kind === 'again' ? [] : Q.miss, lesson: Q.lesson, ...(isCard(Q.kind) ? {} : Q.kind === 'again' ? { res: Q.log.map((x) => ({ k: x[0].ak, ok: x[1] })) } : { again: keep(Q.log, Q.look, Q.l[0].text) }) }, () => { Q.end = true; Q.n = n; Q.got = first; LS = null; if (isCard(Q.kind) || !K().big) say('끝까지 했어! 참 잘했어!'); });
}
const dots = () => `<div class="dt">${Q.l.map((x, i) => `<i class="${i < Q.i || Q.ok && i === Q.i ? 'on' : i === Q.i ? 'nw' : ''}"></i>`).join('')}</div>`;
// 초등 1~2학년까지는 글을 읽어 준다
const young = () => K().lv < 10 && Q.kind !== 'news';
const read = (s) => s.replace(/<text.*?<\/text>|<[^>]+>/g, ' ').replace(/ = □/g, '은 얼마일까요?').replace(/□/g, ' 네모 ').replace(/\+/g, ' 더하기 ').replace(/−/g, ' 빼기 ').replace(/×/g, ' 곱하기 ').replace(/ = /g, '은 ').replace(/→/g, ', ');
const head = () => `<div class="top"><b class="ti">${KIND[Q.kind][0]}</b>${dots()}${!isCard(Q.kind) && young() ? '<button class="cl" data-rq="1">문제 듣기</button>' : ''}<button class="cl" data-lx="1">그만하기</button></div>`;
const nextB = () => `<button class="do" data-ln="1">${Q.i < Q.l.length - 1 ? '다음' : '끝내기'}</button>`;
function quiz() {
  const q = Q.l[Q.i], x = q.text, en = x && x.kind === 'news';
  const body = x ? (en ? x.text.replace(/[A-Za-z']+/g, (w) => `<button class="wd ${Q.gl.toLowerCase() === w.toLowerCase() ? 'on' : ''}" data-wd="${w}">${w}</button>`) : esc(x.text)) : '', g = en && Q.gl ? x.words[Q.gl.toLowerCase()] : '';
  return `${head()}<div class="qz ${young() ? 'yg' : ''}">${x ? `<div class="tx ${en ? 'en' : ''}"><h3>${esc(x.title)}</h3><p>${body}</p>${en && Q.kind !== 'test' ? `<div class="gs">${Q.gl ? `<b>${esc(Q.gl)}</b> ${g ? esc(g) : '소리를 들어 보세요'}` : '모르는 낱말을 눌러 보세요'}<button class="cl" data-rd="1">듣기</button></div>` : ''}${!en && Q.kind === 'read' && young() ? '<div class="gs">글을 읽어 줄게요<button class="cl" data-rd="1">듣기</button></div>' : ''}</div>` : q.pic ? `<div class="tx pc">${q.pic}</div>` : ''}
<div class="qa ${x || q.pic ? '' : 'big'}"><h2>${q.q}</h2><div class="op ${x ? 'one' : ''}">${q.o.map((o, i) => `<button data-la="${i}" class="${Q.ok && i === q.a ? 'yes' : Q.bad.indexOf(i) >= 0 ? 'no' : ''}">${o}</button>`).join('')}</div><div class="ht">${Q.ok ? nextB() : Q.bad.length ? `<p><b>힌트</b> ${q.h}</p>` : ''}</div></div></div>`;
}
/* 퍼즐. Z가 {}이면 고르는 화면, g가 있으면 하는 중 */
let Z = null, zt = 0, zd = null;
const zDone = () => (JSON.parse(mem.get('pz') || '{}')[K().id] || {});
function zStart(g) { clearTimeout(zt); Z = make(g, zDone()[g] || 0, Z && (g === 'dots' ? Z.d : Z.s)); render(); say({ cut: '조각을 끌어다 맞춰 봐', shade: '그림자의 주인을 찾아 줘', pair: '같은 그림을 두 장씩 찾아 봐', trace: '손가락으로 길을 따라가 봐', link: '어울리는 짝을 이어 봐', dots: '1번부터 차례로 이어 봐' }[g]); }
function puzzle() {
  const top = `<div class="top"><b class="ti">${Z.g ? PZ[Z.g][0] : '무슨 퍼즐을 할까?'}</b>${Z.s >= 0 ? `<b class="ti">${SCENE[Z.s][0]}</b>` : ''}<button class="cl" data-zq="${Z.g ? 'pick' : 'out'}">${Z.g ? '다른 퍼즐' : '배우기로'}</button></div>`;
  if (!Z.g) return `${top}<div class="z3 z6">${Object.keys(PZ).map((g) => `<button data-zg="${g}"><span class="em">${PZ[g][1]}</span><b>${PZ[g][0]}</b></button>`).join('')}</div>`;
  const again = Z.end ? `<div class="ze ${Z.g === 'cut' || Z.g === 'dots' ? 'side' : ''}"><h1>${LG[Z.g] ? '다 그었어요!' : '다 맞췄어요!'}</h1>${Z.got ? `<p>${T(K()).tk} 1개를 받았어요</p>` : ''}<div class="r"><button class="do" data-zg="${Z.g}">한 번 더!</button><button class="cl" data-zq="pick">다른 퍼즐</button></div></div>` : '';
  if (LG[Z.g]) return `${top}${lines()}${again}`;
  if (Z.g === 'pair') return `${top}<div class="zp c${Z.c}">${Z.cards.map((x, i) => { const up = Z.open.indexOf(i) >= 0 || Z.put.indexOf(i) >= 0; return `<button data-zc="${i}" class="${Z.put.indexOf(i) >= 0 ? 'got' : up ? 'zu' : ''}">${up ? `<span class="em">${x}</span>` : '<i>?</i>'}</button>`; }).join('')}</div>${again}`;
  const cut = Z.g === 'cut', w = cut ? Math.floor(528 / Z.c) : 0, h = cut ? Math.floor((Z.r > 2 ? 600 : 480) / Z.r) : 0, dim = cut ? `style="width:${w}px;height:${h}px"` : '';
  // 남은 조각은 오른쪽에 섞어 둔다. 판보다 작게 보여도 끌면 제 크기로 맞는다
  const tray = Z.order.filter((i) => Z.put.indexOf(i) < 0), tc = Z.order.length > 9 ? 3 : 2, k = cut ? Math.min(1, (290 / tc - 14) / w, (570 / Math.ceil(Z.order.length / tc) - 14) / h) : 1;
  const board = cut ? `<div class="zb" style="width:${w * Z.c}px;height:${h * Z.r}px"><canvas class="zg" data-zd="-1"></canvas>${Z.art.map((x, i) => `<button data-zs="${i}" ${dim}>${Z.put.indexOf(i) >= 0 ? `<canvas data-zd="${i}"></canvas>` : ''}</button>`).join('')}</div>`
    : `<div class="zh">${Z.holes.map((i, j) => `<button data-zs="${j}">${Z.put.indexOf(i) >= 0 ? `<span class="em">${Z.e[i]}</span>` : `<canvas data-zh="${i}"></canvas>`}</button>`).join('')}</div>`;
  return `${top}<div class="zz ${cut ? '' : 'zv'}">${board}<div class="zt">${tray.map((i) => `<button data-zi="${i}" class="${Z.sel === i ? 'on' : ''}" ${cut ? `style="width:${Math.floor(w * k)}px;height:${Math.floor(h * k)}px"` : ''}>${cut ? `<canvas data-zd="${i}"></canvas>` : `<span class="em">${Z.e[i]}</span>`}</button>`).join('')}</div></div>${again}`;
}
function drop(i, s) {
  if (!Z || Z.end || i < 0 || Z.put.indexOf(i) >= 0) return;
  Z.sel = -1;
  if ((Z.g === 'cut' ? s : Z.holes[s]) !== i) { render(); return say('다른 곳에 놓아 볼까?'); }
  Z.put.push(i); ding(); render(); if (Z.put.length === Z.order.length) zEnd();
}
function flip(i) {
  if (Z.end || Z.open.length > 1 || Z.open.indexOf(i) >= 0 || Z.put.indexOf(i) >= 0) return;
  Z.open.push(i); render();
  if (Z.open.length < 2) return;
  const z = Z, a = Z.cards[Z.open[0]] === Z.cards[Z.open[1]];
  zt = setTimeout(() => { if (Z !== z) return; if (a) { Z.put = Z.put.concat(Z.open); ding(); } Z.open = []; render(); if (Z.put.length === Z.cards.length) zEnd(); }, a ? 450 : 1100);
}
function zEnd() {
  const z = Z, first = !L().today.puzzle, all = JSON.parse(mem.get('pz') || '{}'), id = K().id, m = all[id] = all[id] || {};
  m[Z.g] = (m[Z.g] || 0) + 1; mem.set('pz', JSON.stringify(all));
  Z.end = true; render(); say(LG[z.g] ? (z.g === 'dots' ? `${DOT[z.d][0]}! 참 잘했어!` : '다 그었어! 참 잘했어!') : '다 맞췄어! 참 잘했어!');
  if (first) act('study', { kid: id, kind: 'puzzle', score: 1, total: 1, miss: [] }, () => { z.got = true; });
}
/* 따라 쓰기. 획 순서대로 점선을 따라 한 번, 점선 없이 한 번. 다 쓰면 읽어 주며 그 수만큼 그림을 보여 준다 */
const stg = (s) => stageOf(s, L().ink, L().ws[s], K().lv);
// 10개짜리 막대와 낱개. 열이 모여 십이 되는 것을 눈으로 본다
const rods = (n) => (n < 11 ? `<span class="gp">${new Array(n + 1).join(`<i>${['🍎', '⭐', '🐥'][Z.k]}</i>`) || '<b>없어요</b>'}</span>` : `<span class="rd">${new Array(Math.floor(n / 10) + 1).join('<u></u>')}${n % 10 ? `<s style="height:${n % 10 * 13}px"></s>` : ''}</span>`);
function writing() {
  const z = Z, top = (t) => `<div class="top"><b class="ti">${t}</b><button class="cl" data-wq="${z.g ? 'pick' : 'out'}">${z.g ? '다른 것 쓰기' : '배우기로'}</button></div>`;
  if (!z.g) return `${top('무엇을 써 볼까?')}<div class="z3 wk">${Object.keys(WK).map((s) => { const n = stg(s), l = WK[s][2]; return `<button data-wg="${s}"><strong class="${l[n][1][0].length > 1 ? 'lo' : ''}">${l[n][1][0]}</strong><b>${WK[s][0]}</b><small>${n + 1}단계 · ${l[n][0]}</small><span class="sg">${l.map((x, i) => `<i class="${i < n ? 'on' : i === n ? 'nw' : ''}"></i>`).join('')}</span></button>`; }).join('')}</div>`;
  const w = word(z), big = z.set === 'num' ? rods(+z.ch) : `${pic(z) ? `<span class="em">${pic(z)}</span>` : ''}${under(z) ? `<b>${under(z)}</b>` : ''}`, more = w && z.u < z.ch.length - 1;
  return `${top(`${WK[z.set][0]} 쓰기 · ${WK[z.set][2][z.s][0]}`)}<div class="zl wz"><div class="sqr"><canvas data-zl="ink"></canvas><canvas data-zl="pen"></canvas></div><div class="ws"><strong class="${w ? 'wd' : ''}">${w ? z.ch.split('').map((c, i) => `<i class="${i === z.u ? 'on' : ''}">${c}</i>`).join('') : label(z)}</strong>${big}${z.end ? `<p>${z.got ? `${T(K()).tk} 1개를 받았어요` : '참 잘했어요!'}</p><button class="do" data-wg="${z.set}">더 쓰기</button>` : `<button class="cl" data-wq="say">다시 듣기</button>${z.ok && !more ? `<button class="do" data-wq="next">${z.t ? '다음' : '한 번 더 쓰기'}</button>` : `<small>${z.t ? '점선 없이 써 봐요' : '초록 점에서 시작해요'}</small>`}`}</div></div>`;
}
// 쓴 기록은 기기에 모아 두었다가 보낸다. 보내지 못하면 다음에 함께
const inks = () => JSON.parse(mem.get('wr') || '{}');
function sendInk(fin, then) {
  const id = K().id, l = inks()[id] || []; if (!l.length && !fin) return; if (wait) { if (fin) setTimeout(() => sendInk(fin, then), 400); return; }
  act('study', { kid: id, kind: 'write', wr: l, fin }, () => { const m = inks(); m[id] = (m[id] || []).slice(l.length); mem.set('wr', JSON.stringify(m)); if (then) then(); });
}
function wTo(x, y) {
  const r = $('.sqr').getBoundingClientRect(), z = Z, end = trace(z, x - r.left, y - r.top, r.width, r.height);
  if (!end) return drawPen($('[data-zl="pen"]'), z);
  lz = null;
  if (z.r < z.roads.length - 1) { z.r++; z.at = 0; ding(); return paintLines(); }
  z.ok = true; ding();
  if (word(z) && z.u < z.ch.length - 1) { render(); say(z.ch[z.u]); zt = setTimeout(() => { if (Z === z) { z.u++; ink(z); render(); } }, 900); return; }
  // 손을 획 수보다 한두 번 더 댄 것까지는 혼자 쓴 것으로 본다
  if (z.t) { const m = inks(), id = K().id; m[id] = (m[id] || []).concat({ c: z.ch, ok: z.tries <= z.all + Math.max(1, Math.floor(z.all / 3)) }).slice(-60); mem.set('wr', JSON.stringify(m)); }
  if (z.t && z.k === z.list.length - 1) { const first = !L().today.write; z.end = true; sendInk(true, () => { z.got = first; }); }
  render(); say(told(z));
}
/* 선긋기. 긋는 동안에는 화면을 다시 만들지 않고 캔버스만 고친다 */
const LG = { write: 1, trace: 1, link: 1, dots: 1 }, COL = ['#e2503c', '#2f74ea', '#2f9e4c', '#a06fd6', '#ff8a1f'];
let lz = null;
function item(z, i, side) {
  const q = z.pair[i], v = q[side];
  if (z.k === 'num' && side) return `<span class="gp">${new Array(v + 1).join(`<i>${z.thing}</i>`)}</span>`;
  if (z.k === 'shade' && side) return `<canvas data-zh="${i}"></canvas>`;
  return !side && (z.k === 'num' || z.k === 'han') ? `<strong>${v}</strong>` : `<span class="em">${v}</span>`;
}
function lines() {
  const z = Z;
  if (z.g === 'trace') { const r = z.roads[z.r]; return `<div class="zl"><canvas data-zl="road"></canvas><canvas data-zl="done"></canvas><span class="em gl2" style="left:${r.p[159][0] * 100}%;top:${r.p[159][1] * 100}%">${r.b}</span><span class="em gl2 mv" style="left:${r.p[z.at][0] * 100}%;top:${r.p[z.at][1] * 100}%">${r.a}</span></div>`; }
  if (z.g === 'dots') { const p = DOT[z.d][3]; return `<div class="zl dz"><div class="sqr"><canvas data-zl="done"></canvas>${z.end ? '' : p.map((q, i) => `<button data-zp="${i}" class="${i < z.at ? 'on' : i === z.at ? 'nw' : ''}" style="left:${q[0] * 100}%;top:${q[1] * 100}%">${i + 1}</button>`).join('')}</div></div>`; }
  const b = (i, side) => { const d = z.done.indexOf(i) >= 0; return `<button data-zn="${side}${i}" class="${d ? 'got' : z.sel === side + '' + i ? 'on' : ''}">${item(z, i, side)}</button>`; };
  return `<div class="zl lk n${z.pair.length}"><canvas data-zl="link"></canvas><div class="lc">${z.pair.map((x, i) => b(i, 0)).join('')}</div><div class="lc">${z.right.map((i) => b(i, 1)).join('')}</div></div>`;
}
const box = () => $('.zl').getBoundingClientRect();
// 단추의 안쪽 가장자리 가운데. 선은 거기서 시작한다
function edge(n) { const o = box(), r = $(`[data-zn="${n}"]`).getBoundingClientRect(); return [(n[0] === '0' ? r.right - 8 : r.left + 8) - o.left, r.top + r.height / 2 - o.top]; }
function paintLinks(x, y) {
  const c = $('[data-zl="link"]'); if (!c) return;
  const l = Z.done.map((i) => edge('0' + i).concat(edge('1' + i), COL[i % 5]));
  if (x !== undefined) l.push(edge(lz.n).concat([x, y], '#ffc31f'));
  drawLinks(c, l);
}
function paintLines() { $$('[data-zl]').forEach((c) => { const t = c.getAttribute('data-zl'); if (t === 'link') paintLinks(); else (t === 'ink' ? drawInk : t === 'pen' ? drawPen : t === 'road' ? drawRoad : drawDone)(c, Z); }); }
function join(a, b) {
  Z.sel = -1;
  if (a[0] === b[0]) { Z.sel = b; return render(); }
  if (a.slice(1) !== b.slice(1)) { render(); return say('다른 짝을 찾아 볼까?'); }
  Z.done.push(Number(a.slice(1))); ding(); render(); if (Z.done.length === Z.pair.length) zEnd();
}
function dotTo(x, y) {
  const r = $('.sqr').getBoundingClientRect(), n = DOT[Z.d][3].length;
  if (!dot(Z, x - r.left, y - r.top, r.width)) return drawDone($('[data-zl="done"]'), Z, x - r.left, y - r.top);
  drawDone($('[data-zl="done"]'), Z);
  $$('[data-zp]').forEach((b, i) => { b.className = i < Z.at ? 'on' : i === Z.at || (Z.at === n && !i) ? 'nw' : ''; });
  if (Z.at > n) { lz = null; ding(); return zEnd(); }
  say(String(Z.at));
}
function traceTo(x, y) {
  const o = box(), r = Z.roads[Z.r], end = trace(Z, x - o.left, y - o.top, o.width, o.height), m = $('.mv');
  drawDone($('[data-zl="done"]'), Z); m.style.left = r.p[Z.at][0] * 100 + '%'; m.style.top = r.p[Z.at][1] * 100 + '%';
  if (!end) return;
  lz = null; ding(); if (Z.r === 2) return zEnd();
  const z = Z; say('도착!'); zt = setTimeout(() => { if (Z === z) { z.r++; z.at = 0; render(); } }, 900);
}
// 닿아 있는 손가락마다 마지막 자리를 기억한다. 손바닥이 먼저 닿아 있어도 다른 손가락으로 그을 수 있다
const each = (l, f) => { for (let i = 0; i < l.length; i++) f(l[i]); };
const lineTo = (x, y) => (Z.g === 'write' ? wTo : Z.g === 'dots' ? dotTo : traceTo)(x, y);
// 낡은 아이패드는 손가락 자리를 띄엄띄엄 알려 준다. 사이를 잘게 나누어 지나간 것으로 본다
function glide(a, x, y) {
  const n = Math.max(1, Math.ceil(Math.sqrt(Math.pow(x - a[0], 2) + Math.pow(y - a[1], 2)) / 14));
  for (let i = 1; i <= n && lz; i++) lineTo(a[0] + (x - a[0]) * i / n, a[1] + (y - a[1]) * i / n);
}
const idle = () => !Z || !LG[Z.g] || Z.end || Z.ok || (Z.g === 'trace' && Z.at === 159);
document.addEventListener('touchstart', (e) => {
  if (e.touches.length === 1) lz = null;
  if (idle()) return;
  each(e.changedTouches, (t) => {
    if (idle() || !t.target.closest || !t.target.closest('.zl')) return;
    const x = t.clientX, y = t.clientY;
    if (Z.g === 'link') { const b = t.target.closest('[data-zn]'); if (b && b.className !== 'got' && !(lz && lz.on)) lz = { id: t.identifier, n: b.getAttribute('data-zn'), x, y, on: false }; return; }
    if (Z.g === 'write' && !t.target.closest('.sqr')) return;
    if (!lz) lz = { on: true, p: {} };
    lz.p[t.identifier] = [x, y]; if (Z.g === 'write') Z.tries++; lineTo(x, y);
  });
});
document.addEventListener('touchmove', (e) => {
  if (!lz || !Z) return;
  if (lz.on) e.preventDefault();
  each(e.changedTouches, (t) => {
    if (!lz) return;
    const x = t.clientX, y = t.clientY;
    if (Z.g !== 'link') { const a = lz.p[t.identifier]; if (a) { lz.p[t.identifier] = [x, y]; glide(a, x, y); } return; }
    if (t.identifier !== lz.id || (!lz.on && Math.abs(x - lz.x) + Math.abs(y - lz.y) < 12)) return;
    const o = box(); lz.on = true; e.preventDefault(); paintLinks(x - o.left, y - o.top);
  });
}, { passive: false });
document.addEventListener('touchend', (e) => {
  const d = lz; if (!d || !Z) { lz = null; return; }
  if (Z.g !== 'link') { e.preventDefault(); each(e.changedTouches, (t) => { delete d.p[t.identifier]; }); if (!Object.keys(d.p).length) { lz = null; paintLines(); } return; }
  each(e.changedTouches, (t) => {
    if (t.identifier !== d.id) return;
    lz = null; if (!d.on) return;
    e.preventDefault(); const b = $$('[data-zn]').filter((c) => { const q = c.getBoundingClientRect(); return t.clientX >= q.left - 20 && t.clientX <= q.right + 20 && t.clientY >= q.top - 8 && t.clientY <= q.bottom + 8; })[0];
    if (b && b.className !== 'got' && b.getAttribute('data-zn')[0] !== d.n[0]) join(d.n, b.getAttribute('data-zn')); else { Z.sel = -1; render(true); }
  });
}, { passive: false });
document.addEventListener('touchcancel', () => { if (lz) { lz = null; render(true); } });
// 손가락으로 끌기. 조금만 움직이면 누른 것으로 본다(누르고 자리를 눌러도 된다)
const zTouch = (e) => e.changedTouches[0];
document.addEventListener('touchstart', (e) => {
  const b = Z && !Z.end && e.touches.length === 1 && e.target.closest('[data-zi]'); zd = null;
  if (b) { const t = zTouch(e); zd = { b, i: Number(b.getAttribute('data-zi')), x: t.clientX, y: t.clientY, on: false }; }
});
document.addEventListener('touchmove', (e) => {
  if (!zd) return;
  const t = zTouch(e), x = t.clientX - zd.x, y = t.clientY - zd.y;
  if (!zd.on && Math.abs(x) + Math.abs(y) < 12) return;
  zd.on = true; zd.b.style.position = 'relative'; zd.b.style.zIndex = 5; zd.b.style.transform = `translate(${x}px,${y}px) scale(1.08)`;
});
document.addEventListener('touchend', (e) => {
  const d = zd; zd = null;
  if (!d || !d.on) return;
  e.preventDefault();
  const r = d.b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  const s = $$('[data-zs]').filter((c) => { const q = c.getBoundingClientRect(); return x >= q.left && x <= q.right && y >= q.top && y <= q.bottom; })[0];
  d.b.style.transform = '';
  if (s) drop(d.i, Number(s.getAttribute('data-zs')));
}, { passive: false });
document.addEventListener('touchcancel', () => { if (zd) zd.b.style.transform = ''; zd = null; });
const SH = { cir: '<circle cx="50" cy="50" r="42"/>', tri: '<path d="M50 8L94 88H6z"/>', squ: '<path d="M10 10h80v80H10z"/>', sta: '<path d="M50 5l13 30 32 3-24 22 7 32-28-17-28 17 7-32L5 38l32-3z"/>', hea: '<path d="M50 90L12 50a22 22 0 0 1 38-28 22 22 0 0 1 38 28z"/>' };
function pv(p, c) {
  const k = p.slice(0, 2), a = p.slice(2).split(',');
  if (k === 's:') return `<svg class="shp" viewBox="0 0 100 100" fill="${a[1]}">${SH[a[0]]}</svg>`;
  if (k === 'z:') return `<span class="em" style="font-size:${a[0]}px">${a[1]}</span>`;
  return /^[bmig]:/.test(p) ? `<canvas class="ic" data-px="${p}"></canvas>` : `<span class="em ${c || ''}">${p}</span>`;
}
function card() {
  const q = Q.l[Q.i], pic = q.pic ? `<button class="pi" data-ls="1">${pv(q.pic, 'ex')}</button>` : '';
  if (q.card === 'show') return `${head()}<div class="cd">${pic}<div class="bg">${q.en ? `<button class="ph" data-ph="${q.ch}"><strong>${q.ch}</strong></button>` : `<strong>${q.ch}</strong>`}<b>${q.word}</b>${nextB()}</div></div>`;
  if (q.card === 'syl') return `${head()}<div class="cd">${pic}<div class="bg"><div class="sy">${q.word.split('').map((c) => `<button data-sy="${c}">${c}</button>`).join('')}</div><button class="cl" data-ls="1">이어서 듣기</button><button class="do" data-ln="1">따라 말했어요!</button></div></div>`;
  const cls = (i) => (Q.ok && i === q.a ? 'yes' : Q.bad.indexOf(i) >= 0 ? 'no' : ''), go = `<div class="nx">${Q.ok ? nextB() : ''}</div>`;
  const op = q.o.map((o, i) => `<button data-la="${i}" class="${cls(i)}">${q.ot === 't' ? o : q.ot === 'p' ? pv(o) : `<span class="gp">${new Array(o[1] + 1).join(`<i>${o[0]}</i>`)}</span>`}</button>`).join('');
  const seq = q.seq ? `<div class="sq">${q.seq.map((x) => `<span class="${x === '?' ? 'qm' : ''}">${x}</span>`).join('')}</div>` : '';
  // 그림에서 고르는 문제는 화면을 넓게 쓴다
  if (q.ot !== 't' || q.left === 'seq') return `${head()}<div class="cd wide">${seq}<button class="aq" data-ls="1">${q.left === 'ch' ? `<strong>${q.ch}</strong>` : EAR}<b>${q.text}</b></button><div class="o3 ${q.ot === 't' ? '' : 'p3'}">${op}</div>${go}</div>`;
  const left = q.left === 'cnt' ? `<button class="pi ct" data-ct="1">${q.items.map((x, i) => `<i class="${i < Q.cnt ? 'on' : ''} ${i >= q.n ? 'gone' : ''}"><span>${x}</span></i>`).join('')}</button>` : q.left === 'pic' ? pic : `<button class="pi" data-ls="1">${q.left === 'ch' ? `<strong class="lt">${q.ch}</strong>` : EAR}</button>`;
  return `${head()}<div class="cd">${left}<div class="bg">${q.word ? `<b>${q.word}</b>` : ''}<p>${q.text}</p><div class="o3">${op}</div>${go}</div></div>`;
}
const EAR = '<svg class="ear" viewBox="0 0 40 40"><path d="M4 15h7l10-8v26l-10-8H4z" fill="#14304a"/><path d="M26 13q5 7 0 14M31 8q9 12 0 24" fill="none" stroke="#14304a" stroke-width="3" stroke-linecap="round"/></svg>';
function result() {
  const k = K(), by = {};
  if (Q.kind === 'test') Q.log.forEach((x) => { const s = UNITS[x[0].key] ? '수학' : x[0].key === 'news' ? '영어' : '독해'; by[s] = by[s] || [0, 0]; by[s][1]++; if (x[1]) by[s][0]++; });
  const bad = Q.log.filter((x) => !x[1]).slice(0, 3);
  return `<div class="rs"><h1>끝까지 했어요!</h1>${!isCard(Q.kind) ? `<p>${Q.n}문제 중 <b>${Q.good}개</b>를 한 번에 맞혔어요</p>` : ''}${Object.keys(by).length ? `<div class="by">${Object.keys(by).map((s) => `<span>${s} <b>${by[s][0]}/${by[s][1]}</b></span>`).join('')}</div>` : ''}
${!isCard(Q.kind) && bad.length ? `<div class="bd"><b>다시 볼 문제</b>${bad.map((x) => `<div><span>${x[0].q.replace('<br>', ' ')}</span><strong>${x[0].o[x[0].a]}</strong></div>`).join('')}</div>` : ''}
<p>${Q.got ? `${T(k).tk} 1개를 받았어요` : '이 과목 스티커는 오늘 이미 받았어요'}</p><button class="do" data-lx="1">배우기로 돌아가기</button></div>`;
}

/* 우리 약속. 시각은 한국 시간, 남은 시간은 서버 시계로 센다 */
const sec = () => Date.now() / 1000 + off;
const kst = () => { const m = Math.floor((sec() + 32400) / 60); return { day: new Date(m * 60000).toISOString().slice(0, 10), min: m % 1440 }; };
const mins = (s) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
const hm = (s) => { const h = Number(s.slice(0, 2)); return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${s.slice(3)}`; };
const ppl = (ids) => S.people.filter((x) => ids.indexOf(x.id) >= 0);
const today = () => S.meets.filter((m) => m.due);
const picked = () => { const l = today(); return l.filter((m) => m.id === mt)[0] || l.filter((m) => !m.done)[0] || l[0]; };
const going = (m) => ps || ppl(m.who).map((x) => x.id);
const over = () => !!S && !!S.run && sec() >= S.run.until;
// 오늘 약속이 없을 때 가장 가까운 약속
function next() {
  const d0 = new Date(S.day + 'T00:00:00Z').getTime();
  for (let i = 1; i < 8; i++) {
    const d = new Date(d0 + i * 864e5), iso = d.toISOString().slice(0, 10), m = S.meets.filter((x) => x.once === iso || x.days.indexOf(d.getUTCDay()) >= 0)[0];
    if (m) return `${i === 1 ? '내일' : WD[d.getUTCDay()] + '요일'} ${hm(m.start)} · ${esc(m.title)}`;
  }
  return '';
}
function soon() {
  const l = today(), m = l.filter((x) => !x.done)[0];
  return m ? `<b class="el">${esc(m.title)}</b><small>오늘 ${hm(m.start)} · ${m.mins}분</small>` : l.length ? '<b>오늘 약속을 다 지켰어요!</b>' : `<b>우리 약속</b><small class="el">${next() || '오늘은 약속이 없어요'}</small>`;
}
function after(m) {
  const r = S.logs.filter((x) => x.id === m.done)[0], w = r ? ppl(r.who) : [];
  np = Math.min(np, Math.max(0, w.length - 1));
  if (!r || !r.ask || !w.length) return `<p class="yes">오늘 약속을 지켰어요!</p><p>${w.map((x) => esc(x.name)).join(', ')}</p>`;
  return `<form class="nf" id="nf"><p>${esc(r.ask)}</p>${seg(w.map((x) => x.name), np, 'np')}<div class="r"><input id="wi" data-k="${w[np].id}" data-r="${r.id}" maxlength="30" value="${esc(r.notes[w[np].id] || '')}" placeholder="${esc(r.ask)}" aria-label="${esc(r.ask)}" autocomplete="off"><button class="go">남기기</button></div></form><p class="yes">오늘 약속을 지켰어요!</p>`;
}
const RC = 2 * Math.PI * 150;
function running() {
  const r = S.run, end = over();
  return `<div class="rn ${end ? 'end' : ''}"><canvas class="ic" data-ic="${r.icon}"></canvas><h1>${esc(r.title)}</h1><p>${ppl(r.who).map((x) => esc(x.name)).join(', ')}</p>
${end ? '<h2>시간이 다 됐어요!</h2><button class="do" data-end="1">다 같이 했어요!</button>' : `<svg viewBox="0 0 340 340"><circle cx="170" cy="170" r="150" fill="none" stroke="#3c4a63" stroke-width="16"/><circle id="rc" cx="170" cy="170" r="150" fill="none" stroke="#ffc31f" stroke-width="16" stroke-dasharray="${RC} ${RC}" transform="rotate(-90 170 170)"/><text id="rt" x="170" y="196" text-anchor="middle" font-size="76" font-weight="700" fill="#fff"></text></svg>`}
<button class="qt" data-stop="1">${stop ? '정말 그만할까요?' : '그만하기'}</button></div>`;
}
let rang = mem.get('rang'), was = null;
function tick() {
  if (!S || !S.run) { was = null; return; }
  const r = S.run, l = Math.max(0, Math.ceil(r.until - sec())), end = over();
  if (end && was === false) { ding(); say('시간이 다 됐어요'); }
  if (end !== was) { was = end; render(); }
  if ($('#rt')) { $('#rt').textContent = Math.floor(l / 60) + ':' + ('0' + l % 60).slice(-2); $('#rc').setAttribute('stroke-dashoffset', RC * (1 - Math.min(1, (r.until - sec()) / (r.until - r.at)))); }
}
// 10분 전에 귀띔하고, 시간이 되면 약속 화면을 연다. 글을 적는 중이면 다 적을 때까지 기다린다
// 밤 화면. 저녁 순서를 다 했거나 밤 10시부터 아침 6시까지, 2분 동안 안 만지면 어두워진다
let hand = Date.now(), dark = false;
const late = () => { const m = kst().min; return m >= 1320 || m < 360 || (slot() === 'pm' && flowEnd('pm')); };
function wake() { hand = Date.now(); if (!dark) return; dark = false; $('#dark').style.display = 'none'; $('#dark').innerHTML = ''; }
function dusk() {
  if (!S || S.run || !tok || !late()) return wake2();
  if (!dark && Date.now() - hand < (Q || Z ? 600000 : 120000)) return;
  const n = now(), t = S.out && S.out.cal ? on(day(1))[0] : null;
  if (!dark) { dark = true; if (walk.walking()) walk.leave(); hush(); $('#dark').innerHTML = `<div class="nz">${S.kids.map((k) => `<canvas data-nz="${k.tribe || 'dino'}"></canvas>`).join('')}<i>z z z</i></div><b id="nt"></b><p id="nd"></p>`; $('#dark').style.display = 'block'; $$('[data-nz]').forEach((c) => fitV(c, beastV(c.getAttribute('data-nz'), 1))); }
  $('#nt').textContent = n.t; $('#nd').textContent = n.d + (t && kst().min >= 720 ? ` · 내일 ${t.title}` : '');
}
// 때가 지나면 켜되, 손댄 시각은 그대로 둔다
function wake2() { const h = hand; if (dark) { wake(); hand = h; } }
['touchstart', 'mousedown'].forEach((t) => document.addEventListener(t, () => { if (!dark) hand = Date.now(); }));
function bell() {
  if (S && S.out) nag();
  const n = kst(), f = document.activeElement;
  if (!S || S.run || S.day !== n.day || (f && f.id === 'wi')) return;
  if (rang.slice(0, 10) !== n.day) rang = n.day;
  // 순서는 시작 시각부터 30분 안에 한 번 저절로 연다. 배우는 중이거나 우산 화면이면 끝난 뒤에
  const fs = slot(), fd = fs && n.min - mins(S.flow[fs].at), fk = `|f${fs}${fs && S.flow[fs].at}`;
  if (fs && fd >= 0 && fd < 30 && !Q && !Z && !G && !rainy() && !flowEnd(fs) && rang.indexOf(fk) < 0) { wake(); rang += fk; mem.set('rang', rang); view = 'flow'; mode = ''; $('#win').style.display = 'none'; ding(); render(); say(`${FN[fs]}를 시작해요. ${flowSay(fs)}`); }
  today().filter((m) => !m.done).forEach((m) => {
    const d = n.min - mins(m.start), key = `|${d < 0 ? 'a' : 'b'}${m.id}${m.start}`;
    if (d < -10 || d >= 30 || rang.indexOf(key) >= 0) return;
    wake(); rang += key; mem.set('rang', rang); ding();
    if (d < 0) { toast(`${-d}분 뒤 ${m.title}`); return say(`${-d}분 뒤에 ${m.title}`); }
    view = 'meet'; mt = m.id; ps = null; page = 0; mode = ''; $('#win').style.display = 'none'; render(); toast(`${m.title}, 시작할까요?`); say(`${m.title}, 시작할까요?`);
  });
}

/* 짓기: 가게에서 고르고 → 빈 칸을 누른다. 지은 건물을 누르면 높이거나 옮긴다 */
const isFree = (k) => (x, y) => x >= 0 && y >= 0 && x < k.land && y < k.land && !(x === k.land - 1 && y === k.land - 1) && !k.builds.some((b) => b.x === x && b.y === y);
const chosen = (k) => k.builds.filter((b) => b.id === sel)[0];
// DB가 아직 예전이면 값이 있는 건물만 판다
const goods = (k) => ORDER[k.big ? 5 : 3].filter((i) => i < S.prices.length);
function panel(k) {
  const t = T(k), b = chosen(k), X = '<button class="cl" data-m="">닫기</button>';
  if (mode === 'put' || mode === 'move') return `<div class="lv ask"><canvas class="ic" data-md="${mode === 'put' ? pick + ',1' : b.i + ',' + b.l}"></canvas><b>${mode === 'put' ? `${t.bld[pick]}, 어디에 지을까?` : '어디로 옮길까?'}<small>빛나는 칸을 눌러요</small></b><button class="cl" data-m="${mode === 'put' ? 'shop' : 'sel'}">뒤로</button></div>`;
  if (mode === 'sel') { const c = S.prices[b.i][b.l]; return `<div class="lv ask"><canvas class="ic" data-md="${b.i},${b.l}"></canvas><b>${t.bld[b.i]}<small>${b.l}단계${b.l < 3 ? '' : ' · 다 자랐어요'}</small></b>${b.l < 3 ? `<button class="go" data-up="1" ${k.bal < c ? 'disabled' : ''}>높이기 ${tk(k, c)}</button>` : ''}${fine(b.i) && strolls(k) ? '<button class="cl" data-rd="1">타기</button>' : ''}<button class="cl" data-m="move">옮기기</button>${X}</div>`; }
  const per = k.big ? 5 : 3, all = goods(k), pages = Math.ceil(all.length / per), list = all.slice(shop * per, shop * per + per);
  return `<div class="lv sh">${list.map((i) => { const c = S.prices[i][0], no = k.bal < c; return `<button data-buy="${i}" class="${no ? 'no' : ''}"><canvas class="ic" data-md="${i},1"></canvas><b>${t.bld[i]}</b><span class="n">${no ? `${c - k.bal}개 더 모아요` : tk(k, c)}</span></button>`; }).join('')}<span class="sd">${pages > 1 ? `<button class="cl" data-sh="1">다른 건물<br><small>${shop + 1} / ${pages}</small></button>` : ''}${X}</span></div>`;
}
let geo = null;
/* 시즌 선물과 트리: 빈 칸에 놓고, 지을 칸을 고르는 동안에는 치운다 */
const boxed = (k) => !!S.season && S.season.got.indexOf(k.id) < 0;
const openable = (k) => boxed(k) && S.season.left <= 0;
function deco(k) {
  const w = air(), wh = peek.wx ? peek.wx === 'snow' : white(w, S.day, hour());
  if (!S.season) return { snow: wh };
  const n = k.land, f = isFree(k), c = [[0, n - 1], [n - 1, 0]], L = LOOK[S.season.id], r = { snow: L.snow || wh };
  for (let i = 1; i < n; i++) c.push([n - 1, i - 1], [i - 1, n - 1]);
  for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) c.push([x, y]);
  const free = c.filter((q) => f(q[0], q[1]));
  if (boxed(k) && !k.nb) r.gift = free.filter((q) => q[0] === n - 1)[0] || free[0];
  if (L.tree) r.tree = free.filter((q) => q !== r.gift && !(r.gift && q[0] === r.gift[0] && q[1] === r.gift[1]))[0];
  return r;
}
/* 깜짝 선물 상자: 빈 칸 하나에 놓인다. 어느 칸인지는 날짜로 정해 다시 그려도 그 자리에 있다 */
function boxAt(k, d) {
  if (!k.box) return null;
  const f = isFree(k), l = [], on = (q, x, y) => q && q[0] === x && q[1] === y; let h = 7;
  for (let x = 0; x < k.land; x++) for (let y = 0; y < k.land; y++) if (f(x, y) && !on(d.tree, x, y) && !on(d.gift, x, y)) l.push([x, y]);
  (S.day + k.id).split('').forEach((c) => { h = (h * 31 + c.charCodeAt(0)) % 9973; });
  return l.length ? l[h % l.length] : null;
}
const boxFull = (k) => k.box && !boxAt(k, deco(k)); // 빈 칸이 없으면 단추로 연다
let boxing = false;
function openBox(k) {
  if (wait || !k.box) return;
  const had = k.total; boxing = true;
  act('box', { kid: k.id }, (n) => { const t = T(k), c = n.kids.filter((x) => x.id === k.id)[0].total - had; ding(); $('#win').innerHTML = `<div><small>깜짝 선물 상자</small><h1>${t.tk} ${c}개!</h1><p>${c > 19 ? '우와, 정말 많이 나왔어요!' : '마을을 지을 때 써요'}</p><button data-x="1">와!</button></div>`; $('#win').style.display = 'flex'; if (!k.big) say(`${t.tk} ${c}개를 받았어요!`); });
}
/* 마을 산책: 건물이 이만큼 모이면 걸어 다닐 수 있다 */
const NEED = 5, ready = (k) => k.builds.length >= NEED, strolls = (k) => ready(k) && walk.can();
const strollOf = (k) => { const d = deco(k), t = tone(k), e = env(k); return { k, d: Object.assign(d, { fall: t.fall, bg: t.night || t.wet ? t.bg : k.tribe === 'robot' ? null : t.bg, tint: t.night ? [.5, .57, .82] : t.wet ? [.82, .87, .93] : null }), box: boxAt(k, d), prop: propOf(e), tap: meetIn, press: pressed, out() { if (H) { H = null; S.kids.forEach((x) => { if (world(x)) world(x).hold = ''; }); } drawn = ''; render(true); } }; };
const pressed = (b) => { if (b.getAttribute('data-co')) reply2(b.getAttribute('data-co')); };
function stroll() { const k = here(); if (view === 'visit' ? !walk.can() : !strolls(k)) return; hangUp(); mode = ''; hush(); settle(k); if (!walk.enter(strollOf(k))) return toast('이 기기에서는 산책을 할 수 없어요'); if (!K().big) say('마을을 걸어 볼까?'); }
function meetIn(what, v) {
  const k = here(), t = Date.now(); let n = '';
  if (what === 'box') return k === K() ? openBox(k) : says(`${k.name}의 선물 상자예요`);
  if (what === 'go') { if (H && !H.t) hangUp(); return null; }
  if (what === 'horn') { cheer(world(k), t); ding(); return walk.say(v.i === 14 ? '슈웅!' : v.i === 15 ? '뿌우!' : '빵빵!'); }
  if (what === 'build') n = T(k).bld[v.i];
  else if (what === 'car') {
    n = T(k).bld[v.i]; hangUp(); world(k).hold = v.id; H = { id: v.id, w: k.tribe, i: v.i, car: v.l, c: { name: n, kid: K().name }, n: { s: v.i === 14 ? '하늘을 날아 볼까요?' : '타고 마을을 돌아볼까요?', o: [['탈래!', () => ({ d: 'ride' })], ['안녕!', () => ({ d: 'x' })]] } };
    const f = H.n.o; f[0][1] = () => { const z = v; hangUp(); if (z.off) return { d: 'x' }; walk.ride(z); says(`${n}, 출발!`); return { d: 'x' }; }; bar2(); if (!K().big) say(H.n.s); return;
  } else if (what === 'friend') return talkTo(v);
  else if (what === 'deco' && propOf(env(k)) && propOf(env(k)).x === v[0] && propOf(env(k)).y === v[1]) { cheer(world(k), t); ding(); return says(evName(env(k).ev)); }
  else if (k !== K()) return null;
  else return S.season && boxed(k) ? (openable(k) ? unwrap(k) : walk.say(`${S.season.name} 선물`)) : null;
  walk.say(n); say(n);
}
const HI = ['❤️', '😊', '👋', '😆', '🎵', '😍'];
function greet(z, t) { mood(z, HI[Math.floor(Math.random() * HI.length)], t, 1800); z.jump = t; }
function unwrap(k) {
  const s = S.season;
  if (!openable(k)) return toast(`${s.name}에 열 수 있어요. ${s.left}일 남았어요`);
  act('gift', { kid: k.id }, () => { $('#win').innerHTML = `<div><small>${LOOK[s.id].open}</small><h1>${esc(k.name)}의 선물</h1><p>${T(k).tk} 3개가 들어 있었어요!</p><button data-x="1">와!</button></div>`; $('#win').style.display = 'flex'; if (!k.big) say(LOOK[s.id].open); });
}
function paint() {
  $$('[data-i]').forEach((e) => {
    const k = kof(e), w = k.tribe || 'dino', xl = /xl/.test(e.className), n = k.land;
    const put = xl && (mode === 'put' || mode === 'move'), d = deco(k);
    if (put) { delete d.tree; delete d.gift; }
    $$('.bdg,.mv').forEach((c) => { if (c.parentNode === e) e.removeChild(c); });
    const p = iso(e.querySelector('.land'), w, k.builds, 1, { host: e, snow: d.snow, tree: d.tree, gift: d.gift, n, pad: xl ? 130 : 50, free: put ? isFree(k) : null, sel: xl && mode === 'sel' && !fine(chosen(k).i) ? chosen(k) : null });
    if (xl) geo = p;
    // 건물을 놓는 동안에는 친구들이 비켜 주고 탈것은 제자리에 선다
    if (put) parked(e, k, w, p); else mount(e, w, p, settle(k, d), Date.now(), xl ? MAX : 6, boxAt(k, d), xl, propOf(env(k)));
    const c = e.querySelector('.pet'), z = Math.round(Math.min(xl ? 220 : 150, p.T * 1.8));
    c.style.width = c.style.height = z + 'px'; c.style.left = Math.round(p.x - z / 2) + 'px'; c.style.top = Math.round(p.y - z * .86) + 'px'; c.style.zIndex = 8 + 4 * n;
    fitV(c, S.season ? hat(beastV(w, level(k).n), LOOK[S.season.id].hat) : beastV(w, level(k).n));
  });
  $$('[data-ic]').forEach((c) => fitV(c, iconV(c.getAttribute('data-ic'))));
  $$('[data-md]').forEach((c) => { const a = c.getAttribute('data-md').split(','); fitV(c, model(K().tribe, Number(a[0]), Number(a[1]))); });
  $$('[data-px]').forEach((c) => { const a = c.getAttribute('data-px').split(':'), b = a[1].split(','); fitV(c, a[0] === 'b' ? beastV(b[0], 1) : a[0] === 'm' ? model(b[0], Number(b[1]), 1) : a[0] === 'i' ? iconV(b[0]) : gift()); });
  $$('[data-zd]').forEach((c) => drawScene(c, Z, Number(c.getAttribute('data-zd'))));
  if (Z && LG[Z.g]) paintLines();
  $$('[data-zh]').forEach((c) => drawShade(c, Z.e[Number(c.getAttribute('data-zh'))]));
  faces(); $$('[data-pl]').forEach((c) => { const a = c.getAttribute('data-pl').split(','); fitV(c, beastV(a[0], Number(a[1]))); });
  $$('[data-pet]').forEach((c) => fitV(c, beastV(c.getAttribute('data-pet'), 1)));
}
// 움직이는 것들의 자리를 지금 마을에 맞춘다
function settle(k, d) { const e = env(k), p = propOf(e); return sync(k, isFree(k), bare(k).full.concat(p ? [p.x + ',' + p.y] : []), Date.now(), e); }
function parked(e, k, w, p) { mount(e, w, p, { a: k.builds.filter((b) => fine(b.i)).map((b) => ({ id: 'c' + b.id, car: 1, i: b.i, l: b.l, dir: 0, x: b.x, y: b.y, fx: b.x, fy: b.y, t0: 0, d: 0 })) }, 0, 0, null, false); e.mv = null; }
setInterval(() => {
  if (document.hidden || dark || !S || !S.kids || (S.run && !walk.walking())) return;
  const t = Date.now(), done = {};
  if (walk.walking()) { const w = world(here()); if (w) live(w, t); if (t - hand > 180000) walk.leave(); return; }
  if (mode && mode !== 'chat') return;
  $$('[data-i]').forEach((e) => { const k = kof(e), w = k && world(k); if (w && e.mv && !done[k.id]) { done[k.id] = 1; update(e, live(w, t), t, w); } });
}, 100);
let drawn = '', marked = '', told2 = '';
function render(force) {
  // 바뀐 것이 없으면 다시 그리지 않는다. 글을 적는 중에도 건드리지 않는다
  if (mode === 'chat' && (!H || !live2() || !S)) { mode = ''; H = null; }
  if (mode && mode !== 'chat' && (view !== 'town' || !S || ((mode === 'sel' || mode === 'move') && !chosen(K())))) mode = '';
  // 산책 중에는 마을만 새로 쌓고, 약속이나 우산처럼 급한 화면이 오면 산책을 끝낸다
  if (walk.walking()) { if (tok && S && !S.run && live2() && !rainy() && (view === 'visit' ? place() : strolls(K()))) { settle(here()); return walk.refresh(strollOf(here())); } return walk.leave(); }
  const key = JSON.stringify([S, view, kid, page, who, tok, num, mode === 'chat' ? '' : mode, trip, sign2(), pick, sel, shop, mt, ps, np, stop, over(), Q, G, LS, C, W && [W.got, hour()], cd, calBad, rainy(), umb, slot(), Z]);
  if (!force && key === drawn || (zd && zd.on) || (lz && lz.on) || (spin && !force)) return;
  const inp = $('#wi'), typed = inp ? inp.value : '', ik = inp && inp.getAttribute('data-k');
  if (!force && inp && document.activeElement === inp) return;
  drawn = key;
  // 오래된 아이패드는 버린 캔버스의 메모리를 늦게 돌려줘 새 그림이 비어 보일 수 있다. 바로 비운다
  $$('#app canvas').forEach((c) => { c.width = c.height = 0; });
  if (!tok) return pairing();
  if (!S) { $('#app').innerHTML = `<div class="full"><b>불러오는 중</b></div>`; return; }
  if (S.run) { $('#app').innerHTML = running(); paint(); tick(); return; }
  const um = rainy();
  if (um) { $('#app').innerHTML = umbrella(um); paint(); return; }
  if ((view === 'flow' && !slot()) || !has(S, view)) view = 'home';
  if (view === 'visit' && !place()) view = 'trip';
  if (view === 'trip' && !K().tribe) view = 'town';
  if (view === 'play' && !can(K())) view = 'town';
  const v = ['tribe', 'play', 'trip', 'visit'].indexOf(view) >= 0 ? 'town' : view === 'flow' ? 'home' : view;
  $('#app').innerHTML = `<nav>${tabs().map(([a, b]) => `<button data-v="${a}" class="${v === a ? 'on' : ''}">${ICO[a]}${b}</button>`).join('')}</nav><main class="${view === 'town' && !K().tribe ? 'tribe' : view === 'visit' ? 'town' : view}">${V[view]()}</main>`;
  if (inp && $('#wi') && $('#wi').getAttribute('data-k') === ik) $('#wi').value = typed;
  paint();
}
const ICO = { cal: 'M5 8h6V4h4v4h10V4h4v4h6v28H5zM9 17v15h22V17zM12 20h6v5h-6z', learn: 'M3 7q9-3 16 2v26q-7-5-16-2zM37 7q-9-3-16 2v26q7-5 16-2z', home: 'M4 18L20 5l16 13v17H24V24h-8v11H4z', todo: 'M6 21l9 9L35 9', town: 'M3 35V20l8-7 8 7v15zM22 35V11l7-6 7 6v24z', meet: 'M20 3a17 17 0 1 0 0 34 17 17 0 0 0 0-34zM18 10h4v9l7 5-2 3-9-6z', wish: 'M20 3l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z' };
Object.keys(ICO).forEach((k) => { ICO[k] = `<svg viewBox="0 0 40 40"><path d="${ICO[k]}" ${k === 'todo' ? 'fill="none" stroke="currentColor" stroke-width="6"' : 'fill="currentColor" fill-rule="evenodd"'}/></svg>`; });
const MSG = { net: '인터넷 연결을 확인해 주세요', server: '잠시 뒤 다시 해 주세요', code: '번호가 다르거나 시간이 지났어요', busy: '여러 번 틀려서 잠시 쉬어요. 10분 뒤 다시 해 주세요', gone: '바뀐 내용을 다시 불러왔어요', wait: '아직 열 수 없어요', early: '아직 시간이 남았어요', poor: '조금 더 모아야 해요', spot: '다른 칸을 골라요', many: '부모님이 먼저 보실 소원이 3개 있어요', sql: 'DB 준비가 아직이에요', off: 'Supabase 설정이 아직 없어요', secret: '비밀 키가 들어 있어 막았어요' };
function pairing(m) {
  $('#app').innerHTML = `<div class="pair"><div><h1>이 아이패드를 등록해요</h1><p>부모 폰에서 <b>설정 → 아이패드 등록</b>을 누르면 번호 8자리가 나와요.</p>${navigator.standalone === false ? '<p class="tip">먼저 공유 버튼에서 <b>홈 화면에 추가</b>를 누르고, 그 아이콘으로 열어 등록하세요. 주소창 없이 크게 나와요.</p>' : ''}<output>${(num + '--------').slice(0, 8).replace(/(.{4})/, '$1 ').replace(/-/g, '·')}</output><p class="er">${m || ''}</p></div><div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '지움', 0, '확인'].map((x) => `<button data-n="${x}" ${wait ? 'disabled' : ''}>${x}</button>`).join('')}</div></div>`;
}

/* 서버에서 받은 상태를 넣고, 늘어난 스티커와 이룬 소원을 축하한다 */
function take(n) {
  if (!n || n.err) return false;
  trim(n);
  const o = S;
  // 1초 안쪽 차이는 통신 시간이라 그대로 둔다
  if (Math.abs(n.now - sec()) > 1) { off += n.now - sec(); mem.set('off', off); }
  delete n.now;
  if (n.run && !(o && o.run)) stop = false;
  S = n;
  mem.set('state', JSON.stringify(n));
  if (kid >= n.kids.length) kid = 0;
  link();
  render();
  setTimeout(bell, 0);
  setTimeout(gather, 0);
  if (!o) return true;
  const won = n.wishes.filter((w) => w.st === 'win' && !o.wishes.some((x) => x.id === w.id && x.st === 'win'))[0];
  const got = [];
  n.kids.forEach((k) => {
    const b = o.kids.filter((x) => x.id === k.id)[0];
    if (!b || k.total <= b.total || ((boxing || (G && G.k === 'spin')) && n.kids.indexOf(k) === kid)) return;
    const again = can(k) && k.play.all && b.play && !b.play.all;
    const up = level(k).n > level(b).n, wide = k.land > b.land && k.tribe === b.tribe;
    got.push([up ? `${k.name} Lv.${level(k).n} ${rank(k)}! 땅이 넓어졌어요` : `${T(k).hi} ${k.name} ${T(k).tk} ${k.total - b.total}개!${again ? ' 룰렛 한 번 더!' : wide ? ' 땅이 넓어졌어요' : ''}`, up ? `${k.name} Lv.${level(k).n}!` : `${k.name} ${T(k).tk} ${k.total - b.total}개!`]);
    $$('.pet').forEach((p) => { p.className = 'pet hop'; setTimeout(() => { p.className = 'pet'; }, 1300); });
  });
  boxing = false;
  const box = n.kids.filter((k) => k.box && !o.kids.some((x) => x.id === k.id && x.box));
  if (box.length && !got.length && !walk.walking()) got.push([`${box.map((k) => k.name).join(', ')} 마을에 선물 상자가 나타났어요!`]);
  if (got.length) { ding(); toast(got.length > 1 ? got.map((x) => x[1]).join(' · ') : got[0][0]); }
  if (won) {
    const x = S.kids.filter((k) => k.id === won.kid)[0];
    $('#win').innerHTML = `<div><small>${esc(x ? x.name : '우리 가족')}의 소원</small><h1>${esc(won.title)}</h1><p>${won.need}개를 다 모았어요!</p><button data-x="1">와!</button></div>`;
    $('#win').style.display = 'flex';
    ding();
  }
  return true;
}
function fail(r) {
  if (r.err === 'device') { tok = ''; S = null; mem.set('token', ''); mem.set('state', ''); mem.set('cal', ''); C = null; if (rt) rt.close(); rt = null; room = ''; num = ''; render(true); return; }
  toast(MSG[r.err] || MSG.server);
  if (r.err === 'gone') load();
}
let busy = false;
function load() {
  if (!tok || busy || !cfg.url) return;
  busy = true;
  rpc(cfg, 'pad_state', { p_token: tok }).then((r) => {
    busy = false;
    $('#off').style.display = r.err && r.err !== 'device' ? 'block' : 'none';
    if (r.err === 'device') fail(r); else take(r);
  });
}
function act(d, p, then) {
  if (wait) return;
  wait = true;
  rpc(cfg, 'pad_act', { p_token: tok, p_do: d, p }).then((r) => {
    wait = false;
    if (r.err) { boxing = false; return fail(r); }
    if (then) then(r);
    take(r);
    if (rt) rt.send('changed');
    // 부모 폰 알림. 실패해도 5분 안에 서버가 다시 보낸다
    if (['tribe', 'build', 'move', 'up', 'note', 'back', 'quiz', 'spin', 'box'].indexOf(d) < 0) fetch('/push', { method: 'POST' }).catch(() => {});
  });
}
function link() {
  if (room === S.topic) return;
  if (rt) rt.close();
  room = S.topic;
  rt = connect(cfg, room, { state(s) { if (s === 'on') load(); }, msg(e) { if (e === 'changed') load(); } });
}

/* 누르기 */
document.addEventListener('click', (e) => {
  let b = e.target;
  while (b && b !== document && b.tagName !== 'BUTTON') b = b.parentNode;
  if (!b || b === document) return tap(e);
  if (b.disabled) return;
  const a = (n) => b.getAttribute('data-' + n);
  if (b.id === 'dark') return wake();
  if (a('co')) return reply2(a('co'));
  if (a('ch')) return chipTap(a('ch'));
  if (a('fw')) return flowSee();
  if (a('to')) { trip = a('to'); view = 'visit'; mode = ''; render(); const n = place(); if (n && !K().big) say(`${n.nb ? n.name : n.name + ' 마을'}에 도착했어요`); return; }
  if (a('rd')) { const z = world(K()).a.filter((q) => q.b === sel)[0]; stroll(); if (z && walk.walking()) { walk.ride(z); says(`${T(K()).bld[z.i]}, 출발!`); } return; }
  if (a('v')) { hangUp(); leave(); view = a('v'); page = 0; cd = 0; mode = ''; shop = 0; if (Q && Q.end) Q = null; Z = null; mt = ''; ps = null; np = 0; hush(); render(); if (view === 'todo') hello(); if (view === 'learn') fetchLessons(); if (view === 'cal' && Date.now() - calAt > 6e4) { calAt = 0; gather(); } }
  else if (a('go')) { kid = Number(a('go')); page = 0; view = K().tribe ? 'todo' : 'tribe'; render(); hello(); }
  else if (a('kid')) { hangUp(); leave(); kid = Number(a('kid')); page = 0; mode = ''; shop = 0; if (Q) Q = null; if (view === 'learn') fetchLessons(); hush(); render(); hello(); }
  else if (a('who')) { who = Number(a('who')); render(true); }
  else if (a('pg')) { page += Number(a('pg')); render(); }
  else if (a('cd')) { cd = Number(a('cd')); page = 0; render(); }
  else if (a('um')) { const all = () => took().indexOf('x') >= 0 || S.kids.every((k) => took().indexOf(k.id) >= 0); umb = S.day + took() + '|' + a('um'); mem.set('umb', umb); render(); if (all() && a('um') !== 'x') { ding(); toast('잘 다녀오세요!'); say('잘 다녀오세요'); } }
  else if (a('gift')) unwrap(K());
  else if (a('bo')) openBox(K());
  else if (a('wa')) stroll();
  else if (a('py')) { const w = a('py'); if (w === 'out') { leave(); render(); } else if (w === 'say') saySum(); else if (w === 'next') nextQ(); else if (w === 'go') roll(); else play(w); }
  else if (a('pa')) reply(Number(a('pa')));
  else if (a('lk')) study(a('lk'));
  else if (a('la')) answer(Number(a('la')));
  else if (a('ln')) { if (Q.i < Q.l.length - 1) step(); else finish(); }
  else if (a('lx')) { Q = null; render(); fetchLessons(); }
  else if (a('ls')) speakQ();
  else if (a('ph')) sound(a('ph'), 1);
  else if (a('sy')) say(a('sy'));
  else if (a('zg')) zStart(a('zg'));
  else if (a('wg')) { Z = makeWrite(a('wg'), L().ink, L().ws[a('wg')], K().lv); render(); say(told(Z)); }
  else if (a('wq')) { const w = a('wq'); if (w === 'say') return say(told(Z)); if (w === 'next') { if (Z.t) Z.k++; Z.t = Z.t ? 0 : 1; Z.u = 0; ink(Z); render(); return say(told(Z)); } clearTimeout(zt); Z = w === 'out' ? null : { wr: 1 }; render(); sendInk(false); }
  else if (a('zq')) { clearTimeout(zt); Z = a('zq') === 'out' ? null : {}; render(); }
  else if (a('zi')) { Z.sel = Z.sel === Number(a('zi')) ? -1 : Number(a('zi')); render(); }
  else if (a('zs')) drop(Z.sel, Number(a('zs')));
  else if (a('zc')) flip(Number(a('zc')));
  else if (a('zn')) { const n = a('zn'); if (Z.end || Z.done.indexOf(Number(n.slice(1))) >= 0) return; if (Z.sel === -1) { Z.sel = n; render(); } else if (Z.sel === n) { Z.sel = -1; render(); } else join(Z.sel, n); }
  else if (a('zp')) { const r = b.getBoundingClientRect(), n = Number(a('zp')), l = DOT[Z.d][3].length; if (n === Z.at || (Z.at === l && !n)) dotTo(r.left + r.width / 2, r.top + r.height / 2); else if (n > Z.at) say(`다음은 ${Z.at + 1}`); }
  else if (a('fs')) flowGo(a('fs'), 'step');
  else if (a('fb')) flowGo(a('fb'), 'back');
  else if (a('ct')) { if (Q.cnt < Q.l[Q.i].n) { Q.cnt++; say(COUNT[Q.cnt - 1]); render(); } }
  else if (a('wd')) { Q.gl = a('wd'); const w = Q.gl.toLowerCase(); if (Q.look.indexOf(w) < 0) Q.look.push(w); say(Q.gl, true); render(); }
  else if (a('rq')) say(read(Q.l[Q.i].q));
  else if (a('rd')) say(Q.l[Q.i].text.text, Q.kind === 'news');
  else if (a('mt')) { mt = a('mt'); ps = null; np = 0; render(); }
  else if (a('ps')) { const g = going(picked()), i = a('ps'); ps = g.indexOf(i) < 0 ? g.concat(i) : g.filter((x) => x !== i); render(); }
  else if (a('np')) { np = Number(a('np')); render(); }
  else if (a('goes')) act('go', { meet: a('goes'), who: going(picked()) }, () => { mt = a('goes'); ps = null; np = 0; view = 'meet'; ding(); });
  else if (a('end')) act('end', { id: S.run.id }, () => { mt = S.run.meet; view = 'meet'; });
  else if (a('stop')) { if (!stop) { stop = true; render(); setTimeout(() => { stop = false; render(); }, 4000); } else act('stop', { id: S.run.id }); }
  else if (a('say')) say(a('say'));
  else if (a('x')) $('#win').style.display = 'none';
  else if (a('done')) { const t = K().tasks.filter((x) => x.id === a('done'))[0]; act('done', { task: t.id }, () => { if (t.chk) toast('부모님께 보냈어요. 확인하면 스티커를 받아요'); else if (!K().big) say('참 잘했어요!'); }); }
  else if (a('tribe')) { const w = a('tribe'); act('tribe', { kid: K().id, tribe: w }, () => { view = 'town'; if (!K().big) say(TR[w].n); }); }
  else if (a('n')) key(a('n'));
  else if (a('m') !== null) { mode = a('m'); if (!mode) shop = 0; render(); }
  else if (a('sh')) { shop = (shop + 1) % Math.ceil(goods(K()).length / (K().big ? 5 : 3)); render(); }
  else if (a('buy')) { const i = Number(a('buy')), c = S.prices[i][0], n = T(K()).bld[i]; if (!K().big) say(n); if (K().bal < c) return toast(`${T(K()).tk} ${c - K().bal}개를 더 모으면 지을 수 있어요`); pick = i; mode = 'put'; render(); }
  else if (a('up')) { const b = chosen(K()); act('up', { id: b.id, l: b.l }, () => built(`${T(K()).bld[b.i]} ${b.l + 1}단계!`)); }
});
function built(t) { ding(); toast(`${T(K()).hi} ${t}`); }
function tap(e) {
  if (!live2() || !geo || !e.target) return;
  // 친구를 누르면 폴짝 뛰며 이름을 알려 준다. 빈 곳을 눌렀거나 앞에 건물이 있으면 그 땅과 건물로 본다
  const fr = e.target.getAttribute('data-fr'), bx = e.target.getAttribute('data-bx'), host = $('.xl'), h = host.getBoundingClientRect();
  if (fr || bx) {
    const c = e.target, r = c.getBoundingClientRect(), g = c.getContext('2d').getImageData(Math.floor((e.clientX - r.left) / r.width * c.width), Math.floor((e.clientY - r.top) / r.height * c.height), 1, 1).data, f = geo.hit(e.clientX - h.left, e.clientY - h.top);
    const z = fr && world(here()).a.filter((q) => q.id === fr)[0], at = bx ? (c.parentNode.style.zIndex - 11) / 2 : z.fly || z.alt ? 99 : z.x + z.y, over = f && f.x + f.y > at;
    if (g[3] && !over && (!mode || mode === 'chat')) {
      if (bx) return view === 'visit' ? says(`${here().name}의 선물 상자예요`) : openBox(K());
      if (z.car && view === 'visit') { mood(z, '👋', Date.now(), 1500); return says(T(here()).bld[z.i]); }
      if (z.car) { hangUp(); sel = z.b; mode = 'sel'; if (!K().big) say(T(K()).bld[z.i]); return render(); }
      return talkTo(z);
    }
  } else if (e.target.className !== 'land') return;
  const x = e.clientX - h.left, y = e.clientY - h.top, k = here();
  if (view === 'visit') { const b = geo.hit(x, y); return b ? says(T(k).bld[b.i]) : null; }
  if (mode === 'chat') return;
  if (mode === 'put' || mode === 'move') {
    const c = geo.spot(x, y);
    if (!isFree(k)(c[0], c[1])) return toast('빛나는 칸을 눌러요');
    if (mode === 'put') { const n = T(k).bld[pick]; act('build', { kid: k.id, i: pick, x: c[0], y: c[1] }, () => { mode = ''; shop = 0; const c = count(K()); built(`${n} 완성!${K().builds.length < MAX ? ` 새 친구 ${friend(K().tribe, c - 1).name}!` : ''}`); }); }
    else act('move', { id: sel, x: c[0], y: c[1] }, () => { mode = ''; });
    return;
  }
  if (geo.box(x, y)) return unwrap(k);
  const b = geo.hit(x, y);
  if (b) { sel = b.id; mode = 'sel'; if (!k.big) say(T(k).bld[b.i]); } else if (mode === 'sel') mode = '';
  render();
}
const hello = () => { if (view === 'tribe' && !K().big) say('어느 종족으로 살까?'); if (view === 'todo' && !K().big) say(left(K()) ? `할 일이 ${left(K())}개 있어요` : '할 일을 다 했어요!'); };
function key(n) {
  if (n === '지움') num = num.slice(0, -1);
  else if (n !== '확인') num = (num + n).slice(0, 8);
  if (n !== '확인') return pairing();
  if (num.length < 8) return pairing('숫자 8자리를 모두 눌러 주세요');
  if (!cfg.url) return pairing(MSG[cfg.why] || MSG.net);
  wait = true; pairing('확인하는 중');
  rpc(cfg, 'pad_pair', { p_code: num }).then((r) => {
    wait = false; num = '';
    if (!r.token) return pairing(MSG[r.err] || MSG.server);
    tok = r.token; mem.set('token', tok); view = 'home'; render(); load();
  });
}
document.addEventListener('submit', (e) => {
  e.preventDefault();
  const v = $('#wi').value.trim(), p = S.kids[who];
  if (e.target.id === 'nf') { const i = $('#wi'); i.blur(); act('note', { id: i.getAttribute('data-r'), who: i.getAttribute('data-k'), text: v }, () => { toast(v ? '약속 기록에 남겼어요' : '기록을 지웠어요'); }); return; }
  if (!v) return toast('소원을 적어 주세요');
  $('#wi').blur();
  act('ask', { kid: p ? p.id : null, title: v }, () => { $('#wi').value = ''; toast('부모님께 소원을 보냈어요'); });
});
document.addEventListener('focusout', () => setTimeout(() => window.scrollTo(0, 0), 50));
document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
document.addEventListener('gesturestart', (e) => e.preventDefault());

/* 시계와 놓친 변화 챙기기 */
setInterval(() => { const n = now(); if ($('#clock')) { $('#clock').textContent = n.t; $('#date').textContent = n.d; } bell(); dusk(); if (S && (view === 'home' || live2()) && !dark && sign2() !== marked) { marked = sign2(); if (!mode || mode === 'chat') render(); const e = live2() && env(here()); if (e && e.ev && told2 !== e.ev.id) { told2 = e.ev.id; if (!H) (walk.walking() ? walk.say : toast)(`${evName(e.ev)}!`); } } }, 5000);
setInterval(tick, 500);
setInterval(load, 60000);
setInterval(gather, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
let rz = 0;
window.addEventListener('resize', () => { if (document.activeElement && document.activeElement.id === 'wi') return; clearTimeout(rz); rz = setTimeout(() => render(true), 200); });
function start() {
  config().then((c) => {
    cfg = c;
    if (!c.url) { if (tok) $('#off').style.display = 'block'; else pairing(MSG[c.why] || ''); return setTimeout(start, 15000); }
    if (S) link(); load();
  });
}
render(true);
start();
