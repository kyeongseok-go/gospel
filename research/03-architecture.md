# 03. 백엔드·신원확인·내보내기 아키텍처 리서치 (2026-12-06 기준)

표기: [확인] = 이번 조사에서 공식/원문 페이지로 확인, [일반지식] = 문서 재확인 못 했으나 널리 알려진 사실, [미확인] = 확인 못 함.
참고: 조사 도중 Firecrawl 크레딧이 소진되어 일부 항목은 [일반지식]/[미확인]으로 남김.

## 1. 백엔드 후보 비교

| 항목 | A. Sheets + Apps Script | B. Supabase Free | C. Firebase Spark | D. Cloudflare Workers + D1 |
|---|---|---|---|---|
| 무료 한도 | 계정당 일일 쿼터. 스크립트 실행 6분/회, **동시 실행 30/사용자**, 스크립트당 1,000, URL Fetch 2만/일(개인계정), 트리거 총 90분/일 | DB 500MB/프로젝트, 무료 프로젝트 2개, MAU 5만, egress 5GB(+캐시 5GB), Edge Functions 50만/월, Realtime 동시 200 | Firestore 읽기 5만/일, 쓰기 2만/일, 삭제 2만/일, 저장 1GiB. 초과 시 과금이 아니라 차단. 결제수단 불필요 | Workers 10만 요청/일, CPU 10ms/호출. D1 읽기 500만 행/일, 쓰기 10만 행/일, 저장 5GB. 2026-09부터 한도 초과 시 하드 실패 |
| 비활성 정책 | 없음(단, 쿼터는 "예고 없이 변경 가능"이라 명시) | **7일간 활동 부족 시 자동 일시정지**. 1주 전 경고 메일. 정지 후 1년 내 복구 가능. 하루 몇 건 요청이면 보통 유지 | 없음 [일반지식] | 없음 [일반지식] |
| 100명 동시 쓰기 | 병목 가장 큼. 한도 초과 요청은 대기 없이 **실패**. 시트 쓰기 1건당 보통 수백 ms~수 초, 콜드스타트 있음 [일반지식]. LockService는 임계구역을 작게(재조회-검증-쓰기) 유지하고 tryLock+재시도 응답 권장 | Postgres라 100건 동시 INSERT는 문제없음 | 쓰기 100건 문제없음(일일 2만 쓰기 내) | 쓰기 100건 문제없음 |
| 정적 사이트 호출/CORS | 웹앱 `/exec`를 fetch. JSON 헤더 시 프리플라이트 실패하므로 `Content-Type: text/plain` POST + redirect follow, 응답은 ContentService JSON. 모바일 Chrome CORS 오류 사례 보고됨(커뮤니티) | supabase-js가 직접 호출, CORS 기본 허용 | Firebase JS SDK 직접 호출 | Workers에서 CORS 헤더 직접 설정 필요 |

출처:
- Apps Script 쿼터: https://developers.google.com/apps-script/guides/services/quotas (최종 갱신 2026-09-03)
- Apps Script 동시성/LockService 논의: https://discuss.google.dev/t/google-apps-script-web-app-scalability-and-concurrency-limits-for-100-simultaneous-users/406454
- Apps Script 웹앱 문서(doPost, 실행 주체 선택): https://developers.google.com/apps-script/guides/web
- Apps Script CORS 우회(text/plain, redirect follow): https://blog.greenflux.us/so-you-want-to-send-json-to-a-google-apps-script-web-app/ , https://stackoverflow.com/questions/53433938/how-do-i-allow-a-cors-requests-in-my-google-script
- Supabase 가격: https://supabase.com/pricing
- Supabase 일시정지: https://supabase.com/docs/guides/platform/free-project-pausing (2026-09-22 갱신)
- Firestore 무료 할당량: https://cloud.google.com/firestore/pricing , https://firebase.google.com/pricing
- D1 가격/한도: https://developers.cloudflare.com/d1/platform/pricing/ , https://developers.cloudflare.com/workers/platform/pricing/

