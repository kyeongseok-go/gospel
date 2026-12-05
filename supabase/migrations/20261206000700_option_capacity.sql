-- 선택지별 정원(questions[].optionCapacity)을 서버에서 강제한다. 신청·수정 모두 이 트리거를 지난다.
create or replace function public.frm_check_option_capacity() returns trigger
language plpgsql security definer set search_path = public as $$
declare q jsonb; picked text; cap int; taken int;
begin
  if new.status <> 'registered' then return new; end if;
  for q in select jsonb_array_elements(questions) from frm_event where id = new.event_id loop
    if q->'optionCapacity' is null or jsonb_typeof(q->'optionCapacity') <> 'object' then continue; end if;
    for picked in
      select v from jsonb_array_elements_text(case when jsonb_typeof(new.answers->(q->>'id')) = 'array'
        then new.answers->(q->>'id') else '[]'::jsonb end) v
      union all select new.answers->>(q->>'id') where jsonb_typeof(new.answers->(q->>'id')) = 'string'
    loop
      cap := nullif(q->'optionCapacity'->>picked, '')::int;
      if cap is null then continue; end if;
      select count(*) into taken from frm_registration r
        where r.event_id = new.event_id and r.status = 'registered' and r.id <> new.id
          and (r.answers->>(q->>'id') = picked or (jsonb_typeof(r.answers->(q->>'id')) = 'array' and r.answers->(q->>'id') ? picked));
      if taken >= cap then
        raise exception '"%" 선택지는 마감됐습니다', picked;
      end if;
    end loop;
  end loop;
  return new;
end $$;

create trigger frm_option_capacity before insert or update of answers, status on public.frm_registration
  for each row execute function public.frm_check_option_capacity();
