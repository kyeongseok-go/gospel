# 04. REA(reverse-engineer-anything)와 야간 웹앱 하네스 조사

조사일 2026-12-06. 읽기 전용. 원본은 HomeServer `~/.claude/skills/` (실제로는 사용자명 `eunsuk.ko128` 의 다른 맥이다. 문서 곳곳에 그 사람 경로가 박혀 있음).

## 1. REA 로 웹앱을 조사하는 절차

### 1-1. 전제
- 스킬(SKILL.md v49)은 **지침만 제공**한다. MCP 서버 등록, 분석 엔진 설치, 도구 추가는 하지 않는다. 도구가 세션에 없으면 별도 등록이 필요하다.
- 웹 타깃은 Ghidra/Hopper/JADX 같은 네이티브 엔진이 필요 없다. 필요한 것: Node/npm, 그리고 브라우저 실행 파일(launch 모드) 또는 CDP 포트가 열린 브라우저(connect 모드).
- 등록된 MCP 서버 이름은 `rea`, 실행은 npm 패키지 `rea-agents` 의 `scripts/rea.mjs mcp` (stdio).

### 1-2. 설치·등록 명령 (스킬 문서 그대로)
```bash
# 1) 진단(설정 변경 없음. npx 가 패키지를 내려받고 npm 캐시에 쓸 수는 있음)
npx -y rea-agents@6.8.0 doctor --client claude_code --json
# 2) 등록 계획(읽기 전용) - 경로·백업·변경 내용을 사용자에게 보여 주고 승인받는다
npx -y rea-agents@6.8.0 setup --client claude_code --dry-run --json
# 3) 승인 후 적용(번들 스킬도 같이 교체됨)
npx -y rea-agents@6.8.0 setup --client claude_code --yes
# 4) 클라이언트(Claude Code) 재시작 -> REA 도구가 실제로 보이는지 확인
```
- Hopper 설치는 `--install-hopper` 별도 옵션인데 웹 작업에는 불필요.
- `claude_code` 외 지원 클라이언트 ID: claude_desktop, codex, cursor, gemini_cli, windsurf 등. 모르면 `doctor --json`.
- 시작 실패/도구 안 보임 -> 재시작 1회 -> `rea doctor`. 같은 실패를 반복 호출하지 않는다.
- 스킬 문서에 `claude mcp add` 형태의 명령은 **없다**. 수동 등록은 "버전 고정한 rea-agents 로 stdio 등록"이라고만 적혀 있음.
- 설치 없이 쓰는 CLI 경로도 있다: `npx -y rea-agents@6.8.0 <명령>`. HAR 가 이미 있으면 `rea environment-build <capture.har> <dir>`.

### 1-3. 웹 타깃 도구와 순서
| 목적 | 도구 |
| --- | --- |
| 사용자가 이미 연 브라우저 페이지 보기(수동 관찰) | `list_browser_targets` -> `inspect_web_page` / `observe_web_session` |
| 에이전트가 직접 클릭·입력·이동 | `capture_browser_scenario` (선언한 actions 만 실행. connect 모드=loopback CDP endpoint+`target_id`, launch 모드=지정 실행 파일+임시 프로필) |
| 화면 픽셀 | `capture_web_screenshot` |
| 후속 | `observe_web_execution`, `inspect_web_event_listeners`, `compare_web_captures`, `discover_webmcp_tools`(목록만, 호출 안 함) |
| HAR/SAZ/qlog 오프라인 분석 | `inspect_web_network_capture` |
| JS 번들 정적 분석 | `analyze_javascript_application`(summary 먼저) -> `inspect_analysis_view` -> `trace_application_feature` |
| 결과 보존 | `export_evidence_bundle` |
| **AgentEnv 번들** | `inspect_web_page` -> `capture_browser_scenario` -> `inspect_analysis_view`(view.kind=`environment-coverage`) -> `export_environment_bundle` |

원칙: 요약부터(`detail: "summary"`), 같은 호출 반복 금지, 결론은 관찰/추론/미확인을 구분하고 Evidence ID 를 인용.

