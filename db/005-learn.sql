-- 배우기. 004-season.sql을 실행한 뒤 이어서 한 번 실행한다.
begin;
alter table town.kid add column unit text not null default 'mix' check (unit in ('mix', 'big', 'mul', 'ang', 'fra', 'dec', 'pat', 'fig', 'gra'));
-- 영어 신문과 독해 글. 부모가 승인한 것(ok)만 아이에게 보인다. 답은 늘 보기의 첫 번째이고 화면에서 섞는다
create table town.lesson (id uuid primary key default gen_random_uuid(), family uuid not null references town.family, ord bigint generated always as identity, kind text not null check (kind in ('news', 'read')), title text not null, body jsonb not null,
  st text not null default 'wait' check (st in ('wait', 'ok', 'no')), at timestamptz not null default clock_timestamp(), unique (family, kind, title));
create table town.study (id uuid primary key default gen_random_uuid(), kid uuid not null references town.kid, day date not null, kind text not null check (kind in ('han', 'word', 'num', 'abc', 'math', 'news', 'read', 'test')),
  score int not null, total int not null check (total between 1 and 12), miss text[] not null default '{}' check (cardinality(miss) <= 12), lesson uuid references town.lesson, at timestamptz not null default clock_timestamp(), check (score between 0 and total), unique (kid, day, kind));
alter table town.lesson enable row level security;
alter table town.study enable row level security;
alter table town.star add column study date, add unique (kid, study);

-- 오늘 볼 글: 오늘 푼 글이 있으면 그 글, 없으면 승인한 글 가운데 아직 안 푼 첫 글
create function town.lesson_of(k uuid, kd text) returns uuid language sql stable set search_path = '' as $$
  select coalesce((select s.lesson from town.study s where s.kid = k and s.kind = kd and s.day = town.today()),
    (select l.id from town.lesson l join town.kid c on c.id = k and c.family = l.family where l.kind = kd and l.st = 'ok' and not exists (select 1 from town.study s where s.kid = k and s.lesson = l.id) order by l.ord limit 1)) $$;
create function town.lesson_json(l uuid) returns jsonb language sql stable set search_path = '' as $$ select x.body || jsonb_build_object('id', x.id, 'kind', x.kind, 'title', x.title) from town.lesson x where x.id = l $$;

-- 글 넣기: SQL Editor에서만 부른다. 같은 제목은 건너뛴다
create function town.add_lessons(x jsonb) returns text language plpgsql set search_path = '' as $$ declare n int; begin
  insert into town.lesson (family, kind, title, body) select f.id, e ->> 'kind', e ->> 'title', e - 'kind' - 'title' from town.family f cross join jsonb_array_elements(x) with ordinality as t (e, i) order by i on conflict do nothing;
  get diagnostics n = row_count;
  return n || '편을 넣었습니다';
end $$;

alter function town.state(uuid) rename to state_4;
alter function town.full(uuid) rename to full_4;
alter function public.pad_act(text, text, jsonb) set schema town;
alter function town.pad_act(text, text, jsonb) rename to pad_act_4;
alter function public.home_act(text, jsonb) set schema town;
alter function town.home_act(text, jsonb) rename to home_act_4;

create function town.state(f uuid) returns jsonb language sql stable set search_path = '' as $$
  select town.state_4(f) || jsonb_build_object('learn', (select jsonb_object_agg(k.id, jsonb_build_object('unit', k.unit,
    'today', (select coalesce(jsonb_object_agg(s.kind, jsonb_build_array(s.score, s.total)), '{}') from town.study s where s.kid = k.id and s.day = town.today()),
    'star', exists (select 1 from town.star s where s.kid = k.id and s.study = town.today()),
    'miss', (select coalesce(jsonb_agg(m), '[]') from town.study s, unnest(s.miss) m where s.kid = k.id and s.day > town.today() - 14),
    'news', town.lesson_of(k.id, 'news') is not null, 'read', town.lesson_of(k.id, 'read') is not null)) from town.kid k where k.family = f)) $$;
