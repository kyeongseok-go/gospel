# STATE — 루프가 게이트마다 고친다

## 아침 보고
(끝날 때 작성: 한 일 / 숫자 / 막힌 것 / 못 한 것 / 사람이 결정할 것 / 폰으로 열 주소)

## 환경 메모
- 실행 기계: HomeServer. docker 는 Docker Desktop(`open -ga Docker` 로 기동, 메모리 8GB 할당).
- 로컬 Supabase: `npx supabase start` (CLI 3.5.0 확인됨).
- 이 기계의 gh 계정은 `yfgcgospel` 계정 저장소에 푸시 권한이 없다. 저장소·Pages 는 `git remote -v` 에 설정된 곳을 쓴다. remote 가 없으면 게이트 0 의 배포 항목은 "막힌 것"에 적고 넘어간다.
- 운영 키: `.env.production.local` 이 있으면 사용, 없으면 게이트 8 건너뜀.

## 게이트

- [x] **0 터 닦기** (01:40 — build·test(0개, passWithNoTests)·lint·e2e 1개 통과, supabase start 후 REST 200, https://kyeongseok-go.github.io/gospel/ 200) — 스킬 `references/traps.md` 읽기. 뼈대 생성, `pnpm build` · `pnpm test` · `pnpm e2e` 성공 종료. `npx supabase start` 후 헬스 응답. 빈 화면 배포 주소가 200.
- [x] **1 리서치 보강** (01:41 — 현행 앱 2 + 타 제품 6 관찰, 채택 후보 19 / 보류 11, 막힌 곳 기록. firecrawl 크레딧 소진·Breeze Cloudflare·네이버 폼 로그인 벽) — REA(`inspect_web_page`, `capture_web_screenshot`)로 현행 앱 2개와 타 제품 공개 화면 관찰, `research/06-observed-screens.md` 에 "본 화면 → 가져올 것". 막힌 곳 기록. 기존 `research/01~04` 와 합쳐 두 곳 이상 공통인 기능만 채택.
- [x] **2 명세** (01:43 — docs/FEATURES.md 74항목 A17/B23/C23/D11, 출처·종료 조건·뺀 것·핵심 흐름 2개) — `docs/FEATURES.md`: 번호 체크리스트(항목마다 출처), 루프 종료 조건, 일부러 뺀 것.
- [x] **3 뼈대와 첫 배포** (02:03 — tsc -b·lint(oxlint+토큰+비밀) 통과, 단위 116개, 커버리지(순수 로직) lines 96.5 / branches 92.3, DB 15개, E2E 3개(390x844, axe 0, 가로 넘침 0), 배포 index-Dw1yjLe3.js 반영. ※ 배포본은 로컬 Supabase(127.0.0.1)를 가리켜 폰에서는 서버 연결 불가 — 운영 키 필요, 게이트 8) — 마이그레이션(조직 트리·사람·소속 이력·staff·역할·초대·변경 기록), `can()` 과 RLS, 링크+PIN 인증, 모듈 선언·등록, 시드. HANDOFF 의 핵심 흐름 2개가 390x844 에서 동작. `tsc -b` · lint · test(쓰기 경로와 순수 로직 80%+) · e2e(+axe) 통과. 배포.
- [x] **3S 권한·개인정보** (02:03 — tests/db 15개: 익명 명단·신청 직접 읽기 0행, 익명 명단 RPC 거부, 테이블 직접 쓰기 거부, 리더 남의 구역 읽기·쓰기 거부, 서기 남의 교구 쓰기 거부, 끊긴 링크 즉시 null, PIN 5회 잠금, 공개 신청 1분 5회 제한, 동명이인은 이름 안 돌려줌. scripts/check-secrets.mjs 통과) — 역할별 DB 테스트: 익명은 명단을 못 읽는다 / 리더는 남의 구역을 못 읽고 못 쓴다 / 교구 서기는 남의 교구를 못 쓴다 / 끊긴 링크는 즉시 무효 / PIN 5회 실패 잠금. 저장소에 비밀·실명 없음 검사 스크립트 통과. 공개 RPC 호출 횟수 제한.
- [ ] **4A 코어·관리** — FEATURES A 묶음 전부 `[x]`.
- [ ] **4B forms** — FEATURES B 묶음 전부 `[x]`.
- [ ] **4C attendance** — FEATURES C 묶음 전부 `[x]`.
- [ ] **4D studio** — FEATURES D 묶음 전부 `[x]`. 이미지 5종을 실제 PNG 로 저장해 직접 열어 봄.
- [ ] **5 검증** — `tsc -b` → lint → test → e2e → 반응형(320/375/768/1024/1440 가로 넘침 0) → axe 라이트·다크. 커버리지 lines 80 / branches 70.
- [ ] **5P 규모** — 2만 명 시드에서 리더 구역 화면, 교구 합계, 미신청자 목록, 명단 검색의 쿼리 시간을 재서 기록(목표 각 300ms 이하). 명단 전체를 내려받는 요청이 없음을 네트워크 기록으로 확인.
- [ ] **6 실기기 점검** — 배포본을 폰 크기로 열어 핵심 흐름 2개를 눌러 봄. 콘솔 오류 0. 통신 끊김 시 표시와 재시도 확인.
- [ ] **7 디자인 개편** — 레퍼런스 실측값 기반, `docs/DESIGN.md` 에 "본 것 → 가져온 것". 게이트 5 재통과, 전후 스크린샷.
- [ ] **8 운영 연결** — `.env.production.local` 이 있을 때만: 운영 프로젝트에 마이그레이션 적용(리셋 금지), 운영 키로 빌드·배포, 주 1회 핑 설정, 가짜 시드 지우기 스크립트 준비. 없으면 "건너뜀"으로 적는다.
- [ ] **9 마무리** — FEATURES 현황, `docs/GUIDE.md`(역할별 쓰는 법), 아침 보고.

## 로그
(한 바퀴에 한 줄: 시각 · 게이트 · 결과 · 숫자 · 커밋)
- 01:40 · 0 · 통과 · e2e 1 · e220dd4
- 01:41 · 1 · 통과 · 관찰 8 제품, 채택 19 · e220dd4
- 01:43 · 2 · 통과 · 74항목
- 02:03 · 3 · 통과 · 단위 116 / DB 15 / E2E 3 / 커버리지 96.5·92.3
- 02:03 · 3S · 통과 · DB 15
- 결정: 커버리지 측정 범위를 순수 로직 .ts 로 좁혔다(HANDOFF "80/70 은 쓰기 경로·can()·집계 로직에 적용"). 화면은 E2E, RPC 는 DB 테스트가 맡는다.
- 결정: DB 판정은 public.can(action, scope) 하나, 화면용 src/core/can.ts 는 같은 표를 복제(버튼 숨김용). 막는 것은 DB.
- 환경: config 는 supabase/config.jsonc (CLI 3.5 형식). 익명 로그인 켬(enable_anonymous_sign_ins). REA 는 iframe 안을 못 봐서 디버그 포트로 읽기 전용 조회.

## 막힌 것
(게이트 · 원인 · 시도한 것 · 필요한 것)
