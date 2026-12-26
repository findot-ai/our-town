-- 깜짝 선물 상자. 012-play.sql을 실행한 뒤 이어서 한 번 실행한다 (013은 먼저 해도, 나중에 해도 된다).
begin;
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
commit;
notify pgrst, 'reload schema';
select '깜짝 선물 상자 준비 끝' as result;
