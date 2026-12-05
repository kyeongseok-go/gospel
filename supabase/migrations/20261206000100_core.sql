-- 코어: 조직 트리 · 사람 · 소속 이력 · staff(계정) · 역할 · 기기 · 변경 기록 · 모듈 켜기 · 호출 제한
-- 원칙: 테이블 직접 쓰기는 막는다(쓰기 정책 없음). 쓰기는 security definer RPC 한 경로.
create extension if not exists pgcrypto with schema extensions;

create table public.core_org_unit (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.core_org_unit(id),
  kind text not null check (kind in ('bureau', 'mission', 'district', 'region', 'cell')),
  name text not null check (char_length(name) between 1 and 40),
  sort int not null default 0,
  archived boolean not null default false
);
create index on public.core_org_unit(parent_id);

create table public.core_module_toggle (
  org_unit_id uuid not null references public.core_org_unit(id),
  module text not null,
  enabled boolean not null default true,
  primary key (org_unit_id, module)
);

create table public.core_person (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 30),
  phone_last4 text check (phone_last4 ~ '^[0-9]{4}$'),
  category text,
  status text not null default 'active' check (status in ('active', 'visitor', 'graduated', 'left')),
  created_at timestamptz not null default now()
);

-- 소속은 기간이 있는 이력. valid_to 가 null 이면 현재 소속.
create table public.core_membership (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.core_person(id),
  org_unit_id uuid not null references public.core_org_unit(id),
  valid_from date not null default current_date,
  valid_to date,
  check (valid_to is null or valid_to >= valid_from)
);
create index on public.core_membership(org_unit_id) where valid_to is null;
create unique index core_membership_one_current on public.core_membership(person_id) where valid_to is null;

-- 계정은 사람과 분리. 링크+PIN 하나 = staff 하나.
create table public.core_staff (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  person_id uuid references public.core_person(id),
  token_hash text not null unique,
  pin_hash text not null,
  failed_attempts int not null default 0,
  locked_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.core_staff_role (
  staff_id uuid not null references public.core_staff(id),
  org_unit_id uuid not null references public.core_org_unit(id),
  role text not null check (role in ('admin', 'pastor', 'clerk', 'leader', 'mission_clerk')),
  primary key (staff_id, org_unit_id, role)
);

create table public.core_staff_device (
  auth_uid uuid primary key,
  staff_id uuid not null references public.core_staff(id),
  created_at timestamptz not null default now()
);
create index on public.core_staff_device(staff_id);

create table public.core_audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  staff_id uuid references public.core_staff(id),
  auth_uid uuid,
  action text not null,
  target uuid,
  payload jsonb not null default '{}'
);

create table public.core_rate_hit (
  key text not null,
  at timestamptz not null default now()
);
create index on public.core_rate_hit(key, at);

alter table public.core_org_unit enable row level security;
alter table public.core_module_toggle enable row level security;
alter table public.core_person enable row level security;
alter table public.core_membership enable row level security;
alter table public.core_staff enable row level security;
alter table public.core_staff_role enable row level security;
alter table public.core_staff_device enable row level security;
alter table public.core_audit_log enable row level security;
alter table public.core_rate_hit enable row level security;

-- 조직 이름과 모듈 켜기는 공개(신청 폼의 교구 선택에 필요). 사람·계정은 직접 읽기 정책 없음 → RPC 로만.
create policy org_unit_read on public.core_org_unit for select using (true);
create policy module_toggle_read on public.core_module_toggle for select using (true);

-- ───────── 판정 함수 ─────────

create or replace function public.core_current_staff() returns uuid
language sql stable security definer set search_path = public as $$
  select d.staff_id from core_staff_device d join core_staff s on s.id = d.staff_id
  where d.auth_uid = auth.uid() and s.revoked_at is null and s.locked_at is null
$$;

-- unit 이 ancestor 자신이거나 그 하위인가
create or replace function public.core_is_within(unit uuid, ancestor uuid) returns boolean
language sql stable security definer set search_path = public as $$
  with recursive up as (
    select id, parent_id from core_org_unit where id = unit
    union all
    select o.id, o.parent_id from core_org_unit o join up on o.id = up.parent_id
  )
  select exists (select 1 from up where id = ancestor)
$$;

-- 역할 → 허용 동작. src/core/can.ts 의 ROLE_ACTIONS 와 같은 표다(테스트가 둘을 맞춘다).
create or replace function public.core_role_allows(role text, action text) returns boolean
language sql immutable as $$
  select case role
    when 'admin' then true
    when 'pastor' then action in ('roster.read', 'attendance.read', 'report.read', 'forms.read')
    when 'clerk' then action in ('roster.read', 'attendance.read', 'attendance.write', 'attendance.submit', 'report.read', 'forms.read')
    when 'leader' then action in ('roster.read', 'attendance.read', 'attendance.write', 'attendance.submit')
    when 'mission_clerk' then action in ('count.write', 'report.read')
    else false
  end
$$;

-- 권한 판정 단일 함수: 현재 staff 가 scope 단위(또는 그 상위)에 action 을 허용하는 역할을 가졌나
create or replace function public.can(action text, scope uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from core_staff_role r
    where r.staff_id = core_current_staff()
      and core_role_allows(r.role, action)
      and core_is_within(scope, r.org_unit_id)
  )