### 1-4. AgentEnv 번들 절차 (references/environments.md 요약)
AgentEnv = 한 번 녹화한 앱의 관찰 결과로 읽기를 답하고, 녹화에서 확인된 쓰기만 흉내 내는 MCP 도구 묶음 폴더. 실행 `agent-env run <folder>`.
1. 사전 조사: `inspect_web_page`(+`capture_web_screenshot`)로 로그인 폼 로케이터, 목록/수정 API 파악.
2. 시나리오 1회 녹화(`capture_browser_scenario`): `secrets`, `capture.network`(request_body/response_body/header_values), `actions`(fill/press/wait_for/request). **모든 step 에 `timeout_ms` 필수**(없으면 영원히 대기), `expected_status` 필수.
3. 읽기 2회 -> 쓰기(생성 2개, 매번 생성 직후 개별 조회+목록 조회) -> 수정 -> 삭제 -> 404 확인. 생성~첫 수정 사이 1.1초 이상 대기. 요청 60~160개 권장.
4. 모든 step `status: "completed"` 확인(로그인 실패 시 이후 전부 취소됨).
5. 커버리지 확인 후 withheld 쓰기는 최대 2회 재녹화, `side-effect`/`contradicted`/`body-unusable` 은 즉시 중단.
6. `export_environment_bundle`(absolute `output_directory`는 아직 없는 경로, localhost/IP 앱이면 `name` 필수). 사용자에게 보고: 서버 상태로 답하는 도구 수, 서빙되는/보류된 쓰기와 사유, 실행 명령. 번들엔 녹화 응답과 로컬 경로가 들어가니 `credential-named-members` 경고를 검토. **번들을 스스로 게시·공유하지 않는다.**

### 1-5. 로그인 필요 서비스 제약 / 금지·주의
- 녹화는 **사용자가 "일회용·시드용 인스턴스"라고 말한 곳에만**. 쓰기 스텝은 데이터를 만들고 지우므로 확인 없으면 쓰기 시나리오 전에 물어볼 것. REA 는 앱을 띄우거나 시드·초기화하지 않는다.
- 자격증명: 사용자가 지정한 **환경변수**를 `secrets`(`{secret_id, environment_variable}`)로 선언. REA MCP 서버를 띄운 환경에 그 변수가 있어야 한다. 채팅으로 비밀번호를 묻지 않는다. 짧은(8자 미만) 값은 마스킹되지 않음.
- 서버가 정한 ID 는 UI 로 만들고 상세 화면에서 읽기/수정/삭제를 녹화. 안 되면 쓰기는 미지원으로 보고(ID 추측·정리 불가능한 객체 생성 금지).
- request 스텝은 리다이렉트를 따르지 않고 시작 URL 과 같은 origin 만.
- 수동 관찰은 raw 헤더·쿠키·스토리지 값·WebSocket 본문을 기록하지 않는다. 클라이언트(Claude Code)의 승인 정책은 별개.
- **문서에 약관·ToS·저작권 언급은 없다.** 따라서 공개 서비스(출석체크/폼 빌더 SaaS)에 대해선 스킬이 아니라 우리가 판단해야 한다. 스킬의 취지상 "내 계정/내가 쓰기 권한 있는 일회용 인스턴스"가 안전선이고, 타사 운영 서비스에 가입·대량 요청·쓰기 녹화는 스킬 규범 밖이다(권고).
- 실무 결론: 가입 없이 보이는 공개 화면은 `inspect_web_page`/스크린샷 수동 관찰로 충분. AgentEnv 는 "백엔드 응답까지 재현"이 필요할 때만이고, 우리 목적(기능·UX 파악)에는 과하다.

## 2. 설치 현황

| 위치 | 결과 |
| --- | --- |
| 로컬 맥 `~/.claude/skills` | reverse-engineer-anything, overnight-webapp, gotechy-*, clone-website **없음**. (aside-browser, webapp-testing, orca-cli 등 있음) |
| 로컬 `claude mcp list` | claude.ai 커넥터들, canva 만. **rea 없음** |
| 로컬 `which rea` / `npm ls -g \| grep rea` | 둘 다 없음 |
| HomeServer `claude mcp list` | `rea` 등록됨, 연결 OK. 전역 npm(fnm node v24) 의 `rea-agents/scripts/rea.mjs mcp` 실행. `~/.claude.json` 에 rea-agents 문자열 1건(값 미기재). `rea` CLI 는 PATH 에 없음 |
| HomeServer 기타 | aside MCP, playwright MCP(`--extension`) 등록. (참고: `node -v` 결과 v22.23.2 는 HomeServer 쪽 값. 로컬 맥 Node 는 미확인) |

-> 로컬에서 REA 를 쓰려면 스킬 복사 + 1-2 의 doctor/setup 이 필요. 지금 상태로는 불가.

## 3. overnight-webapp

