-- 처음 설정 화면, 안 쓰는 기능 끄기, 가족 넣고 빼기. 010-age.sql을 실행한 뒤 이어서 한 번 실행한다.
begin;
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
commit;
notify pgrst, 'reload schema';
select '설정 화면 준비 끝' as result;