create function town.full(f uuid) returns jsonb language sql stable set search_path = '' as $$
  select town.full_4(f) || jsonb_build_object('drafts', (select coalesce(jsonb_agg(town.lesson_json(l.id) order by l.ord), '[]') from town.lesson l where l.family = f and l.st = 'wait'),
    'stock', (select count(*) from town.lesson l where l.family = f and l.st = 'ok' and not exists (select 1 from town.study s where s.lesson = l.id)),
    'studies', (select coalesce(jsonb_agg(jsonb_build_object('kid', s.kid, 'day', s.day, 'kind', s.kind, 'score', s.score, 'total', s.total) order by s.at desc), '[]') from town.study s join town.kid k on k.id = s.kid where k.family = f and s.day > town.today() - 7)) $$;

-- 글은 길어서 배우기에 들어갈 때만 받는다
create function public.pad_learn(p_token text, p_kid uuid) returns jsonb language plpgsql security definer set search_path = '' as $$ declare f uuid := town.pad(p_token); begin
  if f is null then return '{"err":"device"}'; end if;
  if not exists (select 1 from town.kid where id = p_kid and family = f) then return '{"err":"gone"}'; end if;
  return jsonb_build_object('news', town.lesson_json(town.lesson_of(p_kid, 'news')), 'read', town.lesson_json(town.lesson_of(p_kid, 'read')),
    'week', (select coalesce(jsonb_agg(town.lesson_json(s.lesson)), '[]') from town.study s where s.kid = p_kid and s.lesson is not null and s.day > town.today() - 7));
end $$;

create function public.pad_act(p_token text, p_do text, p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$ declare f uuid; k town.kid; kd text := p ->> 'kind'; l uuid; begin
  if p_do <> 'study' then return town.pad_act_4(p_token, p_do, p); end if;
  f := town.pad(p_token);
  if f is null then return '{"err":"device"}'; end if;
  perform 1 from town.family where id = f for update;
  select * into k from town.kid where id = (p ->> 'kid')::uuid and family = f;
  if k.id is null then return '{"err":"gone"}'; end if;
  if not (kd = any (case when k.big then array['math', 'news', 'read', 'test'] else array['han', 'word', 'num', 'abc'] end)) or (kd = 'test' and extract(isodow from town.today()) < 6) then return '{"err":"what"}'; end if;
  if kd in ('news', 'read') then
    l := town.lesson_of(k.id, kd);
    if l is null or l is distinct from (p ->> 'lesson')::uuid then return '{"err":"gone"}'; end if;
  end if;
  -- 하루에 여러 번 해도 처음 점수를 남기고, 스티커는 하루 1개
  insert into town.study (kid, day, kind, score, total, miss, lesson) values (k.id, town.today(), kd, (p ->> 'score')::int, (p ->> 'total')::int, array(select left(x, 20) from jsonb_array_elements_text(p -> 'miss') x), l) on conflict do nothing;
  insert into town.star (kid, n, study) values (k.id, 1, town.today()) on conflict do nothing;
  perform town.recheck(f);
  return town.state(f);
end $$;

create function public.home_act(p_do text, p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$ declare f uuid; begin
  if p_do not in ('lesson', 'unit') then return town.home_act_4(p_do, p); end if;
  f := town.me();
  if f is null then return '{"err":"family"}'; end if;
  if p_do = 'unit' then update town.kid set unit = p ->> 'unit' where id = (p ->> 'kid')::uuid and family = f;
  else update town.lesson set st = case when (p ->> 'ok')::boolean then 'ok' else 'no' end where family = f and st = 'wait' and id in (select x::uuid from jsonb_array_elements_text(p -> 'ids') x); end if;
  return town.full(f);
end $$;

revoke all on all tables in schema town from public, anon, authenticated;
revoke all on all functions in schema town from public, anon, authenticated;
revoke all on function public.pad_learn(text, uuid), public.pad_act(text, text, jsonb), public.home_act(text, jsonb) from public, anon, authenticated;
grant execute on function public.pad_learn(text, uuid), public.pad_act(text, text, jsonb) to anon, authenticated;
grant execute on function public.home_act(text, jsonb) to authenticated;
commit;
notify pgrst, 'reload schema';
