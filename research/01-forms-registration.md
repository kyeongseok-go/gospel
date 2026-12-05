# 신청·취합 축 리서치 (폼/접수 제품 비교)

조사일: 2026-12-06. 웹 검색·공식 도움말 확인만 수행. 확인 못 한 것은 "미확인".
표기: [확인] = 공식 문서/도움말 본문에서 직접 확인, [2차] = 블로그/뉴스/검색 스니펫, [미확인] = 못 찾음.

## 0. 한눈에 결론

- 관리자 고통의 핵심은 "신청 변경 -> 집계 -> 명단 이미지 -> 공지"의 재작업이다. 조사한 제품 중 "명단/현황판 이미지" 자동 생성을 내장한 곳은 **확인하지 못했다**(전부 CSV/표/PDF까지). 이 부분이 우리 앱의 차별점이 될 수 있다.
- 폼 계열(구글폼, 타입폼, 탈리, 네이버폼, 왈라)은 "받는 것"까지, 행사 계열(Luma, PCO, B1, 온오프믹스)은 "정원/대기/취소/상태 관리"까지 한다. 청년부에는 **폼의 쉬움 + 행사 계열의 상태관리**가 맞다. 온오프믹스가 2026-08에 "구글폼처럼 쉬운데 정원·결제 되는 폼"을 낸 것이 정확히 같은 방향이다.

## 1. 제품별 "신청 -> 변경/취소 -> 집계 -> 내보내기" 기능

### Google Forms + Sheets (현재 사용 중)
- 응답자 본인 수정: 설정의 "Edit after submit" 켜면 수정 링크를 이메일(이메일 수집+응답 영수증 켠 경우) 또는 제출 완료 화면에 제공. 단 제출 완료 화면에서 링크를 못 복사하면 소유자는 Apps Script로만 되찾을 수 있고, 파일 첨부는 수정 불가. [확인: 구글 커뮤니티 제품전문가 답변] https://support.google.com/docs/thread/9968940/how-can-a-user-edit-their-response-in-google-forms-once-they-have-submitted-and-closed-the-form?hl=en
- 시트에서 고친 값은 폼 요약(Summary)에 반영되지 않음("데이터 무결성 원칙"이라 설계상 그렇다고 답변). [확인, 같은 URL]
- 마감: 날짜 또는 응답 수 기준 자동 마감 설명이 블로그에 있음 [2차] https://whatayarn.com/blog/google-forms-limit-number-of-responses . 공식 도움말 본문은 이번에 직접 확인하지 못함 [미확인].
- 새 응답 이메일 알림: 시트의 알림 규칙으로 가능 [2차] https://www.facebook.com/fb-answers/how-to-get-notification-for-google-form-responses/
- 대기자·방/조 배정·이미지 내보내기: 내장 없음 [미확인이지만 문서에서 못 찾음].

### Tally
- 제출 수 제한 후 자동 마감 [확인] https://tally.so/help/form-settings
- 같은 브라우저에서 이어쓰기("Save answers for later") [확인] https://tally.so/help/faq
- 한 질문당 한 페이지: 전용 토글은 없고 `/page`로 페이지 나눔 + 진행 바 [확인] https://tally.so/help/faq
- 내보내기: CSV, Google Sheets 연동, 개별 응답 PDF [확인] https://tally.so/help/faq
- 숨김 필드/URL 파라미터 미리채움(이름 등을 링크로 전달) [확인] https://tally.so/help/faq
- 링크 미리보기: 커버 이미지가 OG 이미지가 됨(무료), 완전 커스텀은 Pro [확인] https://tally.so/help/faq
- 제출 후 응답자 본인 수정, 대기자: [미확인].

### Typeform
- 한 번에 한 질문(대화형)과 이전 답 재사용(Recall information: 앞 답을 뒤 질문 문구에 삽입) [확인] https://www.typeform.com/developers/create/recall-information/ , https://www.eventtia.com/how-to-use-typeform-for-event-registration/
- 질문마다 응답 자동 저장(중도 이탈분 확보) [확인] https://help.typeform.com/hc/en-us/articles/50681134074132-Collect-answers-after-every-question
- 제출된 응답 수정은 **불가**, 스프레드시트로 받아 고치라는 안내 [확인: Typeform FAQ] https://help.typeform.com/hc/en-us/articles/360029423551-FAQ
- 정원/대기자 내장 여부: [미확인].

