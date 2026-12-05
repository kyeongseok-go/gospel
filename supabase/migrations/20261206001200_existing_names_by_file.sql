-- 가져오기 미리보기: 단위 아래 이름 전체가 아니라 파일에 있는 이름(최대 2000개)과 같은 사람만 돌려준다.
drop function public.core_existing_names(uuid);
create function public.core_existing_names(unit uuid, names text[]) returns table (name text, unit_name text, unit_id uuid, parent_name text)
language plpgsql stable security definer set search_path = public as $$
begin
  perform core_require('staff.manage', unit);
  if coalesce(array_length(names, 1), 0) > 2000 then raise exception '한 번에 2000명까지 확인할 수 있습니다'; end if;
  return query
    with recursive tree as (
      select id from core_org_unit where id = unit
      union all select o.id from core_org_unit o join tree t on o.parent_id = t.id
    )
    select p.name, o.name, o.id, par.name
    from tree t join core_membership m on m.org_unit_id = t.id and m.valid_to is null
    join core_person p on p.id = m.person_id and p.name = any(names)
    join core_org_unit o on o.id = m.org_unit_id left join core_org_unit par on par.id = o.parent_id;
end $$;
