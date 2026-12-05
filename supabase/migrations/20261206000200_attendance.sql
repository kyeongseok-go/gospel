-- attendance: 예배 종류 × 날짜 = 회차. 출석 한 행 = (회차, 사람, 당시 구역, mode). 제출은 구역별.
create table public.att_service_type (
  id uuid primary key default gen_random_uuid(),
  org_unit_id uuid not null references public.core_org_unit(id),
  name text not null,
  weekday int not null check (weekday between 0 and 6), -- 0=일
  allowed_modes text[] not null default array['onsite'],
  sort int not null default 0
);

create table public.att_session (
  id uuid primary key default gen_random_uuid(),
  service_type_id uuid not null references public.att_service_type(id),
  date date not null,
  unique (service_type_id, date)
);

create table public.att_record (
  session_id uuid not null references public.att_session(id),
  person_id uuid not null references public.core_person(id),
  cell_id uuid not null references public.core_org_unit(id),
  mode text not null check (mode in ('onsite', 'online')),
  updated_at timestamptz not null default now(),
  primary key (session_id, person_id)
);
create index on public.att_record(session_id, cell_id);

create table public.att_submission (
  session_id uuid not null references public.att_session(id),
  cell_id uuid not null references public.core_org_unit(id),
  submitted_at timestamptz not null default now(),
  staff_id uuid references public.core_staff(id),
  note text check (char_length(note) <= 500),
  edited boolean not null default false,
  primary key (session_id, cell_id)
);

-- 타 선교부 숫자 제출과 보정값
create table public.att_count (
  session_id uuid not null references public.att_session(id),
  org_unit_id uuid not null references public.core_org_unit(id),
  mode text not null check (mode in ('onsite', 'online')),
  count int not null check (count >= 0),
  primary key (session_id, org_unit_id, mode)
);

alter table public.att_service_type enable row level security;
alter table public.att_session enable row level security;
alter table public.att_record enable row level security;
alter table public.att_submission enable row level security;
alter table public.att_count enable row level security;
create policy service_type_read on public.att_service_type for select using (true);
create policy session_read on public.att_session for select using (true);

-- 회차 확보(없으면 만든다). 읽기 권한이 있는 staff 만.
create or replace function public.att_ensure_session(service_type uuid, on_date date) returns uuid
language plpgsql security definer set search_path = public as $$
declare sid uuid;
begin
  if core_current_staff() is null then raise exception '권한이 없습니다' using errcode = '42501'; end if;
  insert into att_session(service_type_id, date) values (service_type, on_date)
    on conflict (service_type_id, date) do nothing;
  select id into sid from att_session where service_type_id = service_type and date = on_date;
  return sid;
end $$;

-- 구역 명단 + 이 회차 출석 상태
create or replace function public.att_cell_roster(cell uuid, session uuid) returns table (
  person_id uuid, name text, category text, status text, mode text
) language plpgsql stable security definer set search_path = public as $$
begin
  perform core_require('roster.read', cell);
  return query
    select p.id, p.name, p.category, p.status, r.mode
    from core_membership m join core_person p on p.id = m.person_id
    left join att_record r on r.session_id = session and r.person_id = p.id
    where m.org_unit_id = cell and m.valid_to is null and p.status in ('active', 'visitor')
    order by p.status, p.name;
end $$;

-- 탭: mode 를 주면 기록, null 이면 해제. 6주 지난 회차는 못 고친다.
create or replace function public.att_set(session uuid, person uuid, mode text) returns void
language plpgsql security definer set search_path = public as $$
declare cell uuid; d date;
begin
  select m.org_unit_id into cell from core_membership m where m.person_id = person and m.valid_to is null;
  if cell is null then raise exception '소속이 없는 사람입니다'; end if;
  perform core_require('attendance.write', cell);
  perform core_require_module(cell, 'attendance');
  select date into d from att_session where id = session;
  if d is null then raise exception '회차가 없습니다'; end if;
  if d < current_date - 42 then raise exception '6주가 지난 기록은 고칠 수 없습니다'; end if;
  if mode is null then
    delete from att_record where session_id = session and person_id = person;
  else
    insert into att_record(session_id, person_id, cell_id, mode) values (session, person, cell, att_set.mode)
      on conflict (session_id, person_id) do update set mode = excluded.mode, updated_at = now();
  end if;
  update att_submission set edited = true where session_id = session and cell_id = cell;
  perform core_audit('att_set', person, jsonb_build_object('session', session, 'mode', mode));