### Jotform
- 응답자 본인 수정: 자동응답 메일에 개인 수정 링크 포함 [확인] https://www.jotform.com/help/40-how-to-let-users-update-their-form-submissions-at-a-later-date/ (링크 분실 시 재발송이 어렵다는 사용자 질문이 같은 페이지에 있음)
- 제출 수/기한 제한 [확인] https://www.jotform.com/help/137-how-to-limit-submissions-in-a-form/
- 대기자: 전용 기능이 아니라 "정원 도달 시 에러 메시지에 대기자 폼 링크를 넣는" 우회 방식, 재고(Inventory) 위젯으로 옵션별 수량 제한 [2차: Jotform 커뮤니티 답변] https://www.jotform.com/answers/3697958-create-a-waiting-list-after-a-certain-number-of-submissions , https://www.jotform.com/answers/14537351-how-to-create-a-waitlist
- 표(Tables) 뷰로 필터/공유, CSV/Excel/PDF 내보내기 [확인] https://www.jotform.com/features/form-submissions-to-tables/ , https://www.jotform.com/features/export-submission-data/

### 네이버폼
- 응답자 본인 수정: 설문 설정 "답변 수정 허용" ON [확인] https://help.naver.com/service/30040/contents/22738?lang=ko
- 결과 엑셀 다운로드 [확인] https://help.naver.com/service/30040/contents/22795?lang=ko
- 정원 제한/대기자/방배정: [미확인] (이번 조사에서 도움말 확인 못 함).

### 왈라(Walla)
- 이벤트 폼(응답 현황 실시간 확인, 신청·참석 여부·사전등록), 체크인 폼(출석·현장 체크인) 용도를 공식 소개 [확인] https://home.walla.my/ko/
- 공유 URL/썸네일 커스터마이즈, 응답 데이터 암호화 강조 [확인, 같은 URL]
- 정원/대기자/본인 수정/내보내기 형식: [미확인].

### ONOFFMIX Form (온오프믹스, 2026-08 출시)
- **문항·선택지별 정원** 설정, 차면 해당 항목 자동 마감(시간대/프로그램별 정원에 적합) [2차: 뉴스] https://www.newstap.co.kr/news/articleView.html?idxno=332087
- 응답 도착 시 슬랙 실시간 알림, 유료 결제 내장, 응답이 참가자 명단에 자동 동기화, 응답 분기(멀티페이지), 동의/서명, CSV 내보내기 및 구글시트 실시간 연동 [2차, 같은 URL]
- 응답자 본인 수정/취소, 대기자: [미확인].
- 온오프믹스 일반 행사 시스템(정원·대기·명단 다운로드)과 이벤터스/페스타의 세부 기능은 공식 도움말을 확인 못 함 [미확인]. 이벤터스는 홈페이지만 확인 https://event-us.kr/

### Luma
- 정원 + Over-Capacity Waitlist, 승인제(approval), 대기자 개별/일괄 승인·거절 + 메시지 첨부, 게스트가 직접 대기 취소, **자동 승급은 없음(호스트가 수동 승인)** [확인] https://help.luma.com/p/waitlist
- 게스트 CSV: 이름/이메일/상태/티켓/결제/커스텀 질문 응답 포함, 정렬 순서 반영, 내보내기 시 이메일 인증코드 필요 [확인] https://help.luma.com/p/download-guest-csv
- CSV/이메일 목록 붙여넣기로 상태(Going/Not Going/Pending/Waitlist) 일괄 변경, 방송 메시지 [확인] https://help.luma.com/p/managing-your-guest-list
- 로그인 없이 등록 가능 여부: [미확인].

### Planning Center Registrations
- 대기자: 단순 신청(이름 미수집)과 상세 신청 모두 지원, 정원 도달 시 자동으로 대기, 자리 나면 대기자 전원에게 "자리 났다, 등록 링크" 메일 [확인/2차] https://help.planningcenter.com/en/139349-waitlist.html , https://www.planningcenter.com/blog/2024/08/add-people-to-waitlists-for-any-registrations-event
- 결제 내역 조회·환불 [확인] https://www.planningcenter.com/changelog/registrations/360038597253-improved-viewing-payments-and-issuing-refunds
- 응답자 본인 수정/취소, 내보내기 세부: [미확인].

### B1 Admin / ChurchApps (오픈소스 교회 앱, 요청 목록 외 참고)
- 명단 상태 4종(확정/보류/대기/취소) + 대기 순번, 필터 칩(상태/참가자 유형/미납/미응답 질문), 정원 진행 바 [확인] https://support.churchapps.org/docs/b1-admin/calendars/managing-registrations/
- **취소 시 대기 1순위 자동 승급 + 이메일**, 오프라인 신청자 수동 추가, 현재 필터 결과만 CSV 내보내기(현장 체크인 시트용), 미납 잔액 일괄 리마인드, 이벤트 리마인더 [확인, 같은 URL]
- 공유 링크 + QR코드 [확인, 같은 URL]
- ChurchSuite/Breeze의 이벤트 접수: 이번에 확인 못 함 [미확인].

