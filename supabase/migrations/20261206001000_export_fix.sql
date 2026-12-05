-- 내보내기는 변경 기록을 남기므로 stable 이 아니다(volatile). 가져오기 대조용 이름에 구역 id·상위 이름을 더한다.
alter function public.core_export_people(uuid) volatile;

drop function public.core_existing_names(uuid);
create function public.core_existing_names(unit uuid) returns table (name text, unit_name text, unit_id uuid, parent_name text)
language plpgsql stable security definer set search_path = public as $$
begin
  perform core_require('staff.manage', unit);
  return query
    select p.name, o.name, o.id, par.name from core_membership m join core_person p on p.id = m.person_id
    join core_org_unit o on o.id = m.org_unit_id left join core_org_unit par on par.id = o.parent_id
    where m.valid_to is null and core_is_within(m.org_unit_id, unit);
end $$;
