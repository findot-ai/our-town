-- 배우기 스티커를 과목마다 하루 1개로, 글은 다 읽으면 다음 글로, 아침과 저녁 순서. 006-out.sql을 실행한 뒤 이어서 한 번 실행한다.
begin;
alter table town.study drop constraint study_kind_check, add constraint study_kind_check check (kind in ('han', 'word', 'num', 'abc', 'puzzle', 'math', 'news', 'read', 'test'));
alter table town.star add column kind text;
update town.star s set kind = (select t.kind from town.study t where t.kid = s.kid and t.day = s.study order by t.at limit 1) where study is not null;
alter table town.star drop constraint star_kid_study_key, add unique (kid, study, kind);
-- 오늘 이미 끝냈는데 못 받은 과목의 스티커를 채운다
insert into town.star (kid, n, study, kind) select kid, 1, day, kind from town.study where day = town.today() on conflict do nothing;
-- 하루에 글을 여러 편 읽어도 글마다 남긴다
alter table town.study drop constraint study_kid_day_kind_key;
create unique index on town.study (kid, day, kind, coalesce(lesson, kid));
-- 볼 글: 안 읽은 첫 글. 다 읽었으면 오래전에 읽은 글부터 다시(오늘 읽은 글은 빼고)
create or replace function town.lesson_of(k uuid, kd text) returns uuid language sql stable set search_path = '' as $$
  select l.id from town.lesson l join town.kid c on c.id = k and c.family = l.family left join lateral (select max(s.day) as d from town.study s where s.kid = k and s.lesson = l.id) r on true
  where l.kind = kd and l.st = 'ok' and (r.d is null or r.d < town.today()) order by r.d nulls first, l.ord limit 1 $$;

-- 아침과 저녁 순서: 시각과 스티커는 가족이 함께, 할 것은 아이마다. flow_day.n은 끝낸 개수
create table town.flow (family uuid not null references town.family, slot text not null check (slot in ('am', 'pm')), at time not null, every boolean not null, stars int not null check (stars between 0 and 3), primary key (family, slot));
create table town.flow_step (kid uuid not null references town.kid, slot text not null check (slot in ('am', 'pm')), steps jsonb not null check (jsonb_typeof(steps) = 'array' and jsonb_array_length(steps) between 1 and 8), primary key (kid, slot));
create table town.flow_day (kid uuid not null references town.kid, slot text not null, day date not null, n int not null default 0, fin boolean not null default false, primary key (kid, slot, day));
alter table town.flow enable row level security;
alter table town.flow_step enable row level security;
alter table town.flow_day enable row level security;
alter table town.star add column flow text, add unique (kid, flow);
create function town.flow_due(x town.flow) returns boolean language sql stable set search_path = '' as $$ select x.every or extract(isodow from town.today()) < 6 $$;

alter function town.state(uuid) rename to state_6;
alter function public.pad_act(text, text, jsonb) set schema town;
alter function town.pad_act(text, text, jsonb) rename to pad_act_6;
alter function public.home_act(text, jsonb) set schema town;
alter function town.home_act(text, jsonb) rename to home_act_6;

create function town.state(f uuid) returns jsonb language sql stable set search_path = '' as $$
  -- today: 같은 과목을 여러 번 했으면 처음 점수
  select z.s || jsonb_build_object('learn', (select coalesce(jsonb_object_agg(e.key, e.value || jsonb_build_object('today', (select coalesce(jsonb_object_agg(t.kind, jsonb_build_array(t.score, t.total)), '{}') from (select distinct on (kind) kind, score, total from town.study where kid = e.key::uuid and day = town.today() order by kind, at) t))), '{}') from jsonb_each(coalesce(nullif(z.s -> 'learn', 'null'), '{}')) e), 'flow', (select coalesce(jsonb_object_agg(x.slot, jsonb_build_object('at', to_char(x.at, 'HH24:MI'), 'every', x.every, 'stars', x.stars, 'due', town.flow_due(x),
    'kids', (select coalesce(jsonb_object_agg(k.id, jsonb_build_object('steps', s.steps, 'n', case when d.fin then jsonb_array_length(s.steps) else least(coalesce(d.n, 0), jsonb_array_length(s.steps) - 1) end, 'fin', coalesce(d.fin, false))), '{}')
      from town.kid k join town.flow_step s on s.kid = k.id and s.slot = x.slot left join town.flow_day d on d.kid = k.id and d.slot = x.slot and d.day = town.today() where k.family = f))), '{}') from town.flow x where x.family = f)) from (select town.state_6(f) as s) z $$;

