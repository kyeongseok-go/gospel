-- 코어 관리: 조직 편집 · 임기 · 구분 목록 · 명단 검색/가져오기/내보내기 · 이동·상태 · staff 관리 · 변경 기록 조회 · 모듈 켜기 · 익명화
create table public.core_term (
  id uuid primary key default gen_random_uuid(),
  org_unit_id uuid not null references public.core_org_unit(id),
  name text not null,
  starts_on date not null,
  ends_on date,
  check (ends_on is null or ends_on >= starts_on)
);
create table public.core_category (
  org_unit_id uuid not null references public.core_org_unit(id),
  name text not null check (char_length(name) between 1 and 20),
  sort int not null default 0,
  primary key (org_unit_id, name)
);
alter table public.core_term enable row level security;
alter table public.core_category enable row level security;
create policy term_read on public.core_term for select using (true);
create policy category_read on public.core_category for select using (true);

-- 모듈이 꺼져 있는가(가장 가까운 조상의 플래그를 따른다. 없으면 켜짐)
create or replace function public.core_module_enabled(unit uuid, module text) returns boolean
language sql stable security definer set search_path = public as $$
  with recursive up as (
    select id, parent_id, 0 depth from core_org_unit where id = unit
    union all select o.id, o.parent_id, up.depth + 1 from core_org_unit o join up on o.id = up.parent_id
  )
  select coalesce((select t.enabled from up join core_module_toggle t on t.org_unit_id = up.id and t.module = core_module_enabled.module
    order by up.depth limit 1), true)
$$;

create or replace function public.core_require_module(unit uuid, module text) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not core_module_enabled(unit, module) then
    raise exception '이 조직에서 꺼진 기능입니다' using errcode = '42501';
  end if;
end $$;

create or replace function public.core_set_module(unit uuid, module text, enabled boolean) returns void
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
begin
  perform core_require('staff.manage', unit);
  insert into core_module_toggle(org_unit_id, module, enabled) values (unit, core_set_module.module, core_set_module.enabled)
    on conflict (org_unit_id, module) do update set enabled = excluded.enabled;
  perform core_audit('core_set_module', unit, jsonb_build_object('module', core_set_module.module, 'enabled', core_set_module.enabled));
end $$;

