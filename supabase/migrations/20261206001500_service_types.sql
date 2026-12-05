-- 예배 종류 설정(관리자): 이름·요일·허용 mode·순서. 특별예배는 요일 무관 종류로 둔다.
create or replace function public.att_save_service_type(st jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare sid uuid := nullif(st->>'id', '')::uuid; unit uuid := (st->>'orgUnitId')::uuid; modes text[];
begin
  perform core_require('staff.manage', unit);
  select array_agg(m) into modes from jsonb_array_elements_text(st->'allowedModes') m where m in ('onsite', 'online');
  if modes is null then raise exception '현장·온라인 중 하나는 허용해야 합니다'; end if;
  if sid is null then
    insert into att_service_type(org_unit_id, name, weekday, allowed_modes, sort)
    values (unit, st->>'name', (st->>'weekday')::int, modes, coalesce((st->>'sort')::int, 0)) returning id into sid;
  else
    update att_service_type set name = st->>'name', weekday = (st->>'weekday')::int, allowed_modes = modes,
      sort = coalesce((st->>'sort')::int, sort) where id = sid and org_unit_id = unit;
  end if;
  perform core_audit('att_save_service_type', sid, st);
  return sid;
end $$;
