-- 우리집 마을 설치. 이 파일을 통째로 붙여 한 번만 실행한다. (npm run sql로 만든 파일이라 직접 고치지 않는다)
begin;

-- ==== schema.sql ====
-- 우리집 마을 1단계 DB. Supabase SQL Editor에 통째로 붙여 한 번 실행한다.
-- 표는 아무도 직접 읽거나 쓰지 못한다. 아래 함수 5개만 밖으로 연다.
create schema if not exists town;
revoke all on schema town from public;

create table town.family (id uuid primary key default gen_random_uuid(), topic text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''));
create table town.parent (id uuid primary key default gen_random_uuid(), family uuid not null references town.family, email text not null unique check (email = lower(email)), name text not null);
create table town.kid (id uuid primary key default gen_random_uuid(), family uuid not null references town.family, name text not null, big boolean not null, sort int not null, tribe text check (tribe in ('dino', 'sea', 'robot', 'forest')));
create table town.task (id uuid primary key default gen_random_uuid(), family uuid not null references town.family, kid uuid not null references town.kid, title text not null check (char_length(title) between 1 and 20), icon text not null check (icon in ('toy', 'bath', 'wear', 'book', 'pen', 'bag')),
  stars int not null check (stars between 1 and 3), chk boolean not null, days int[] not null default '{}' check (days <@ array[0, 1, 2, 3, 4, 5, 6]), once date, active boolean not null default true, at timestamptz not null default clock_timestamp(),
  check ((once is null) <> (cardinality(days) = 0)));
create table town.done (id uuid primary key default gen_random_uuid(), task uuid not null references town.task, day date not null, st text not null check (st in ('wait', 'ok')), n int not null, at timestamptz not null default clock_timestamp(), unique (task, day));
create table town.star (id bigint generated always as identity primary key, kid uuid not null references town.kid, n int not null check (n > 0), done uuid unique references town.done, at timestamptz not null default clock_timestamp());
create index on town.star (kid);
create table town.wish (id uuid primary key default gen_random_uuid(), family uuid not null references town.family, kid uuid references town.kid, title text not null check (char_length(title) between 1 and 20), need int check (need between 5 and 500),
  st text not null check (st in ('ask', 'next', 'on', 'win', 'done')), base int not null default 0, at timestamptz not null default clock_timestamp(), check (st = 'ask' or need is not null));
create unique index on town.wish (family, coalesce(kid, family)) where st in ('on', 'win');
create table town.device (id uuid primary key default gen_random_uuid(), family uuid not null references town.family, hash bytea not null unique, at timestamptz not null default clock_timestamp(), seen timestamptz);
create table town.pair (family uuid primary key references town.family, hash bytea not null, until timestamptz not null);
create table town.pair_fail (at timestamptz not null default clock_timestamp());

do $$ declare t text; begin
  foreach t in array array['family', 'parent', 'kid', 'task', 'done', 'star', 'wish', 'device', 'pair', 'pair_fail'] loop
    execute format('alter table town.%I enable row level security', t);
  end loop;
end $$;

-- 안에서만 쓰는 함수 ------------------------------------------------------
create function town.today() returns date language sql stable set search_path = '' as $$ select (now() at time zone 'Asia/Seoul')::date $$;
create function town.h(x text) returns bytea language sql immutable set search_path = '' as $$ select sha256(convert_to(x, 'UTF8')) $$;
create function town.due(t town.task, d date) returns boolean language sql immutable set search_path = '' as $$ select t.active and (t.once = d or extract(dow from d)::int = any (t.days)) is true $$;
create function town.total(f uuid, k uuid) returns int language sql stable set search_path = '' as $$
  select coalesce(sum(s.n), 0)::int from town.star s join town.kid c on c.id = s.kid where c.family = f and (k is null or c.id = k) $$;

-- 스티커가 바뀌면 소원 달성 여부를 다시 본다
create function town.recheck(f uuid) returns void language sql set search_path = '' as $$
  update town.wish w set st = case when town.total(f, w.kid) - w.base >= w.need then 'win' else 'on' end where w.family = f and w.st in ('on', 'win') $$;

-- 비어 있으면 기다리던 다음 소원을 시작한다
create function town.advance(f uuid, k uuid) returns void language plpgsql set search_path = '' as $$ begin
  if exists (select 1 from town.wish w where w.family = f and w.kid is not distinct from k and w.st in ('on', 'win')) then return; end if;
  update town.wish set st = 'on', base = town.total(f, k) where id = (select w.id from town.wish w where w.family = f and w.kid is not distinct from k and w.st = 'next' order by w.at limit 1);
end $$;

create function town.state(f uuid) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('day', town.today(), 'topic', (select topic from town.family where id = f),
    'kids', (select coalesce(jsonb_agg(jsonb_build_object('id', k.id, 'name', k.name, 'big', k.big, 'tribe', k.tribe, 'total', town.total(f, k.id),
      'tasks', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'icon', t.icon, 'stars', coalesce(d.n, t.stars), 'chk', t.chk, 'st', d.st) order by t.at), '[]')
        from town.task t left join town.done d on d.task = t.id and d.day = town.today() where t.kid = k.id and town.due(t, town.today()))) order by k.sort), '[]') from town.kid k where k.family = f),
    'wishes', (select coalesce(jsonb_agg(jsonb_build_object('id', w.id, 'kid', w.kid, 'title', w.title, 'need', w.need, 'st', w.st,
      'got', case when w.st in ('on', 'win') then greatest(0, least(w.need, town.total(f, w.kid) - w.base)) else 0 end) order by w.at), '[]') from town.wish w where w.family = f and w.st <> 'done'),
    'granted', (select count(*) from town.wish w where w.family = f and w.st = 'done')) $$;

create function town.full(f uuid) returns jsonb language sql stable set search_path = '' as $$
  select town.state(f) || jsonb_build_object(
    'all', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'kid', t.kid, 'title', t.title, 'icon', t.icon, 'stars', t.stars, 'chk', t.chk, 'days', t.days, 'once', t.once) order by t.at), '[]') from town.task t where t.family = f and t.active and (t.once is null or t.once >= town.today())),
    'waits', (select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'kid', t.kid, 'title', t.title, 'day', d.day, 'n', d.n) order by d.at), '[]') from town.done d join town.task t on t.id = d.task where t.family = f and d.st = 'wait'),
    'oks', (select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'kid', t.kid, 'title', t.title, 'n', d.n) order by d.at desc), '[]') from town.done d join town.task t on t.id = d.task where t.family = f and d.st = 'ok' and d.day = town.today()),
    'devices', (select coalesce(jsonb_agg(jsonb_build_object('id', v.id, 'at', v.at, 'seen', v.seen) order by v.at), '[]') from town.device v where v.family = f)) $$;

-- 로그인한 사람이 등록된 부모인지. Google로 확인된 이메일만 인정한다
create function town.me() returns uuid language sql stable set search_path = '' as $$
  select p.family from auth.identities i join town.parent p on p.email = lower(i.identity_data ->> 'email')
    where i.user_id = auth.uid() and i.provider = 'google' and (i.identity_data ->> 'email_verified')::boolean $$;

create function town.pad(tok text) returns uuid language plpgsql set search_path = '' as $$ declare f uuid; begin
  select family into f from town.device where hash = town.h(tok);
  if f is not null then update town.device set seen = clock_timestamp() where hash = town.h(tok) and (seen is null or seen < clock_timestamp() - interval '5 minutes'); end if;
  return f;
end $$;

-- 밖으로 여는 함수: 아이패드 ------------------------------------------------
create function public.pad_pair(p_code text) returns jsonb language plpgsql security definer set search_path = '' as $$ declare f uuid; tok text; begin
  -- 번호 맞히기를 막는다: 10분에 20번 틀리면 잠시 멈춤
  lock table town.pair_fail in exclusive mode;
  delete from town.pair_fail where at < clock_timestamp() - interval '10 minutes';
  if (select count(*) from town.pair_fail) >= 20 then return '{"err":"busy"}'; end if;
  delete from town.pair where hash = town.h(p_code) and until > clock_timestamp() returning family into f;
  if f is null then insert into town.pair_fail default values; return '{"err":"code"}'; end if;
  tok := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into town.device (family, hash) values (f, town.h(tok));
  return jsonb_build_object('token', tok);
end $$;

create function public.pad_state(p_token text) returns jsonb language plpgsql security definer set search_path = '' as $$ declare f uuid := town.pad(p_token); begin
  if f is null then return '{"err":"device"}'; end if;
  return town.state(f);
end $$;

