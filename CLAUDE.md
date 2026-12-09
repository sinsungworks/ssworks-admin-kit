# CLAUDE.md

이 파일은 Claude Code 가 이 저장소를 다룰 때 참고하는 가이드입니다.

> **처음 들어온 세션은 `docs/HANDOFF.md` 부터 읽는다.** 지금 상태, 첫 세션에서 할 일, 현재 플랜이 거기 있다.

## 이 저장소가 무엇인가

관리자 페이지 공통 코드를 npm 패키지로 꺼낸 **pnpm 모노레포**다. 소비자는 신규 웹 서비스의 관리자 앱(Vue 3 + Vuetify 4 SPA)과 API(NestJS + Kysely)다. 네 참조 프로젝트(kim5257-crm-v5 · ssworks-axion-admin · ssworks-gise-home · hangang-home)에 복사-수정으로 퍼져 있던 코드가 출처다.

| 경로                    | 패키지                  | 성격                                                                                                                                                                                                                                      |
| ----------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/admin-shared` | `@ssworks/admin-shared` | 프레임워크 무의존. 브라우저·NestJS 양쪽이 import 한다                                                                                                                                                                                     |
| `packages/admin-ui`     | `@ssworks/admin-ui`     | Vue 3 + Vuetify 4 컴포넌트·composable. vue·vuetify 는 peer                                                                                                                                                                                |
| `packages/admin-server` | `@ssworks/admin-server` | NestJS 12 모듈 (Phase 2 완료 — 2a 기반 · 2b 인증 · 2c 세션 · 감사 · 2d 역할 · 사용자 · 2e-1 팀 · 2d-3 계정 정리 · 2e-2 약관 · 2f-1 IP 접근 제어 · 2f-2a 인증 경로 · 2f-2b 첫 발행 준비 · 0.4.1 첫 발행 · 2h 이미지 업로드 · IP 확장 범위) |
| `docs/`                 | —                       | 검토·Phase 0 대조 보고. **설계 근거는 코드 주석과 이 폴더에 있다**                                                                                                                                                                        |

## 명령어

```bash
pnpm install
pnpm check                              # lint → typecheck → test → build → check:dts
pnpm check:dts                          # 발행 d.ts 를 skipLibCheck: false 로(admin-shared · admin-server — build 뒤)
pnpm test / pnpm test:watch             # vitest (워크스페이스 전체)
pnpm --filter @ssworks/admin-ui test    # 패키지 하나
pnpm lint:fix && pnpm format
pnpm db:test:up && pnpm test:db         # 실 MariaDB 11.4(33306)
pnpm db:test:up:12.3                    # 실 MariaDB 12.3(33307) — 아래 한 줄로 돌린다
ADMIN_TEST_DB_URL=mariadb://root:admin-kit-test@127.0.0.1:33307 pnpm test:db   # PowerShell: $env:ADMIN_TEST_DB_URL='…'; pnpm test:db
pnpm changeset                          # 공개 API 변경 시 반드시
```

`admin-ui` 는 `@ssworks/admin-shared` 를 **`dist/` 로** import 한다(소스가 아니다). 그래서 root `prepare` 가 `pnpm install` 직후 admin-shared 를 빌드한다 — 없으면 새 체크아웃·CI 에서 typecheck·test 가 "Cannot find module" 로 깨진다. **admin-shared 를 고친 뒤에는 `pnpm --filter @ssworks/admin-shared build` 를 다시 돌려야** admin-ui 쪽에 보인다. `check:dts` 는 발행 d.ts 를 쓰는 쪽처럼 검사한다 — admin-shared 는 DOM lib(브라우저 소비자), admin-server 는 @types/node(Node 소비자). admin-ui 는 Vuetify d.ts 가 skipLibCheck: false 에서 깨져 넣지 않는다.

## 실행 환경

이 저장소는 **Windows(주 작업 PC) 와 Linux(CI · Cowork 컨테이너) 양쪽**에서 개발한다.

- **크로스 플랫폼 도구 우선**: `pnpm`·`node`·`npx`·vitest 처럼 양쪽에서 같은 명령을 쓴다. `rm`·`cp`·`mv`·`cat`·`grep`·`find`·`touch` 같은 Unix 명령 대신 전용 도구(Glob · Grep · Read · Edit · Write)를 쓴다.
- **`/dev/null` 금지 (CRITICAL)**: Windows 에서 `> /dev/null`·`2>/dev/null` 은 출력을 버리지 않고 작업 디렉터리에 **`NUL` 이라는 실제 파일**을 만든다. 출력 억제 자체를 피한다. 저장소 루트에 `NUL` 이 보이면 그 결과이니 지운다(`.gitignore` 에 올려 두었다).
- **개행은 LF**: `.gitattributes` 가 `eol=lf` 를 강제한다. 파일을 python 등으로 다시 쓰지 않는다(개행이 뒤집힌다). prettier `--check` 가 체크아웃 직후 빨갛다면 `git add --renormalize .`.
- **npm 스크립트의 글롭·인용부호**: Windows `cmd.exe` 는 작은따옴표를 인용부호로 보지 않는다. `package.json` scripts 에 `'./packages/*'` 같은 글롭을 넣지 않는다 — `pnpm -r` 로 충분하다.
- 참조 프로젝트는 이 저장소의 **형제 폴더**다: `../hangang-home` · `../ssworks-gise-home` · `../ssworks-axion-admin` · `../kim5257-crm-v5` · `../kim5257-project-template`. 읽기만 한다 — 그쪽 파일을 고치지 않는다.

## Claude Code 도구

- `.claude/settings.json`: 저장소 공용 허용 목록. `pnpm`·`git`(push 제외)·`vitest` 는 묻지 않는다. **`git push` · `pnpm release` · `npm publish` 는 거부** — 발행은 release 워크플로, push 는 사람이.
- `/check` — `pnpm check` 를 돌리고 실패만 요약. `/port <참조 파일>` — 참조 프로젝트 파일을 패키지 규약으로 옮기는 절차. `/smoke` — 패킹 tarball 을 임시 소비 앱에서 typecheck·build.
- 플랜·스펙은 superpowers 규약으로 `docs/superpowers/{plans,specs}/YYYY-MM-DD-<name>.md` 에 둔다. 플랜은 `executing-plans` 또는 `subagent-driven-development` 로 Task 단위로 실행한다.
- 커밋 메시지: 한국어 conventional commits(`feat(admin-ui): …`), 끝 줄 `Co-Authored-By: Claude <noreply@anthropic.com>`.

## 패키지 경계 — 무엇을 어디에 두는가

- **A (패키지)**: 프로젝트마다 **같아야 하는 것**. 레이아웃 프리미티브, 다이얼로그, 표, 토스트, 권한 판정, 가드, 인증 서비스, 조직 모듈.
- **B (템플릿 — 이 저장소 밖, `kim5257-project-template` `preset/admin`)**: 프로젝트마다 **달라야 마땅한 것**. 테마 색, 메뉴, 권한 카탈로그 내용, 페이지 조립, `main.ts`, `App.vue`, `RouteMeta` 증강.
- **X (제외)**: 특정 프로젝트 도메인(CRM 스케줄, axion 파트너, gise 참석자 …).

의심되면 **B 로 내린다.** 네 프로젝트 요구를 전부 옵션으로 흡수하려 들지 않는다 (`docs/01-phase0.md` §5 리스크).

## 코드 규약

### 공통

- 포맷: prettier — 세미콜론 없음, 작은따옴표, 100자, `vueIndentScriptAndStyle`. `pnpm format` 으로 맞춘다.
- import 는 `import type` 을 분리한다(eslint `consistent-type-imports`). 단 `admin-server/src` 는 NestJS DI 메타데이터 때문에 예외.
- 내부 상대 import 는 `.js` 확장자를 쓴다(`./data-table.js`). `.vue` 는 그대로.
- `console.log` 금지(라이브러리가 소비자 콘솔을 더럽힌다). `warn`·`error` 만.
- 정본에서 가져온 파일은 머리 주석에 **출처**(`정본: hangang-home apps/admin/src/...`)와 **바꾼 점**을 적는다. 네 프로젝트가 그렇게 해 왔고, 그 주석이 이 저장소의 설계 기록이다.
- `🔴` 로 시작하는 주석은 "지우면 사고가 나는 이유" 다. 코드를 바꿀 때 그 주석이 아직 참인지 먼저 본다.

### `@ssworks/admin-shared`

- `vue`·`vuetify`·`@nestjs/*`·`node:*`·`axios` 를 import 하지 않는다 (eslint 가 막는다).
- 카탈로그(권한·에러 코드·scope)는 **팩토리**로 제공하고 내용은 소비자가 넘긴다. 패키지가 권한 키를 하드코딩하지 않는다.
- 결정된 프로토콜(`docs/01-phase0.md` §4): 응답 봉투 `{success, data}` / `{success:false, code, message, details?}`, bigint 는 `"BigInt(n)"` 래퍼, 쓰기 보호는 revision 기본·재인증 옵션, 권한 가드 fail-closed, 빈 권한 인자는 false.

### `@ssworks/admin-ui`

- SFC 는 **Vuetify 컴포넌트를 `vuetify/components` 에서 명시 import** 한다. 소비자의 auto-import 에 기대지 않는다.
- 스타일은 순수 CSS `<style scoped>` (sass 없음). 빌드하면 `dist/style.css` 하나로 모인다.
- 전역 CSS(`vuetify/styles`, `@mdi/font`)는 패키지가 import 하지 않는다 — 소비자의 `plugins/vuetify.ts` 몫.
- 스토어·라우터를 import 하지 않는다. 필요한 것은 props·provide/inject·게터 주입으로 받는다(`createUsePermission(granted)` · `createToast()`).
- `v-model` 은 기본 `modelValue` 하나. `v-model:show` 같은 이름 있는 모델은 쓰지 않는다(페이지·정렬 같은 복수 모델은 예외).
- `:loading` 은 클릭을 안 막는다. 제출 버튼은 항상 `:disabled` 와 한 벌이다.
- Boolean prop 에 `undefined` 기본값을 주지 않는다(Vue 가 false 로 캐스팅한다). 3상태가 필요하면 `boolean | 'auto'` 처럼 문자열을 섞는다.
- 테스트: `src/**/*.test.ts`. DOM 이 필요하면 파일 머리에 `// @vitest-environment happy-dom`. 오버레이(VDialog·VSnackbar)를 여는 테스트는 `installVisualViewport()` 를 모듈 최상단에서 부른다. 색·높이는 못 잰다 — 구조·클래스·문구·속성을 잰다. 테스트 전용 `data-testid` 를 심지 않는다 — 사람이 읽는 글자와 `name` 으로 찾는다.
- 브라우저 `prompt` · `confirm` · `alert` 를 쓰지 않는다 — 묻는 것은 `BaseDialog` · 킷 확인 창(`createConfirm`). 예외는 `useDirtyGuard` 가 킷 확인 창이 없을 때 `window.confirm` 으로 폴백하는 것 하나다. `MarkdownEditor` 는 TipTap 이고 값은 Markdown 이다 — 렌더(`renderMarkdown`)를 편집기에 맞추지 않고 편집기(`editor-markdown.ts` 어댑터)를 렌더에 맞춘다. 어댑터를 고치면 왕복 테스트의 오라클 넷(렌더 동일 · 구조 · 4회 왕복 · `doc.check()`)이 지킨다. 소스에 U+00A0 같은 특수 공백을 글자 그대로 적지 않는다(`String.fromCharCode`).
- 그림 첨부는 저장 시점이다 — 편집기는 `blob:` 만 넣고 `useImageAttachments().commit` 이 올린다. 🔴 commit 은 되돌림(remove)을 기다리지 않고 원래 예외를 곧바로 다시 던진다 — 기다리면 `ApiError.handled` 계약(한 매크로태스크)이 깨져 useWriteFlow 가 처리한 오류가 전역 토스트로도 뜬다. 업로드 실패 문구는 새 오류를 만들지 않고 같은 ApiError 의 message 를 바꾼다(503 은 서버가 가린다 — `api/upload-errors.ts`). 편집기의 ProseMirror props 는 `viewProps()` 한 벌(만들 때 · readonly · label)이고, 파일 끌어 놓기는 `handleDOMEvents.drop` 이다(`handleDrop` 은 놓은 자리를 못 찾으면 불리지 않아 브라우저가 파일을 연다). `dispose()` 뒤 `commit` 은 던진다(해제된 `blob:` 을 서버에 그대로 저장하지 않게) · 진행 중 commit 은 끝까지 가고 주소는 한 번씩만 해제한다. 서식 모드에서 한 번도 포커스를 받지 않은 편집기는 최상위 맨 끝(`doc.content.size`; 마지막 블록이 빈 문단이면 `size - 1` 로 그 문단을 그림이 대신한다 — `Selection.atEnd` 는 마지막 목록 · 인용 안으로 들어가므로 쓰지 않는다)에 넣는다(TipTap 처음 선택이 문서 맨 앞). `attachments` 를 준 편집기 뿌리는 파일 끌기를 `preventDefault` 만 한다(readonly · 도구 막대에 놓아도 SPA 를 떠나지 않게 — 넣지는 않는다). 테스트의 `URL.createObjectURL` 대역은 같은 길이의 주소를 돌려준다(부분 문자열 찾기 — `blob:x/1` 이 `blob:x/10` 에 걸린다).
- 🔴 등록에 없는 `blob:`(다른 레지스트리에서 복사 · 해제 뒤 다시 붙임 · 원문 탭 수정)은 저장하지 않는다 — `strays()` 가 그림 대상(`](blob:`)만 `indexOf` 로 훑고(정규식 백슬래시를 쓰지 않는다), `commit` 은 busy 를 켜기 전에 `Error(messages.stray(n))` 로 거부하며, 약관은 `publishable()` 의 마지막 `'strayImages'`(attachments 가 있을 때만)로 발행을 막는다(스펙 §15 I2).
- 팀 화면 쓰기는 편집 모드에서만이다 — `TeamTree` 핸들러와 `useTeamTree` 바인딩 핸들러가 둘 다 `editing` 을 다시 본다(두 겹). 끌기는 실제로 옮겨졌으면 같은 상위 안이라도 확인하고, 제자리 드롭은 아무것도 내지 않는다(he-tree `change` + 자리 비교 — `after-drop` 을 쓰지 않는다). 휴지통은 끄는 팀을 트리 안 상태로 안다(he-tree 전역 `dragContext` 금지). 좁은 화면 판정은 페이지 한 곳(`useCompact`) → `ColumnLayout` `compact` → inject(`components/ui/column-layout.ts`) — 안쪽이 스스로 재지 않는다. 🔴 좁은 화면의 `PanelLayout` 은 스크롤 상자가 아니다 — 그 안쪽을 IntersectionObserver 기준으로 쓰는 쪽은 `root: null` 로 바꾼다.
- IP 화면 폼의 `scopeType` 은 범위 **선택지 키**다 — 확장 범위 전체는 `<이름>:*`(`ip-scope-choices.ts` 의 `parseScopeChoice` 하나로 푼다). 확장 규칙은 미리보기를 부르지 않는다(`'unrelated'`). `focus` 는 값이다(게터 아님).