### 후보별 메모
- **A**: 관리자가 시트를 직접 고치는 탈출구가 자연스럽다는 점이 최대 장점. 단점은 (1) 월요일 몰림 같은 버스트에서 실패, (2) 관리자가 시트를 손으로 고치다 행/열 구조를 깨는 사고, (3) 쿼터 변경 위험. 웹앱을 "나로 실행 / 모든 사용자" 로 배포해야 하며 배포 URL 관리가 필요. 완화책: 쓰기는 "append 전용 큐 시트"에 한 줄씩 추가, 읽기는 CacheService로 캐시, 폴링 금지.
- **B**: 가장 개발 친화적(SQL, RLS, 타입 생성). 일시정지는 주 1회 사용 앱이라 대개 피하지만, 방학·휴회기 대비 GitHub Actions cron으로 주 1~2회 가벼운 쿼리를 보내는 것이 안전. 이 우회가 약관상 허용인지는 [미확인]. 7일 기준의 정확한 임계 요청 수도 [미확인].
- **C**: 무료/비활성 정지 없음. 그러나 NoSQL이라 표 편집·집계·엑셀식 조회가 불편하고, 서버 없이 "이름+생일" 같은 커스텀 인증을 하려면 Cloud Functions(Blaze 결제수단 필요) [일반지식] 가 필요해 "결제 없음" 제약과 충돌.
- **D**: 무료·비정지, SQL 가능. 다만 인증·RLS가 없어 권한 로직을 Worker 코드로 직접 작성해야 하고, 콘솔에서 D1 생성/바인딩 설정 단계가 있음(wrangler CLI + API 토큰으로 자동화 가능 [일반지식]).
- **E (그 외)**: 상위 후보보다 나은 것은 못 찾음. Supabase 정지가 부담이면 D가 대안, "시트 탈출구"가 최우선이면 A. Google Sheets API 직접 호출(서비스계정)은 키를 프런트에 둘 수 없어 결국 서버 계층이 필요하므로 제외.

## 2. 신원 확인 방식 비교

| 방식 | 장점 | 단점/위험 |
|---|---|---|
| 이름+생년월일 4자리 | 가입 불필요, 청년부에 익숙 | 동명이인, 추측·무차대입이 쉬움(100~300명이면 4자리=10,000 조합, 같은 이름 내에서 매우 약함). 시도 횟수 제한·잠금 필수. 출석 같은 저위험 용도에만 적합 |
| 개인별 매직 링크(고유 토큰 URL, 카톡 개별 전송) | 입력 없음, 추측 불가(긴 랜덤 토큰), 분실 시 재발급 | 링크 유출=신원 도용, 최초 배포(300명 개별 링크) 운영 부담. 이메일 매직링크는 이메일 수집 필요 |
| 구역별 초대코드 | 배포 쉬움 | 신원이 아니라 소속만 확인. 공유되면 누구나 가입. 가입 후 이름 선택 단계 필요 |
| 카카오 로그인 | 한국 사용자에게 가장 친숙 | 정적 사이트에서 JS SDK/REST OAuth로 가능(백엔드 없이 토큰 수신은 가능하나 사용자 검증은 서버 필요, 세부 [미확인]). 닉네임은 일반 앱에서 기본 제공이지만, 이름·생일·전화번호 동의항목은 "추가 기능 신청(권한 심사)"이 필요하고 비즈 앱 전환 대상. 비즈 앱 전환은 사업자번호 없이 가능하다는 개인개발자 경로가 커뮤니티에 있으나 정책 변경 가능, [미확인] |
| 구글 로그인 | 설정 간단, Supabase/Firebase 기본 지원 | 청년부 일부가 구글 계정 사용을 꺼림, 이름 매칭 별도 필요 |

출처(카카오): https://developers.kakao.com/docs/ko/kakaologin/utilize , https://developers.kakao.com/docs/ko/kakaologin/prerequisite , https://developers.kakao.com/docs/ko/app-setting/app

**권장 신원 모델**: 사전 등록 명단(관리자가 시트/CSV로 업로드) + 1회 본인 확인(이름+생년월일4자리, 시도 제한) → 기기에 장기 세션 토큰 저장(재입력 방지). 리더·관리자는 추가로 개인 매직링크(또는 구글 로그인)로 승격. 카카오 로그인은 심사·비즈 전환 리스크 때문에 1차 범위에서 제외.

### 역할 권한 강제 방법
- **A**: Apps Script에서 모든 요청의 토큰→명단 시트 조회→역할 확인 후 처리. 프런트의 역할 판단은 신뢰 금지. 비밀(토큰 솔트 등)은 Script Properties에 보관. 역할은 시트 한 열이라 관리자가 직접 고칠 수 있음.
- **B**: Postgres RLS 정책으로 DB가 직접 강제. 구현안: 익명 로그인(anonymous sign-in) [일반지식, 이번에 문서 재확인 안 함] 후 `SECURITY DEFINER` RPC가 이름+생일을 검증해 `auth.uid()`를 member 행에 연결하고, RLS가 member.role 로 select/update 제한. 서비스 키는 프런트에 절대 두지 않음(anon key만).
- **C**: Security Rules 로 강제. 커스텀 신원은 Functions 필요(위 참고).
- **D**: Worker 코드에서 토큰 검증·역할 분기를 직접 구현(강제 장치는 코드 품질에 의존).

