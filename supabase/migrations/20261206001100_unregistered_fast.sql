-- 미신청자 목록: 행마다 조상 판정 대신 하위 트리를 한 번 펼쳐 조인한다(2만 명에서 3.4초 → 목표 300ms 이하)
create or replace function public.frm_unregistered(event uuid, district uuid) returns table (person_id uuid, name text, cell_name text)
language plpgsql stable security definer set search_path = public as $$
begin
  perform core_require('forms.read', district);
  return query
    with recursive tree as (
      select id from core_org_unit where id = district
      union all select o.id from core_org_unit o join tree t on o.parent_id = t.id
    )
    select p.id, p.name, c.name
    from tree t join core_membership m on m.org_unit_id = t.id and m.valid_to is null
    join core_person p on p.id = m.person_id and p.status = 'active'
    join core_org_unit c on c.id = m.org_unit_id
    where not exists (select 1 from frm_registration r where r.event_id = event and r.person_id = p.id and r.status <> 'cancelled')
    order by c.sort, c.name, p.name
    limit 500;
end $$;

create index if not exists frm_registration_person on public.frm_registration(event_id, person_id);
