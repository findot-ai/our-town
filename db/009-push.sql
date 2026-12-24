-- 부모 폰 알림. 008-again.sql을 실행한 뒤 이어서 한 번 실행한다.
-- DB는 보낼 것을 적어 두기만 하고, Worker가 PUSH_KEY로 가져가 보낸다. PUSH_KEY 자체는 DB에 없고 해시만 있다.
begin;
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
commit;
notify pgrst, 'reload schema';
select '알림 준비 끝' as result;
