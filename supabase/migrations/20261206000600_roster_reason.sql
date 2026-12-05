-- 구역 명단에 결석 사유를 같이 돌려준다(새로고침해도 사유가 보이게)
drop function public.att_cell_roster(uuid, uuid);
create function public.att_cell_roster(cell uuid, session uuid) returns table (
  person_id uuid, name text, category text, status text, mode text, reason text
) language plpgsql stable security definer set search_path = public as $$
begin
  perform core_require('roster.read', cell);
  return query
    select p.id, p.name, p.category, p.status, r.mode, a.reason
    from core_membership m join core_person p on p.id = m.person_id
    left join att_record r on r.session_id = session and r.person_id = p.id
    left join att_absence a on a.session_id = session and a.person_id = p.id
    where m.org_unit_id = cell and m.valid_to is null and p.status in ('active', 'visitor')
    order by p.status, p.name;
end $$;