-- 조직 단위 추가·고치기·이동·보관. parent 는 관리 권한 안이어야 한다.
create or replace function public.core_save_unit(unit jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare uid uuid := nullif(unit->>'id', '')::uuid; parent uuid := nullif(unit->>'parentId', '')::uuid;
begin
  if parent is null then raise exception '상위 단위가 필요합니다'; end if;
  perform core_require('staff.manage', parent);
  if uid is null then
    insert into core_org_unit(parent_id, kind, name, sort)
    values (parent, unit->>'kind', unit->>'name', coalesce((unit->>'sort')::int, 0)) returning id into uid;
  else
    perform core_require('staff.manage', uid);
    if core_is_within(parent, uid) then raise exception '자기 하위로 옮길 수 없습니다'; end if;
    update core_org_unit set parent_id = parent, name = unit->>'name', kind = coalesce(unit->>'kind', kind),
      sort = coalesce((unit->>'sort')::int, sort), archived = coalesce((unit->>'archived')::boolean, archived)
    where id = uid;
  end if;
  perform core_audit('core_save_unit', uid, unit);
  return uid;
end $$;

create or replace function public.core_save_term(term jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare tid uuid := nullif(term->>'id', '')::uuid; unit uuid := (term->>'orgUnitId')::uuid;
begin
  perform core_require('staff.manage', unit);
  if tid is null then
    insert into core_term(org_unit_id, name, starts_on, ends_on)
    values (unit, term->>'name', (term->>'startsOn')::date, nullif(term->>'endsOn', '')::date) returning id into tid;
  else
    update core_term set name = term->>'name', starts_on = (term->>'startsOn')::date,
      ends_on = nullif(term->>'endsOn', '')::date where id = tid and org_unit_id = unit;
  end if;
  perform core_audit('core_save_term', tid, term);
  return tid;
end $$;

create or replace function public.core_set_categories(unit uuid, names text[]) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform core_require('staff.manage', unit);
  delete from core_category where org_unit_id = unit;
  insert into core_category(org_unit_id, name, sort)
    select unit, n, ord::int from unnest(names) with ordinality as x(n, ord) where trim(n) <> '';
  perform core_audit('core_set_categories', unit, jsonb_build_object('names', names));
end $$;

-- 명단 검색: 서버에서 걸러 한 쪽(최대 50명)씩만 돌려준다. 전체 내려받기 없음.
create or replace function public.core_search_people(unit uuid, q text, page int) returns table (
  person_id uuid, name text, category text, status text, unit_id uuid, unit_name text, total bigint
) language plpgsql stable security definer set search_path = public as $$
begin
  perform core_require('roster.read', unit);
  return query
    with recursive tree as (
      select id from core_org_unit where id = unit
      union all select o.id from core_org_unit o join tree t on o.parent_id = t.id
    )
    select p.id, p.name, p.category, p.status, m.org_unit_id, o.name, count(*) over ()
    from core_membership m join tree t on t.id = m.org_unit_id
    join core_person p on p.id = m.person_id join core_org_unit o on o.id = m.org_unit_id
    where m.valid_to is null and (coalesce(q, '') = '' or p.name like '%' || q || '%')
    order by o.name, p.name
    limit 50 offset greatest(coalesce(page, 0), 0) * 50;
end $$;

-- 가져오기 미리보기용: 대상 단위 아래 현재 구성원의 이름(중복·동명이인 표시에 쓴다)
create or replace function public.core_existing_names(unit uuid) returns table (name text, unit_name text)
language plpgsql stable security definer set search_path = public as $$
begin
  perform core_require('staff.manage', unit);
  return query
    select p.name, o.name from core_membership m join core_person p on p.id = m.person_id
    join core_org_unit o on o.id = m.org_unit_id
    where m.valid_to is null and core_is_within(m.org_unit_id, unit);
end $$;

-- 가져오기 확정: rows = [{cellId, name, category, phoneLast4}] 최대 2000행
create or replace function public.core_import_people(rows jsonb) returns int
language plpgsql security definer set search_path = public as $$
declare r jsonb; pid uuid; n int := 0;
begin
  if jsonb_array_length(rows) > 2000 then raise exception '한 번에 2000명까지 가져올 수 있습니다'; end if;
  for r in select * from jsonb_array_elements(rows) loop
    perform core_require('staff.manage', (r->>'cellId')::uuid);
    insert into core_person(name, category, phone_last4)
      values (trim(r->>'name'), nullif(r->>'category', ''), nullif(r->>'phoneLast4', '')) returning id into pid;
    insert into core_membership(person_id, org_unit_id) values (pid, (r->>'cellId')::uuid);
    n := n + 1;
  end loop;
  perform core_audit('core_import_people', null, jsonb_build_object('count', n));
  return n;
end $$;

-- 내보내기: 허용된 단위 아래 현재 명단(이름·구분·소속). 단위 하나씩만.
create or replace function public.core_export_people(unit uuid) returns table (name text, category text, status text, unit_name text, parent_name text)
language plpgsql stable security definer set search_path = public as $$
begin
  perform core_require('staff.manage', unit);
  perform core_audit('core_export_people', unit, '{}');
  return query
    select p.name, p.category, p.status, o.name, par.name
    from core_membership m join core_person p on p.id = m.person_id
    join core_org_unit o on o.id = m.org_unit_id left join core_org_unit par on par.id = o.parent_id
    where m.valid_to is null and core_is_within(m.org_unit_id, unit)
    order by par.name, o.name, p.name;
end $$;

-- 구역 이동: 현재 소속을 어제 날짜로 닫고 새 소속을 연다. 과거 출석은 att_record.cell_id 에 남아 있어 변하지 않는다.
create or replace function public.core_move_person(person uuid, to_unit uuid) returns void
language plpgsql security definer set search_path = public as $$
declare cur uuid;
begin
  select org_unit_id into cur from core_membership where person_id = person and valid_to is null;
  if cur is not null then perform core_require('staff.manage', cur); end if;
  perform core_require('staff.manage', to_unit);
  update core_membership set valid_to = greatest(valid_from, current_date - 1)
    where person_id = person and valid_to is null;
  insert into core_membership(person_id, org_unit_id, valid_from) values (person, to_unit, current_date);
  perform core_audit('core_move_person', person, jsonb_build_object('from', cur, 'to', to_unit));
end $$;

create or replace function public.core_set_person(person uuid, status text, category text) returns void
language plpgsql security definer set search_path = public as $$
declare cur uuid;
begin
  select org_unit_id into cur from core_membership where person_id = person and valid_to is null;
  perform core_require('staff.manage', cur);
  update core_person set status = coalesce(core_set_person.status, core_person.status),
    category = coalesce(core_set_person.category, core_person.category) where id = person;
  perform core_audit('core_set_person', person, jsonb_build_object('status', status, 'category', category));
end $$;

-- 보유기간이 지난 사람의 이름·연락처를 지운다. 출석·신청 집계는 남는다.
create or replace function public.core_anonymize_person(person uuid) returns void
language plpgsql security definer set search_path = public as $$
declare cur uuid;
begin
  select org_unit_id into cur from core_membership where person_id = person order by valid_from desc limit 1;
  perform core_require('staff.manage', cur);
  update core_person set name = '익명', phone_last4 = null, status = 'left' where id = person;
  update frm_registration set name = '익명' where person_id = person;
  perform core_audit('core_anonymize_person', person, '{}');
end $$;

-- staff 목록(관리 범위 안)
create or replace function public.core_list_staff(unit uuid) returns table (
  staff_id uuid, label text, role text, unit_id uuid, unit_name text, locked boolean, revoked boolean, devices int
) language plpgsql stable security definer set search_path = public as $$
begin
  perform core_require('staff.manage', unit);
  return query
    select s.id, s.label, r.role, r.org_unit_id, o.name, s.locked_at is not null, s.revoked_at is not null,
      (select count(*)::int from core_staff_device d where d.staff_id = s.id)
    from core_staff s join core_staff_role r on r.staff_id = s.id join core_org_unit o on o.id = r.org_unit_id
    where core_is_within(r.org_unit_id, unit)
    order by s.revoked_at nulls first, o.name, s.label;
end $$;

create or replace function public.core_grant_role(staff uuid, unit uuid, role text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform core_require('staff.manage', unit);
  insert into core_staff_role(staff_id, org_unit_id, role) values (staff, unit, role) on conflict do nothing;
  perform core_audit('core_grant_role', staff, jsonb_build_object('unit', unit, 'role', role));
end $$;

-- 잠금 풀기 + 새 PIN (PIN 은 응답에서 한 번만)
create or replace function public.core_reset_pin(staff uuid) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare unit uuid; p text := lpad((floor(random() * 10000))::int::text, 4, '0');
begin
  select org_unit_id into unit from core_staff_role where staff_id = staff limit 1;
  perform core_require('staff.manage', unit);
  update core_staff set pin_hash = crypt(p, gen_salt('bf')), failed_attempts = 0, locked_at = null where id = staff;
  perform core_audit('core_reset_pin', staff, '{}');
  return p;
end $$;

-- 변경 기록 조회(최근 것부터, 쪽 단위)
create or replace function public.core_list_audit(unit uuid, before_id bigint) returns table (
  id bigint, at timestamptz, staff_label text, action text, target uuid, payload jsonb
) language plpgsql stable security definer set search_path = public as $$
begin
  perform core_require('staff.manage', unit);
  return query
    select a.id, a.at, s.label, a.action, a.target, a.payload
    from core_audit_log a left join core_staff s on s.id = a.staff_id
    where before_id is null or a.id < before_id
    order by a.id desc limit 50;
end $$;

revoke execute on function public.core_require_module(uuid, text) from public, anon, authenticated;

