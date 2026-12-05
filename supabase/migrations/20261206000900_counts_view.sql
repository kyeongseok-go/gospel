-- 합계는 한 곳에서 읽는다: att_count_v = 개인 출석에서 파생(derived) + 숫자 제출(manual) + 보정값(adjust)
create table public.att_adjustment (
  id uuid primary key default gen_random_uuid(),
  org_unit_id uuid not null references public.core_org_unit(id),
  service_type_id uuid not null references public.att_service_type(id),
  mode text not null check (mode in ('onsite', 'online')),
  delta int not null check (delta between -100 and 100),
  reason text not null check (char_length(reason) between 1 and 100),
  valid_from date not null default current_date,
  valid_to date
);
alter table public.att_adjustment enable row level security;
create policy adjustment_read on public.att_adjustment for select using (public.can('report.read', org_unit_id));

create view public.att_count_v with (security_invoker = true) as
  select r.session_id, r.cell_id as org_unit_id, r.mode, count(*)::int as count, 'derived'::text as source
  from public.att_record r group by r.session_id, r.cell_id, r.mode
  union all
  select c.session_id, c.org_unit_id, c.mode, c.count, 'manual' from public.att_count c
  union all
  select s.id, a.org_unit_id, a.mode, a.delta, 'adjust'
  from public.att_adjustment a join public.att_session s on s.service_type_id = a.service_type_id
    and s.date >= a.valid_from and (a.valid_to is null or s.date <= a.valid_to);
revoke all on public.att_count_v from anon, authenticated;

create or replace function public.att_save_adjustment(unit uuid, service_type uuid, mode text, delta int, reason text) returns uuid
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare aid uuid;
begin
  perform core_require('staff.manage', unit);
  insert into att_adjustment(org_unit_id, service_type_id, mode, delta, reason)
    values (unit, service_type, att_save_adjustment.mode, att_save_adjustment.delta, att_save_adjustment.reason) returning id into aid;
  perform core_audit('att_save_adjustment', unit, jsonb_build_object('mode', att_save_adjustment.mode, 'delta', att_save_adjustment.delta));
  return aid;
end $$;

-- 단위 아래 자식 단위(선교부 또는 교구)별 × 예배별 합계. source 별로 나눠 돌려준다.
create or replace function public.att_rollup(unit uuid, sunday date) returns table (
  child_id uuid, child_name text, service_type_id uuid, service_name text, mode text, source text, count int
) language plpgsql stable security definer set search_path = public as $$
begin
  perform core_require('report.read', unit);
  return query
    with recursive tree as (
      select o.id, o.id as child from core_org_unit o where o.parent_id = unit
      union all
      select o.id, t.child from core_org_unit o join tree t on o.parent_id = t.id
    )
    select ch.id, ch.name, st.id, st.name, v.mode, v.source, sum(v.count)::int
    from att_count_v v
    join att_session s on s.id = v.session_id and s.date between sunday - 6 and sunday
    join att_service_type st on st.id = s.service_type_id
    join tree t on t.id = v.org_unit_id
    join core_org_unit ch on ch.id = t.child
    group by ch.id, ch.name, ch.sort, st.id, st.name, st.sort, v.mode, v.source
    order by ch.sort, st.sort;
end $$;
