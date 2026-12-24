-- 우리집 마을 1단계 DB. Supabase SQL Editor에 통째로 붙여 한 번 실행한다.
-- 표는 아무도 직접 읽거나 쓰지 못한다. 아래 함수 5개만 밖으로 연다.
begin;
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
commit;
notify pgrst, 'reload schema';
