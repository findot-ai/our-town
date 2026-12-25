-- 마을 건물 늘리기와 오늘의 놀이(퀴즈, 룰렛). 011-start.sql까지 실행한 뒤 이어서 한 번 실행한다.
begin;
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
commit;
notify pgrst, 'reload schema';
select '새 건물과 오늘의 놀이 준비 끝' as result;
