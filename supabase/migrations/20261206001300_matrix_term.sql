-- 임기 누적 보기를 위해 매트릭스 기간 한도를 1년+로 늘린다(26주 → 56주)
create or replace function public.att_matrix(unit uuid, service_type uuid, from_date date, to_date date) returns table (
  district_id uuid, district_name text, date date, onsite int, online int
) language plpgsql stable security definer set search_path = public as $$
begin
  perform core_require('report.read', unit);
  if to_date - from_date > 392 then raise exception '기간은 56주까지 볼 수 있습니다'; end if;
  return query
    with recursive tree as (
      select id, id as district from core_org_unit where id = unit
      union all
      select o.id, case when o.kind = 'district' then o.id else t.district end
      from core_org_unit o join tree t on o.parent_id = t.id
    )
    select d.id, d.name, s.date,
      count(*) filter (where r.mode = 'onsite')::int, count(*) filter (where r.mode = 'online')::int
    from att_record r join att_session s on s.id = r.session_id
    join tree t on t.id = r.cell_id join core_org_unit d on d.id = t.district
    where s.service_type_id = service_type and s.date between from_date and to_date
    group by d.id, d.name, d.sort, s.date
    order by d.sort, s.date;
end $$;
