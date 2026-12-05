-- 규모 시드(로컬 전용): 가스펠 아래 "규모교구" 20개 × 구역 25개 × 40명 = 2만 명. 전부 음절 조합 가짜 이름.
-- 실행: psql "$DB_URL" -f supabase/seed-scale.sql   (운영 DB 에 실행 금지)
do $$
declare gospel uuid; d uuid; c uuid; i int; j int;
begin
  select id into gospel from core_org_unit where kind = 'mission' and name = '가스펠';
  for i in 1..20 loop
    insert into core_org_unit(parent_id, kind, name, sort) values (gospel, 'district', '규모교구' || i, 100 + i) returning id into d;
    for j in 1..25 loop
      insert into core_org_unit(parent_id, kind, name, sort) values (d, 'cell', j || '구역', j) returning id into c;
      with people as (
        insert into core_person(name, category, status)
        select (array['가','나','다','라','마','바','사','아'])[1 + (g % 8)] ||
               (array['온','솔','결','윤','담','슬','린','별','휘','록'])[1 + ((g * 7 + i) % 10)] ||
               (array['서','진','해','람','빛','결','슬','담'])[1 + ((g * 3 + j) % 8)],
               '실원', 'active'
        from generate_series(1, 40) g
        returning id
      )
      insert into core_membership(person_id, org_unit_id, valid_from) select id, c, date '2026-01-01' from people;
    end loop;
  end loop;
end $$;
analyze public.core_person; analyze public.core_membership; analyze public.core_org_unit;