### `@ssworks/admin-server` (Phase 2)

- ESM 전용, `module: NodeNext`, 데코레이터 메타데이터 켬.
- peer `@ssworks/admin-shared` 는 `workspace:>=<하한> <1.0.0` 이다 — admin-shared 의 새 export 를 쓰기 시작하는 PR 은 하한을 그 export 가 실릴 버전으로 올린다(`.changeset/README.md`). DB 접속은 `adminPoolConfig` 하나(앱 · 러너 공용) — `host` 와 `socketPath` 중 하나만, env 는 검증하는 TLS 둘(`DB_SSL=true` · `DB_SSL_CA`)만 연다.
- 코어 테이블 타입은 `AdminDatabase` 로 export 하고 소비자가 `interface Database extends AdminDatabase` 로 확장한다. 🔴 코어 표에 앱 도메인과 겹치기 쉬운 일반 명사를 쓰지 않는다 — 겹치면 쓰는 쪽 `extends` 가 TS2320, 기존 DB 가 1050 이다(업로드 표는 `admin_uploads`. users · roles · teams 는 킷의 도메인이라 예외).
- 사용자 테이블 컬럼 차이는 `AUTH_REPOSITORY` 교체로 흡수한다. 컬럼 매핑 옵션을 만들지 않는다.
- 진입점 넷: `.`(전부) · `./runner`(Nest 무의존 — `runner-graph.test.ts` 가 지킨다) · `./migrations/<id>`(코어 장, 쓰는 쪽 스텁이 가리킨다) · `./storage/s3`(S3 저장소 — 선택 peer `@aws-sdk/client-s3`). 장 파일 이름 = 장 ID.
- 데코레이터가 붙은 시그니처의 인터페이스 · 타입 별칭은 `import type`(TS1272), DI 로 받는 클래스는 일반 import.
- 장은 `Kysely<unknown>` 을 받는다. 제약 · 인덱스 이름은 DB 에서 snake_case(`CamelCasePlugin`).
- 테스트 세 층: 단위 · DB 없는 HTTP(프로브 모듈, `src/test-support/`)는 `pnpm check`, 실 MariaDB(`*.db.test.ts`)는 `pnpm db:test:up` 뒤 `pnpm test:db`(CI 필수 검사 `db` 가 `db (11.4)` · `db (12.3)` 매트릭스를 모은다 — 버전을 바꿔도 ruleset 은 그대로 · 12.3 로컬은 `db:test:up:12.3` · 포트 33307).
- 인증 · 권한 가드는 **앱 전역**(`AdminAuthModule` 의 `APP_GUARD`)이다. 관리자 밖 컨트롤러는 `@Public()`, 관리자 라우트는 `@RequirePermissions` · `@RequireAnyPermissions` · `@SelfOnly` · `@RequireUploadPurpose` 중 하나를 선언한다 — 없으면 403(fail-closed).
- argon2(`hashPassword` · `verifyPassword` · 재인증)는 트랜잭션 밖에서만 부른다. 인증 문구는 `auth/errors.ts` 의 `AUTH_MESSAGES` 하나에서 가져온다.
- 패키지 라우트의 권한은 **슬롯**(`sessions.read` …)이다 — 키는 쓰는 쪽 `AdminServerOptions.permissions`. 새 슬롯은 `AdminPermissionSlot` · `ADMIN_PERMISSION_SLOTS` 에 더하고 그 모듈의 `onModuleInit` 에서 `assertPermissionSlots` · `assertAuthModuleRegistered`.
- 쓰기 라우트에는 `@Audit({ action, targetType })` — 코어 액션은 admin-shared `CoreAuditActions`(+ 라벨 · 개수 테스트)에 먼저 더한다(카탈로그 밖이면 기동에서 멈춘다). meta 는 `attachAuditMeta` · `attachAuditDiff`, 비밀 키는 쓸 때 가린다.
- 역할 · 사용자 쓰기의 권한 상승은 `accounts/account-command.ts` 의 `judgeAccountCommand` 하나로 판정한다(대상을 "덮어야"). 전체 권한 재직자 수를 줄일 수 있는 쓰기는 `withSuperAdminSurvival(trx, { lock, write })` 로 감싼다 — 센티넬(트랜잭션 첫 문장) → `lock()`(남이 대상 잠금 없이 바꾸는 결정 행의 잠금 읽기 · 판정만, 비잠금 SELECT 금지) → 셈 → `write()` → 후 셈(2d-3 스펙 ① A · C3). 서버가 아는 권한 카탈로그는 코어 옵션 `permissionCatalog`(함의 표는 카탈로그의 `implies`).
- 전권 전용 키는 카탈로그 `fullAccessOnly` 하나로 정한다 — 역할 쓰기 400 은 `accounts/full-access.ts` 의 `assertFullAccessOnly`(정규화 뒤 · 트랜잭션 앞), IP 슬롯 기동 검사는 `assertIpManageFullAccessOnly`(`AdminRolesModule`). 서버 오류 문구 덮기는 `http/messages.ts` 의 표를 예외 필터 한 곳에서 적용한다 — 문구를 쓰는 곳은 고치지 않는다. 새 문구 표(`export const *_MESSAGES`)는 `ADMIN_SERVER_DEFAULT_MESSAGES` 묶음에 더한다(`messages.test.ts` 정적 검사).
- 사용자 날짜는 `'YYYY-MM-DD'` — 효력 시각(퇴사일 다음 날 0시, 기준 시간대 `timeZone`)은 `accounts/calendar.ts` 의 `effectiveResignAt` 하나로 셈한다. 사용자 쓰기 트랜잭션 안의 결정 읽기(대상 · 역할 · 팀 · 재직 이력)는 모두 `FOR UPDATE` 다(스냅샷 격리 · 낡은 읽기 — 스펙 §14 R5-6 · R7). 임시 비밀번호는 응답에만 싣는다.
- 팀 쓰기 넷(만들기 · 이름 · 이동 · 삭제)은 `lockGuardRow(trx, GUARD_LOCK_TEAM_TREE)` 가 트랜잭션 첫 문장이고 그 뒤 읽기는 모두 `FOR UPDATE` 다 — 예외는 삭제의 소속 셈(서브트리 팀 행을 잠근 뒤 첫 비잠금 읽기, 2e 스펙 ② D1). closure 자기 행(depth 0)은 쓰되 기대지 않는다. 경합 테스트의 `whileHeld` 는 잠금 대기를 `SHOW ENGINE INNODB STATUS` 로 본다(`information_schema.innodb_trx` 는 서버 전역 캐시라 못 쓴다).
- 약관 발행은 `lockGuardRow(trx, GUARD_LOCK_LEGAL_PUBLISH)` 가 트랜잭션 첫 문장이고 시행본 읽기(`publishedAt` DESC, `legalDocNo` DESC)는 `FOR UPDATE` 다 — 비잠금 읽기는 스냅샷 격리 ON 에서 INSERT 의 FK 검사를 1020 으로 만든다(2e 스펙 B15 · §14 R5-5). `legalDocuments` 는 append-only — UPDATE · DELETE 경로를 만들지 않는다(`legal-append-only.test.ts`). 해시는 서버만 셈하고 본문은 감사 meta 에 싣지 않는다.
- **코어 범위**(global · team · user) IP 쓰기(만들기 · 수정 · 삭제)는 옵션 `ipAccess.requireReachableSuperAdmin`(기본 false)이 켜졌으면 `withSuperAdminSurvival(trx, { lock, write }, { ipAware: true })`, 꺼졌으면 `withSuperAdminGuard(trx, { lock, write })`(셈 없이 가드 행 순서만 — IP 쓰기끼리 줄을 서야 자기 잠금이 맞다) 안이다 — 잠금 단계는 대상 규칙 · 가리키는 팀/사용자 행 FOR UPDATE, 자기 잠금은 쓴 뒤 같은 트랜잭션에서 규칙을 다시 읽어 판정한다. `ipAccessRules` 를 잠그는 곳은 IP 쓰기의 대상 행뿐이다(정책 · 셈 · 팀 삭제 셈 · 미리보기는 비잠금). 층 판정은 admin-shared `applicableIpLayer` · `evaluateIpAccess` 하나, 대표 팀은 `MIN(teamNo)`. 역할 · 사용자 잔존 셈의 `ipAware` 는 토큰 `IP_REACHABLE_SUPER_ADMIN`(값 = 그 옵션)으로만 정한다 — `IP_ACCESS_ENABLED` 는 모듈 표시(전권 전용 기동 검사)다. 클라이언트 IP 는 코어 옵션 `clientIp` 를 `requestMetaOf(req, source)` 로 읽는다.
- 확장 범위(`ipAccess.extraScopes` — 관리자 밖 주체) 쓰기는 잔존 · 가드 행 · 자기 잠금 밖이다 — 대상 규칙 행 `FOR UPDATE` → 쓰는 쪽 `target.lock(trx, refNo)`(메서드 꼴 훅) 순이고, 수정 · 삭제는 트랜잭션 밖 비잠금 한 줄로 갈래를 고른다. 범위 종류는 갈래(코어 · 그 확장 범위)를 넘어 바꾸지 않는다(400 `issues[scopeType]`). 🔴 관리자 판정이 읽는 규칙은 코어 셋뿐(`ipRuleSetQuery` · 미리보기 `identifiedRulesQuery`)이고 확장 판정은 admin-shared `evaluateScopedIpAccess` 하나(코어 행을 보지 않는다 — R3 양방향). 쓰는 쪽 판정은 `AdminIpExtraScopeService`, 쓰는 쪽은 `ipAccessRules` 를 잠그지 않는다. 범위별 권한 키는 없다(코어 슬롯).
- 인증 경로는 users 를 세션보다 먼저 잡는다 — 로그인 확정은 `lockCredential(trx, userNo, 'update')`, 회전 · 유예 발급은 `lockCredential(trx, userNo, 'share')`(`LOCK IN SHARE MODE` — MariaDB 는 `FOR SHARE` 가 1064)가 트랜잭션 첫 문장이다. IP 로 막힌 로그인은 비밀번호를 보지 않고 같은 401 이고, IP 판정은 `AdminAuthService.ipVerdict` 하나다. 카운터 쓰기는 두 곳뿐이다 — `password-check.ts` 의 `updateLoginState` 도우미와 로그인 확정 트랜잭션의 되돌림(리포지토리는 trx 원시만). 경합 테스트의 `whileHeld` 는 `expectWait` 가 필수다.
- 업로드 한 건은 트랜잭션이 없다 — 스트림 읽기(`readImageBody`) → 미첨부 셈 → `EncodeGate.run(encodeUpload)` → 저장소 `put` → INSERT(실패면 객체 best-effort 삭제). 저장소 예외는 서비스가 503 `ERR_UPLOAD_UNAVAILABLE` 로 바꾼다. 첨부(`attachUploads`)는 본문을 쓰는 트랜잭션 안 · 자기 문서 행 뒤 · `adminUploads`(장 `0013_admin_uploads`) 가 잠금 순서의 마지막이고, 키 모으기(`collectKeys` — Markdown 렌더)는 트랜잭션 밖이다. `syncUploads` 는 같은 refType · refId 만 통과(엄격) — 제자리 편집 문서는 만들기 · 수정 · 삭제 모두 `sync`, `attach` 는 append-only 문서(약관)만(둘을 섞으면 다른 문서가 빌린 그림이 지워진다). 미디어 라우트는 첨부됨 · 미삭제 행만 내보내고 신원을 읽지 않는다. `./storage/s3` 서브패스만 `@aws-sdk/client-s3` 를 끌어온다(`s3-isolation.test.ts`).
- 업로드 권한은 `@RequireUploadPurpose()`(전역 가드의 넷째 선언) — 용도를 `query.purpose` 또는 `params.purpose` 하나에서 읽고 **둘 다 오면 403**, 옵션 `uploads.purposes` 로 푼다. `legal` 용도(`LEGAL_UPLOAD_PURPOSE`)는 `AdminLegalModule` 이 있으면 자동.

