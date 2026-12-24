-- 우리 약속: 가족이 함께하기로 한 시간. 002-town.sql을 실행한 뒤 이어서 한 번 실행한다.
begin;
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
commit;
notify pgrst, 'reload schema';
