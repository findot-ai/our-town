-- 시즌 꾸미기와 선물. 003-meet.sql을 실행한 뒤 이어서 한 번 실행한다.
begin;
alter table town.family add column season boolean not null default true;
alter table town.star add column gift text, add unique (kid, gift);

-- 날짜에 맞는 시즌. day는 선물을 여는 날. 시즌을 더하려면 여기에 한 줄 넣는다
create function town.season(d date) returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('id', s.id, 'name', s.name, 'day', s.day, 'key', s.id || extract(year from s.day)::int) from (values
    ('xmas', '크리스마스', make_date(extract(year from d)::int, 12, 1), make_date(extract(year from d)::int, 12, 25), make_date(extract(year from d)::int, 12, 26)),
    ('year', '새해', make_date(extract(year from d)::int, 12, 27), make_date(extract(year from d)::int + 1, 1, 1), make_date(extract(year from d)::int, 12, 31)),
    ('year', '새해', make_date(extract(year from d)::int, 1, 1), make_date(extract(year from d)::int, 1, 1), make_date(extract(year from d)::int, 1, 2))
  ) s (id, name, a, day, z) where d between s.a and s.z $$;

alter function town.state(uuid) rename to state_3;
alter function public.pad_act(text, text, jsonb) set schema town;
alter function town.pad_act(text, text, jsonb) rename to pad_act_3;
alter function public.home_act(text, jsonb) set schema town;
alter function town.home_act(text, jsonb) rename to home_act_3;

create function town.state(f uuid) returns jsonb language sql stable set search_path = '' as $$
  select town.state_3(f) || jsonb_build_object('deco', x.season, 'season', case when x.season then town.season(town.today()) ||
    jsonb_build_object('left', (town.season(town.today()) ->> 'day')::date - town.today(), 'got', (select coalesce(jsonb_agg(s.kid), '[]') from town.star s join town.kid k on k.id = s.kid where k.family = f and s.gift = town.season(town.today()) ->> 'key')) end)
  from town.family x where x.id = f $$;

create function public.pad_act(p_token text, p_do text, p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$ declare f uuid; k uuid; s jsonb := town.season(town.today()); begin
  if p_do <> 'gift' then return town.pad_act_3(p_token, p_do, p); end if;
  f := town.pad(p_token);
  if f is null then return '{"err":"device"}'; end if;
  perform 1 from town.family where id = f for update;
  select id into k from town.kid where id = (p ->> 'kid')::uuid and family = f;
  if k is null or s is null or not (select season from town.family where id = f) then return '{"err":"gone"}'; end if;
  if (s ->> 'day')::date > town.today() then return '{"err":"wait"}'; end if;
  insert into town.star (kid, n, gift) values (k, 3, s ->> 'key') on conflict do nothing;
  if not found then return '{"err":"gone"}'; end if;
  perform town.recheck(f);
  return town.state(f);
end $$;

create function public.home_act(p_do text, p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$ declare f uuid; begin
  if p_do <> 'season' then return town.home_act_3(p_do, p); end if;
  f := town.me();
  if f is null then return '{"err":"family"}'; end if;
  update town.family set season = (p ->> 'on')::boolean where id = f;
  return town.full(f);
end $$;

revoke all on all tables in schema town from public, anon, authenticated;
revoke all on all functions in schema town from public, anon, authenticated;
revoke all on function public.pad_act(text, text, jsonb), public.home_act(text, jsonb) from public, anon, authenticated;
grant execute on function public.pad_act(text, text, jsonb) to anon, authenticated;
grant execute on function public.home_act(text, jsonb) to authenticated;
commit;
notify pgrst, 'reload schema';
