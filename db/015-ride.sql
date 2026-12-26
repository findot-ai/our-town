-- 비행기와 배. 014-box.sql까지 실행한 뒤 이어서 한 번 실행한다. 지금까지의 기록은 바뀌지 않는다.
begin;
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
select '비행기와 배 준비 끝' as result;