create function public.pad_act(p_token text, p_do text, p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare f uuid; k town.kid; x town.flow; d town.flow_day; len int; cur int; kd text := p ->> 'kind'; l uuid; begin
  if p_do not in ('study', 'step', 'back') then return town.pad_act_6(p_token, p_do, p); end if;
  f := town.pad(p_token);
  if f is null then return '{"err":"device"}'; end if;
  perform 1 from town.family where id = f for update;
  select * into k from town.kid where id = (p ->> 'kid')::uuid and family = f;
  if k.id is null then return '{"err":"gone"}'; end if;
  if p_do = 'study' then
    if not (kd = any (case when k.big then array['math', 'news', 'read', 'test'] else array['han', 'word', 'num', 'abc', 'puzzle'] end)) or (kd = 'test' and extract(isodow from town.today()) < 6) then return '{"err":"what"}'; end if;
    if kd in ('news', 'read') then
      l := town.lesson_of(k.id, kd);
      if l is null or l is distinct from (p ->> 'lesson')::uuid then return '{"err":"gone"}'; end if;
    end if;
    -- 같은 과목은 여러 번 해도 처음 점수를 남기고, 스티커는 과목마다 하루 1개
    insert into town.study (kid, day, kind, score, total, miss, lesson) values (k.id, town.today(), kd, (p ->> 'score')::int, (p ->> 'total')::int, array(select left(m, 20) from jsonb_array_elements_text(p -> 'miss') m), l) on conflict do nothing;
    insert into town.star (kid, n, study, kind) values (k.id, 1, town.today(), kd) on conflict do nothing;
    perform town.recheck(f);
    return town.state(f);
  end if;
  select * into x from town.flow where family = f and slot = p ->> 'slot';
  select jsonb_array_length(steps) into len from town.flow_step where kid = k.id and slot = p ->> 'slot';
  if x.family is null or len is null or not town.flow_due(x) then return '{"err":"gone"}'; end if;
  if extract(epoch from (now() at time zone 'Asia/Seoul')::time) < extract(epoch from x.at) - 3600 then return '{"err":"early"}'; end if;
  insert into town.flow_day (kid, slot, day) values (k.id, x.slot, town.today()) on conflict do nothing;
  select * into d from town.flow_day where kid = k.id and slot = x.slot and day = town.today();
  cur := least(d.n, len - 1);
  -- 두 번 눌리거나 화면이 늦어도 한 단계만 움직인다
  if d.fin or cur <> (p ->> 'n')::int then return town.state(f); end if;
  if p_do = 'back' then update town.flow_day set n = greatest(cur - 1, 0) where kid = k.id and slot = x.slot and day = d.day; return town.state(f); end if;
  update town.flow_day set n = cur + 1, fin = cur + 1 >= len where kid = k.id and slot = x.slot and day = d.day;
  if cur + 1 >= len and x.stars > 0 then insert into town.star (kid, n, flow) values (k.id, x.stars, d.day || x.slot) on conflict do nothing; perform town.recheck(f); end if;
  return town.state(f);
end $$;

create function public.home_act(p_do text, p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$ declare f uuid; s text := p ->> 'slot'; k uuid; j jsonb; begin
  if p_do not in ('flow', 'unflow') then return town.home_act_6(p_do, p); end if;
  f := town.me();
  if f is null then return '{"err":"family"}'; end if;
  perform 1 from town.family where id = f for update;
  delete from town.flow_step where slot = s and kid in (select id from town.kid where family = f);
  if p_do = 'unflow' then delete from town.flow where family = f and slot = s; return town.full(f); end if;
  insert into town.flow (family, slot, at, every, stars) values (f, s, (p ->> 'at')::time, (p ->> 'every')::boolean, (p ->> 'stars')::int) on conflict (family, slot) do update set at = excluded.at, every = excluded.every, stars = excluded.stars;
  for k in select id from town.kid where family = f loop
    j := p -> 'steps' -> k::text;
    continue when j is null or jsonb_array_length(j) = 0;
    if exists (select 1 from jsonb_array_elements(j) e where coalesce(char_length(btrim(e ->> 't')), 0) not between 1 and 12 or coalesce(e ->> 'i', '') not in ('bed', 'wc', 'wash', 'tub', 'bath', 'meal', 'wear', 'bag', 'shoe', 'umb', 'book', 'pen', 'toy', 'love')) then raise exception 'step' using errcode = '23514'; end if;
    insert into town.flow_step (kid, slot, steps) values (k, s, (select jsonb_agg(jsonb_build_object('t', btrim(e ->> 't'), 'i', e ->> 'i') order by o) from jsonb_array_elements(j) with ordinality as z (e, o)));
  end loop;
  return town.full(f);
end $$;

do $$ begin perform town.recheck(id) from town.family; end $$;
revoke all on all tables in schema town from public, anon, authenticated;
revoke all on all functions in schema town from public, anon, authenticated;
revoke all on function public.pad_act(text, text, jsonb), public.home_act(text, jsonb) from public, anon, authenticated;
grant execute on function public.pad_act(text, text, jsonb) to anon, authenticated;
grant execute on function public.home_act(text, jsonb) to authenticated;
commit;
notify pgrst, 'reload schema';
select '아침과 저녁 순서 준비 끝' as result;
