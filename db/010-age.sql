-- 아이 나이에 맞춘 화면과 과목. 009-push.sql을 실행한 뒤 이어서 한 번 실행한다.
begin;
-- lv는 세는 나이: 4~7은 학교 가기 전, 8~11은 초등 1~4학년. lvy는 그 나이로 정한 학년도(3월에 바뀐다)
-- big은 화면 방식(글 목록), fast는 마을이 크는 속도. 나이를 올려도 레벨과 땅이 줄지 않게 fast는 처음 정한 대로 둔다
create function town.sy() returns int language sql stable set search_path = '' as $$ select extract(year from town.today() - interval '2 months')::int $$;
alter table town.kid add column lv int not null default 4 check (lv between 4 and 11), add column lvy int, add column fast boolean not null default true, add column subs text[] not null default '{}' check (cardinality(subs) <= 6 and subs <@ array['han', 'word', 'num', 'write', 'abc', 'puzzle', 'math', 'news', 'read']);
update town.kid set lv = case when big then 11 else 4 end, lvy = town.sy(), fast = not big where true;
alter table town.kid drop constraint kid_unit_check, add constraint kid_unit_check check (unit ~ '^[a-z0-9]{3,5}$');

-- 부모가 고른 과목. 비어 있으면 나이에 맞춘 것
create function town.subs_of(k town.kid) returns text[] language sql immutable set search_path = '' as $$
  select case when cardinality(k.subs) > 0 then k.subs when k.lv < 8 then array['han', 'word', 'num', 'write', 'abc', 'puzzle'] when k.lv < 10 then array['math', 'read', 'abc', 'puzzle'] when k.lv = 10 then array['math', 'read', 'abc'] else array['math', 'news', 'read'] end $$;
create or replace function town.land(k uuid) returns int language sql stable set search_path = '' as $$
  select greatest(5 + (select count(*) from unnest(town.grow(not c.fast)) s where s <= town.total(c.family, c.id)),
    (select 1 + max(greatest(b.x, b.y)) from town.build b where b.kid = c.id and b.tribe = c.tribe))::int from town.kid c where c.id = k $$;
-- 독해는 1~2학년 글(body의 lv가 1)과 3학년부터 읽는 글을 나눈다
create or replace function town.lesson_of(k uuid, kd text) returns uuid language sql stable set search_path = '' as $$
  select l.id from town.lesson l join town.kid c on c.id = k and c.family = l.family left join lateral (select max(s.day) as d from town.study s where s.kid = k and s.lesson = l.id) r on true
  where l.kind = kd and l.st = 'ok' and coalesce((l.body ->> 'lv')::int, 3) = case when kd = 'read' and c.lv < 10 then 1 else 3 end and (r.d is null or r.d < town.today()) order by r.d nulls first, l.ord limit 1 $$;

alter function town.state(uuid) rename to state_9;
-- next: 새 학년도가 됐으면 올릴 나이
create function town.state(f uuid) returns jsonb language sql stable set search_path = '' as $$
  select z.s || jsonb_build_object('kids', (select coalesce(jsonb_agg(e.v || jsonb_build_object('lv', k.lv, 'subs', to_jsonb(town.subs_of(k)), 'steps', town.steps(not k.fast), 'next', case when k.lv < 11 and town.sy() > k.lvy then least(11, k.lv + town.sy() - k.lvy) end,
    'grow', (select min(g) from unnest(town.grow(not k.fast)) g where g > (e.v ->> 'total')::int)) order by e.o), '[]') from jsonb_array_elements(z.s -> 'kids') with ordinality as e (v, o) join town.kid k on k.id = (e.v ->> 'id')::uuid)) from (select town.state_9(f) as s) z $$;