create function public.pad_act(p_token text, p_do text, p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare f uuid := town.pad(p_token); t town.task; k uuid; i uuid; begin
  if f is null then return '{"err":"device"}'; end if;
  perform 1 from town.family where id = f for update;
  if p_do = 'done' then
    select * into t from town.task x where x.id = (p ->> 'task')::uuid and x.family = f and town.due(x, town.today());
    if t.id is null then return '{"err":"gone"}'; end if;
    insert into town.done (task, day, st, n) values (t.id, town.today(), case when t.chk then 'wait' else 'ok' end, t.stars) on conflict do nothing returning id into i;
    if i is not null and not t.chk then insert into town.star (kid, n, done) values (t.kid, t.stars, i); perform town.recheck(f); end if;
  elsif p_do = 'tribe' then
    update town.kid set tribe = p ->> 'tribe' where id = (p ->> 'kid')::uuid and family = f;
  elsif p_do = 'ask' then
    if p ->> 'kid' is not null then
      select id into k from town.kid where id = (p ->> 'kid')::uuid and family = f;
      if k is null then return '{"err":"gone"}'; end if;
    end if;
    if (select count(*) from town.wish w where w.family = f and w.st = 'ask' and w.kid is not distinct from k) >= 3 then return '{"err":"many"}'; end if;
    insert into town.wish (family, kid, title, st) values (f, k, btrim(p ->> 'title'), 'ask');
  else return '{"err":"what"}'; end if;
  return town.state(f);
end $$;

-- 밖으로 여는 함수: 부모 폰 --------------------------------------------------
create function public.home_state() returns jsonb language plpgsql security definer set search_path = '' as $$ declare f uuid := town.me(); begin
  if f is null then return '{"err":"family"}'; end if;
  return town.full(f);
end $$;

create function public.home_act(p_do text, p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare f uuid := town.me(); i uuid := nullif(p ->> 'id', '')::uuid; k uuid := nullif(p ->> 'kid', '')::uuid; d town.done; w town.wish; c text; begin
  if f is null then return '{"err":"family"}'; end if;
  perform 1 from town.family where id = f for update;
  if k is not null and not exists (select 1 from town.kid where id = k and family = f) then return '{"err":"gone"}'; end if;
  if p_do in ('ok', 'undo') then
    select x.* into d from town.done x join town.task t on t.id = x.task where x.id = i and t.family = f;
    if d.id is null then return '{"err":"gone"}'; end if;
    if p_do = 'ok' and d.st = 'wait' then
      update town.done set st = 'ok' where id = i;
      insert into town.star (kid, n, done) select kid, d.n, d.id from town.task where id = d.task;
    elsif p_do = 'undo' then
      delete from town.star where done = i;
      delete from town.done where id = i;
    end if;
    perform town.recheck(f);
  elsif p_do = 'task' then
    if i is null then
      insert into town.task (family, kid, title, icon, stars, chk, days, once) values (f, k, btrim(p ->> 'title'), p ->> 'icon', (p ->> 'stars')::int, (p ->> 'chk')::boolean,
        array(select jsonb_array_elements_text(p -> 'days')::int), case when (p ->> 'today')::boolean then town.today() end);
    else
      update town.task set kid = k, title = btrim(p ->> 'title'), icon = p ->> 'icon', stars = (p ->> 'stars')::int, chk = (p ->> 'chk')::boolean,
        days = array(select jsonb_array_elements_text(p -> 'days')::int), once = case when (p ->> 'today')::boolean then town.today() end where id = i and family = f and active;
    end if;
  elsif p_do = 'untask' then
    update town.task set active = false where id = i and family = f;
  elsif p_do = 'wish' then
    if i is null then
      insert into town.wish (family, kid, title, need, st) values (f, k, btrim(p ->> 'title'), (p ->> 'need')::int, 'next');
    else
      update town.wish set title = btrim(p ->> 'title'), need = (p ->> 'need')::int, st = 'next' where id = i and family = f and st in ('ask', 'next') returning * into w;
      if w.id is null then return '{"err":"gone"}'; end if;
      k := w.kid;
    end if;
    perform town.advance(f, k);
  elsif p_do = 'grant' then
    update town.wish set st = 'done' where id = i and family = f and st = 'win' returning * into w;
    if w.id is null then return '{"err":"gone"}'; end if;
    perform town.advance(f, w.kid);
  elsif p_do = 'unwish' then
    delete from town.wish where id = i and family = f and st in ('ask', 'next', 'on') returning * into w;
    if w.id is null then return '{"err":"gone"}'; end if;
    perform town.advance(f, w.kid);
  elsif p_do = 'code' then
    c := lpad((('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))::bit(32)::bigint % 100000000)::text, 8, '0');
    insert into town.pair values (f, town.h(c), clock_timestamp() + interval '10 minutes') on conflict (family) do update set hash = excluded.hash, until = excluded.until;
    return town.full(f) || jsonb_build_object('code', c);
  elsif p_do = 'cut' then
    delete from town.device where id = i and family = f;
  else return '{"err":"what"}'; end if;
  return town.full(f);
end $$;

-- 처음 한 번: SQL Editor에서만 부른다
create function town.setup(parents jsonb, kids jsonb) returns text language plpgsql set search_path = '' as $$ declare f uuid; begin
  if exists (select 1 from town.family) then raise exception '이미 가족이 있습니다'; end if;
  insert into town.family default values returning id into f;
  insert into town.parent (family, email, name) select f, lower(btrim(x ->> 'email')), x ->> 'name' from jsonb_array_elements(parents) x;
  insert into town.kid (family, name, big, sort) select f, x ->> 'name', (x ->> 'big')::boolean, n from jsonb_array_elements(kids) with ordinality as e (x, n);
  return '준비 끝';
end $$;

revoke all on all tables in schema town from public, anon, authenticated;
revoke all on all functions in schema town from public, anon, authenticated;
revoke all on function public.pad_pair(text), public.pad_state(text), public.pad_act(text, text, jsonb), public.home_state(), public.home_act(text, jsonb) from public, anon, authenticated;
grant execute on function public.pad_pair(text), public.pad_state(text), public.pad_act(text, text, jsonb) to anon, authenticated;
grant execute on function public.home_state(), public.home_act(text, jsonb) to authenticated;

-- ==== 002-town.sql ====
-- 마을 키우기. schema.sql을 실행한 뒤 이어서 한 번 실행한다.
-- 로그인은 Google로 확인된 이메일만 인정한다 (예전 schema.sql을 실행한 경우도 맞춘다)
create or replace function town.me() returns uuid language sql stable set search_path = '' as $$
  select p.family from auth.identities i join town.parent p on p.email = lower(i.identity_data ->> 'email')
    where i.user_id = auth.uid() and i.provider = 'google' and (i.identity_data ->> 'email_verified')::boolean $$;

-- 건물은 아이와 종족마다 따로 남는다. paid는 이 건물에 쓴 스티커
create table town.build (id uuid primary key default gen_random_uuid(), kid uuid not null references town.kid, tribe text not null check (tribe in ('dino', 'sea', 'robot', 'forest')),
  x int not null check (x between 0 and 7), y int not null check (y between 0 and 7), i int not null check (i between 0 and 4), l int not null default 1 check (l between 1 and 3), paid int not null check (paid >= 0), at timestamptz not null default clock_timestamp(), unique (kid, tribe, x, y));
alter table town.build enable row level security;

create function town.steps(big boolean) returns int[] language sql immutable set search_path = '' as $$ select case when big then array[10, 30, 70, 140, 250] else array[5, 15, 35, 70, 125] end $$;
-- l은 지금 단계. 0이면 새로 짓는 값
create function town.price(i int, l int) returns int language sql immutable set search_path = '' as $$
  select round((array[3, 8, 15, 25, 40])[i + 1] * case when l = 0 then 1.0 else 0.6 + l * 0.5 end)::int $$;
create function town.bal(k uuid) returns int language sql stable set search_path = '' as $$
  select (coalesce((select sum(n) from town.star where kid = k), 0) - coalesce((select sum(paid) from town.build where kid = k), 0))::int $$;
-- 땅 한 변의 칸 수. 스티커를 되돌려 레벨이 내려가도 지은 건물이 땅 밖으로 나가지 않게 한다
create function town.land(k uuid) returns int language sql stable set search_path = '' as $$
  select greatest(case when c.big then 3 else 2 end + greatest(1, (select count(*) from unnest(town.steps(c.big)) s where s <= town.total(c.family, c.id))),
    (select 1 + max(greatest(b.x, b.y)) from town.build b where b.kid = c.id and b.tribe = c.tribe))::int from town.kid c where c.id = k $$;
create function town.free(k uuid, px int, py int) returns boolean language sql stable set search_path = '' as $$
  select (px between 0 and town.land(k) - 1 and py between 0 and town.land(k) - 1 and not (px = town.land(k) - 1 and py = town.land(k) - 1)
    and not exists (select 1 from town.build b join town.kid c on c.id = b.kid and c.tribe = b.tribe where b.kid = k and b.x = px and b.y = py)) is true $$;

-- 이미 종족을 고른 아이에게도 첫 건물을 하나 준다
insert into town.build (kid, tribe, x, y, i, paid) select id, tribe, 0, 0, 0, 0 from town.kid where tribe is not null;

create or replace function town.state(f uuid) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('day', town.today(), 'topic', (select topic from town.family where id = f),
    'prices', (select jsonb_agg((select jsonb_agg(town.price(i, l) order by l) from generate_series(0, 2) l) order by i) from generate_series(0, 4) i),
    'kids', (select coalesce(jsonb_agg(jsonb_build_object('id', k.id, 'name', k.name, 'big', k.big, 'tribe', k.tribe, 'total', town.total(f, k.id), 'bal', greatest(0, town.bal(k.id)), 'steps', town.steps(k.big), 'land', town.land(k.id),
      'builds', (select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'x', b.x, 'y', b.y, 'i', b.i, 'l', b.l) order by b.at), '[]') from town.build b where b.kid = k.id and b.tribe = k.tribe),
      'tasks', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'icon', t.icon, 'stars', coalesce(d.n, t.stars), 'chk', t.chk, 'st', d.st) order by t.at), '[]')
        from town.task t left join town.done d on d.task = t.id and d.day = town.today() where t.kid = k.id and town.due(t, town.today()))) order by k.sort), '[]') from town.kid k where k.family = f),
    'wishes', (select coalesce(jsonb_agg(jsonb_build_object('id', w.id, 'kid', w.kid, 'title', w.title, 'need', w.need, 'st', w.st,
      'got', case when w.st in ('on', 'win') then greatest(0, least(w.need, town.total(f, w.kid) - w.base)) else 0 end) order by w.at), '[]') from town.wish w where w.family = f and w.st <> 'done'),
    'granted', (select count(*) from town.wish w where w.family = f and w.st = 'done')) $$;

