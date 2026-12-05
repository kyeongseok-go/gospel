-- 개발용 가짜 시드. 조직 이름은 HANDOFF 의 목록, 사람은 전부 음절 조합으로 만든 가짜 이름이다.
-- 개발 전용 초대: 토큰 dev-admin / dev-clerk / dev-leader / dev-mission, PIN 1234 (로컬에서만).
do $$
declare
  bureau uuid; gospel uuid; m uuid; d uuid; c uuid; p uuid;
  missions text[] := array['비전브릿지','프뉴마','가스펠','카리스','그레이스','팀조슈아'];
  districts text[] := array['회장단','달란트','여호수아','소망','축복','두나미스','사랑','임마누엘','글로리아'];
  fam text[] := array['가','나','다','라','마','바','사','아','자','하'];
  syl text[] := array['온','솔','결','윤','담','슬','린','별','휘','록','서','진','해','람','빛'];
  i int; j int; k int; cells int; people int; seq int := 0;
  first_cell uuid; first_district uuid;
begin
  insert into core_org_unit(kind, name) values ('bureau', '대학청장년국') returning id into bureau;
  for i in 1..array_length(missions, 1) loop
    insert into core_org_unit(parent_id, kind, name, sort) values (bureau, 'mission', missions[i], i) returning id into m;
    if missions[i] = '가스펠' then gospel := m; end if;
  end loop;
  for i in 1..array_length(districts, 1) loop
    insert into core_org_unit(parent_id, kind, name, sort) values (gospel, 'district', districts[i], i) returning id into d;
    if i = 2 then first_district := d; end if;
    cells := case when i = 1 then 2 else 4 + (i % 4) end;
    for j in 1..cells loop
      insert into core_org_unit(parent_id, kind, name, sort) values (d, 'cell', j || '구역', j) returning id into c;
      if i = 2 and j = 1 then first_cell := c; end if;
      people := 5 + ((i * 7 + j * 3) % 6);
      for k in 1..people loop
        seq := seq + 1;
        insert into core_person(name, phone_last4, category, status)
        values (fam[1 + seq % 10] || syl[1 + (seq * 7) % 15] || syl[1 + (seq * 11 + k) % 15],
          lpad(((seq * 37) % 10000)::text, 4, '0'),
          case when k = 1 then '구역장' when k = 2 then '부구역장' else '실원' end, 'active')
        returning id into p;
        insert into core_membership(person_id, org_unit_id, valid_from) values (p, c, date '2026-01-01');
      end loop;
    end loop;
  end loop;
  -- 동명이인 테스트용: 첫 구역에 같은 이름 둘
  insert into core_person(name, phone_last4, status) values ('동명가람', '1111', 'active') returning id into p;
  insert into core_membership(person_id, org_unit_id) values (p, first_cell);
  insert into core_person(name, phone_last4, status) values ('동명가람', '2222', 'active') returning id into p;
  insert into core_membership(person_id, org_unit_id) values (p, first_cell);

  insert into att_service_type(org_unit_id, name, weekday, allowed_modes, sort) values
    (bureau, '주일 대예배', 0, array['onsite','online'], 1),
    (bureau, '주일 5부', 0, array['onsite','online'], 2),
    (bureau, '금요성령대망회', 5, array['onsite','online'], 3);

  insert into core_staff(id, label, token_hash, pin_hash) values
    ('00000000-0000-0000-0000-00000000000a', '개발 관리자', encode(extensions.digest('dev-admin','sha256'),'hex'), extensions.crypt('1234', extensions.gen_salt('bf'))),
    ('00000000-0000-0000-0000-00000000000b', '개발 교구 서기', encode(extensions.digest('dev-clerk','sha256'),'hex'), extensions.crypt('1234', extensions.gen_salt('bf'))),
    ('00000000-0000-0000-0000-00000000000c', '개발 구역장', encode(extensions.digest('dev-leader','sha256'),'hex'), extensions.crypt('1234', extensions.gen_salt('bf'))),
    ('00000000-0000-0000-0000-00000000000d', '개발 타 선교부 서기', encode(extensions.digest('dev-mission','sha256'),'hex'), extensions.crypt('1234', extensions.gen_salt('bf'))),
    ('00000000-0000-0000-0000-00000000000e', '개발 국 목회자', encode(extensions.digest('dev-bureau','sha256'),'hex'), extensions.crypt('1234', extensions.gen_salt('bf')));
  insert into core_staff_role values
    ('00000000-0000-0000-0000-00000000000a', gospel, 'admin'),
    ('00000000-0000-0000-0000-00000000000b', first_district, 'clerk'),
    ('00000000-0000-0000-0000-00000000000c', first_cell, 'leader'),
    ('00000000-0000-0000-0000-00000000000d', (select id from core_org_unit where name = '프뉴마'), 'mission_clerk'),
    ('00000000-0000-0000-0000-00000000000e', bureau, 'pastor');

  insert into frm_event(id, org_unit_id, title, description, questions, capacity) values
    ('00000000-0000-0000-0000-0000000000e1', gospel, '성령대망회 차량 신청', '갈 때 이동수단과 귀가 하차 지역을 알려 주세요.',
     '[{"id":"go","type":"choice","label":"갈 때 이동수단","options":["교회 버스","자차","대중교통"],"required":true},
       {"id":"back","type":"choice","label":"귀가 하차 지역","options":["1호차 노선","2호차 노선","3호차 노선","하차 안 함"],"required":true}]', 120);
end $$;

-- 구분 목록 시드(설정 가능한 목록의 기본값)
insert into public.core_category(org_unit_id, name, sort)
select o.id, x.n, x.ord::int from public.core_org_unit o,
  unnest(array['구역장','부구역장','실장','부실장','실원','부부','커플','새가족','파송','미정착','교역자']) with ordinality as x(n, ord)
where o.kind = 'mission' and o.name = '가스펠';

-- 임기 시드(가짜 기수 이름)
insert into public.core_term(org_unit_id, name, starts_on)
select id, '29대', date '2026-01-04' from public.core_org_unit where kind = 'mission' and name = '가스펠';

-- 특별예배 종류(요일은 일요일로 두고 날짜를 골라 쓴다)
insert into public.att_service_type(org_unit_id, name, weekday, allowed_modes, sort)
select id, '특별예배', 0, array['onsite','online'], 4 from public.core_org_unit where kind = 'bureau';

-- 국 현장계수 입력용 개발 계정(토큰 dev-bureau-count, PIN 1234)
insert into public.core_staff(id, label, token_hash, pin_hash) values
  ('00000000-0000-0000-0000-00000000000f', '개발 국 서기', encode(extensions.digest('dev-bureau-count','sha256'),'hex'), extensions.crypt('1234', extensions.gen_salt('bf')));
insert into public.core_staff_role
select '00000000-0000-0000-0000-00000000000f', id, 'mission_clerk' from public.core_org_unit where kind = 'bureau';
