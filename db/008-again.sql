-- 틀린 것 다시 풀기, 따라 쓰기, 새 글을 앱에서 바로 받기, 넓어지는 마을. 007-flow.sql을 실행한 뒤 이어서 한 번 실행한다.
begin;
alter table town.study drop constraint study_kind_check, add constraint study_kind_check check (kind in ('han', 'word', 'num', 'abc', 'puzzle', 'math', 'news', 'read', 'test', 'again', 'write'));
-- 틀린 문제와 눌러 본 낱말. 다음 날, 3일 뒤, 7일 뒤에 다시 나오고 세 번 맞히면 지운다. q는 아이패드가 만든 문제 그대로
create table town.again (kid uuid not null references town.kid, k text not null check (char_length(k) between 1 and 60), q jsonb not null check (jsonb_typeof(q) = 'object' and char_length(q::text) < 9000), step int not null default 0, due date not null, primary key (kid, k));
alter table town.again enable row level security;

-- 마을 땅은 한 변 5칸에서 시작해 스티커가 쌓일수록 한 칸씩, 12칸까지 넓어진다. 레벨이 오르는 때는 늘 땅도 넓어진다
create function town.grow(big boolean) returns int[] language sql immutable set search_path = '' as $$ select case when big then array[10, 30, 70, 110, 140, 190, 250] else array[5, 15, 35, 55, 70, 95, 125] end $$;
create or replace function town.land(k uuid) returns int language sql stable set search_path = '' as $$
  select greatest(5 + (select count(*) from unnest(town.grow(c.big)) s where s <= town.total(c.family, c.id)),
    (select 1 + max(greatest(b.x, b.y)) from town.build b where b.kid = c.id and b.tribe = c.tribe))::int from town.kid c where c.id = k $$;
alter table town.build drop constraint build_x_check, drop constraint build_y_check, add constraint build_x_check check (x between 0 and 11), add constraint build_y_check check (y between 0 and 11);

-- 따라 쓰기 기록. n은 쓴 횟수, good은 점선 없이 한 번에 쓴 횟수. ws는 부모가 고른 단계이고 비어 있으면 익힌 만큼 저절로 올라간다
create table town.ink (kid uuid not null references town.kid, c text not null check (char_length(c) between 1 and 6), n int not null, good int not null, day date not null, primary key (kid, c));
alter table town.ink enable row level security;
alter table town.kid add column ws jsonb not null default '{}' check (jsonb_typeof(ws) = 'object' and char_length(ws::text) < 60);

alter function town.state(uuid) rename to state_7;
alter function public.pad_learn(text, uuid) set schema town;
alter function town.pad_learn(text, uuid) rename to pad_learn_7;
alter function public.pad_act(text, text, jsonb) set schema town;
alter function town.pad_act(text, text, jsonb) rename to pad_act_7;
alter function public.home_act(text, jsonb) set schema town;
alter function town.home_act(text, jsonb) rename to home_act_7;

-- again: [오늘 풀 것, 모아 둔 것], grow: 땅이 다음에 넓어지는 스티커 수. 다 넓어졌으면 null
create function town.state(f uuid) returns jsonb language sql stable set search_path = '' as $$
  select z.s || jsonb_build_object('kids', (select coalesce(jsonb_agg(e.v || jsonb_build_object('grow', (select min(g) from unnest(town.grow((e.v ->> 'big')::boolean)) g where g > (e.v ->> 'total')::int)) order by e.o), '[]') from jsonb_array_elements(z.s -> 'kids') with ordinality as e (v, o)), 'learn', (select coalesce(jsonb_object_agg(e.key, e.value || jsonb_build_object('ink', (select coalesce(jsonb_object_agg(i.c, jsonb_build_array(i.n, i.good, i.day)), '{}') from town.ink i where i.kid = e.key::uuid), 'ws', (select q.ws from town.kid q where q.id = e.key::uuid), 'again', (select jsonb_build_array(count(*) filter (where a.due <= town.today()), count(*)) from town.again a where a.kid = e.key::uuid))), '{}') from jsonb_each(z.s -> 'learn') e)) from (select town.state_7(f) as s) z $$;

create function public.pad_learn(p_token text, p_kid uuid) returns jsonb language plpgsql security definer set search_path = '' as $$ declare r jsonb := town.pad_learn_7(p_token, p_kid); begin
  if r ? 'err' then return r; end if;
  return r || jsonb_build_object('again', (select coalesce(jsonb_agg(x.q || jsonb_build_object('ak', x.k)), '[]') from (select k, q from town.again where kid = p_kid and due <= town.today() order by due, k limit 8) x));
end $$;

