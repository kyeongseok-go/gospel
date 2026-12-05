-- 출석·신청 보강: 새가족 추가 · 결석 사유 · 개인 추이 · 연속 결석 · 날짜 매트릭스 · 회비 · 표에서 수정 · 수정 링크 재발급 · 집계 링크 끊기
create table public.att_absence (
  session_id uuid not null references public.att_session(id),
  person_id uuid not null references public.core_person(id),
  reason text not null check (char_length(reason) between 1 and 100),
  primary key (session_id, person_id)
);
alter table public.att_absence enable row level security;

-- 새가족·방문자: visitor 로 만들고 그 구역 소속으로 넣는다(관리자가 나중에 active 로 승격)
create or replace function public.att_add_visitor(cell uuid, person_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare pid uuid;
begin
  perform core_require('attendance.write', cell);
  insert into core_person(name, category, status) values (trim(person_name), '새가족', 'visitor') returning id into pid;
  insert into core_membership(person_id, org_unit_id) values (pid, cell);
  perform core_audit('att_add_visitor', pid, jsonb_build_object('cell', cell));
  return pid;
end $$;

create or replace function public.att_set_absence(session uuid, person uuid, reason text) returns void
language plpgsql security definer set search_path = public as $$
declare cell uuid;
begin
  select org_unit_id into cell from core_membership where person_id = person and valid_to is null;
  perform core_require('attendance.write', cell);
  if coalesce(trim(reason), '') = '' then
    delete from att_absence where session_id = session and person_id = person;
  else
    insert into att_absence(session_id, person_id, reason) values (session, person, trim(reason))
      on conflict (session_id, person_id) do update set reason = excluded.reason;
  end if;
end $$;

-- 개인별 추이: 최근 n주 일요일 회차별 출석 여부
create or replace function public.att_person_trend(person uuid, weeks int) returns table (date date, service_name text, mode text, reason text)
language plpgsql stable security definer set search_path = public as $$
declare cell uuid;
begin
  select org_unit_id into cell from core_membership where person_id = person and valid_to is null;
  perform core_require('attendance.read', cell);
  return query
    select s.date, st.name, r.mode, a.reason
    from att_session s join att_service_type st on st.id = s.service_type_id
    left join att_record r on r.session_id = s.id and r.person_id = person
    left join att_absence a on a.session_id = s.id and a.person_id = person
    where s.date > current_date - least(greatest(weeks, 1), 52) * 7
    order by s.date desc, st.sort;
end $$;

-- 연속 결석자: 해당 예배 종류의 최근 회차부터 거꾸로 세어 min_weeks 회 이상 연속 기록 없음(제출된 구역 기준)
create or replace function public.att_consecutive_absent(unit uuid, service_type uuid, min_weeks int) returns table (
  person_id uuid, name text, cell_name text, missed int
) language plpgsql stable security definer set search_path = public as $$
begin
  perform core_require('attendance.read', unit);
  return query
    with recursive tree as (
      select id from core_org_unit where id = unit
      union all select o.id from core_org_unit o join tree t on o.parent_id = t.id
    ),
    recent as (
      select id, date, row_number() over (order by date desc) rn
      from att_session where service_type_id = service_type and date <= current_date
      order by date desc limit 12
    ),
    people as (
      select p.id, p.name, c.name cell_name, m.org_unit_id cell
      from core_membership m join tree t on t.id = m.org_unit_id
      join core_person p on p.id = m.person_id join core_org_unit c on c.id = m.org_unit_id
      where m.valid_to is null and p.status = 'active'
    ),
    first_present as (
      select pe.id, min(rc.rn) rn from people pe
      join att_record r on r.person_id = pe.id join recent rc on rc.id = r.session_id
      group by pe.id
    )
    select pe.id, pe.name, pe.cell_name,
      (coalesce(fp.rn, (select count(*) + 1 from recent)) - 1)::int
    from people pe left join first_present fp on fp.id = pe.id
    where coalesce(fp.rn, (select count(*) + 1 from recent)) - 1 >= min_weeks
    order by 4 desc, pe.cell_name, pe.name
    limit 500;
end $$;

-- 교구 × 날짜 매트릭스(기간 지정, 최대 26주)
create or replace function public.att_matrix(unit uuid, service_type uuid, from_date date, to_date date) returns table (
  district_id uuid, district_name text, date date, onsite int, online int
) language plpgsql stable security definer set search_path = public as $$
begin
  perform core_require('report.read', unit);
  if to_date - from_date > 182 then raise exception '기간은 26주까지 볼 수 있습니다'; end if;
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

-- 관리자: 신청 행 고치기(답변·상태·회비·사람 연결)
create or replace function public.frm_admin_update(registration uuid, patch jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare unit uuid;
begin
  select e.org_unit_id into unit from frm_registration r join frm_event e on e.id = r.event_id where r.id = registration;
  perform core_require('forms.manage', unit);
  update frm_registration set
    answers = coalesce(patch->'answers', answers),
    status = coalesce(patch->>'status', status),
    paid = coalesce((patch->>'paid')::boolean, paid),
    person_id = case when patch ? 'personId' then nullif(patch->>'personId', '')::uuid else person_id end,
    match = case when patch ? 'personId' and nullif(patch->>'personId', '') is not null then 'matched' else match end,
    updated_at = now()
  where id = registration;
  perform core_audit('frm_admin_update', registration, patch);
end $$;

-- 관리자: 분실한 수정 링크 재발급(새 토큰은 응답에서 한 번만)
create or replace function public.frm_reissue_edit_link(registration uuid) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare unit uuid; tok text := encode(gen_random_bytes(18), 'hex');
begin
  select e.org_unit_id into unit from frm_registration r join frm_event e on e.id = r.event_id where r.id = registration;
  perform core_require('forms.manage', unit);
  update frm_registration set edit_token_hash = encode(digest(tok, 'sha256'), 'hex') where id = registration;
  perform core_audit('frm_reissue_edit_link', registration, '{}');
  return tok;
end $$;

-- 관리자: 집계 전용 링크 켜기·끄기, 행사 보관
create or replace function public.frm_set_event_flags(event uuid, public_summary boolean, archived boolean) returns void
language plpgsql security definer set search_path = public as $$
declare unit uuid;
begin
  select org_unit_id into unit from frm_event where id = event;
  perform core_require('forms.manage', unit);
  update frm_event set public_summary = coalesce(frm_set_event_flags.public_summary, frm_event.public_summary),
    archived = coalesce(frm_set_event_flags.archived, frm_event.archived) where id = event;
  perform core_audit('frm_set_event_flags', event, jsonb_build_object('public_summary', public_summary, 'archived', archived));
end $$;