## 3. 개인정보보호법 최소 사항 (개요, 법률 자문 아님)

- 이름·연락처·생년월일을 받는 단체는 비영리·소규모여도 "개인정보처리자"로 법 적용 대상 [일반지식]. 
- **수집·이용 동의 시 반드시 고지**(법 제15조·제22조) [일반지식]: ① 수집·이용 목적 ② 수집 항목(필수/선택 구분) ③ 보유·이용 기간 ④ 동의 거부 권리와 거부 시 불이익. 개인정보위 예시 양식이 이 4가지를 표로 제시: https://www.privacy.go.kr/front/bbs/bbsView.do?bbsNo=BBSMSTR_000000000049&bbscttNo=20806
- **개인정보 처리방침 공개**(법 제30조): 홈페이지에 상시 게재, 미공개 시 과태료(최대 1천만 원) 기재. 작성지침(2026.4 개정): https://pipc.go.kr/np/cop/bbs/selectBoardArticle.do?bbsId=BS217&mCode=&nttId=12018 , 요약: https://privacynote.kr/articles/privacy-policy-required-items/ . 지침은 "등", "목적 달성 시" 같은 모호한 표현을 잘못된 사례로 지적하므로 기간은 구체적으로.
- **최소 수집**: 꼭 필요한 항목만(생년월일은 4자리 또는 월일만, 주민번호 수집 금지 [일반지식]). 교회 대상 가이드도 최소 수집을 최선의 방법으로 제시(기사 인용, 참고 수준).
- **보유기간 예시(권장 문구)**: "청년부 활동 종료 시 또는 탈퇴 요청 시까지, 매 학기/연도 말 갱신 확인 후 미활동자 파기". 파기 절차·방법과 열람·정정·삭제 요구 방법 명시.
- **안전조치**: 접근 권한 최소화(관리자만 전체 명단), 전송 구간 HTTPS, 내보낸 엑셀/이미지 파일 보관·공유 주의(카톡방 공유 시 연락처·생일 마스킹). 개인정보 보호책임자 지정 및 연락처 기재.
- 만 14세 미만 법정대리인 동의: 청년부 대상 아님.
- 종교 신념 정보는 민감정보 해석 여지가 있어 "교회 출석 여부" 수집 시 별도 동의 권장 [일반지식, 해석은 미확인].

## 4. 이미지/엑셀 내보내기

### PNG
| 방법 | 평가 |
|---|---|
| **html-to-image** (MIT) | 1순위 후보. DOM→SVG foreignObject→canvas. 최근 README에 WebKit 대응 옵션 `stabilizationAttempts`(첫 렌더가 빈 이미지로 나오는 Safari 현상 완화, 최대 10)와 `fontEmbedCSS`/`skipFonts` 가 문서화됨. iOS에서 "첫 호출 빈 이미지"는 오랜 이슈 |
| **modern-screenshot** | html-to-image 포크 계열, Safari 대응 개선을 표방 [일반지식]. 이번에 문서 재확인 실패 [미확인] |
| **satori** (JSON/JSX→SVG, 폰트 파일 직접 로드) | 브라우저 폰트 문제를 피함(폰트 바이너리를 직접 전달). 단, flexbox 기반 부분 CSS만 지원하고 표 레이아웃 불가 [일반지식]. 한글은 폰트 파일(수 MB)을 번들해야 해 번들 크기 부담 |
| **canvas 직접 그리기** | 가장 예측 가능(폰트·레이아웃 완전 통제)하나 표 그리기를 직접 구현. 명단 표는 규칙적이라 수백 줄로 가능 |
| html2canvas | iOS/Safari 커스텀 폰트·빈 이미지 이슈가 다수 이슈로 남아 있음: https://github.com/niklasvh/html2canvas/issues/1823 , https://github.com/niklasvh/html2canvas/issues/2424 → 비권장 |

출처: https://github.com/bubkoo/html-to-image

**iOS Safari 한글 폰트 주의**: 웹폰트는 시스템 폰트가 아니므로 캡처 시 SVG 안에 base64로 임베딩해야 하며, 한글 폰트는 용량이 커서 서브셋(사용 글리프만)이 현실적. 안전책: ① 폰트를 self-host(CORS 문제 회피) ② `document.fonts.ready` 대기 ③ `fontEmbedCSS` 로 미리 생성한 CSS 전달 ④ `stabilizationAttempts: 2~3` ⑤ 시스템 폰트(Apple SD Gothic Neo)만 쓰면 임베딩 불필요하나 안드로이드/PC와 모양이 달라짐 ⑥ 큰 이미지는 pixelRatio 2 이하(iOS canvas 면적 한도) [일반지식]. 실제 iOS 기기 검증은 자동화 어려워 사람 확인 필요 [미확인].
**권장**: 1차 html-to-image, 실패 시 표 전용 canvas 직접 그리기를 폴백으로.

