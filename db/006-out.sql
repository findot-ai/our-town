-- 가족 캘린더, 날씨, 우산 알림. 005-learn.sql을 실행한 뒤 이어서 한 번 실행한다.
begin;
-- cal은 가족 캘린더의 비공개 주소라서 상태에는 싣지 않는다. 위치는 소수 둘째 자리(약 1km)까지만 둔다
alter table town.family add column cal text check (cal ~ '^https://calendar\.google\.com/calendar/ical/[^/?#\s]+/(public|private-[0-9a-zA-Z]+)/basic\.ics$'),
  add column lat numeric(4, 2) check (lat between 33 and 39), add column lon numeric(5, 2) check (lon between 124 and 132), add check ((lat is null) = (lon is null)),
  add column alarm time default '07:50', add column alarm_all boolean not null default false;

alter function town.state(uuid) rename to state_5;
alter function public.home_act(text, jsonb) set schema town;
alter function town.home_act(text, jsonb) rename to home_act_5;

create function town.state(f uuid) returns jsonb language sql stable set search_path = '' as $$
  select town.state_5(f) || jsonb_build_object('out', (select jsonb_build_object('cal', left(md5(x.cal), 8), 'at', case when x.lat is not null then jsonb_build_array(x.lat, x.lon) end, 'alarm', to_char(x.alarm, 'HH24:MI'), 'all', x.alarm_all) from town.family x where x.id = f)) $$;

-- 캘린더 주소는 등록된 아이패드나 부모가 물을 때만 준다. Worker가 대신 물어 읽어 온다
create function public.pad_cal(p_token text) returns jsonb language plpgsql security definer set search_path = '' as $$ declare f uuid := coalesce(town.me(), town.pad(p_token)); begin
  if f is null then return '{"err":"device"}'; end if;
  return (select jsonb_build_object('url', cal, 'day', town.today()) from town.family where id = f);
end $$;

create function public.home_act(p_do text, p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$ declare f uuid; begin
  if p_do not in ('cal', 'place', 'alarm') then return town.home_act_5(p_do, p); end if;
  f := town.me();
  if f is null then return '{"err":"family"}'; end if;
  if p_do = 'cal' then update town.family set cal = nullif(p ->> 'url', '') where id = f;
  elsif p_do = 'place' then update town.family set lat = (p ->> 'lat')::numeric, lon = (p ->> 'lon')::numeric where id = f;
  else update town.family set alarm = (p ->> 'time')::time, alarm_all = coalesce((p ->> 'all')::boolean, false) where id = f; end if;
  return town.full(f);
end $$;

revoke all on all functions in schema town from public, anon, authenticated;
revoke all on function public.pad_cal(text), public.home_act(text, jsonb) from public, anon, authenticated;
grant execute on function public.pad_cal(text) to anon, authenticated;
grant execute on function public.home_act(text, jsonb) to authenticated;
commit;
notify pgrst, 'reload schema';
select '캘린더와 날씨 준비 끝' as result;