### 3-1. 구성 요약
HANDOFF.md(사람이 씀, 루프는 읽기만) + STATE.md(루프가 게이트마다 갱신) 두 파일이 전부. 루프 한 바퀴: STATE 읽기 -> 미체크 첫 게이트 -> 작업 -> 검증 명령 -> 통과 시 **커밋 1개** + STATE 체크(+숫자) + 로그 한 줄. 같은 게이트에서 2번 막히면 "막힌 것"에 적고 다음 독립 게이트로.
단계: 0 터 닦기 / 1 리서치 / 2 명세 / 3 뼈대+**첫 배포** / 4 기능 채우기 / 5 검증 / 6 실기기 점검 / 7 디자인 개편 / 8 마무리(아침 보고는 STATE.md 맨 위).

### 3-2. HANDOFF.template.md 전문 (assets/HANDOFF.template.md)
`````markdown
# HANDOFF — <앱 이름>

> 이 파일은 **읽기 전용**이다. 진행 상황은 `STATE.md` 에 쓴다.
> 작업 방식은 `/overnight-webapp` 스킬을 따른다. 단계와 게이트는 그 스킬의 `references/phases.md`.

## 한 줄

<누가 언제 어디서 무엇을 하려고 쓰는 앱인가. 한 문장.>

## 쓰는 사람과 상황

- 누가: <고경석. 배경·제약>
- 언제: <출퇴근 10분, 자기 전 5분 …>
- 어디서: <폰, 지하철, 네트워크 불안정>
- 성공했다는 뜻: <한 달 뒤에도 쓰고 있다 / 면접에서 막히지 않는다 — 측정 가능하게>

## 확정된 결정 (다시 논의하지 않는다)

| 무엇 | 결정 | 왜 |
| --- | --- | --- |
| 스택 | <> | <> |
| 저장 | <> | <> |
| 배포 | <> | <> |
| 네트워크 | <> | <> |

**바꾸고 싶어지면 바꾸지 말고 `STATE.md` 의 "사람이 결정해야 할 것"에 적는다.**

## 절대 하지 않는 것

- <가입·결제·API 키>
- <범위 밖 기능>
- <사실을 지어내는 것 — 근거 파일 지정>

## 핵심 흐름 (3단계에서 이것만 끝내도 아침에 쓸 수 있다)

1. <>
2. <>
3. <>

## 기능 (명세는 2단계에서 docs/FEATURES.md 로 옮긴다)

### A. <묶음>
- [ ] A1 <>

## 일부러 뺀 것

- <뺀 것> — <왜>

## 콘텐츠·데이터 원천

<사실의 출처 파일 경로. 지어내면 안 되는 것이 무엇인지.>

## 아침에 사람이 할 일

- <>
`````

### 3-3. 단계별 게이트 검증 명령
| 게이트 | 통과 조건 / 명령 |
| --- | --- |
| 0 | `pnpm build`; `pnpm test`(0개여도 성공 종료); `pnpm e2e`(빈 명세 성공); `curl -sI <배포주소> \| head -1` 이 200 |
| 1 | `research/` 파일 존재, 제품별 실제 본 화면 기록, 기능 후보마다 출처 제품명, 로그인/유료 벽 막힘 기록. 공통 상위 항목만 채택(한 묶음에만 나온 건 보류) |
| 2 | `docs/FEATURES.md` 에 기술결정 / 번호 체크리스트 / 루프 종료 조건 / 일부러 뺀 것 + 3단계 "핵심 흐름 하나" 명시, 항목-출처 연결 |
| 3 | `pnpm exec tsc -b`; `pnpm lint`(oxlint+토큰검사); `pnpm test`(쓰기 경로·순수 로직 커버 80%+); `pnpm e2e`(핵심 흐름+axe); 배포 주소 390x844 에서 핵심 흐름 클릭·콘솔 오류 없음; `node scripts/shoot.mjs <경로> <너비> <높이> <이름> <light\|dark>` 로 1440/768/390+다크 찍고 직접 열람 |
| 4 | 묶음마다 해당 테스트+`tsc -b`+`oxlint`, FEATURES `[x]`, `feat:` 커밋, 스크린샷 확인. 병렬 에이전트 동시 3개 이하, 공유 파일(types/store/tokens/package.json)은 수정 말고 보고에 요청 |
| 5 | 사다리: `tsc -b` -> `pnpm lint` -> `pnpm test` -> `pnpm e2e` -> 반응형(320/375/768/1024/1440 `scrollWidth-clientWidth`=0) -> axe 라이트/다크(+reduced-motion). `pnpm coverage` 임계(lines/functions/statements 80, branches 70)는 vite.config 에 고정. 44px 미만 터치 영역 목록+사유. 흔들린 테스트는 단독 3회 -> 전체 1회 -> 재현 안 되면 "재현 안 됨"까지 기록 |
| 6 | **배포본** 폰 크기로 빈 상태->생성->삭제->되돌리기, 오프라인 재방문, 콘솔·넘침 측정, PWA 브라우저 API 실동작 |
| 7 | 레퍼런스 `getComputedStyle` 전수 집계값을 `docs/DESIGN.md` 에 "본 것->가져온 것" 표로, 5단계 재통과, 전/후 스크린샷 열람 |
| 8 | FEATURES 현황 갱신, GUIDE.md, 메모리, 아침 보고(한 일/숫자/막힌 것/못 한 것/사람이 결정할 것) |
커밋 전 `/verify`(문서·테스트만 바뀐 커밋 제외). 체크박스에는 숫자를 같이 적는다.