create or replace function town.pad_act_7(p_token text, p_do text, p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare f uuid; k town.kid; x town.flow; d town.flow_day; len int; cur int; kd text := p ->> 'kind'; l uuid; begin
  if p_do not in ('study', 'step', 'back') then return town.pad_act_6(p_token, p_do, p); end if;
  f := town.pad(p_token);
  if f is null then return '{"err":"device"}'; end if;
  perform 1 from town.family where id = f for update;
  select * into k from town.kid where id = (p ->> 'kid')::uuid and family = f;
  if k.id is null then return '{"err":"gone"}'; end if;
  if p_do = 'study' then
    if not (kd = any (town.subs_of(k)) or kd = 'test' and 'math' = any (town.subs_of(k))) or (kd = 'test' and extract(isodow from town.today()) < 6) then return '{"err":"what"}'; end if;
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

create or replace function public.pad_act(p_token text, p_do text, p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$ declare f uuid; k town.kid; r jsonb; begin
  if p_do <> 'study' then return town.pad_act_7(p_token, p_do, p); end if;
  if p ->> 'kind' = 'write' then
    f := town.pad(p_token);
    if f is null then return '{"err":"device"}'; end if;
    perform 1 from town.family where id = f for update;
    select * into k from town.kid where id = (p ->> 'kid')::uuid and family = f;
    if k.id is null then return '{"err":"gone"}'; end if;
    if not ('write' = any (town.subs_of(k))) then return '{"err":"what"}'; end if;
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

create or replace function town.setup(parents jsonb, kids jsonb) returns text language plpgsql set search_path = '' as $$ declare f uuid; begin
  if exists (select 1 from town.family) then raise exception '이미 가족이 있습니다'; end if;
  insert into town.family default values returning id into f;
  insert into town.parent (family, email, name) select f, lower(btrim(x ->> 'email')), x ->> 'name' from jsonb_array_elements(parents) x;
  insert into town.kid (family, name, lv, lvy, big, fast, sort) select f, x ->> 'name', v, town.sy(), v >= 8, v < 8, n from (select x, n, coalesce((x ->> 'lv')::int, case when (x ->> 'big')::boolean then 11 else 4 end) as v from jsonb_array_elements(kids) with ordinality as e (x, n)) y;
  return '준비 끝';
end $$;

alter function public.home_act(text, jsonb) set schema town;
alter function town.home_act(text, jsonb) rename to home_act_9;
create function public.home_act(p_do text, p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$ declare f uuid; k town.kid; s text[]; begin
  if p_do <> 'kid' then return town.home_act_9(p_do, p); end if;
  f := town.me();
  if f is null then return '{"err":"family"}'; end if;
  perform 1 from town.family where id = f for update;
  select * into k from town.kid where id = (p ->> 'kid')::uuid and family = f;
  if k.id is null then return '{"err":"gone"}'; end if;
  if p ? 'lv' then
    -- 나이가 바뀌면 화면, 과목, 단원을 그 나이의 처음 값으로. 같은 나이면 '그대로 두기'
    if (p ->> 'lv')::int = k.lv then update town.kid set lvy = town.sy() where id = k.id;
    else update town.kid set lv = (p ->> 'lv')::int, lvy = town.sy(), big = (p ->> 'lv')::int >= 8, subs = '{}', unit = 'mix' where id = k.id; end if;
  end if;
  if p ? 'big' then update town.kid set big = (p ->> 'big')::boolean where id = k.id; end if;
  if p ? 'subs' then
    select array_agg(x order by array_position(array['math', 'news', 'read', 'han', 'word', 'num', 'write', 'abc', 'puzzle'], x)) into s from (select distinct e as x from jsonb_array_elements_text(p -> 'subs') e) q;
    update town.kid set subs = coalesce(s, '{}') where id = k.id;
  end if;
  return town.full(f) || town.push_of();
end $$;

revoke all on all functions in schema town from public, anon, authenticated;
revoke all on function public.pad_act(text, text, jsonb), public.home_act(text, jsonb) from public, anon, authenticated;
grant execute on function public.pad_act(text, text, jsonb) to anon, authenticated;
grant execute on function public.home_act(text, jsonb) to authenticated;
commit;
notify pgrst, 'reload schema';
select '나이 맞춤 준비 끝' as result;