create or replace function public.pad_act(p_token text, p_do text, p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare f uuid := town.pad(p_token); t town.task; k town.kid; b town.build; i uuid; c int; begin
  if f is null then return '{"err":"device"}'; end if;
  perform 1 from town.family where id = f for update;
  if p ->> 'kid' is not null then
    select * into k from town.kid where id = (p ->> 'kid')::uuid and family = f;
    if k.id is null then return '{"err":"gone"}'; end if;
  end if;
  if p_do in ('up', 'move') then
    select x.* into b from town.build x join town.kid q on q.id = x.kid and q.tribe = x.tribe where x.id = (p ->> 'id')::uuid and q.family = f;
    if b.id is null then return '{"err":"gone"}'; end if;
  end if;
  if p_do = 'done' then
    select * into t from town.task x where x.id = (p ->> 'task')::uuid and x.family = f and town.due(x, town.today());
    if t.id is null then return '{"err":"gone"}'; end if;
    insert into town.done (task, day, st, n) values (t.id, town.today(), case when t.chk then 'wait' else 'ok' end, t.stars) on conflict do nothing returning id into i;
    if i is not null and not t.chk then insert into town.star (kid, n, done) values (t.kid, t.stars, i); perform town.recheck(f); end if;
  elsif p_do = 'tribe' and k.id is not null then
    update town.kid set tribe = p ->> 'tribe' where id = k.id;
    insert into town.build (kid, tribe, x, y, i, paid) select k.id, p ->> 'tribe', 0, 0, 0, 0 where not exists (select 1 from town.build where kid = k.id and tribe = p ->> 'tribe');
  elsif p_do = 'ask' then
    if (select count(*) from town.wish w where w.family = f and w.st = 'ask' and w.kid is not distinct from k.id) >= 3 then return '{"err":"many"}'; end if;
    insert into town.wish (family, kid, title, st) values (f, k.id, btrim(p ->> 'title'), 'ask');
  elsif p_do = 'build' and k.tribe is not null then
    c := town.price((p ->> 'i')::int, 0);
    if c is null then return '{"err":"what"}'; end if;
    if town.bal(k.id) < c then return '{"err":"poor"}'; end if;
    if not town.free(k.id, (p ->> 'x')::int, (p ->> 'y')::int) then return '{"err":"spot"}'; end if;
    insert into town.build (kid, tribe, x, y, i, paid) values (k.id, k.tribe, (p ->> 'x')::int, (p ->> 'y')::int, (p ->> 'i')::int, c);
  elsif p_do = 'up' then
    -- 화면이 본 단계와 다르면 두 번 눌린 것으로 본다
    if b.l >= 3 or b.l <> (p ->> 'l')::int then return '{"err":"gone"}'; end if;
    c := town.price(b.i, b.l);
    if town.bal(b.kid) < c then return '{"err":"poor"}'; end if;
    update town.build set l = l + 1, paid = paid + c where id = b.id;
  elsif p_do = 'move' then
    if not town.free(b.kid, (p ->> 'x')::int, (p ->> 'y')::int) then return '{"err":"spot"}'; end if;
    update town.build set x = (p ->> 'x')::int, y = (p ->> 'y')::int where id = b.id;
  else return '{"err":"what"}'; end if;
  return town.state(f);
end $$;

revoke all on all tables in schema town from public, anon, authenticated;
revoke all on all functions in schema town from public, anon, authenticated;

-- ==== 003-meet.sql ====
-- 우리 약속: 가족이 함께하기로 한 시간. 002-town.sql을 실행한 뒤 이어서 한 번 실행한다.
-- who는 함께하는 사람(아이와 부모)의 id. ask는 끝나고 적을 것(읽은 책, 걸은 곳 등), 비우면 묻지 않는다
create table town.meet (id uuid primary key default gen_random_uuid(), family uuid not null references town.family, title text not null check (char_length(title) between 1 and 20),
  icon text not null check (icon in ('book', 'walk', 'dice', 'meal', 'toy', 'talk', 'love')), days int[] not null default '{}' check (days <@ array[0, 1, 2, 3, 4, 5, 6]), once date, start time not null,
  mins int not null check (mins between 5 and 180), stars int not null check (stars between 0 and 3), who uuid[] not null check (cardinality(who) > 0), ask text not null default '' check (char_length(ask) <= 12),
  active boolean not null default true, at timestamptz not null default clock_timestamp(), check ((once is null) <> (cardinality(days) = 0)));
-- 실제로 한 기록. 하루에 한 번
create table town.run (id uuid primary key default gen_random_uuid(), meet uuid not null references town.meet, day date not null, who uuid[] not null, n int not null, until timestamptz not null, st text not null default 'on' check (st in ('on', 'ok')),
  notes jsonb not null default '{}', at timestamptz not null default clock_timestamp(), unique (meet, day));
alter table town.meet enable row level security;
alter table town.run enable row level security;
alter table town.star add column run uuid references town.run, add unique (run, kid);

create function town.people(f uuid) returns table (id uuid, name text, kid boolean, ord int) language sql stable set search_path = '' as $$
  select k.id, k.name, true, k.sort from town.kid k where k.family = f union all select p.id, p.name, false, 100 + row_number() over (order by p.name desc)::int from town.parent p where p.family = f $$;
create function town.meet_due(m town.meet, d date) returns boolean language sql immutable set search_path = '' as $$ select (m.active and (m.once = d or extract(dow from d)::int = any (m.days))) is true $$;
-- 끝내기: 함께한 아이에게 스티커를 준다
create function town.run_ok(f uuid, r town.run) returns void language plpgsql set search_path = '' as $$ begin
  update town.run set st = 'ok' where id = r.id;
  if r.n > 0 then insert into town.star (kid, n, run) select k.id, r.n, r.id from town.kid k where k.family = f and k.id = any (r.who); end if;
  perform town.recheck(f);
end $$;

-- 앞 단계 함수는 안쪽으로 옮기고, 약속만 여기서 다룬 뒤 나머지는 그대로 넘긴다
alter function town.state(uuid) rename to state_2;
alter function public.pad_act(text, text, jsonb) set schema town;
alter function town.pad_act(text, text, jsonb) rename to pad_act_2;
alter function public.home_act(text, jsonb) set schema town;
alter function town.home_act(text, jsonb) rename to home_act_2;

create function town.state(f uuid) returns jsonb language sql stable set search_path = '' as $$
  select town.state_2(f) || jsonb_build_object('now', extract(epoch from clock_timestamp()),
    'people', (select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'kid', p.kid) order by p.ord) from town.people(f) p),
    'meets', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'title', m.title, 'icon', m.icon, 'days', m.days, 'once', m.once, 'start', to_char(m.start, 'HH24:MI'), 'mins', m.mins, 'stars', m.stars, 'who', m.who, 'ask', m.ask,
      'due', town.meet_due(m, town.today()), 'done', (select r.id from town.run r where r.meet = m.id and r.day = town.today() and r.st = 'ok')) order by m.start, m.at), '[]')
      from town.meet m where m.family = f and m.active and (m.once is null or m.once >= town.today())),
    'run', (select jsonb_build_object('id', r.id, 'meet', m.id, 'title', m.title, 'icon', m.icon, 'who', r.who, 'n', r.n, 'mins', m.mins, 'at', extract(epoch from r.at), 'until', extract(epoch from r.until)) from town.run r join town.meet m on m.id = r.meet where m.family = f and r.st = 'on' limit 1),
    'logs', (select coalesce(jsonb_agg(x.j order by x.at desc), '[]') from (select r.at, jsonb_build_object('id', r.id, 'title', m.title, 'icon', m.icon, 'day', r.day, 'who', r.who, 'n', r.n, 'ask', m.ask, 'notes', r.notes) j
      from town.run r join town.meet m on m.id = r.meet where m.family = f and r.st = 'ok' order by r.at desc limit 12) x),
    'times', (select count(*) from town.run r join town.meet m on m.id = r.meet where m.family = f and r.st = 'ok')) $$;