### 3-4. traps.md 함정 요약
- git: `--no-verify` 절대 금지; git 명령과 `grep` 을 한 줄로 잇지 않기(훅이 `grep -n` 을 `commit -n` 으로 오인); 커밋은 한국어 conventional commits.
- Playwright: 실행 중 소스 수정 금지(webServer 가 그 순간 빌드); dev 서버가 아니라 `vite preview`(서비스 워커는 빌드에만); MCP 브라우저 "Extension connection timeout" 이면 저장소의 `@playwright/test` node 스크립트로 직접.
- 브라우저 조사: 가입·결제·무료체험 금지, 이미 로그인된 세션만(`/aside-browser`); 로그인 벽은 기록; `aside repl` 은 일회성(탭·const 유지 안 됨, 파일은 `~/.aside/u/0/sessions/<id>/` 격리); Firecrawl 크레딧 자주 소진 -> 로컬 Playwright 로 대체.
- 디자인: 수치 지어내지 말고 `getComputedStyle` 측정; 이름 바꾸면 깨지는 클래스는 프로젝트 메모리 "되돌리지 말 것" 확인; `prefers-reduced-motion` 블록 삭제 금지; `text-decoration-line` 은 전환 불가(색만 전환); 동심 반경 = 바깥 - 안쪽 여백.
- CSS 로드 순서: `main.tsx` 최상위 import 가 기능 CSS 보다 먼저 평가됨(공통 스타일 안 먹으면 확인).
- React: 렌더 중 setState 패턴은 버려질 렌더에서 계산한 값 자체를 state 에 담기.
- iOS 설치 PWA: SpeechRecognition(설치 웹앱에 없을 수 있음), speechSynthesis(제스처 필요·목록 지연), MediaRecorder(webm 미지원 -> audio/mp4), Notification(홈 화면 PWA 에서만), IndexedDB(사생활 보호 창에서 throw -> 전부 try/catch). 음원은 `say`+`afconvert` 로 빌드 때 생성(API 키 불필요).
- 배포: `scripts/deploy-pages.sh`(gh 토큰에 workflow 권한 없어 Actions 불가), 배포 후 번들 파일명으로 새 빌드 확인, 설치된 PWA 는 다시 열어야 갱신(아침 보고에 한 줄).
- 보고: 사용자에게 보이는 모든 글은 한국어(`~/.claude/hooks/korean_guard.py` 가 막음), 안 한 것을 했다고 쓰지 않기.

## 4. 공유 데이터(백엔드) 앱에 적용할 때 충돌하는 곳

기본값이 "서버 없음·계정 없음·혼자 쓰기"이므로 아래를 HANDOFF 의 "확정된 결정"에 **이유와 함께 덮어써야** 한다("바꿀 이유가 있을 때만 바꾸고 HANDOFF 에 적는다"는 SKILL.md 허용 조항).