$$;

create or replace function public.core_require(action text, scope uuid) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not can(action, scope) then
    raise exception '권한이 없습니다' using errcode = '42501';
  end if;
end $$;

create or replace function public.core_audit(action text, target uuid, payload jsonb) returns void
language sql security definer set search_path = public as $$
  insert into core_audit_log(staff_id, auth_uid, action, target, payload)
  values (core_current_staff(), auth.uid(), action, target, coalesce(payload, '{}'));
$$;

-- 공개 RPC 호출 제한: key 별로 window 초 안에 limit 회
create or replace function public.core_rate_limit(key text, lim int, window_seconds int) returns void
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  delete from core_rate_hit where at < now() - interval '1 hour';
  select count(*) into n from core_rate_hit h where h.key = core_rate_limit.key
    and h.at > now() - make_interval(secs => window_seconds);
  if n >= lim then
    raise exception '요청이 너무 잦습니다. 잠시 뒤 다시 시도해 주세요' using errcode = 'P0429';
  end if;
  insert into core_rate_hit(key) values (core_rate_limit.key);
end $$;

-- ───────── 인증 ─────────

-- 개인 링크 토큰 + PIN 으로 현재 익명 세션을 staff 에 묶는다. 5회 실패 시 잠금. 기기 3대까지.
create or replace function public.claim_invite(token text, pin text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare s core_staff; devices int;
begin
  if auth.uid() is null then raise exception '세션이 없습니다' using errcode = '28000'; end if;
  perform core_rate_limit('claim:' || auth.uid()::text, 10, 60);
  select * into s from core_staff where token_hash = encode(digest(token, 'sha256'), 'hex');
  if s.id is null or s.revoked_at is not null then
    raise exception '링크가 유효하지 않습니다' using errcode = '28000';
  end if;
  if s.locked_at is not null then
    raise exception '잠긴 링크입니다. 관리자에게 문의해 주세요' using errcode = '28000';
  end if;
  if s.pin_hash <> crypt(pin, s.pin_hash) then
    update core_staff set failed_attempts = failed_attempts + 1,
      locked_at = case when failed_attempts + 1 >= 5 then now() end
    where id = s.id;
    return jsonb_build_object('ok', false, 'remaining', greatest(0, 4 - s.failed_attempts));
  end if;
  update core_staff set failed_attempts = 0 where id = s.id;
  select count(*) into devices from core_staff_device where staff_id = s.id and auth_uid <> auth.uid();
  if devices >= 3 then
    delete from core_staff_device where auth_uid = (
      select auth_uid from core_staff_device where staff_id = s.id order by created_at limit 1);
  end if;
  insert into core_staff_device(auth_uid, staff_id) values (auth.uid(), s.id)
    on conflict (auth_uid) do update set staff_id = excluded.staff_id, created_at = now();
  perform core_audit('claim_invite', s.id, '{}');
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.core_me() returns jsonb
language sql stable security definer set search_path = public as $$
  select case when s.id is null then null else jsonb_build_object(
    'staffId', s.id, 'label', s.label,
    'roles', coalesce((select jsonb_agg(jsonb_build_object('role', r.role, 'unitId', r.org_unit_id, 'unitName', o.name, 'unitKind', o.kind))
      from core_staff_role r join core_org_unit o on o.id = r.org_unit_id where r.staff_id = s.id), '[]'::jsonb)
  ) end
  from (select core_current_staff() as sid) c left join core_staff s on s.id = c.sid
$$;

-- 관리자: 링크 발급(토큰·PIN 은 이 응답에서 한 번만 보인다)
create or replace function public.core_issue_invite(label text, unit uuid, role text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare tok text := encode(gen_random_bytes(18), 'hex'); p text := lpad((floor(random() * 10000))::int::text, 4, '0'); sid uuid;
begin
  perform core_require('staff.manage', unit);
  insert into core_staff(label, token_hash, pin_hash)
    values (core_issue_invite.label, encode(digest(tok, 'sha256'), 'hex'), crypt(p, gen_salt('bf')))
    returning id into sid;
  insert into core_staff_role(staff_id, org_unit_id, role) values (sid, unit, core_issue_invite.role);
  perform core_audit('issue_invite', sid, jsonb_build_object('unit', unit, 'role', role));
  return jsonb_build_object('staffId', sid, 'token', tok, 'pin', p);
end $$;

-- 관리자: 링크 끊기(즉시 무효 — core_current_staff 가 revoked 를 거른다)
create or replace function public.core_revoke_invite(staff uuid) returns void
language plpgsql security definer set search_path = public as $$
declare unit uuid;
begin
  select org_unit_id into unit from core_staff_role where staff_id = staff limit 1;
  perform core_require('staff.manage', unit);
  update core_staff set revoked_at = now() where id = staff;
  delete from core_staff_device where staff_id = staff;
  perform core_audit('revoke_invite', staff, '{}');
end $$;

-- 내부 함수는 외부에서 직접 부르지 못하게
revoke execute on function public.core_rate_limit(text, int, int) from public, anon, authenticated;
revoke execute on function public.core_audit(text, uuid, jsonb) from public, anon, authenticated;