### 엑셀
- **SheetJS CE**: Apache-2.0. npm 레지스트리의 `xlsx`는 0.18.5(2022-03)에서 멈췄고 알려진 취약점(프로토타입 오염, 0.19.3에서 수정)이 있음. 최신 0.20.3은 CDN tarball로 설치: `https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz`. 출처: https://docs.sheetjs.com/docs/getting-started/installation/frameworks/ , https://univer.ai/blog/10-best-spreadsheet-components-for-developers/ . 내보내기만(신뢰된 자체 데이터)이면 위험은 낮음. 에이전트가 `npm install xlsx` 로 구버전을 설치하지 않도록 지침에 명시.
- **ExcelJS**: MIT, 4.4.0(2023-10) 이후 릴리스 없음, 스타일(셀 색·너비) 지원이 좋음. 대안.
- 최소안: 서식이 필요 없으면 **CSV(UTF-8 BOM 포함)** 만으로 엑셀에서 한글이 열림. 라이브러리 0개.

## 5. 최종 추천

### 1안: B. Supabase Free (Postgres + RLS) + GitHub Pages
- 이유: 100명 동시 쓰기·집계·권한(RLS)이 DB 수준에서 해결, 무료, 무인 개발에 CLI/마이그레이션이 적합. "시트 탈출구"는 (a) Supabase 대시보드 Table Editor(표 형태 편집), (b) CSV 일괄 업로드/내려받기, (c) 관리자 화면의 "시트용 CSV/엑셀 내보내기" 버튼으로 대체. 
- 리스크: 7일 비활성 정지(→ 주간 cron 핑 + 경고 메일 수신 주소를 운영자로), 관리자가 시트처럼 직접 고치는 경험은 A보다 약함.
- **사람이 사전에 해둘 준비물**
  1. Supabase 계정 + 프로젝트 1개 생성(리전은 서울 `ap-northeast-2` 권장), DB 비밀번호
  2. Personal Access Token(CLI용), Project ref, anon(publishable) key 전달. service_role 키는 GitHub Secrets 에만 저장
  3. GitHub 저장소 + Pages 활성화(Source: GitHub Actions), 저장소 Secrets 등록 권한(에이전트가 `gh` 사용 가능하도록 토큰)
  4. 초기 명단 CSV(이름, 생년월일4자리, 구역, 역할) — 개인정보이므로 전달 경로 주의
  5. 관리자 5~20명 이메일/구글 계정 목록(관리자 승격용)
  6. 처리방침·동의문구 승인(법적 문구 검토 책임자 1명), 보호책임자 연락처
  7. 정지 경고 메일을 받을 운영자 이메일
  8. (선택) 한글 폰트 파일 라이선스 확인(예: Pretendard/Noto Sans KR, OFL)

### 차선: A. Google Sheets + Apps Script
- 이유: 현행 연장, 관리자가 시트에서 직접 수정 가능, 계정 1개(구글)로 끝.
- 리스크: 월요일 몰림 시 30 동시 실행 초과 실패, 지연, 쿼터 임의 변경. 완화: append-only 큐 시트, tryLock, 클라이언트 재시도(지수 백오프)+낙관적 UI, 캐시.
- **사람이 사전에 해둘 준비물**
  1. 전용 구글 계정(개인 계정과 분리, 가능하면 교회 공용 계정) 및 시트 생성
  2. Apps Script 프로젝트 생성 후 최초 1회 웹앱 배포(권한 승인 클릭은 사람만 가능): 실행 주체 "나", 액세스 "모든 사용자"
  3. 에이전트가 코드를 올릴 수 있도록 `clasp login` (로컬 1회 OAuth) 및 Apps Script API 사용 설정 [일반지식]
  4. 배포 ID(웹앱 /exec URL) 전달
  5. 초기 명단 시트, 관리자 목록, 동의문구 승인
  6. GitHub 저장소 + Pages 설정(1안과 동일)

### 무인 개발 시 공통 주의
- 신규 가입/콘솔 클릭 단계는 1안은 계정·프로젝트 생성·토큰 발급 3가지, 차선은 최초 배포 승인 1가지로 최소. 둘 다 이후는 CLI(`supabase`, `clasp`, `gh`)로 자동화 가능.
- 에이전트용 지침에 포함: ① `xlsx` 는 CDN tarball 로 설치 ② service 키/배포 비밀을 프런트 번들에 넣지 말 것 ③ iOS Safari 이미지 내보내기는 실기기 수동 검증 항목으로 표시.