create function public.pad_act(p_token text, p_do text, p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare f uuid; m town.meet; r town.run; w uuid[]; t text; begin
  if p_do not in ('go', 'end', 'stop', 'note') then return town.pad_act_2(p_token, p_do, p); end if;
  f := town.pad(p_token);
  if f is null then return '{"err":"device"}'; end if;
  perform 1 from town.family where id = f for update;
  if p_do = 'go' then
    select * into m from town.meet x where x.id = (p ->> 'meet')::uuid and x.family = f and town.meet_due(x, town.today());
    w := array(select distinct jsonb_array_elements_text(p -> 'who')::uuid);
    if m.id is null or not (w <@ m.who) or cardinality(w) = 0 or exists (select 1 from town.run x join town.meet y on y.id = x.meet where y.family = f and (x.st = 'on' or (x.meet = m.id and x.day = town.today()))) then return '{"err":"gone"}'; end if;
    insert into town.run (meet, day, who, n, until) values (m.id, town.today(), w, m.stars, clock_timestamp() + make_interval(mins => m.mins));
    return town.state(f);
  end if;
  select x.* into r from town.run x join town.meet y on y.id = x.meet where x.id = (p ->> 'id')::uuid and y.family = f and x.st = case when p_do = 'note' then 'ok' else 'on' end;
  if r.id is null then return '{"err":"gone"}'; end if;
  if p_do = 'end' then
    if clock_timestamp() < r.until - interval '2 seconds' then return '{"err":"early"}'; end if;
    perform town.run_ok(f, r);
  elsif p_do = 'stop' then delete from town.run where id = r.id;
  else
    t := left(btrim(p ->> 'text'), 30);
    if t is null or not ((p ->> 'who')::uuid = any (r.who)) then return '{"err":"what"}'; end if;
    update town.run set notes = case when t = '' then notes - (p ->> 'who') else notes || jsonb_build_object(p ->> 'who', t) end where id = r.id;
  end if;
  return town.state(f);
end $$;

create function public.home_act(p_do text, p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare f uuid; i uuid; w uuid[]; r town.run; begin
  if p_do not in ('meet', 'unmeet', 'run_ok', 'run_no') then return town.home_act_2(p_do, p); end if;
  f := town.me(); i := nullif(p ->> 'id', '')::uuid;
  if f is null then return '{"err":"family"}'; end if;
  perform 1 from town.family where id = f for update;
  if p_do = 'meet' then
    w := array(select distinct jsonb_array_elements_text(p -> 'who')::uuid);
    if exists (select 1 from unnest(w) x where x not in (select id from town.people(f))) then return '{"err":"gone"}'; end if;
    if i is null then
      if (select count(*) from town.meet x where x.family = f and x.active and (x.once is null or x.once >= town.today())) >= 20 then return '{"err":"many"}'; end if;
      insert into town.meet (family, title, icon, days, once, start, mins, stars, who, ask) values (f, btrim(p ->> 'title'), p ->> 'icon', array(select jsonb_array_elements_text(p -> 'days')::int), nullif(p ->> 'once', '')::date,
        (p ->> 'start')::time, (p ->> 'mins')::int, (p ->> 'stars')::int, w, btrim(coalesce(p ->> 'ask', '')));
    else
      update town.meet set title = btrim(p ->> 'title'), icon = p ->> 'icon', days = array(select jsonb_array_elements_text(p -> 'days')::int), once = nullif(p ->> 'once', '')::date,
        start = (p ->> 'start')::time, mins = (p ->> 'mins')::int, stars = (p ->> 'stars')::int, who = w, ask = btrim(coalesce(p ->> 'ask', '')) where id = i and family = f and active;
      if not found then return '{"err":"gone"}'; end if;
    end if;
  elsif p_do = 'unmeet' then update town.meet set active = false where id = i and family = f;
  else
    select x.* into r from town.run x join town.meet y on y.id = x.meet where x.id = i and y.family = f;
    if r.id is null or (p_do = 'run_ok' and r.st = 'ok') then return '{"err":"gone"}'; end if;
    if p_do = 'run_ok' then perform town.run_ok(f, r);
    else delete from town.star where run = i; delete from town.run where id = i; perform town.recheck(f); end if;
  end if;
  return town.full(f);
end $$;

revoke all on all tables in schema town from public, anon, authenticated;
revoke all on all functions in schema town from public, anon, authenticated;
revoke all on function public.pad_act(text, text, jsonb), public.home_act(text, jsonb) from public, anon, authenticated;
grant execute on function public.pad_act(text, text, jsonb) to anon, authenticated;
grant execute on function public.home_act(text, jsonb) to authenticated;

-- ==== 004-season.sql ====
-- 시즌 꾸미기와 선물. 003-meet.sql을 실행한 뒤 이어서 한 번 실행한다.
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

-- ==== 005-learn.sql ====
-- 배우기. 004-season.sql을 실행한 뒤 이어서 한 번 실행한다.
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

-- ==== 006-out.sql ====
-- 가족 캘린더, 날씨, 우산 알림. 005-learn.sql을 실행한 뒤 이어서 한 번 실행한다.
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

-- ==== 007-flow.sql ====
-- 배우기 스티커를 과목마다 하루 1개로, 글은 다 읽으면 다음 글로, 아침과 저녁 순서. 006-out.sql을 실행한 뒤 이어서 한 번 실행한다.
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

-- ==== 008-again.sql ====
-- 틀린 것 다시 풀기, 따라 쓰기, 새 글을 앱에서 바로 받기, 넓어지는 마을. 007-flow.sql을 실행한 뒤 이어서 한 번 실행한다.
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

-- ==== 009-push.sql ====
-- 부모 폰 알림. 008-again.sql을 실행한 뒤 이어서 한 번 실행한다.
-- DB는 보낼 것을 적어 두기만 하고, Worker가 PUSH_KEY로 가져가 보낸다. PUSH_KEY 자체는 DB에 없고 해시만 있다.
alter table town.family add column push_pub text check (push_pub ~ '^[A-Za-z0-9_-]{87}$'), add column push_hash bytea unique, add column push_site text check (push_site ~ '^https?://[a-z0-9.:-]{3,200}$');
-- 부모마다 고르는 것. push_day는 하루 요약을 마지막으로 만든 날
alter table town.parent add column push jsonb not null default '{"wait":true,"wish":true,"win":true,"flow":true,"day":true}', add column push_at time not null default '20:30', add column push_day date;
create table town.sub (id uuid primary key default gen_random_uuid(), parent uuid not null references town.parent on delete cascade, url text not null unique check (char_length(url) < 1000 and url ~ '^https://(web\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)/'),
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{87}$'), auth text not null check (auth ~ '^[A-Za-z0-9_-]{22}$'), at timestamptz not null default clock_timestamp());
create table town.note (id bigint generated always as identity primary key, family uuid not null references town.family, parent uuid references town.parent on delete cascade, kind text not null check (kind in ('wait', 'wish', 'win', 'flow', 'day', 'test')), b jsonb not null,
  at timestamptz not null default clock_timestamp(), lease timestamptz, tries int not null default 0);
alter table town.sub enable row level security;
alter table town.note enable row level security;

create function town.who() returns uuid language sql stable set search_path = '' as $$
  select p.id from auth.identities i join town.parent p on p.email = lower(i.identity_data ->> 'email')
    where i.user_id = auth.uid() and i.provider = 'google' and (i.identity_data ->> 'email_verified')::boolean limit 1 $$;
-- 알림을 켠 폰이 없으면 쌓지 않는다
create function town.tell(f uuid, kd text, v jsonb) returns void language sql set search_path = '' as $$
  insert into town.note (family, kind, b) select f, kd, v where exists (select 1 from town.sub s join town.parent p on p.id = s.parent where p.family = f) $$;
create function town.on_done() returns trigger language plpgsql set search_path = '' as $$ begin
  perform town.tell(t.family, 'wait', jsonb_build_object('who', k.name, 't', t.title, 'n', new.n)) from town.task t join town.kid k on k.id = t.kid where t.id = new.task;
  return null;
end $$;
create function town.on_wish() returns trigger language plpgsql set search_path = '' as $$ begin
  if new.st = 'win' and (tg_op = 'INSERT' or old.st <> 'win') or new.st = 'ask' and tg_op = 'INSERT' then
    perform town.tell(new.family, case new.st when 'ask' then 'wish' else 'win' end, jsonb_build_object('who', (select name from town.kid where id = new.kid), 't', new.title));
  end if;
  return null;
end $$;
create function town.on_flow() returns trigger language plpgsql set search_path = '' as $$ begin
  perform town.tell(k.family, 'flow', jsonb_build_object('who', k.name, 't', new.slot, 'n', x.stars)) from town.kid k join town.flow x on x.family = k.family and x.slot = new.slot where k.id = new.kid;
  return null;
end $$;
create trigger tell after insert on town.done for each row when (new.st = 'wait') execute function town.on_done();
create trigger tell after insert or update of st on town.wish for each row execute function town.on_wish();
create trigger tell after update on town.flow_day for each row when (new.fin and not old.fin) execute function town.on_flow();

-- 부모 폰의 '확인할 것' 개수
create function town.todo(f uuid) returns int language sql stable set search_path = '' as $$
  select ((select count(*) from town.done d join town.task t on t.id = d.task where t.family = f and d.st = 'wait') + (select count(*) from town.wish where family = f and st in ('ask', 'win'))
    + (select count(*) from (select 1 from town.lesson where family = f and st = 'wait' limit 1) x))::int $$;
create function town.push_of() returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('push', jsonb_build_object('pub', f.push_pub, 'on', p.push, 'at', to_char(p.push_at, 'HH24:MI'), 'mine', (select coalesce(jsonb_agg(s.url), '[]') from town.sub s where s.parent = p.id))) from town.parent p join town.family f on f.id = p.family where p.id = town.who() $$;

alter function public.home_state() set schema town;
alter function town.home_state() rename to home_state_8;
alter function public.home_act(text, jsonb) set schema town;
alter function town.home_act(text, jsonb) rename to home_act_8;
create function public.home_state() returns jsonb language plpgsql security definer set search_path = '' as $$ declare r jsonb := town.home_state_8(); begin
  return case when r ? 'err' then r else r || town.push_of() end;
end $$;
create function public.home_act(p_do text, p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$ declare f uuid; w uuid; r jsonb; begin
  if p_do not like 'push\_%' then
    r := town.home_act_8(p_do, p);
    return case when r ? 'err' then r else r || town.push_of() end;
  end if;
  f := town.me(); w := town.who();
  if f is null then return '{"err":"family"}'; end if;
  perform 1 from town.family where id = f for update;
  if p_do = 'push_key' then
    -- 열쇠가 바뀌면 예전 열쇠로 켠 폰에는 보낼 수 없다
    delete from town.note where family = f;
    delete from town.sub where parent in (select id from town.parent where family = f);
    if coalesce(p ->> 'hash', '') !~ '^[0-9a-f]{64}$' or p ->> 'pub' is null or p ->> 'site' is null then raise exception 'push' using errcode = '23514'; end if;
    update town.family set push_pub = p ->> 'pub', push_hash = decode(p ->> 'hash', 'hex'), push_site = p ->> 'site' where id = f;
  elsif p_do = 'push_sub' then
    insert into town.sub (parent, url, p256dh, auth) values (w, p ->> 'url', p ->> 'p256dh', p ->> 'auth') on conflict (url) do update set parent = w, p256dh = excluded.p256dh, auth = excluded.auth, at = clock_timestamp();
    delete from town.sub where id in (select id from town.sub where parent = w order by at desc offset 5);
  elsif p_do = 'push_off' then delete from town.sub where parent = w and url = p ->> 'url';
  elsif p_do = 'push_set' then
    if p ? 'at' then update town.parent set push_at = (p ->> 'at')::time, push_day = null where id = w;
    elsif p ->> 'k' in ('wait', 'wish', 'win', 'flow', 'day') then update town.parent set push = push || jsonb_build_object(p ->> 'k', (p ->> 'on')::boolean) where id = w; end if;
  elsif p_do = 'push_test' then
    delete from town.note where parent = w and kind = 'test';
    insert into town.note (family, parent, kind, b) values (f, w, 'test', '{}');
  end if;
  return town.full(f) || town.push_of();
end $$;

-- 밖으로 여는 함수: Worker. PUSH_KEY를 아는 쪽만 가져간다 ---------------------------
create function public.push_take(p_key text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare f town.family; p town.parent; j jsonb; t int := extract(epoch from (now() at time zone 'Asia/Seoul')::time)::int; begin
  select * into f from town.family where push_hash = town.h(p_key);
  if f.id is null then return '{"err":"key"}'; end if;
  delete from town.note where family = f.id and (at < clock_timestamp() - interval '3 hours' or tries >= 4);
  -- 하루 요약: 정한 시각부터 2시간 안에 한 번. 한 일이 없으면 보내지 않는다
  for p in select * from town.parent x where x.family = f.id and (x.push ->> 'day')::boolean and x.push_day is distinct from town.today() and t >= extract(epoch from x.push_at) and t < extract(epoch from x.push_at) + 7200 and exists (select 1 from town.sub where parent = x.id) for update skip locked loop
    update town.parent set push_day = town.today() where id = p.id;
    select jsonb_agg(jsonb_build_object('who', k.name, 'did', z.did, 'all', z.al, 'learn', z.learn, 'flow', z.flow) order by k.sort) filter (where z.did + z.learn + z.flow > 0) into j from town.kid k, lateral (select
      (select count(*) from town.done d join town.task q on q.id = d.task where q.kid = k.id and d.day = town.today()) as did, (select count(*) from town.task q where q.kid = k.id and town.due(q, town.today())) as al,
      (select count(distinct kind) from town.study where kid = k.id and day = town.today()) as learn, (select count(*) from town.flow_day where kid = k.id and day = town.today() and fin) as flow) z where k.family = f.id;
    if j is not null then insert into town.note (family, parent, kind, b) values (f.id, p.id, 'day', jsonb_build_object('kids', j)); end if;
  end loop;
  with g as (update town.note n set lease = clock_timestamp() + interval '1 minute', tries = tries + 1 where n.id in (select id from town.note where family = f.id and (lease is null or lease < clock_timestamp()) order by id limit 20 for update skip locked) returning n.*)
  select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'kind', g.kind, 'b', g.b, 'subs', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'url', s.url, 'p256dh', s.p256dh, 'auth', s.auth)), '[]') from town.sub s join town.parent x on x.id = s.parent
    where x.family = f.id and (g.parent is null or g.parent = x.id) and (g.kind = 'test' or (x.push ->> g.kind)::boolean))) order by g.id), '[]') into j from g;
  return jsonb_build_object('pub', f.push_pub, 'site', f.push_site, 'todo', town.todo(f.id), 'list', j);