### 캠프·수련회 전용 도구
- 다우오피스 "교회 수련회 조편성 관리 앱": 조 이름·조장·구호·조원 명단 관리, "교회 수련회 관리" 앱과 연동, 다우오피스 앱 템플릿 파일(.dwt)로 수동 등록, 문서 갱신은 6년 전 [확인] https://manual.daouoffice.co.kr/hc/ko/articles/900000737183-%EA%B5%90%ED%9A%8C-%EC%88%98%EB%A0%A8%ED%9A%8C-%EC%A1%B0%ED%8E%B8%EC%84%B1-%EA%B4%80%EB%A6%AC-%EC%95%B1
- 그 외 방배정/조편성 SaaS: 검색에서 발견 못 함 [미확인]. 국내 교회 캠프용 전용 접수 SaaS는 시장에 거의 없어 보이나 단정은 못 함.

### 에브리타임
- 투표/게시판/시간표의 구체 UX를 공식 자료로 확인하지 못함 [미확인]. 검색 결과는 일반 소개/후기 수준이고 학교 인증 후 익명 커뮤니티, 시간표 마법사가 핵심이라는 설명만 있음 [2차] https://gogumafarm.kr/ . 우리 앱에 줄 시사점은 확인된 사실이 아니라 가설로만 둔다: 대상이 정해진 소속 인증 커뮤니티라 "이름 입력/중복 확인"을 로그인이 대신하는 구조.

## 2. 응답자 쪽 "편하다" UX 패턴 (근거 있는 것만)

| 패턴 | 근거 | 상태 |
|---|---|---|
| 한 화면 한 질문 + 진행 바 | Typeform 기본 방식, Tally는 /page + progress bar | [확인] |
| 중도 이탈 대비 자동 저장/이어쓰기 | Typeform 질문마다 저장, Tally 같은 브라우저 이어쓰기 | [확인] |
| 앞 답을 뒤 질문에 재사용 | Typeform Recall information | [확인] |
| 링크로 정보 미리채움(이름/조 등) | Tally·Typeform hidden fields | [확인] |
| 제출 후 본인 수정 링크 | 구글폼, Jotform, 네이버폼 | [확인] |
| 카톡 공유 미리보기(썸네일/제목) | Tally 커버 이미지 = OG 이미지, 왈라 공유 URL 썸네일 설정. 카카오톡이 OG 태그를 읽는다는 것은 일반 지식이며 이번에 공식 확인은 안 함 | 제품측 [확인], 카톡 동작 [미확인] |
| 자리 났을 때 알림 | PCO 대기자 메일, B1 자동 승급 메일, Luma 승인 메일 | [확인] |
| 로그인 없이 신청 | 구글폼은 계정 제한을 안 걸면 가능, Luma/탈리 여부는 | [미확인] |
| 모바일 로딩 속도 | 온오프믹스가 "모바일 1.5초 로딩, 1초 제출"을 목표로 공개 | [2차] |

"이전 답 기억"(다음 행사 때 이름/연락처/조 자동 채움)은 조사한 제품 중 응답자 쪽에서 제공하는 곳을 못 찾았다 [미확인]. 계정 또는 기기 기억이 필요한 기능이라 우리가 직접 설계해야 할 영역이다.

## 3. 청년부(100~300명) 기능 후보 분류

