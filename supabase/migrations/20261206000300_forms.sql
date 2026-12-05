-- forms: 행사 · 신청. 익명 신청은 RPC 로만. 익명에게 명단 검색 결과를 돌려주지 않는다.
create table public.frm_event (
  id uuid primary key default gen_random_uuid(),
  org_unit_id uuid not null references public.core_org_unit(id),
  title text not null check (char_length(title) between 1 and 80),
  description text not null default '',
  questions jsonb not null default '[]',
  deadline timestamptz,
  capacity int check (capacity is null or capacity > 0),
  public_summary boolean not null default true,
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.frm_registration (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.frm_event(id),
  district_id uuid not null references public.core_org_unit(id),
  person_id uuid references public.core_person(id),
  name text not null check (char_length(name) between 1 and 30),
  answers jsonb not null default '{}',
  status text not null default 'registered' check (status in ('registered', 'waitlist', 'cancelled')),
  match text not null check (match in ('matched', 'unlisted', 'ambiguous')),
  paid boolean not null default false,
  edit_token_hash text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index frm_one_per_person on public.frm_registration(event_id, person_id)
  where person_id is not null and status <> 'cancelled';
create index on public.frm_registration(event_id, district_id);

alter table public.frm_event enable row level security;
alter table public.frm_registration enable row level security;
-- 행사 내용(제목·질문)은 공개. 신청 행은 직접 읽기 정책 없음.
create policy event_read on public.frm_event for select using (not archived);

-- 관리자: 행사 만들기·고치기
create or replace function public.frm_save_event(event jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare eid uuid := nullif(event->>'id', '')::uuid; unit uuid := (event->>'orgUnitId')::uuid;
begin
  perform core_require('forms.manage', unit);
  if eid is null then
    insert into frm_event(org_unit_id, title, description, questions, deadline, capacity)
    values (unit, event->>'title', coalesce(event->>'description', ''), coalesce(event->'questions', '[]'),
      nullif(event->>'deadline', '')::timestamptz, nullif(event->>'capacity', '')::int)
    returning id into eid;
  else
    update frm_event set title = event->>'title', description = coalesce(event->>'description', ''),
      questions = coalesce(event->'questions', '[]'), deadline = nullif(event->>'deadline', '')::timestamptz,
      capacity = nullif(event->>'capacity', '')::int
    where id = eid;
  end if;
  perform core_audit('frm_save_event', eid, event);
  return eid;
end $$;

-- 사람 대조: 교구 + 이름. 동명이인이면 전화 뒷 4자리로 좁힌다.
create or replace function public.frm_match_person(district uuid, person_name text, last4 text)
returns table (person_id uuid, match text)
language plpgsql stable security definer set search_path = public as $$
declare ids uuid[];
begin
  select array_agg(p.id) into ids
  from core_person p join core_membership m on m.person_id = p.id and m.valid_to is null
  where p.name = trim(person_name) and p.status in ('active', 'visitor') and core_is_within(m.org_unit_id, district);
  if ids is null then return query select null::uuid, 'unlisted'; return; end if;
  if array_length(ids, 1) = 1 then return query select ids[1], 'matched'; return; end if;
  if last4 is not null then
    select array_agg(p.id) into ids from core_person p where p.id = any(ids) and p.phone_last4 = last4;
    if array_length(ids, 1) = 1 then return query select ids[1], 'matched'; return; end if;
  end if;
  return query select null::uuid, 'ambiguous';
end $$;
revoke execute on function public.frm_match_person(uuid, text, text) from public, anon, authenticated;

-- 익명 신청. 수정 토큰은 응답에서 한 번만 준다. 명단 정보는 돌려주지 않는다(동명이인 여부만).
create or replace function public.frm_register(event uuid, district uuid, person_name text, last4 text, answers jsonb)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare e frm_event; mt record; tok text := encode(gen_random_bytes(18), 'hex'); st text := 'registered'; taken int;
begin
  perform core_rate_limit('register:' || coalesce(auth.uid()::text, 'anon'), 5, 60);
  select * into e from frm_event where id = event and not archived;
  if e.id is null then raise exception '행사를 찾을 수 없습니다'; end if;
  if e.deadline is not null and now() > e.deadline then raise exception '신청이 마감됐습니다'; end if;
  if not core_is_within(district, e.org_unit_id) then raise exception '이 행사의 대상 교구가 아닙니다'; end if;
  perform core_require_module(district, 'forms');
  select * into mt from frm_match_person(district, person_name, nullif(last4, ''));
  if mt.match = 'ambiguous' and coalesce(last4, '') = '' then
    return jsonb_build_object('ok', false, 'needLast4', true);
  end if;
  if mt.person_id is not null and exists (select 1 from frm_registration r where r.event_id = event
      and r.person_id = mt.person_id and r.status <> 'cancelled') then
    raise exception '이미 신청했습니다. 받은 수정 링크로 고쳐 주세요';
  end if;
  if e.capacity is not null then
    select count(*) into taken from frm_registration where event_id = event and status = 'registered';
    if taken >= e.capacity then st := 'waitlist'; end if;
  end if;
  insert into frm_registration(event_id, district_id, person_id, name, answers, status, match, edit_token_hash)
  values (event, district, mt.person_id, trim(person_name), coalesce(answers, '{}'), st, mt.match,
    encode(digest(tok, 'sha256'), 'hex'));
  return jsonb_build_object('ok', true, 'editToken', tok, 'status', st, 'match', mt.match);
end $$;

create or replace function public.frm_get_registration(token text) returns jsonb
language plpgsql stable security definer set search_path = public, extensions as $$
declare r frm_registration;
begin
  select * into r from frm_registration where edit_token_hash = encode(digest(token, 'sha256'), 'hex');
  if r.id is null then raise exception '수정 링크가 유효하지 않습니다'; end if;
  return jsonb_build_object('eventId', r.event_id, 'districtId', r.district_id, 'name', r.name,
    'answers', r.answers, 'status', r.status);
end $$;

-- 본인 수정·취소. 취소하면 대기자 첫 사람을 자동 승급.
create or replace function public.frm_update_registration(token text, answers jsonb, cancel boolean)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare r frm_registration; nxt uuid;
begin
  perform core_rate_limit('edit:' || coalesce(auth.uid()::text, 'anon'), 10, 60);
  select * into r from frm_registration where edit_token_hash = encode(digest(token, 'sha256'), 'hex');
  if r.id is null then raise exception '수정 링크가 유효하지 않습니다'; end if;
  if cancel then
    update frm_registration set status = 'cancelled', updated_at = now() where id = r.id;
    if r.status = 'registered' then
      select id into nxt from frm_registration where event_id = r.event_id and status = 'waitlist'
        order by created_at limit 1;
      if nxt is not null then update frm_registration set status = 'registered', updated_at = now() where id = nxt; end if;
    end if;
  else
    update frm_registration set answers = coalesce(frm_update_registration.answers, '{}'), updated_at = now() where id = r.id;
  end if;
  return jsonb_build_object('ok', true, 'status', case when cancel then 'cancelled' else r.status end);
end $$;

-- 집계(이름 없음): 교구별 인원, 질문 선택지별 인원. public_summary 이면 누구나, 아니면 forms.read.
create or replace function public.frm_summary(event uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare e frm_event; by_district jsonb; by_option jsonb;
begin
  select * into e from frm_event where id = event;
  if e.id is null then raise exception '행사를 찾을 수 없습니다'; end if;
  if not e.public_summary then perform core_require('forms.read', e.org_unit_id); end if;
  select coalesce(jsonb_agg(jsonb_build_object('districtId', d.id, 'name', d.name,
      'registered', coalesce(x.reg, 0), 'waitlist', coalesce(x.wait, 0)) order by d.sort), '[]')
    into by_district
  from core_org_unit d
  left join (select district_id, count(*) filter (where status = 'registered') reg,
      count(*) filter (where status = 'waitlist') wait
    from frm_registration where event_id = event group by district_id) x on x.district_id = d.id
  where d.kind = 'district' and d.parent_id = e.org_unit_id and not d.archived;
  select coalesce(jsonb_agg(jsonb_build_object('questionId', q, 'option', opt, 'count', n)), '[]') into by_option
  from (
    select kv.key q, coalesce(arr.v, kv.value #>> '{}') opt, count(*) n
    from frm_registration r cross join lateral jsonb_each(r.answers) kv
    left join lateral (select jsonb_array_elements_text(kv.value) v where jsonb_typeof(kv.value) = 'array') arr on true
    where r.event_id = event and r.status = 'registered'
    group by 1, 2
  ) t;
  return jsonb_build_object('title', e.title, 'capacity', e.capacity, 'asOf', now(),
    'byDistrict', by_district, 'byOption', by_option);
end $$;

-- 관리자: 신청자 명단(이름 포함)
create or replace function public.frm_registrations(event uuid) returns table (
  id uuid, district_id uuid, district_name text, name text, answers jsonb, status text, match text, paid boolean, created_at timestamptz
) language plpgsql stable security definer set search_path = public as $$
declare unit uuid;
begin
  select org_unit_id into unit from frm_event where frm_event.id = event;
  perform core_require('forms.read', unit);
  return query select r.id, r.district_id, d.name, r.name, r.answers, r.status, r.match, r.paid, r.created_at
    from frm_registration r join core_org_unit d on d.id = r.district_id
    where r.event_id = event order by d.sort, r.created_at;
end $$;

-- 미신청자: 교구의 현재 구성원 중 이 행사에 유효 신청이 없는 사람
create or replace function public.frm_unregistered(event uuid, district uuid) returns table (person_id uuid, name text, cell_name text)
language plpgsql stable security definer set search_path = public as $$
begin
  perform core_require('forms.read', district);
  return query
    select p.id, p.name, c.name
    from core_membership m join core_person p on p.id = m.person_id join core_org_unit c on c.id = m.org_unit_id
    where m.valid_to is null and p.status = 'active' and core_is_within(m.org_unit_id, district)
      and not exists (select 1 from frm_registration r where r.event_id = event and r.person_id = p.id and r.status <> 'cancelled')
    order by c.sort, c.name, p.name
    limit 500;
end $$;