end $$;
create function public.push_done(p_key text, p_ok bigint[], p_gone uuid[]) returns jsonb language plpgsql security definer set search_path = '' as $$ declare f uuid; begin
  select id into f from town.family where push_hash = town.h(p_key);
  if f is null then return '{"err":"key"}'; end if;
  delete from town.note where family = f and id = any (p_ok);
  delete from town.sub s using town.parent x where x.id = s.parent and x.family = f and s.id = any (p_gone);
  return '{}';
end $$;

revoke all on all tables in schema town from public, anon, authenticated;
revoke all on all functions in schema town from public, anon, authenticated;
revoke all on function public.home_state(), public.home_act(text, jsonb), public.push_take(text), public.push_done(text, bigint[], uuid[]) from public, anon, authenticated;
grant execute on function public.home_state(), public.home_act(text, jsonb) to authenticated;
grant execute on function public.push_take(text), public.push_done(text, bigint[], uuid[]) to anon;

-- ==== 010-age.sql ====
-- 아이 나이에 맞춘 화면과 과목. 009-push.sql을 실행한 뒤 이어서 한 번 실행한다.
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

-- ==== 011-start.sql ====
-- 처음 설정 화면, 안 쓰는 기능 끄기, 가족 넣고 빼기. 010-age.sql을 실행한 뒤 이어서 한 번 실행한다.
-- 설치 번호. SQL Editor를 쓸 수 있는 사람만 알 수 있고, 가족이 없을 때 한 번만 쓴다. 10번 틀리면 막힌다
create table town.door (one boolean primary key default true check (one), h bytea not null, until timestamptz not null, tries int not null default 0);
alter table town.door enable row level security;
alter table town.family add column feat_off text[] not null default '{}' check (feat_off <@ array['learn', 'flow', 'meet', 'cal']);
create function town.start_code() returns text language plpgsql set search_path = '' as $$ declare c text; begin
  if exists (select 1 from town.family) then return '이미 가족이 등록되어 있어요. 부모 폰을 열면 돼요'; end if;
  c := lpad((('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))::bit(32)::bigint % 100000000)::text, 8, '0');
  insert into town.door (h, until) values (town.h(c), clock_timestamp() + interval '7 days') on conflict (one) do update set h = excluded.h, until = excluded.until, tries = 0;
  return '설치 번호 ' || left(c, 4) || ' ' || right(c, 4) || ' (7일 동안 한 번만 쓸 수 있어요)';
end $$;
-- Google이 확인한 내 이메일
create function town.mail() returns text language sql stable set search_path = '' as $$
  select lower(i.identity_data ->> 'email') from auth.identities i where i.user_id = auth.uid() and i.provider = 'google' and (i.identity_data ->> 'email_verified')::boolean limit 1 $$;
create function town.nm(x text) returns text language plpgsql immutable set search_path = '' as $$ begin
  if x is null or char_length(btrim(x)) not between 1 and 10 then raise exception 'name'; end if;
  return btrim(x);
end $$;
create function town.add_kid(f uuid, p jsonb) returns uuid language plpgsql set search_path = '' as $$ declare i uuid; v int := (p ->> 'lv')::int; begin
  if (select count(*) from town.kid where family = f) >= 4 then raise exception 'many'; end if;
  insert into town.kid (family, name, lv, lvy, big, fast, sort) values (f, town.nm(p ->> 'name'), v, town.sy(), v >= 8, v < 8, (select coalesce(max(sort), 0) + 1 from town.kid where family = f)) returning id into i;
  return i;
end $$;

alter function town.state(uuid) rename to state_10;
alter function town.full(uuid) rename to full_10;
create function town.state(f uuid) returns jsonb language sql stable set search_path = '' as $$ select town.state_10(f) || jsonb_build_object('off', (select to_jsonb(feat_off) from town.family where id = f)) $$;
create function town.full(f uuid) returns jsonb language sql stable set search_path = '' as $$
  select town.full_10(f) || jsonb_build_object('off', (select to_jsonb(feat_off) from town.family where id = f), 'adults', (select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'email', p.email, 'me', p.id = town.who()) order by p.id = town.who() desc, p.name) from town.parent p where p.family = f)) $$;

alter function public.home_state() set schema town;
alter function town.home_state() rename to home_state_10;
alter function public.home_act(text, jsonb) set schema town;
alter function town.home_act(text, jsonb) rename to home_act_10;
create function public.home_state() returns jsonb language plpgsql security definer set search_path = '' as $$ begin
  if town.mail() is not null and not exists (select 1 from town.family) then return '{"err":"start"}'; end if;
  return town.home_state_10();
end $$;
create function public.home_act(p_do text, p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$ declare f uuid; i uuid; d town.door; e jsonb; t jsonb; m text; begin
  if p_do = 'start' then
    m := town.mail();
    if m is null then return '{"err":"family"}'; end if;
    lock table town.door in exclusive mode;
    if exists (select 1 from town.family) then return '{"err":"family"}'; end if;
    select * into d from town.door;
    if d.h is null or d.until < clock_timestamp() or d.tries >= 10 then return '{"err":"door"}'; end if;
    if d.h <> town.h(coalesce(p ->> 'code', '')) then update town.door set tries = tries + 1 where true; return '{"err":"code"}'; end if;
    if (p ->> 'check')::boolean then return '{"ok":true}'; end if;
    if jsonb_array_length(p -> 'kids') not between 1 and 4 then raise exception 'kids'; end if;
    insert into town.family (feat_off) values (array(select jsonb_array_elements_text(p -> 'off'))) returning id into f;
    insert into town.parent (family, email, name) values (f, m, town.nm(p ->> 'name'));
    if p -> 'adult' ->> 'email' is not null then
      if lower(btrim(p -> 'adult' ->> 'email')) = m then raise exception 'same'; end if;
      insert into town.parent (family, email, name) values (f, lower(btrim(p -> 'adult' ->> 'email')), town.nm(p -> 'adult' ->> 'name'));
    end if;
    for e in select x from jsonb_array_elements(p -> 'kids') with ordinality as q (x, o) order by o loop
      i := town.add_kid(f, e);
      for t in select x from jsonb_array_elements(e -> 'tasks') with ordinality as q (x, o) order by o limit 10 loop
        insert into town.task (family, kid, title, icon, stars, chk, days) values (f, i, btrim(t ->> 'title'), t ->> 'icon', (t ->> 'stars')::int, (t ->> 'chk')::boolean, array(select jsonb_array_elements_text(t -> 'days')::int));
      end loop;
    end loop;
    delete from town.door where true;
    return town.full(f) || town.push_of();
  end if;
  if p_do not in ('feat', 'kid_new', 'kid_name', 'adult', 'unadult') then return town.home_act_10(p_do, p); end if;
  f := town.me();
  if f is null then return '{"err":"family"}'; end if;
  perform 1 from town.family where id = f for update;
  if p_do = 'feat' then
    update town.family set feat_off = array(select distinct jsonb_array_elements_text(p -> 'off')) where id = f;
  elsif p_do = 'kid_new' then
    if (select count(*) from town.kid where family = f) >= 4 then return '{"err":"kids"}'; end if;
    perform town.add_kid(f, p);
  elsif p_do = 'kid_name' then
    update town.kid set name = town.nm(p ->> 'name') where id = (p ->> 'kid')::uuid and family = f;
  elsif p_do = 'adult' then
    m := lower(btrim(p ->> 'email'));
    if m !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(m) > 200 then raise exception 'email'; end if;
    if exists (select 1 from town.parent where email = m) then return '{"err":"same"}'; end if;
    if (select count(*) from town.parent where family = f) >= 4 then return '{"err":"adults"}'; end if;
    insert into town.parent (family, email, name) values (f, m, town.nm(p ->> 'name'));
  else
    -- 나 자신은 뺄 수 없으니 부모가 한 명도 없게 되지 않는다. 지난 기록에 남은 이름만 사라진다
    i := (p ->> 'id')::uuid;
    if i = town.who() or not exists (select 1 from town.parent where id = i and family = f) then return '{"err":"gone"}'; end if;
    update town.meet set who = array_remove(who, i) where family = f and i = any (who) and cardinality(who) > 1;
    update town.meet set active = false where family = f and who = array[i];
    delete from town.parent where id = i;
  end if;
  return town.full(f) || town.push_of();
end $$;

revoke all on all tables in schema town from public, anon, authenticated;
revoke all on all functions in schema town from public, anon, authenticated;
revoke all on function public.home_state(), public.home_act(text, jsonb) from public, anon, authenticated;
grant execute on function public.home_state(), public.home_act(text, jsonb) to authenticated;

-- ==== 012-play.sql ====
-- 마을 건물 늘리기와 오늘의 놀이(퀴즈, 룰렛). 011-start.sql까지 실행한 뒤 이어서 한 번 실행한다.
-- 건물 번호: 0~4 처음부터 있던 것, 5 소방서, 6 경찰서, 7 병원, 8 소방차, 9 경찰차, 10 구급차, 11 가게, 12 학교, 13 놀이터 (이름과 모양은 src/engine.js)
alter table town.build drop constraint build_i_check, add constraint build_i_check check (i between 0 and 13);
create or replace function town.price(i int, l int) returns int language sql immutable set search_path = '' as $$
  select round((array[3, 8, 15, 25, 40, 12, 12, 12, 6, 6, 6, 10, 18, 10])[i + 1] * case when l = 0 then 1.0 else 0.6 + l * 0.5 end)::int $$;

-- 놀이로 받은 스티커. 날짜와 놀이 이름을 함께 적어 하루에 한 번만 받는다
alter table town.star add column play text, add unique (kid, play);
alter table town.family drop constraint family_feat_off_check, add constraint family_feat_off_check check (feat_off <@ array['learn', 'flow', 'meet', 'cal', 'play']);
create function town.bonus(k uuid) returns int language sql stable set search_path = '' as $$ select coalesce(sum(n), 0)::int from town.star where kid = k and play is not null $$;
-- 소원에 세는 개수. 놀이로 받은 것은 마을에만 쓰고 소원에는 세지 않는다
create or replace function town.total(f uuid, k uuid) returns int language sql stable set search_path = '' as $$
  select coalesce(sum(s.n), 0)::int from town.star s join town.kid c on c.id = s.kid where c.family = f and (k is null or c.id = k) and s.play is null $$;
create or replace function town.land(k uuid) returns int language sql stable set search_path = '' as $$
  select greatest(5 + (select count(*) from unnest(town.grow(not c.fast)) s where s <= town.total(c.family, c.id) + town.bonus(c.id)),
    (select 1 + max(greatest(b.x, b.y)) from town.build b where b.kid = c.id and b.tribe = c.tribe))::int from town.kid c where c.id = k $$;
-- 오늘 할 일을 다 했는지. 부모 확인을 기다리는 것은 아직이다
create function town.all_done(k uuid) returns boolean language sql stable set search_path = '' as $$
  select count(*) > 0 and count(*) = count(d.id) from town.task t left join town.done d on d.task = t.id and d.day = town.today() and d.st = 'ok' where t.kid = k and town.due(t, town.today()) $$;
-- 룰렛은 하루 한 번, 오늘 할 일을 다 하면 한 번 더
create function town.play_of(k uuid) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('quiz', max(n) filter (where play = town.today() || 'quiz'), 'spin', coalesce(jsonb_agg(n order by play) filter (where play like town.today() || 'spin%'), '[]'),
    'left', greatest(0, 1 + town.all_done(k)::int - count(*) filter (where play like town.today() || 'spin%')), 'all', town.all_done(k)) from town.star where kid = k and play like town.today() || '%' $$;

alter function town.state(uuid) rename to state_11;
create function town.state(f uuid) returns jsonb language sql stable set search_path = '' as $$
  select z.s || jsonb_build_object('prices', (select jsonb_agg((select jsonb_agg(town.price(i, l) order by l) from generate_series(0, 2) l) order by i) from generate_series(0, 13) i),
    'kids', (select coalesce(jsonb_agg(e.v || jsonb_build_object('total', b.t, 'play', town.play_of(k.id), 'grow', (select min(g) from unnest(town.grow(not k.fast)) g where g > b.t)) order by e.o), '[]')
      from jsonb_array_elements(z.s -> 'kids') with ordinality as e (v, o) join town.kid k on k.id = (e.v ->> 'id')::uuid cross join lateral (select (e.v ->> 'total')::int + town.bonus(k.id) as t) b)) from (select town.state_11(f) as s) z $$;

alter function public.pad_act(text, text, jsonb) set schema town;
alter function town.pad_act(text, text, jsonb) rename to pad_act_11;
create function public.pad_act(p_token text, p_do text, p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$ declare f uuid; k uuid; c int; begin
  if p_do not in ('quiz', 'spin') then return town.pad_act_11(p_token, p_do, p); end if;
  f := town.pad(p_token);
  if f is null then return '{"err":"device"}'; end if;
  perform 1 from town.family where id = f for update;
  select id into k from town.kid where id = (p ->> 'kid')::uuid and family = f;
  if k is null or (select 'play' = any (feat_off) from town.family where id = f) then return '{"err":"gone"}'; end if;
  if p_do = 'quiz' then
    -- 한 번에 맞힌 개수만큼. 다 틀려도 끝까지 하면 1개
    insert into town.star (kid, n, play) values (k, greatest(1, least(3, coalesce((p ->> 'good')::int, 0))), town.today() || 'quiz') on conflict do nothing;
  else
    c := jsonb_array_length(town.play_of(k) -> 'spin');
    -- 화면이 본 횟수와 다르면 두 번 눌린 것으로 본다
    if (town.play_of(k) ->> 'left')::int < 1 or c is distinct from (p ->> 'c')::int then return '{"err":"gone"}'; end if;
    -- 룰렛 여덟 칸과 같은 비율이다 (src/play.js의 WHEEL)
    insert into town.star (kid, n, play) values (k, (array[1, 2, 3, 1, 5, 2, 3, 2])[1 + floor(random() * 8)::int], town.today() || 'spin' || c + 1);
  end if;
  return town.state(f);
end $$;

revoke all on all tables in schema town from public, anon, authenticated;
revoke all on all functions in schema town from public, anon, authenticated;
revoke all on function public.pad_act(text, text, jsonb) from public;
grant execute on function public.pad_act(text, text, jsonb) to anon, authenticated;

-- ==== 013-phone.sql ====
-- Google 로그인 없이 부모 폰을 번호로 잇는다. 012-play.sql을 실행한 뒤 이어서 한 번 실행한다.
-- 이어 둔 폰과 잇기 번호. 열쇠와 번호는 지문(해시)만 남긴다
create table town.phone (hash bytea primary key, parent uuid not null references town.parent on delete cascade, at timestamptz not null default clock_timestamp());
create table town.phone_num (parent uuid primary key references town.parent on delete cascade, hash bytea not null, until timestamptz not null);
alter table town.phone enable row level security;
alter table town.phone_num enable row level security;
alter table town.parent alter column email drop not null;

-- 지금 부르는 폰. town.phone 값은 아래 phone_* 함수와 pad_cal만 넣고, 부르기가 끝나면 사라진다
create function town.by_phone() returns uuid language sql stable set search_path = '' as $$ select parent from town.phone where hash = town.h(nullif(current_setting('town.phone', true), '')) $$;
create or replace function town.who() returns uuid language sql stable set search_path = '' as $$
  select coalesce(town.by_phone(), (select p.id from auth.identities i join town.parent p on p.email = lower(i.identity_data ->> 'email')
    where i.user_id = auth.uid() and i.provider = 'google' and (i.identity_data ->> 'email_verified')::boolean limit 1)) $$;
create or replace function town.me() returns uuid language sql stable set search_path = '' as $$ select family from town.parent where id = town.who() $$;
alter function town.mail() rename to mail_11;
create function town.mail() returns text language sql stable set search_path = '' as $$ select case when current_setting('town.new', true) = '1' then 'phone' else town.mail_11() end $$;
create or replace function town.full(f uuid) returns jsonb language sql stable set search_path = '' as $$
  select town.full_10(f) || jsonb_build_object('off', (select to_jsonb(feat_off) from town.family where id = f), 'adults', (select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'email', p.email, 'me', p.id = town.who(), 'n', (select count(*) from town.phone where parent = p.id)) order by p.id = town.who() desc, p.name) from town.parent p where p.family = f)) $$;
create function town.phone_new(i uuid) returns text language plpgsql set search_path = '' as $$ declare c text := lpad((('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))::bit(32)::bigint % 100000000)::text, 8, '0'); begin
  insert into town.phone_num values (i, town.h(c), clock_timestamp() + interval '10 minutes') on conflict (parent) do update set hash = excluded.hash, until = excluded.until;
  return c;
end $$;
create function town.phone_key(i uuid) returns text language plpgsql set search_path = '' as $$ declare k text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''); begin
  insert into town.phone (hash, parent) values (town.h(k), i);
  return k;
end $$;
-- 이어 둔 폰을 모두 잃었을 때 SQL Editor에서: select * from town.phone_codes();
create function town.phone_codes() returns table ("이름" text, "잇기 번호 (10분)" text) language sql set search_path = '' as $$ select p.name, town.phone_new(p.id) from town.parent p order by p.name $$;

alter function public.home_act(text, jsonb) set schema town;
alter function town.home_act(text, jsonb) rename to home_act_12;
create function public.home_act(p_do text, p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$ declare f uuid; i uuid; w uuid; c text; begin
  if not (p_do in ('phone_num', 'phone_cut') or (p_do = 'adult' and p ->> 'email' is null)) then return town.home_act_12(p_do, p); end if;
  f := town.me(); w := town.who();
  if f is null then return '{"err":"family"}'; end if;
  perform 1 from town.family where id = f for update;
  if p_do = 'adult' then
    if (select count(*) from town.parent where family = f) >= 4 then return '{"err":"adults"}'; end if;
    insert into town.parent (family, name) values (f, town.nm(p ->> 'name')) returning id into i;
  else
    select id into i from town.parent where id = (p ->> 'id')::uuid and family = f;
    if i is null then return '{"err":"gone"}'; end if;
  end if;
  if p_do = 'phone_cut' then
    -- 내 것을 끊을 때는 지금 쓰는 폰만 남긴다
    delete from town.phone where parent = i and hash is distinct from town.h(nullif(current_setting('town.phone', true), ''));
    delete from town.phone_num where parent = i;
    delete from town.sub where parent = i and i <> w;
  else c := town.phone_new(i); end if;
  return town.full(f) || town.push_of() || case when c is null then '{}' else jsonb_build_object('num', c, 'num_of', i) end;
end $$;

-- 밖으로 여는 함수: 번호로 이은 폰
create function public.phone_pair(p_code text) returns jsonb language plpgsql security definer set search_path = '' as $$ declare i uuid; begin
  -- 아이패드 잇기와 함께 센다: 10분에 20번 틀리면 잠시 멈춤
  lock table town.pair_fail in exclusive mode;
  delete from town.pair_fail where at < clock_timestamp() - interval '10 minutes';
  if (select count(*) from town.pair_fail) >= 20 then return '{"err":"busy"}'; end if;
  delete from town.phone_num where hash = town.h(p_code) and until > clock_timestamp() returning parent into i;
  if i is null then insert into town.pair_fail default values; return '{"err":"code"}'; end if;
  return jsonb_build_object('token', town.phone_key(i));
end $$;
create function public.phone_state(p_token text) returns jsonb language plpgsql security definer set search_path = '' as $$ begin
  perform set_config('town.phone', coalesce(p_token, ''), true);
  if town.by_phone() is null then return case when exists (select 1 from town.family) then '{"err":"phone"}'::jsonb else '{"err":"start"}' end; end if;
  return public.home_state();
end $$;
create function public.phone_act(p_token text, p_do text, p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$ declare r jsonb; i uuid; k text; begin
  if p_do = 'start' then
    -- 설치 번호 확인과 가족 만들기는 Google로 시작할 때와 같은 길로 간다
    perform set_config('town.new', '1', true);
    r := public.home_act('start', p || '{"adult":{}}');
    perform set_config('town.new', '', true);
    if r ? 'err' or r ? 'ok' then return r; end if;
    update town.parent set email = null where email = 'phone' returning id into i;
    if p -> 'adult' ->> 'name' is not null then insert into town.parent (family, name) select family, town.nm(p -> 'adult' ->> 'name') from town.parent where id = i; end if;
    k := town.phone_key(i);
    perform set_config('town.phone', k, true);
    return public.home_state() || jsonb_build_object('token', k);
  end if;
  perform set_config('town.phone', coalesce(p_token, ''), true);
  if town.by_phone() is null then return '{"err":"phone"}'; end if;
  if p_do = 'phone_out' then delete from town.phone where hash = town.h(p_token); return '{"ok":true}'; end if;
  return public.home_act(p_do, p);
end $$;
create or replace function public.pad_cal(p_token text) returns jsonb language plpgsql security definer set search_path = '' as $$ declare f uuid; begin
  perform set_config('town.phone', coalesce(p_token, ''), true);
  f := coalesce(town.me(), town.pad(p_token));
  if f is null then return '{"err":"device"}'; end if;
  return (select jsonb_build_object('url', cal, 'day', town.today()) from town.family where id = f);
end $$;

revoke all on all tables in schema town from public, anon, authenticated;
revoke all on all functions in schema town from public, anon, authenticated;
revoke all on function public.home_act(text, jsonb), public.phone_pair(text), public.phone_state(text), public.phone_act(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.home_act(text, jsonb) to authenticated;
grant execute on function public.phone_pair(text), public.phone_state(text), public.phone_act(text, text, jsonb) to anon, authenticated;

-- ==== 014-box.sql ====
-- 깜짝 선물 상자. 012-play.sql을 실행한 뒤 이어서 한 번 실행한다 (013은 먼저 해도, 나중에 해도 된다).
-- 상자가 나타나는 시각(그날 0시부터 몇 분). 없는 날은 null.
-- 이틀에 하루꼴로 아침 9시~저녁 7시 사이에 나타나고, 온 가족이 같은 때다. 날짜로 정해져서 껐다 켜도 바뀌지 않는다
create function town.box_min(f uuid, d date) returns int language sql immutable set search_path = '' as $$
  select case when h % 2 = 0 then 540 + (h / 2 % 600)::int end from (select ('x' || substr(md5(f::text || d::text), 1, 8))::bit(32)::bigint as h) z $$;
-- 지금 열 수 있는지. 나타난 뒤 그날 자정까지 기다린다. 부모가 '오늘의 놀이'를 끄면 나오지 않는다
create function town.box_of(k uuid) returns boolean language sql stable set search_path = '' as $$
  select coalesce((select extract(epoch from (now() at time zone 'Asia/Seoul')::time) / 60 >= town.box_min(f.id, town.today()) and not 'play' = any (f.feat_off)
    and c.tribe is not null and not exists (select 1 from town.star s where s.kid = c.id and s.play = town.today() || 'box') from town.kid c join town.family f on f.id = c.family where c.id = k), false) $$;

alter function town.state(uuid) rename to state_12;
create function town.state(f uuid) returns jsonb language sql stable set search_path = '' as $$
  select s || jsonb_build_object('kids', (select coalesce(jsonb_agg(v || jsonb_build_object('box', town.box_of((v ->> 'id')::uuid), 'boxed', (select n from town.star where kid = (v ->> 'id')::uuid and play = town.today() || 'box')) order by o), '[]')
    from jsonb_array_elements(s -> 'kids') with ordinality as e (v, o))) from (select town.state_12(f) as s) z $$;

alter function public.pad_act(text, text, jsonb) set schema town;
alter function town.pad_act(text, text, jsonb) rename to pad_act_12;
create function public.pad_act(p_token text, p_do text, p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$ declare f uuid; k uuid; begin
  if p_do <> 'box' then return town.pad_act_12(p_token, p_do, p); end if;
  f := town.pad(p_token);
  if f is null then return '{"err":"device"}'; end if;
  perform 1 from town.family where id = f for update;
  select id into k from town.kid where id = (p ->> 'kid')::uuid and family = f;
  if k is null or not town.box_of(k) then return '{"err":"gone"}'; end if;
  -- 3~30개. 적은 쪽이 더 자주 나와 평균은 12개쯤이다. 놀이처럼 소원에는 세지 않는다
  insert into town.star (kid, n, play) values (k, 3 + floor(power(random(), 2) * 28)::int, town.today() || 'box') on conflict do nothing;
  return town.state(f);
end $$;

revoke all on all tables in schema town from public, anon, authenticated;
revoke all on all functions in schema town from public, anon, authenticated;
revoke all on function public.pad_act(text, text, jsonb) from public;
grant execute on function public.pad_act(text, text, jsonb) to anon, authenticated;

-- ==== 015-ride.sql ====
-- 비행기와 배. 014-box.sql까지 실행한 뒤 이어서 한 번 실행한다. 지금까지의 기록은 바뀌지 않는다.
-- 건물 번호 14 비행기, 15 배
alter table town.build drop constraint build_i_check, add constraint build_i_check check (i between 0 and 15);
create or replace function town.price(i int, l int) returns int language sql immutable set search_path = '' as $$
  select round((array[3, 8, 15, 25, 40, 12, 12, 12, 6, 6, 6, 10, 18, 10, 14, 10])[i + 1] * case when l = 0 then 1.0 else 0.6 + l * 0.5 end)::int $$;
alter function town.state(uuid) rename to state_14;
create function town.state(f uuid) returns jsonb language sql stable set search_path = '' as $$
  select town.state_14(f) || jsonb_build_object('prices', (select jsonb_agg((select jsonb_agg(town.price(i, l) order by l) from generate_series(0, 2) l) order by i) from generate_series(0, 15) i)) $$;
revoke all on all tables in schema town from public, anon, authenticated;
revoke all on all functions in schema town from public, anon, authenticated;

commit;
notify pgrst, 'reload schema';
select town.start_code() as "결과";