| 기능 | 분류 | 근거 한 줄 |
|---|---|---|
| 응답자 본인 수정/취소 링크(로그인 없이) | **must** | 관리자 재작업의 최대 원인이 "변경 대응"이고, 구글폼은 링크 분실 시 복구가 어렵다 |
| 실시간 집계(총원, 그룹/조별, 미응답자) | **must** | 신청 변경마다 수작업 집계를 없애는 것이 이번 과제의 핵심 |
| 명단/현황판을 이미지로 즉시 출력(카톡 공유용) | **must** | 조사한 제품 어디에도 내장 근거가 없어 차별점이면서 관리자 요구 1순위 |
| 표 보기 + CSV/엑셀 내보내기 | **must** | 모든 제품이 제공하는 기본값이며 편집/이관의 안전망 |
| 마감일 + 정원 자동 마감 | **must** | Tally, Jotform, Luma, B1, 온오프믹스 모두 제공 |
| 카톡 공유 링크 미리보기(OG 이미지/제목) | **must** | 청년부 배포 채널이 카톡이고, Tally/왈라도 이를 기능으로 제공 |
| 누가 신청/미신청인지 명단 대조(기존 멤버 목록 기준) | **must** | 취합의 실제 요구는 "누가 아직 안 냈나"; 구현은 우리 멤버 DB가 있어 가능(제품 근거는 B1 "미응답" 필터 정도) |
| 대기자 + 취소 시 자동 승급 | nice | 100~300명 수련회는 정원 초과가 간헐적; B1은 자동, Luma/PCO는 수동 승인/링크 |
| 회비 납부 체크(수동 체크박스, 미납 필터) | nice | 결제 연동은 과하지만 "입금 확인" 수작업 표시는 B1/캠프 연차보고서 수준의 실제 업무 |
| 조건부 질문(분기) | nice | 숙박/당일, 차량 여부 등에서 유용; 구글폼도 섹션 분기 가능 |
| 방/조 배정 화면 | nice | 수련회 때만 필요; 전용 SaaS가 시장에 거의 없어 직접 가치 있음 |
| 새 신청/취소 알림(관리자에게 푸시/카톡/슬랙) | nice | 온오프믹스 슬랙 알림, B1 이메일 모두 반복 확인 부담을 줄임 |
| 이어쓰기/질문별 자동 저장 | nice | 청년부 폼은 짧아 이탈 손실이 작음 |
| 이전 답 기억(재신청 시 자동 채움) | nice | 제품 근거는 없으나 청년부는 같은 인원이 반복 신청해 체감 효과가 큼(가설) |
| 한 화면 한 질문 UI | nice | 문항 수가 적으면 한 화면 폼이 더 빠르다 |
| 온라인 결제/PG, 환불 | **skip** | 청년부는 계좌이체가 관행, 연동·정산 책임이 커짐(PCO/Luma/Jotform은 제공하나 규모 대비 과잉) |
| QR 체크인/티켓 발급 | skip | 100~300명 교회 행사는 명단 대조로 충분(Luma/PCO는 제공) |
| 승인제(관리자 승인 후 확정) | skip | 대상이 이미 소속된 청년부라 불필요 |
| 다국어, 팀 권한 세분화, 2FA | skip | 총무 몇 명이 쓰는 규모 |
| 자유 레이아웃 폼 빌더/AI 폼 생성 | skip | 고정된 서식 몇 개로 충분(왈라는 AI 폼 생성을 홍보 중) |

## 4. 구글폼+시트가 구조적으로 못 하는 것 (5개 이내)

1. **응답을 "상태 있는 신청 레코드"로 못 다룬다**: 취소/대기/확정 상태, 같은 사람의 중복 신청 병합이 없다. 수정은 가능하나 시트에서 고친 값이 폼 요약에 반영되지 않아 두 곳이 어긋난다. [확인: 위 구글 커뮤니티 답변]
2. **응답자 수정 링크의 관리 불가**: 링크가 이메일/완료 화면에만 있고, 분실 시 소유자는 Apps Script로 복구해야 한다. 또한 파일 첨부는 수정 불가. [확인]
3. **옵션별 정원·대기자·자동 승급이 없다**: 정원 제한이 있어도 폼 전체 단위이고 대기 개념은 없다. (옵션별 정원은 온오프믹스 Form이 새로 내세운 차별 기능이라는 점이 반대 증거) [2차, 구글폼 쪽은 공식 확인 못 함]
4. **명단을 "보기 좋은 결과물"로 못 낸다**: 응답 요약 차트와 시트까지만 있고, 현황판/명단 이미지 생성은 내장되어 있지 않다(미확인 수준이나 문서에서 근거를 못 찾음). 변경마다 수작업이 되는 원인.
5. **신청자 신원/소속 연결이 없다**: 이름 텍스트 입력이라 동명이인·오타·미신청자 대조를 사람이 한다. 기존 멤버 DB와 연결해 "아직 안 낸 사람"을 뽑는 것은 폼 도구 단독으로 안 된다. (구조적 한계에 대한 판단이며 구글 공식 문구는 아님)

## 5. 이번 조사의 한계

- 공식 도움말을 본문까지 읽은 곳: Luma, B1(ChurchApps), Tally FAQ, 구글 커뮤니티 답변, 다우오피스 앱, 왈라 홈. 나머지는 검색 스니펫 또는 뉴스 수준.
- 미확인 항목: 네이버폼 정원 기능, 왈라 정원/수정, 이벤터스/페스타 기능, ChurchSuite/Breeze, 에브리타임 투표 UX, 구글폼 응답 수 제한의 공식 문서, 카톡 미리보기의 제품별 실제 렌더, Luma/Tally의 로그인 없는 신청.
- 후속 제안(코드 아님): 위 미확인 중 설계에 영향이 큰 것(네이버폼·왈라의 정원 기능, Luma 비로그인 등록)은 직접 계정을 만들어 5분씩 눌러보는 것이 가장 빠르다.
