-- 마을 키우기. schema.sql을 실행한 뒤 이어서 한 번 실행한다.
begin;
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
commit;
notify pgrst, 'reload schema';
