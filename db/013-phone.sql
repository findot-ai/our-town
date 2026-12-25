-- Google 로그인 없이 부모 폰을 번호로 잇는다. 012-play.sql을 실행한 뒤 이어서 한 번 실행한다.
begin;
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
commit;
notify pgrst, 'reload schema';
select '번호로 폰 잇기 준비 끝' as result;
