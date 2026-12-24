/* 아이패드와 부모 폰을 함께 눌러 본다. SHOTS=폴더 를 주면 화면을 저장한다 */
import assert from 'node:assert/strict';
import { click, kid, plan, see, serve, tab } from './server.mjs';
const P = 4320, s = await serve(P), { db, b, watch, snap, errs, over } = s;
let n = 0; const ok = (t) => { n++; console.log('통과:', t); };
try {
  const pad = watch(await (await b.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true })).newPage()), ph = watch(await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true })).newPage());

  await ph.goto(`http://localhost:${P}/phone`); await see(ph, 'Google 로그인을 먼저 켜 주세요'); s.o.gOn = true; await click(ph, '다시 확인하기'); await see(ph, 'Google로 로그인'); assert.equal(await ph.locator('input').count(), 0); await snap(ph, 'login'); ok('로그인은 Google만');
  await click(ph, 'Google로 로그인'); await see(ph, '새 가입을 잠시 켜 주세요'); assert.equal(new URL(ph.url()).search, ''); ok('막힌 이유를 알려 줌');
  s.o.who = 'other'; await click(ph, 'Google로 로그인'); await see(ph, '우리 가족으로 등록된 계정이 아니에요'); ok('가족이 아니면 막음');
  s.o.who = 'dad'; await click(ph, 'Google로 로그인'); await see(ph, '확인할 것'); assert.equal(new URL(ph.url()).search, ''); ok('부모 로그인');
  await pad.goto(`http://localhost:${P}/`); await see(pad, '이 아이패드를 등록해요');
  const type = async (v) => { for (const d of v) await pad.locator(`[data-n="${d}"]`).click(); await pad.locator('[data-n="확인"]').click(); };
  await type('00000000'); await see(pad, '번호가 다르거나'); await snap(pad, 'pair'); await tab(ph, '설정'); await click(ph, '등록 번호 받기'); await ph.waitForSelector('output'); await snap(ph, 'code');
  await type((await ph.textContent('output')).replace(/\D/g, '')); await see(pad, '첫째'); ok('폰 번호로 아이패드 등록');
  await plan(ph, '할 일'); await click(ph, '추천 할 일 넣기'); await see(ph, '학교 숙제'); await ph.waitForTimeout(500); await click(ph, '추천 할 일 넣기'); await see(ph, '장난감 정리'); await see(ph, '이 닦기'); await ph.waitForTimeout(400); await snap(ph, 'tasks');
  await db.exec(`update town.task set days = '{0,1,2,3,4,5,6}'`); await click(ph, '할 일 넣기'); await ph.fill('#t', '받아쓰기 <b>'); await ph.locator('[data-f=today][data-val=true]').click(); await ph.locator('[data-f=stars][data-val="3"]').click(); assert.equal(await ph.inputValue('#t'), '받아쓰기 <b>'); await snap(ph, 'taskform'); await click(ph, '저장'); await see(ph, '받아쓰기 <b>');
  await see(pad, '할 일 5개 남음'); ok('폰에서 넣은 할 일이 아이패드에 바로 뜸 (꺾쇠도 글자로)');
  await pad.locator('[data-go="0"]').click(); await see(pad, '어느 종족으로 살까'); await snap(pad, 'tribe'); await pad.locator('[data-tribe=dino]').click(); await see(pad, '이제 막 시작했어요');
  await pad.locator('[data-kid="1"]').click(); await pad.locator('[data-tribe=sea]').click(); await see(pad, '진주'); ok('아이마다 종족 고르기');
  await tab(pad, '할 일'); await see(pad, '장난감 정리'); await snap(pad, 'todo-small'); await pad.locator('[data-done]').first().click(); await see(pad, '첨벙!'); await see(pad, '다 했어요'); ok('바로 스티커');
  await pad.locator('[data-kid="0"]').click(); await see(pad, '받아쓰기 <b>'); await pad.locator('.li', { hasText: '학교 숙제' }).locator('button').click(); await see(pad, '부모님 확인 중'); await snap(pad, 'todo-big');
  await tab(ph, '오늘'); await see(ph, '스티커 2개 주기'); await snap(ph, 'confirm'); await click(ph, '스티커 2개 주기'); await see(pad, '크아앙!'); await see(pad, '다 했어요'); ok('숙제는 폰에서 확인하면 아이패드에 바로 적립');
  await tab(pad, '소원'); await pad.fill('#wi', '놀이공원'); await click(pad, '소원 보내기'); await see(pad, '부모님께 소원을 보냈어요'); assert.equal(await pad.inputValue('#wi'), '');
  await see(ph, '새 소원'); await click(ph, '개수 정하기'); await ph.fill('#n', '5'); assert.match(await ph.textContent('#est'), /약 \d+일/); await snap(ph, 'wishform'); await click(ph, '정하기'); await see(ph, '모으는 중 0/5'); await see(pad, '5개 남았어요'); await snap(pad, 'wish'); ok('아이가 보낸 소원에 부모가 개수를 정함');
  await click(ph, '소원 넣기'); await ph.fill('#t', '캠핑 가기'); await ph.locator('[data-val=null]').click(); await ph.fill('#n', '40'); await click(ph, '정하기'); await see(ph, '모으는 중 0/40'); await snap(ph, 'wishes');
  await tab(pad, '할 일'); for (const t of ['책 읽기', '가방 챙기기', '받아쓰기']) { await pad.locator('.li', { hasText: t }).locator('button').click(); await pad.waitForFunction((x) => [...document.querySelectorAll('.li')].find((e) => e.textContent.includes(x)).querySelector('.ok'), t); }
  await see(pad, '5개를 다 모았어요!'); await snap(pad, 'win'); await click(pad, '와!'); ok('소원 달성 축하');
  await tab(pad, '홈'); await pad.waitForTimeout(3200); await snap(pad, 'home'); await tab(pad, '마을'); await snap(pad, 'town');
  await tab(ph, '오늘'); await see(ph, '이뤄 줬어요'); await snap(ph, 'grant'); await click(ph, '이뤄 줬어요'); await see(ph, '이뤄 준 소원으로'); ok('이뤄 준 소원 기록');
  const tot = () => pad.evaluate(() => JSON.parse(localStorage['town.state']).kids.map((k) => k.total)); assert.deepEqual(await tot(), [7, 1]);
  await snap(ph, 'today'); await kid(ph, 0); await see(ph, '모으는 소원'); await ph.goBack(); await see(ph, '확인할 것'); await kid(ph, 1); await click(ph, '‹ 뒤로'); await see(ph, '확인할 것'); await ph.waitForTimeout(150);
  await plan(ph, '할 일'); await click(ph, '할 일 넣기'); await see(ph, '스티커 주는 때'); await ph.goBack(); await see(ph, '책 읽기'); assert.equal(await ph.locator('#f').count(), 0); await click(ph, '할 일 넣기'); await click(ph, '취소'); await ph.waitForTimeout(150); await click(ph, '할 일 넣기'); await see(ph, '스티커 주는 때'); await tab(ph, '소원'); await ph.waitForTimeout(150); assert.equal(await ph.evaluate(() => history.state), null); ok('뒤로 버튼과 스와이프(방문 기록)로 나옴'); await kid(ph, 0); await snap(ph, 'kid'); await click(ph, '되돌리기'); await click(ph, '정말 되돌릴까요?'); await see(ph, '되돌렸어요'); await pad.waitForFunction(() => JSON.parse(localStorage['town.state']).kids[0].total < 7); ok('두 번 눌러야 되돌림, 아이패드에도 반영');
  s.o.down = true; await tab(pad, '할 일'); await pad.locator('[data-kid="1"]').click(); await pad.locator('[data-done]').first().click(); await see(pad, '잠시 뒤 다시'); s.o.down = false; await pad.locator('[data-done]').first().click(); await pad.waitForFunction(() => JSON.parse(localStorage['town.state']).kids[1].total === 2); ok('저장 실패를 알리고 다시 누르면 됨');
  const before = await tot(); await pad.reload(); await see(pad, '둘째'); assert.deepEqual(await tot(), before); await ph.reload(); await see(ph, '확인할 것'); ok('껐다 켜도 그대로');
  assert.deepEqual(await pad.evaluate(() => [document.documentElement.scrollHeight, document.documentElement.scrollWidth]), [768, 1024]);
  await tab(ph, '설정'); await click(ph, '끊기'); await click(ph, '정말 끊을까요?'); await see(pad, '이 아이패드를 등록해요'); assert.equal(await pad.evaluate(() => localStorage['town.state']), ''); ok('폰에서 끊으면 아이패드가 바로 잠기고 내용도 지워짐');
  await click(ph, '로그아웃'); await see(ph, '등록된 Google 계정만'); ok('로그아웃');
  assert.deepEqual(errs, []); assert.deepEqual(over, []); ok('화면 오류와 넘침 0');
  console.log(`화면 시험 ${n}개 통과`);
} finally { await s.close(); }
process.exit(0);