## 변경 흐름

1. 브랜치에서 작업 → `pnpm check` 초록.
2. 공개 API 가 바뀌면 `pnpm changeset` (patch/minor/major 와 소비자가 고칠 것을 적는다).
3. PR → CI → `main` 머지 → release 워크플로가 Version Packages PR 을 연다 → 머지하면 npm 에 **스테이징** → 사람이 `pnpm stage approve` 로 2FA 승인해야 공개(`.changeset/README.md`).

## 진행 상태와 다음 단계

| 단계                                                                                                                                                                                            | 상태                                                | 문서                                                                                                                                                                                                                               |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Phase 0 — 정본·확장점·A/B/X·프로토콜 결정                                                                                                                                                       | 완료                                                | `docs/01-phase0.md`                                                                                                                                                                                                                |
| Phase 1 PR #1 — admin-shared · admin-ui 프리미티브                                                                                                                                              | 완료(142 테스트)                                    | `docs/01-phase0.md` §8                                                                                                                                                                                                             |
| Phase 1 PR #2 — 셸·내비게이션·가드·API 클라이언트·스토어                                                                                                                                        | 완료(admin-ui 348 테스트)                           | 스펙 `docs/superpowers/specs/2026-10-01-admin-ui-shell-design.md` · 플랜 `docs/superpowers/plans/2026-10-01-admin-ui-shell.md`                                                                                                     |
| Phase 1 PR #3a — `useServerTable` · `useQuerySyncedFilter`(+코덱) · `useWriteFlow` · `toFieldErrors`                                                                                            | 완료                                                | 스펙 `docs/superpowers/specs/2026-10-03-admin-ui-list-write-design.md` · 플랜 `docs/superpowers/plans/2026-10-03-admin-ui-list-write.md`                                                                                           |
| Phase 1 PR #3b — `PermissionMatrix` · `useRoleEditor` · `SettingsShell` · 역할 스키마 · `useWriteFlow` `fields`                                                                                 | 완료                                                | 스펙 `docs/superpowers/specs/2026-10-04-admin-ui-roles-settings-design.md` · 플랜 `docs/superpowers/plans/2026-10-04-admin-ui-roles-settings.md`                                                                                   |
| Phase 1 PR #3c — `SessionTable` · `useSessions` · `TemporaryPasswordDialog` · `PasswordChangeForm` · 세션 스키마 · 비밀번호 정책                                                                | 완료                                                | 스펙 `docs/superpowers/specs/2026-10-06-admin-ui-sessions-passwords-design.md` · 플랜 `docs/superpowers/plans/2026-10-06-admin-ui-sessions-passwords.md`                                                                           |
| Phase 1 PR #3d — `TeamTree`(he-tree) · `useTeamTree` · `TeamMoveDialog` · `TeamUserList` · 팀 스키마 · 트리 함수                                                                                | 완료                                                | 스펙 `docs/superpowers/specs/2026-10-07-admin-ui-teams-design.md` · 플랜 `docs/superpowers/plans/2026-10-07-admin-ui-teams.md`                                                                                                     |
| Phase 1 PR #3e — `MarkdownView`·`MarkdownEditor`(CodeMirror) · `useLegalDocuments`·`LegalDocumentEditor`·`renderMarkdown`· 약관 스키마                                                          | 완료                                                | 스펙 `docs/superpowers/specs/2026-10-07-admin-ui-legal-design.md` · 플랜 `docs/superpowers/plans/2026-10-08-admin-ui-legal.md`                                                                                                     |
| Phase 2 PR 2a — 기반 · 코어 스키마(`AdminServerModule` · 봉투 · 예외 필터 · 검증 파이프 · DB 연결 · 코어 7장 · runner)                                                                          | 완료                                                | 스펙 `docs/superpowers/specs/2026-10-08-admin-server-foundation-design.md` · 플랜 `docs/superpowers/plans/2026-10-08-admin-server-foundation.md`                                                                                   |
| Phase 2 PR 2b — 인증(`AdminAuthModule` · 앱 전역 가드 · 회전 · 재사용 탐지 · 잠금 · 재인증)                                                                                                     | 완료                                                | 스펙 `docs/superpowers/specs/2026-10-13-admin-server-auth-design.md` · 플랜 `docs/superpowers/plans/2026-10-13-admin-server-auth.md`                                                                                               |
| Phase 2 PR 2c — 세션 · 감사(`AdminSessionsModule`·`AdminAuditModule` · 권한 슬롯 · 감사 장)                                                                                                     | 완료                                                | 스펙 `docs/superpowers/specs/2026-10-14-admin-server-sessions-audit-design.md` · 플랜 `docs/superpowers/plans/2026-10-14-admin-server-sessions-audit.md`                                                                           |
| Phase 2 PR 2d-1 — 역할 · 판정(`AdminRolesModule` · 권한 카탈로그 옵션 · 지배 판정 · 전권자 잔존 · 세션 끊기 검사)                                                                               | 완료                                                | 스펙 `docs/superpowers/specs/2026-10-14-admin-server-users-roles-design.md` · 플랜 `docs/superpowers/plans/2026-10-14-admin-server-roles.md`                                                                                       |
| Phase 2 PR 2d-2 — 사용자 · 계정(`AdminUsersModule` · 효력 시각 · 임시 비밀번호 · 재직 이력 · 잠금 해제)                                                                                         | 완료                                                | 스펙 `docs/superpowers/specs/2026-10-14-admin-server-users-roles-design.md` · 플랜 `docs/superpowers/plans/2026-10-14-admin-server-users.md`                                                                                       |
| Phase 2 PR 2e-1 — 팀(`AdminTeamsModule`· 장 0010 ·`lockGuardRow` · 소속 셈 · 다시 매김)                                                                                                         | 완료                                                | 스펙 `docs/superpowers/specs/2026-10-14-admin-server-teams-legal-design.md` · 플랜 `docs/superpowers/plans/2026-10-14-admin-server-teams.md`                                                                                       |
| Phase 2 PR 2d-3 — 계정 정리(잔존 잠금 단계 · 역할 인덱스 · 본인 재입사 403 · timeZone · liveOnly)                                                                                               | 완료                                                | 스펙 `docs/superpowers/specs/2026-10-15-admin-server-accounts-cleanup-design.md` · 플랜 `docs/superpowers/plans/2026-10-15-admin-server-accounts-cleanup.md`                                                                       |
| Phase 2 PR 2e-2 — 약관(`AdminLegalModule`· 장 0011 ·`legalPublish` 가드 · 종류 옵션 · 서버 해시)                                                                                                | 완료                                                | 스펙 `docs/superpowers/specs/2026-10-14-admin-server-teams-legal-design.md` · 플랜 `docs/superpowers/plans/2026-10-15-admin-server-legal.md`                                                                                       |
| Phase 2 PR 2f-1 — IP 접근 제어(`AdminIpAccessModule`· 장 0012 · clientIp · IP 를 아는 잔존)                                                                                                     | 완료                                                | 스펙 `docs/superpowers/specs/2026-10-15-admin-server-ip-access-design.md` · 플랜 `docs/superpowers/plans/2026-10-15-admin-server-ip-access.md`                                                                                     |
| Phase 2 PR 2f-2a — 인증 경로(로그인 IP 먼저 · 확정 트랜잭션 · 회전 users 공유 잠금 · 리포지토리 trx 원시)                                                                                       | 완료                                                | 스펙 `docs/superpowers/specs/2026-10-15-admin-server-auth-paths-design.md` · 플랜 `docs/superpowers/plans/2026-10-15-admin-server-auth-paths.md`                                                                                   |
| Phase 2 PR 2f-2b — 첫 발행 준비(DB TLS · socketPath · peer 하한 · TS2536 · IP 파서)                                                                                                             | 완료                                                | 스펙 `docs/superpowers/specs/2026-10-15-admin-server-publish-prep-design.md` · 플랜 `docs/superpowers/plans/2026-10-15-admin-server-publish-prep.md`                                                                               |
| 확인용 앱 실서버 확인(체크리스트 3장 — 62 항목 통과 · 킷 결함 1 고침)                                                                                                                           | 완료                                                | 스펙 `docs/superpowers/specs/2026-10-16-aksv-real-server-design.md` · 플랜 `docs/superpowers/plans/2026-10-16-aksv-real-server.md`                                                                                                 |
| admin-server 첫 발행(0.4.1 — `private` 해제 · 로컬 2FA)                                                                                                                                         | 완료(2026-10-16)                                    | HANDOFF "발행 전에 사람이 해야 하는 것"                                                                                                                                                                                            |
| 템플릿 `kim5257-project-template` `preset/admin` + `.claude/skills/admin-scaffold`(생성 앱 · 스킬 시험 두 바퀴 · 킷 결함 0)                                                                     | 완료(2026-10-16 — 템플릿 push 는 사람)              | 스펙 `docs/superpowers/specs/2026-10-16-template-preset-admin-design.md` · 플랜 `docs/superpowers/plans/2026-10-16-template-preset-admin.md` · 검증 `docs/verification/2026-10-16-template-preset-admin.md`                        |
| 킷 버전 상향 — ringside 선행(Pinia 4 peer · TS 6 · vitest 5 · eslint 10 · MariaDB 11.4 + 12.3)                                                                                                  | 완료(2026-10-17 — 0.5.0 공개 · 템플릿 push 는 사람) | 스펙 `docs/superpowers/specs/2026-10-17-kit-toolchain-upgrade-design.md` · 플랜 `docs/superpowers/plans/2026-10-17-kit-toolchain-upgrade.md` · 검증 `docs/verification/2026-10-17-kit-toolchain-upgrade.md`                        |
| Phase 1 후속 PR #3f — `useAuditLogs` · `AuditLogViewer`(감사 로그 조회 · 입력/적용 · URL · 행위자 검색 · peer 하한 0.4.0)                                                                       | 완료                                                | 스펙 `docs/superpowers/specs/2026-10-18-admin-ui-audit-ip-design.md` · 플랜 `docs/superpowers/plans/2026-10-18-admin-ui-audit.md`                                                                                                  |
| Phase 1 후속 PR #3g — `useIpAccessRules` · `IpAccessManager`(IP 접근 제어 관리 화면 · 미리보기 뒤 관문 · 대상 후보 · RemoteSearchField)                                                         | 완료                                                | 스펙 `docs/superpowers/specs/2026-10-18-admin-ui-audit-ip-design.md` · 플랜 `docs/superpowers/plans/2026-10-18-admin-ui-ip-access.md`                                                                                              |
| Phase 1 후속 PR #3h — ringside 보고 반영(`vuetifyLayerOrder` Vite 플러그인 · SessionTable `messages` · PermissionMatrix 한 표 · 설정 셸 높이 README)                                            | 완료                                                | 스펙 `docs/superpowers/specs/2026-10-18-admin-ui-ringside-feedback-design.md` · 플랜 `docs/superpowers/plans/2026-10-18-admin-ui-ringside-feedback.md`                                                                             |
| Phase 1 후속 PR #3i — ringside 둘째 보고 반영 UI(`useIpAccessRules` `scopes` · 기본 문구 export · `ReauthDialog` `prompt` · 기본 정렬 열 순환 · 세로 폼 간격 README)                            | 완료                                                | 스펙 `docs/superpowers/specs/2026-10-20-admin-kit-ringside-feedback-2-design.md` · 플랜 `docs/superpowers/plans/2026-10-20-admin-ui-ringside-feedback-2.md`                                                                        |
| Phase 2 후속 PR 2g — 전권 전용 · 서버 문구(카탈로그 `fullAccessOnly` · 역할 쓰기 400 · IP 슬롯 기동 검사 · `useRoleEditor` 칸 · `messages` 덮어쓰기)                                            | 완료                                                | 스펙 `docs/superpowers/specs/2026-10-20-admin-kit-ringside-feedback-2-design.md` · 플랜 `docs/superpowers/plans/2026-10-20-admin-kit-full-access-messages.md`                                                                      |
| Phase 1 후속 PR #3j — `MarkdownEditor` WYSIWYG(TipTap 3 + `@tiptap/markdown` · 「원문」 전환 · 충실도 어댑터 열 · emit 디바운스 · CodeMirror peer 제거)                                         | 완료                                                | 스펙 `docs/superpowers/specs/2026-11-01-admin-ui-wysiwyg-editor-design.md` · 플랜 `docs/superpowers/plans/2026-11-01-admin-ui-wysiwyg-editor.md` · 검증 `docs/verification/2026-11-01-admin-ui-wysiwyg-editor.md`                  |
| Phase 2 후속 PR 2h — 이미지 업로드 서버(`AdminUploadsModule` · `AdminMediaModule` · 저장소 fs/S3 · sharp 재인코딩 · 장 `0013_admin_uploads` · `@RequireUploadPurpose` · 약관 첨부)              | 완료                                                | 스펙 `docs/superpowers/specs/2026-11-01-admin-kit-image-uploads-design.md` · 플랜 `docs/superpowers/plans/2026-11-01-admin-server-uploads.md`                                                                                      |
| Phase 1 후속 PR #3k — 편집기 그림 첨부(`useImageAttachments` · `MarkdownEditor` `attachments` · `ApiClient.uploadFile` · 업로드 오류 문구 · `useLegalDocuments.attachments` · peer 하한 0.11.0) | 완료                                                | 스펙 `docs/superpowers/specs/2026-11-01-admin-kit-image-uploads-design.md`(§14 · §15) · 플랜 `docs/superpowers/plans/2026-11-11-admin-ui-image-attachments.md` · 검증 `docs/verification/2026-11-11-admin-ui-image-attachments.md` |
| IP 확장 범위(출고 관리 서비스 요청 — `ipAccess.extraScopes` · 두 층 판정 · R3 분리 · `AdminIpExtraScopeService` · `useIpAccessRules` `extraScopes` · `focus` · `openCreate(prefill)` · R7 없음) | 완료                                                | 스펙 `docs/superpowers/specs/2026-11-21-admin-kit-ip-extra-scopes-design.md` · 플랜 `docs/superpowers/plans/2026-11-21-admin-kit-ip-extra-scopes.md` · 검증 `docs/verification/2026-11-21-admin-kit-ip-extra-scopes.md`            |
| Phase 1 후속 PR #3l — 팀 관리 UX axion 정본(편집 모드 · ⋮ 메뉴 · 휴지통 · 끌기 확인 · 이동 창 위치 · 2열 치는 대로 검색 · 좁은 화면 `useCompact` · `useCompactPane` · peer 하한 0.16.0)         | 완료                                                | 스펙 `docs/superpowers/specs/2026-12-09-admin-ui-teams-axion-ux-design.md` · 플랜 `docs/superpowers/plans/2026-12-09-admin-ui-teams-axion-ux.md` · 검증 `docs/verification/2026-12-09-admin-ui-teams-axion-ux.md`                  |
| IP 를 아는 전권자 잔존을 옵션으로(사람 요청 — `ipAccess.requireReachableSuperAdmin` 기본 false · `withSuperAdminGuard` · 토큰 `IP_REACHABLE_SUPER_ADMIN`)                                       | 완료                                                | 스펙 `docs/superpowers/specs/2026-12-09-admin-server-ip-survival-option-design.md` · 플랜 `docs/superpowers/plans/2026-12-09-admin-server-ip-survival-option.md`                                                                   |
| Phase 4 — 첫 신규 프로젝트(ringside) 실전 검증 → 1.0                                                                                                                                            | **다음**                                            | `docs/00-admin-common-review.md` §4 · HANDOFF "다음 플랜"                                                                                                                                                                          |

`docs/01-phase0.md` §8 표를 단계가 끝날 때마다 갱신한다.
