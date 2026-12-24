/* 가족 캘린더, 날씨, 아침 우산 알림: 폰에서 연결하고 아이패드에서 본다 */
import assert from 'node:assert/strict';
import { DAD } from './db.mjs';
import { ev, ics } from './ics.mjs';
import { click, see, serve, tab } from './server.mjs';
const P = 4370, s = await serve(P), { rpc, b, watch, snap, errs, over } = s;
let n = 0; const ok = (t) => { n++; console.log('통과:', t); };
const kst = (add = 0) => new Date(Date.now() + 324e5 + add * 6e4).toISOString(), day = (i) => kst(i * 1440).slice(0, 10), D = (i) => ';VALUE=DATE:' + day(i).replace(/-/g, ''), K = (i, h) => `;TZID=Asia/Seoul:${day(i).replace(/-/g, '')}T${h}00`;
const H = Number(kst().slice(11, 13)), home = (d, p) => rpc(DAD, 'home_act', { p_do: d, p });
// 날씨 답을 꾸민다. rain은 비 오는 시간
let rain = [], skyDown = false, asked = '';
const sky = () => { const time = [], temperature_2m = [], precipitation_probability = [], precipitation = [], weather_code = []; for (let i = 0; i < 7; i++) for (let h = 0; h < 24; h++) { const r = !i && rain.includes(h); time.push(`${day(i)}T${String(h).padStart(2, '0')}:00`); temperature_2m.push(h / 2 - 4); precipitation_probability.push(r ? 80 : 10); precipitation.push(r ? 1.2 : 0); weather_code.push(r ? 61 : i === 2 ? 73 : 1); } return { current: { temperature_2m: 3.4, weather_code: 2 }, hourly: { time, temperature_2m, precipitation_probability, precipitation, weather_code }, daily: { time: [0, 1, 2, 3, 4, 5, 6].map(day), weather_code: [61, 0, 73, 3, 45, 95, 2], temperature_2m_max: [6.6, 4, 1, 3, 5, 8, 7], temperature_2m_min: [-3.2, -5, -12.4, -2, 0, 1, 0] } }; };
const route = (c) => c.route('https://api.open-meteo.com/**', (r) => { asked = r.request().url(); return skyDown ? r.abort() : r.fulfill({ json: sky(), headers: { 'access-control-allow-origin': '*' } }); });
try {
  const { code, kids } = await home('code', {}), { token } = await rpc(null, 'pad_pair', { p_code: code });
  for (const [i, t] of ['dino', 'sea'].entries()) await rpc(null, 'pad_act', { p_token: token, p_do: 'tribe', p: { kid: kids[i].id, tribe: t } });
  await home('alarm', { time: null });
  const c = await b.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true }); await c.addInitScript((t) => { if (!localStorage['town.token']) localStorage['town.token'] = t; window.heard = []; speechSynthesis.speak = (u) => window.heard.push(u.text); }, token); await route(c);
  const pc = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, geolocation: { latitude: 37.56649, longitude: 126.97796 }, permissions: ['geolocation'] }); await route(pc);
  const pad = watch(await c.newPage()), ph = watch(await pc.newPage());
  await pad.goto(`http://localhost:${P}/`); await see(pad, '부모님 폰에서 연결해요'); await tab(pad, '일정'); await see(pad, '가족 캘린더를 연결하면'); await snap(pad, 'none'); assert.equal(s.o.hits, 0); ok('연결 전에는 안내만');
  s.o.gOn = true; s.o.who = 'dad'; await ph.goto(`http://localhost:${P}/phone`); await click(ph, 'Google로 로그인'); await see(ph, '확인할 것'); await tab(ph, '설정'); await see(ph, '비공개 주소');
  await ph.fill('#cu', 'https://calendar.google.com/calendar/u/0?cid=abc'); await click(ph, '연결하기'); await see(ph, 'iCal 비공개 주소가 아니에요');
  await ph.fill('#cu', 'https://calendar.google.com/calendar/ical/abc%40group.calendar.google.com/private-0a1b/basic.ics'); await click(ph, '연결하기'); await see(ph, '일정을 읽지 못했어요'); await snap(ph, 'phone-bad'); ok('잘못된 주소와 읽지 못한 주소를 알려 줌');
  s.o.ics = ics([ev('소아과 예약 <b>', K(0, '2350'), K(0, '2355'), 'LOCATION:동네 소아과'), ev('제주도 가족 여행', D(4), D(7)), ev('할머니 생일', D(20), D(21), 'RRULE:FREQ=YEARLY'), ev('아주아주아주 긴 이름을 가진 우리 가족의 특별한 일정', D(1), D(2)), ...[9, 10, 11, 13, 15, 17].map((h) => ev(`내일 일 ${h}`, K(1, String(h).padStart(2, '0') + '00'), K(1, String(h).padStart(2, '0') + '30')))]);
  await click(ph, '확인하기'); await see(ph, '잘 읽고 있어요. 앞으로 2주 일정 9개, D-day 2개'); await click(ph, '우리 집 위치 저장'); await see(ph, '지금 구름 조금 3°'); await snap(ph, 'phone-on'); assert.ok(asked.includes('latitude=37.57&longitude=126.98&')); ok('폰에서 연결 확인, 위치는 어림한 값만 보냄');
  await pad.reload(); await tab(pad, '홈'); await see(pad, '소아과 예약 <b>'); await see(pad, '구름 조금'); await snap(pad, 'home'); await tab(pad, '일정'); await see(pad, '동네 소아과'); await see(pad, '제주도 가족 여행 D-4'); await see(pad, '할머니 생일 D-20'); await snap(pad, 'today'); ok('홈과 일정 화면');
  await pad.locator('[data-cd="1"]').click(); await see(pad, '일정 3개 더 보기'); await snap(pad, 'tomorrow'); await click(pad, '더 보기'); await see(pad, '처음으로'); await pad.locator('[data-cd="5"]').click(); await see(pad, '부터'); await snap(pad, 'trip'); ok('날을 고르고 많은 일정을 넘겨 봄');
  { const o = s.o.ics; s.o.ics = ics([ev('점심 약속', K(2, '1200'), K(2, '1300'))]); await pad.reload(); await tab(pad, '홈'); await see(pad, '점심 약속'); await see(pad, '요일 오후 12:00').catch(() => see(pad, '요일')); await snap(pad, 'home-next'); s.o.ics = ''; await pad.evaluate(() => localStorage.removeItem('town.cal')); await pad.reload(); await see(pad, '캘린더를 읽지 못했어요'); s.o.ics = o; await pad.reload(); await see(pad, '소아과 예약'); ok('오늘 일정이 없으면 다음 일정을, 못 읽으면 못 읽었다고 알려 줌'); }
  s.o.ics = ''; await pad.reload(); await tab(pad, '일정'); await see(pad, '지난번 내용을 보여 주고 있어요'); await see(pad, '소아과 예약'); await snap(pad, 'stale'); ok('못 읽으면 지난 내용을 두고 알려 줌');
  if (H <= 19) {
    await home('alarm', { time: kst(-1).slice(11, 16), all: true }); await tab(pad, '홈'); await pad.reload(); await see(pad, '첫째'); await pad.waitForTimeout(500); assert.equal(await pad.locator('.um').count(), 0); ok('비 소식이 없으면 조용함');
    rain = [H + 1]; await pad.reload(); await see(pad, '우산 챙겼나요?'); await see(pad, '비 소식이 있어요'); await see(pad, '80%'); await snap(pad, 'umbrella'); assert.equal(await pad.evaluate(() => window.heard.filter((x) => x.includes('우산을 챙기세요')).length), 1);
    await click(pad, '첫째 챙겼어요!'); await see(pad, '첫째 완료'); await pad.reload(); await see(pad, '첫째 완료'); await click(pad, '둘째 챙겼어요!'); await see(pad, '잘 다녀오세요!'); await see(pad, '우산 챙기기'); await snap(pad, 'home-rain'); await pad.reload(); await see(pad, '첫째'); await pad.waitForTimeout(500); assert.equal(await pad.locator('.um').count(), 0); ok('비 오는 날 아침에 한 번, 둘 다 챙기면 끝');
    await pad.evaluate(() => localStorage.removeItem('town.umb')); skyDown = true; await pad.evaluate(() => { const w = JSON.parse(localStorage['town.sky']); w.got -= 22000; localStorage['town.sky'] = JSON.stringify(w); }); await pad.reload(); await see(pad, '첫째'); await pad.waitForTimeout(500); assert.equal(await pad.locator('.um,.wx').count(), 0); skyDown = false; ok('오래된 날씨로는 알리지 않음');
  } else console.log('미실행: 저녁 8시가 지나 우산 알림 시험을 건너뜀');
  await ph.reload(); await see(ph, '확인할 것'); await tab(ph, '설정'); await see(ph, '아침 우산 알림'); await ph.fill('#al', '08:05'); await ph.locator('#al').dispatchEvent('change'); if (H <= 19) await see(ph, '우산 알림을 저장했어요'); await ph.locator('[data-al="off"]').click(); await see(ph, '우산 알림을 껐어요'); assert.equal((await rpc(DAD, 'home_state')).out.alarm, null); await click(ph, '연결 끊기'); await click(ph, '정말 끊을까요?'); await see(ph, '연결을 끊었어요'); await see(ph, 'iCal 형식의 비공개 주소'); await tab(pad, '홈'); await see(pad, '부모님 폰에서 연결해요'); ok('알림 끄기, 캘린더 끊기');
  assert.deepEqual(errs, []); assert.deepEqual(over, []); ok('화면 오류와 넘침 0'); console.log(`일정과 날씨 시험 ${n}개 통과`);
} catch (e) { console.log('여기서 멈춤', errs, over); if (process.env.SHOTS) for (const [i, p] of b.contexts().flatMap((x) => x.pages()).entries()) await p.screenshot({ path: `${process.env.SHOTS}/fail${i}.png` }); throw e; } finally { await s.close(); }
process.exit(0);
