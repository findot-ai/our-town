/* 우리 약속: 폰에서 정하고, 아이패드가 알리고, 함께하고, 한 줄 남긴다 */
import assert from 'node:assert/strict';
import { DAD } from './db.mjs';
import { click, plan, see, serve, tab } from './server.mjs';
const P = 4340, s = await serve(P), { db, rpc, b, watch, snap, errs, over } = s;
let n = 0; const ok = (t) => { n++; console.log('통과:', t); };
const kst = (add) => new Date(Date.now() + 324e5 + add * 6e4).toISOString(), hm = (add) => kst(add).slice(11, 16);
try {
  const { code, kids } = await rpc(DAD, 'home_act', { p_do: 'code', p: {} }), { token } = await rpc(null, 'pad_pair', { p_code: code });
  for (const [i, t] of ['dino', 'sea'].entries()) await rpc(null, 'pad_act', { p_token: token, p_do: 'tribe', p: { kid: kids[i].id, tribe: t } });
  const c = await b.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true }); await c.addInitScript((t) => { if (!localStorage['town.token']) localStorage['town.token'] = t; }, token);
  const pad = watch(await c.newPage()), ph = watch(await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true })).newPage());
  await pad.goto(`http://localhost:${P}/`); await see(pad, '오늘은 약속이 없어요'); await tab(pad, '약속'); await see(pad, '부모님 폰에서 함께할 시간을 정해요'); await snap(pad, 'none');
  s.o.gOn = true; s.o.who = 'dad'; await ph.goto(`http://localhost:${P}/phone`); await click(ph, 'Google로 로그인'); await see(ph, '확인할 것'); await plan(ph, '약속'); await see(ph, '아직 없어요');
  // 독서가 아닌 약속도 이름을 직접 적어 만든다
  await click(ph, '약속 넣기'); await click(ph, '저장'); await see(ph, '약속 이름을 적어 주세요'); await ph.fill('#t', '영화 보는 밤 <b>'); await click(ph, '하루만'); await ph.fill('#od', kst(1440).slice(0, 10)); await ph.fill('#mi', '200'); await click(ph, '저장'); await see(ph, '5분에서 180분'); await ph.fill('#mi', '120'); await snap(ph, 'form-custom'); await click(ph, '저장'); await see(ph, '영화 보는 밤 <b>');
  await see(pad, '내일'); await see(pad, '영화 보는 밤 <b>'); await snap(pad, 'tomorrow'); ok('이름과 날짜를 직접 정한 약속');
  await tab(pad, '홈'); await click(ph, '약속 넣기'); await click(ph, '저녁 산책'); assert.equal(await ph.inputValue('#ak'), '걸은 곳'); await ph.fill('#st', hm(0)); await click(ph, '2개'); await snap(ph, 'form-pre'); await click(ph, '저장');
  await see(pad, '저녁 산책, 시작할까요?'); await see(pad, '누가 함께하나요?'); await snap(pad, 'ready'); ok('시간이 되면 아이패드가 약속 화면을 열고 알림');
  await tab(pad, '홈'); await pad.reload(); await see(pad, '첫째'); await pad.waitForTimeout(400); assert.equal(await pad.locator('main.home').count(), 1); await snap(pad, 'home'); ok('같은 약속을 두 번 알리지 않음');
  await tab(pad, '약속'); await pad.locator('[data-ps]', { hasText: '둘째' }).click(); await pad.locator('[data-ps]', { hasText: '엄마' }).click(); assert.equal(await pad.locator('.pp .on').count(), 2); assert.deepEqual(await pad.locator('.pp button').allTextContents(), ['첫째', '둘째', '엄마', '아빠']); await click(pad, '시작하기'); await see(pad, '그만하기'); assert.match(await pad.textContent('#rt'), /^(30:00|29:5\d)$/); assert.equal(await pad.locator('nav').count(), 0); await snap(pad, 'run'); await see(ph, '지금 하는 중'); await snap(ph, 'phone-run'); ok('고른 사람만 시작, 폰에도 바로 보임');
  const t0 = await pad.textContent('#rt'); await pad.waitForTimeout(1300); assert.notEqual(await pad.textContent('#rt'), t0); await click(pad, '그만하기'); await see(pad, '정말 그만할까요?'); await click(pad, '정말'); await see(pad, '누가 함께하나요?'); ok('두 번 눌러야 그만둠');
  await click(pad, '시작하기'); await see(pad, '그만하기'); await db.exec(`update town.run set until = clock_timestamp() + interval '1 second'`); await pad.reload(); await see(pad, '시간이 다 됐어요!'); await snap(pad, 'end'); await click(pad, '다 같이 했어요!'); await see(pad, '공룡 알 2개! · 둘째 진주 2개!'); await see(pad, '걸은 곳'); ok('껐다 켜도 이어지고, 끝나면 함께한 아이에게 스티커');
  await pad.fill('#wi', '뒷산'); await click(pad, '남기기'); await see(pad, '약속 기록에 남겼어요'); await see(pad, '오늘 · 뒷산'); await pad.locator('[data-np="2"]').click(); assert.equal(await pad.inputValue('#wi'), ''); await pad.fill('#wi', '공원 <i>'); await click(pad, '남기기'); await see(pad, '뒷산, 공원 <i>'); await pad.waitForTimeout(3200); await snap(pad, 'done'); await see(ph, '엄마: 공원 <i>'); await snap(ph, 'phone-list'); ok('사람마다 한 줄 남기고 폰에서도 봄');
  await click(ph, '되돌리기'); await click(ph, '정말 되돌릴까요?'); await see(ph, '되돌렸어요'); await see(pad, '누가 함께하나요?'); assert.equal((await rpc(null, 'pad_state', { p_token: token })).kids[0].total, 0); ok('되돌리면 다시 할 수 있음');
  if (hm(6) > hm(0)) { await rpc(DAD, 'home_act', { p_do: 'meet', p: { title: '보드게임', icon: 'dice', days: [0, 1, 2, 3, 4, 5, 6], once: '', start: hm(6), mins: 40, stars: 0, who: [kids[0].id], ask: '' } }); await tab(pad, '할 일'); await pad.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await see(pad, '분 뒤 보드게임'); assert.equal(await pad.locator('main.todo').count(), 1); ok('10분 전에는 화면을 바꾸지 않고 귀띔만'); }
  for (let i = 0; i < 4; i++) await rpc(DAD, 'home_act', { p_do: 'meet', p: { title: '아주아주 긴 이름의 가족 약속 시간' + i, icon: 'love', days: [0, 1, 2, 3, 4, 5, 6], once: '', start: '23:59', mins: 180, stars: 3, who: [kids[0].id], ask: '' } });
  await pad.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await pad.waitForTimeout(3300); await tab(pad, '약속'); await see(pad, '다음 약속'); await snap(pad, 'many'); await click(pad, '다음 약속'); await see(pad, '처음으로'); ok('약속이 많으면 넘겨 봄');
  await ph.reload(); await see(ph, '확인할 것'); await plan(ph, '약속'); await click(ph, '저녁 산책'); assert.equal(await ph.inputValue('#mi'), '30'); await click(ph, '이 약속 지우기'); await click(ph, '정말 지울까요?'); await see(ph, '약속을 지웠어요'); ok('고치기와 지우기');
  assert.deepEqual(errs, []); assert.deepEqual(over, []); ok('화면 오류와 넘침 0'); console.log(`약속 시험 ${n}개 통과`);
} catch (e) { console.log('여기서 멈춤', errs, over); if (process.env.SHOTS) for (const [i, p] of b.contexts().flatMap((x) => x.pages()).entries()) await p.screenshot({ path: `${process.env.SHOTS}/fail${i}.png` }); throw e; } finally { await s.close(); }
process.exit(0);