| 충돌 위치 | 기본 서술 | 바꿔 적을 것 |
| --- | --- | --- |
| SKILL.md 서두·description | "혼자 쓸 웹앱" | 대상 사용자 다수·역할(관리자/일반)로 |
| SKILL.md "무엇을 고르지 말아야 하나" | 서버·계정·동기화 없음, Dexie(IndexedDB)만, JSON 백업 | 백엔드/DB/인증 선택과 근거. Dexie 는 오프라인 캐시 용도로 격하 |
| SKILL.md "네트워크가 필요한 기능을 핵심 흐름에 두지 않는다" | 오프라인 우선 | 공유 앱은 핵심 흐름이 네트워크 의존. 오프라인 정책(읽기만? 큐잉?) 명시 |
| SKILL.md "돈과 가입 / API 키가 필요한 설계 금지" | 가입·API 키 금지 | 백엔드 가입·키 발급은 불가피. 사람이 아침 전에 준비할 목록(계정, 키, 환경변수)으로 이동 |
| HANDOFF 템플릿 "네트워크", "절대 하지 않는 것" | 외부 연결 금지 전제 | 허용 엔드포인트, 비밀 관리 위치(저장소에 넣지 않기) |
| foundation.md ChangeSet/undo/다른 탭 알림/IndexedDB 영속화 | 로컬 단일 쓰기 경로 | 서버 영속·충돌 해결·동시 편집·낙관적 업데이트 롤백과 undo 의 관계 재정의 |
| foundation.md CSP `connect-src 'self'` | 외부 연결 차단으로 "오프라인 전용" 강제 | API 도메인 허용으로 변경(이 강제가 사라짐) |
| foundation.md/traps.md 배포 | GitHub Pages 정적 배포 | 백엔드 호스팅·마이그레이션·환경 분리. Pages 는 프런트만 |
| phases.md 0단계 | 빈 서버 없이 `pnpm build/test/e2e/curl` | 게이트 0 에 백엔드 기동·헬스체크 추가 |
| phases.md 3단계 | `src/dev/seed.ts` 가 로컬 샘플 데이터 | 서버 시드/테스트 DB 리셋 스크립트, 다중 사용자 시드 |
| verification.md E2E | `vite preview` 로 프런트만 | 백엔드 포함 기동 또는 모킹 전략, 다중 사용자 시나리오(권한, 동시 수정) |
| phases.md 6단계/템플릿 "아침에 할 일" | 배포 주소만 열면 됨 | 배포 비밀·DB 준비 등 사람이 해야 할 사전 작업, 실사용자 데이터 보호 |
| 누락된 항목(문서에 아예 없음) | - | 인증·권한, 입력 검증/보안, 개인정보(출석 데이터), 백업·복구. 게이트로 새로 추가해야 함 |
| 경로 하드코딩 | `/Users/eunsuk.ko128/workspace/todo-app`(godo) 를 복사 원본으로 사용 | 로컬 맥에 godo 가 없음. 설정 파일(vite.config.ts 등)과 AGENT_BRIEF/UI_BRIEF 를 어디서 구할지 결정 필요 |

## 5. 가져올 디렉터리와 크기 (HomeServer `~/.claude/skills/`, `du -sh`)

| 디렉터리 | 크기 | 용도 |
| --- | --- | --- |
| reverse-engineer-anything | 148K | REA 지침(웹 타깃은 SKILL.md + references/environments.md, runtime-observation.md, evidence-workflows.md) |
| overnight-webapp | 44K | 하네스 본체 |
| gotechy-dev | 136K | 선택. 파이프라인 런타임(lib/phases/config). OVERVIEW.md 만 읽어도 됨 |
| gotechy-feature | 8.0K | 선택. 기존 프로젝트 기능 추가 5단계(Analyze/Design/Build/Stabilize/Ship) |
| gotechy-gate | 4.0K | 선택. gotechy-dev/lib 에 의존 |
| clone-website | 16K | 선택. 사이트를 코드로 복제(우리 목적은 기능 파악이므로 비권장, 저작권 부담) |

최소 세트는 reverse-engineer-anything + overnight-webapp (약 192K). gotechy-* 는 gotechy-dev 의 shell lib 와 `yq`, `~/.claude/skills/gotechy-dev` 절대경로에 묶여 있어 단독 복사로는 동작 안 함(가져올 가치 낮음).
참고: 로컬에 `~/.claude/skills/synced` 가 있어 동기화 폴더일 수 있음(미확인).
복사 예: `ssh HomeServer 'cd ~/.claude/skills && tar cf - reverse-engineer-anything overnight-webapp' | tar xf - -C ~/.claude/skills`

## 6. 이번 과제에 대한 권고
1. 기능·UX 파악만이 목적이면 REA 의 AgentEnv 는 과잉. 공개 화면 수동 관찰(`inspect_web_page` + 스크린샷) 또는 기존 `/aside-browser`·firecrawl 로 충분. REA 를 쓸 때도 가입·쓰기 녹화는 피한다.
2. overnight-webapp 은 "혼자·무서버" 가정이 4번 표의 다수 지점에 박혀 있어, 공유 데이터 앱에는 HANDOFF 에서 스택·네트워크·테스트 게이트를 먼저 덮어쓴 변형본이 필요하다.
3. 스킬 안의 godo 저장소 경로와 한국 외 환경(`say`, `korean_guard.py`, `/verify`, gh 설정)은 이 맥에 없을 수 있어 가져온 뒤 치환해야 한다.