create function public.pad_act(p_token text, p_do text, p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$ declare f uuid; k town.kid; r jsonb; begin
  if p_do <> 'study' then return town.pad_act_7(p_token, p_do, p); end if;
  if p ->> 'kind' = 'write' then
    f := town.pad(p_token);
    if f is null then return '{"err":"device"}'; end if;
    perform 1 from town.family where id = f for update;
    select * into k from town.kid where id = (p ->> 'kid')::uuid and family = f;
    if k.id is null then return '{"err":"gone"}'; end if;
    if k.big then return '{"err":"what"}'; end if;
    insert into town.ink (kid, c, n, good, day) select k.id, z.c, z.n, z.g, town.today() from (select e ->> 'c' as c, count(*)::int as n, (count(*) filter (where (e ->> 'ok')::boolean))::int as g from (select e from jsonb_array_elements(p -> 'wr') e limit 60) y group by 1) z
      on conflict on constraint ink_pkey do update set n = town.ink.n + excluded.n, good = town.ink.good + excluded.good, day = excluded.day;
    -- 셋을 끝까지 썼을 때만 스티커를 준다. 중간에 나가면 기록만 남긴다
    if (p ->> 'fin')::boolean then
      insert into town.study (kid, day, kind, score, total) values (k.id, town.today(), 'write', 1, 1) on conflict do nothing;
      insert into town.star (kid, n, study, kind) values (k.id, 1, town.today(), 'write') on conflict do nothing;
      perform town.recheck(f);
    end if;
    return town.state(f);
  end if;
  if p ->> 'kind' = 'again' then
    f := town.pad(p_token);
    if f is null then return '{"err":"device"}'; end if;
    perform 1 from town.family where id = f for update;
    select * into k from town.kid where id = (p ->> 'kid')::uuid and family = f;
    if k.id is null then return '{"err":"gone"}'; end if;
    -- 오늘 풀 것이 정말 있을 때만. 두 번 보내도 한 번만 센다
    if not exists (select 1 from town.again a join jsonb_array_elements(p -> 'res') e on e ->> 'k' = a.k where a.kid = k.id and a.due <= town.today()) then return '{"err":"gone"}'; end if;
    delete from town.again a using jsonb_array_elements(p -> 'res') e where a.kid = k.id and a.k = e ->> 'k' and a.due <= town.today() and a.step >= 2 and (e ->> 'ok')::boolean;
    update town.again a set step = case when (e ->> 'ok')::boolean then a.step + 1 else 0 end, due = town.today() + case when not (e ->> 'ok')::boolean then 1 when a.step = 0 then 3 else 7 end from jsonb_array_elements(p -> 'res') e where a.kid = k.id and a.k = e ->> 'k' and a.due <= town.today();
    insert into town.study (kid, day, kind, score, total) values (k.id, town.today(), 'again', (p ->> 'score')::int, (p ->> 'total')::int) on conflict do nothing;
    insert into town.star (kid, n, study, kind) values (k.id, 1, town.today(), 'again') on conflict do nothing;
    perform town.recheck(f);
    return town.state(f);
  end if;
  r := town.pad_act_7(p_token, p_do, p);
  if r ? 'err' or jsonb_typeof(p -> 'again') is distinct from 'array' then return r; end if;
  -- 아이마다 60개까지. 이미 있는 것을 또 틀리면 처음부터 다시
  insert into town.again (kid, k, q, due) select (p ->> 'kid')::uuid, e ->> 'k', e -> 'q', town.today() + 1 from (select distinct on (x ->> 'k') x as e from jsonb_array_elements(p -> 'again') x) y
    where (select count(*) from town.again where kid = (p ->> 'kid')::uuid) < 60 limit 12
    on conflict on constraint again_pkey do update set q = excluded.q, step = 0, due = excluded.due;
  return town.state(town.pad(p_token));
end $$;

-- 앱에 실려 온 새 글을 부모 폰이 넣는다. 같은 제목은 건너뛰고, 승인하기 전에는 아이에게 안 보인다
create function public.home_act(p_do text, p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$ declare f uuid; begin
  if p_do not in ('lessons', 'stage') then return town.home_act_7(p_do, p); end if;
  f := town.me();
  if f is null then return '{"err":"family"}'; end if;
  if p_do = 'stage' then
    if (p ->> 'set') is null or (p ->> 'set') not in ('num', 'han') or (p ->> 'n')::int not between 0 and 5 then raise exception 'stage' using errcode = '23514'; end if;
    update town.kid set ws = case when (p ->> 'n')::int > 0 then ws || jsonb_build_object(p ->> 'set', (p ->> 'n')::int) else ws - (p ->> 'set') end where id = (p ->> 'kid')::uuid and family = f;
    return town.full(f);
  end if;
  if jsonb_array_length(p -> 'list') > 400 or exists (select 1 from jsonb_array_elements(p -> 'list') e where coalesce(char_length(e ->> 'title'), 0) not between 1 and 80 or char_length(e::text) > 6000 or jsonb_typeof(e -> 'qs') is distinct from 'array') then raise exception 'lesson' using errcode = '23514'; end if;
  insert into town.lesson (family, kind, title, body) select f, e ->> 'kind', e ->> 'title', e - 'kind' - 'title' from jsonb_array_elements(p -> 'list') with ordinality as t (e, i) order by i on conflict do nothing;
  return town.full(f);
end $$;

revoke all on all tables in schema town from public, anon, authenticated;
revoke all on all functions in schema town from public, anon, authenticated;
revoke all on function public.pad_learn(text, uuid), public.pad_act(text, text, jsonb), public.home_act(text, jsonb) from public, anon, authenticated;
grant execute on function public.pad_learn(text, uuid), public.pad_act(text, text, jsonb) to anon, authenticated;
grant execute on function public.home_act(text, jsonb) to authenticated;
commit;
notify pgrst, 'reload schema';
select '다시 풀기 준비 끝' as result;
