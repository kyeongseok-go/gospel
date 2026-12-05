-- forms 보강 2: 일시·장소 · 정원 차면 마감 · 회신 받기 · 조/방/차량 배정 · 보유기간 지난 신청 익명화
alter table public.frm_event
  add column starts_at timestamptz,
  add column place text check (char_length(place) <= 80),
  add column close_when_full boolean not null default false,
  add column kind text not null default 'event' check (kind in ('event', 'reply'));

-- 저장 RPC 에 새 칸을 받는다
create or replace function public.frm_save_event(event jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare eid uuid := nullif(event->>'id', '')::uuid; unit uuid := (event->>'orgUnitId')::uuid;
begin
  perform core_require('forms.manage', unit);
  if eid is null then
    insert into frm_event(org_unit_id, title, description, questions, deadline, capacity, starts_at, place, close_when_full, kind)
    values (unit, event->>'title', coalesce(event->>'description', ''), coalesce(event->'questions', '[]'),
      nullif(event->>'deadline', '')::timestamptz, nullif(event->>'capacity', '')::int,
      nullif(event->>'startsAt', '')::timestamptz, nullif(event->>'place', ''),
      coalesce((event->>'closeWhenFull')::boolean, false), coalesce(nullif(event->>'kind', ''), 'event'))
    returning id into eid;
  else
    update frm_event set title = event->>'title', description = coalesce(event->>'description', ''),
      questions = coalesce(event->'questions', '[]'), deadline = nullif(event->>'deadline', '')::timestamptz,
      capacity = nullif(event->>'capacity', '')::int, starts_at = nullif(event->>'startsAt', '')::timestamptz,
      place = nullif(event->>'place', ''), close_when_full = coalesce((event->>'closeWhenFull')::boolean, close_when_full),
      kind = coalesce(nullif(event->>'kind', ''), kind)
    where id = eid;
  end if;
  perform core_audit('frm_save_event', eid, event);
  return eid;
end $$;

-- 정원이 찼을 때 close_when_full 이면 대기로 받지 않고 거절한다(트리거: 신청 경로 하나에 건다)
create or replace function public.frm_check_close_when_full() returns trigger
language plpgsql security definer set search_path = public as $$
declare e frm_event; taken int;
begin
  if new.status <> 'waitlist' then return new; end if;
  select * into e from frm_event where id = new.event_id;
  if e.close_when_full then
    raise exception '정원이 차서 신청이 마감됐습니다';
  end if;
  return new;
end $$;
create trigger frm_close_when_full before insert on public.frm_registration
  for each row execute function public.frm_check_close_when_full();

-- 회신 받기: 대상 단위 아래 교구 중 유효 회신이 없는 곳
create or replace function public.frm_unreplied(event uuid) returns table (district_id uuid, district_name text)
language plpgsql stable security definer set search_path = public as $$
declare e frm_event;
begin
  select * into e from frm_event where id = event;
  perform core_require('forms.read', e.org_unit_id);
  return query
    select d.id, d.name from core_org_unit d
    where d.parent_id = e.org_unit_id and d.kind = 'district' and not d.archived
      and not exists (select 1 from frm_registration r where r.event_id = event and r.district_id = d.id and r.status <> 'cancelled')
    order by d.sort;
end $$;

-- 조·방·차량 배정: 묶음(group) 이름과 신청 연결
create table public.frm_group (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.frm_event(id),
  kind text not null check (char_length(kind) between 1 and 10), -- 예: 차량, 조, 방
  name text not null check (char_length(name) between 1 and 30),
  capacity int check (capacity is null or capacity > 0),
  sort int not null default 0
);
create table public.frm_assignment (
  registration_id uuid not null references public.frm_registration(id),
  group_id uuid not null references public.frm_group(id) on delete cascade,
  primary key (registration_id, group_id)
);
alter table public.frm_group enable row level security;
alter table public.frm_assignment enable row level security;

create or replace function public.frm_save_groups(event uuid, kind text, names text[], capacity int) returns void
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare unit uuid;
begin
  select org_unit_id into unit from frm_event where id = event;
  perform core_require('forms.manage', unit);
  delete from frm_group g where g.event_id = event and g.kind = frm_save_groups.kind;
  insert into frm_group(event_id, kind, name, capacity, sort)
    select event, frm_save_groups.kind, n, frm_save_groups.capacity, ord::int
    from unnest(names) with ordinality x(n, ord) where trim(n) <> '';
  perform core_audit('frm_save_groups', event, jsonb_build_object('kind', frm_save_groups.kind, 'names', names));
end $$;

-- 배정 저장: assignments = [{registrationId, groupId}] (같은 kind 안에서 한 사람 한 묶음). groupId null 이면 해제.
create or replace function public.frm_assign(event uuid, kind text, assignments jsonb) returns void
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare unit uuid; a jsonb;
begin
  select org_unit_id into unit from frm_event where id = event;
  perform core_require('forms.manage', unit);
  for a in select * from jsonb_array_elements(assignments) loop
    delete from frm_assignment fa using frm_group g
      where fa.group_id = g.id and g.event_id = event and g.kind = frm_assign.kind
        and fa.registration_id = (a->>'registrationId')::uuid;
    if nullif(a->>'groupId', '') is not null then
      insert into frm_assignment(registration_id, group_id)
      select (a->>'registrationId')::uuid, g.id from frm_group g
      where g.id = (a->>'groupId')::uuid and g.event_id = event and g.kind = frm_assign.kind;
    end if;
  end loop;
  perform core_audit('frm_assign', event, jsonb_build_object('kind', frm_assign.kind, 'count', jsonb_array_length(assignments)));
end $$;

create or replace function public.frm_groups(event uuid) returns table (
  group_id uuid, kind text, name text, capacity int, sort int, registration_id uuid, person_name text, district_name text
) language plpgsql stable security definer set search_path = public as $$
declare unit uuid;
begin
  select org_unit_id into unit from frm_event where id = event;
  perform core_require('forms.read', unit);
  return query
    select g.id, g.kind, g.name, g.capacity, g.sort, r.id, r.name, d.name
    from frm_group g
    left join frm_assignment fa on fa.group_id = g.id
    left join frm_registration r on r.id = fa.registration_id and r.status = 'registered'
    left join core_org_unit d on d.id = r.district_id
    where g.event_id = event
    order by g.kind, g.sort, d.sort, r.name;
end $$;

-- 보유기간: 행사 마감(없으면 생성일) 후 1년이 지난 신청의 이름을 지운다(집계·인원은 남는다). 동의 문구의 "행사 종료 후 1년"과 같다.
create or replace function public.frm_anonymize_expired(unit uuid) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  perform core_require('forms.manage', unit);
  update frm_registration r set name = '익명', answers = '{}'::jsonb, person_id = null
  from frm_event e
  where e.id = r.event_id and core_is_within(e.org_unit_id, unit) and r.name <> '익명'
    and coalesce(e.starts_at, e.deadline, e.created_at) < now() - interval '1 year';
  get diagnostics n = row_count;
  perform core_audit('frm_anonymize_expired', unit, jsonb_build_object('count', n));
  return n;
end $$;