end $$;

create or replace function public.att_submit(session uuid, cell uuid, note text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform core_require('attendance.submit', cell);
  perform core_require_module(cell, 'attendance');
  insert into att_submission(session_id, cell_id, staff_id, note)
    values (session, cell, core_current_staff(), nullif(trim(note), ''))
    on conflict (session_id, cell_id) do update
      set submitted_at = now(), staff_id = excluded.staff_id, note = excluded.note, edited = false;
  perform core_audit('att_submit', cell, jsonb_build_object('session', session));
end $$;

-- 교구(또는 상위) 아래 구역별 제출 상태와 인원
create or replace function public.att_unit_status(unit uuid, session uuid) returns table (
  cell_id uuid, cell_name text, parent_name text, members int, onsite int, online int, submitted_at timestamptz, note text, edited boolean
) language plpgsql stable security definer set search_path = public as $$
begin
  perform core_require('attendance.read', unit);
  return query
    with recursive tree as (
      select id from core_org_unit where id = unit
      union all select o.id from core_org_unit o join tree t on o.parent_id = t.id
    )
    select c.id, c.name, par.name,
      (select count(*)::int from core_membership m where m.org_unit_id = c.id and m.valid_to is null),
      (select count(*)::int from att_record r where r.session_id = session and r.cell_id = c.id and r.mode = 'onsite'),
      (select count(*)::int from att_record r where r.session_id = session and r.cell_id = c.id and r.mode = 'online'),
      s.submitted_at, s.note, coalesce(s.edited, false)
    from core_org_unit c
    join tree t on t.id = c.id
    left join core_org_unit par on par.id = c.parent_id
    left join att_submission s on s.session_id = session and s.cell_id = c.id
    where c.kind = 'cell' and not c.archived
    order by par.sort, par.name, c.sort, c.name;
end $$;

-- 주간 표: 단위 아래 교구별 × 예배 종류별 현장/온라인 합계 (파생값 + 숫자 제출)
create or replace function public.att_week_report(unit uuid, sunday date) returns table (
  district_id uuid, district_name text, service_type_id uuid, service_name text, onsite int, online int
) language plpgsql stable security definer set search_path = public as $$
begin
  perform core_require('report.read', unit);
  return query
    with recursive tree as (
      select id, kind, id as district from core_org_unit where id = unit
      union all
      select o.id, o.kind, case when o.kind = 'district' then o.id else t.district end
      from core_org_unit o join tree t on o.parent_id = t.id
    ),
    sessions as (
      select s.id, s.service_type_id from att_session s where s.date between sunday - 6 and sunday
    ),
    derived as (
      select t.district, se.service_type_id, r.mode, count(*)::int n
      from att_record r join sessions se on se.id = r.session_id join tree t on t.id = r.cell_id
      group by 1, 2, 3
      union all
      select t.district, se.service_type_id, c.mode, c.count
      from att_count c join sessions se on se.id = c.session_id join tree t on t.id = c.org_unit_id
    )
    select d.id, d.name, st.id, st.name,
      coalesce(sum(x.n) filter (where x.mode = 'onsite'), 0)::int,
      coalesce(sum(x.n) filter (where x.mode = 'online'), 0)::int
    from derived x
    join core_org_unit d on d.id = x.district
    join att_service_type st on st.id = x.service_type_id
    group by d.id, d.name, d.sort, st.id, st.name, st.sort
    order by d.sort, st.sort;
end $$;

-- 타 선교부 숫자 제출
create or replace function public.att_set_count(session uuid, unit uuid, mode text, n int) returns void
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
begin
  perform core_require('count.write', unit);
  insert into att_count(session_id, org_unit_id, mode, count) values (session, unit, att_set_count.mode, n)
    on conflict (session_id, org_unit_id, mode) do update set count = excluded.count;
  perform core_audit('att_set_count', unit, jsonb_build_object('session', session, 'mode', mode, 'n', n));
end $$;
