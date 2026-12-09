# @ssworks/admin-ui

관리자 페이지 공통 **Vue 3 + Vuetify 4** 컴포넌트와 composable.

```bash
pnpm add @ssworks/admin-ui @ssworks/admin-shared vue vuetify vue-router pinia@^4 @vue/devtools-api@^8 axios
```

```ts
import '@ssworks/admin-ui/style.css' // 소비 프로젝트가 한 번 import
```

## 레이아웃 프리미티브

| 컴포넌트         | 설명                                                                                                                                      |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `CardLayout`     | 옅은 테두리의 outlined 카드. `fillHeight`                                                                                                 |
| `PanelLayout`    | top / content / bottom 세로 3분할. `scrollable` 이면 content 만 스크롤. **부모가 definite height 를 줘야 한다** — 「설정 셸」의 높이 예시 |
| `ColumnLayout`   | 가로 flex. `gap`, `divider`, `compact`(좁은 화면 — 세로로 쌓고 높이 auto, 안쪽 `ColumnPane` · `PanelLayout` 에 내려 준다)                 |
| `ColumnPane`     | `ColumnLayout` 의 열. 자신이 VCard. `width`(없으면 `flex: 1` · 좁은 화면이면 무시), `scrollable`                                          |
| `CompactBackBar` | 좁은 화면의 「앞 칸으로」 막대. `label` · `@back`                                                                                         |

좁은 화면은 `useCompact(below?)`(Vuetify `useDisplay()` 문턱값으로 「`below` 보다 좁은가」 — 기본 `'md'`, 타입 `CompactBreakpoint`)로 한 번 재서 `ColumnLayout` 의 `compact` 로 넘기고, 칸 전환은 `useCompactPane({ steps, reachable, compact, queryKey? })`(`?pane=` 쿼리 — `CompactPaneOptions` · `CompactPaneController`)로 한다. 아래 「조직」 의 「좁은 화면」.

## 다이얼로그 · 필드

| 컴포넌트        | 설명                                                                                                                                                                      |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BaseDialog`    | 범용 껍데기. `type: 'ok' \| 'yesno' \| 'none'`, `persistent` 기본 true, 슬롯 `title/default/actions`                                                                      |
| `ConfirmDialog` | 확인. **`reversible` 필수** — 되돌릴 수 있는지를 문구에 적는다. `blockedReason` 이면 확정 버튼이 없다                                                                     |
| `ReauthDialog`  | 민감 쓰기 전 본인 비밀번호 재확인. `@confirm(password)`, 입력 `name="currentPassword"`. 설명 `message` 와 안내 `prompt`(기본 「현재 비밀번호를 입력하세요.」)는 다른 문단 |
| `EmptyState`    | 「아직 없음」 vs 「검색 0건」을 가른다. `filtered`, `canCreate`                                                                                                           |
| `PasswordField` | 눈 토글 비밀번호 입력                                                                                                                                                     |

## 서버 페이지네이션 표

`DataTablePanel`(카드+제목+필터+정렬 라벨+표) · `DataTableBody`(표만). `v-model:page` · `v-model:itemsPerPage` · `v-model:sortBy` 를 부모가 갖고 `items`(이 페이지분)와 `itemsLength`(서버 총수)를 갈라 넘긴다. 쪽당 개수 선택지에 `-1` 이 없다.

## 토스트

```ts
app.use(createToast()) // main.ts
const toast = useToast() // 컴포넌트·pinia setup 스토어
toast.error('실패했습니다')
```

`App.vue` 에 `<AdminToast />` 한 번. 플러그인 객체 자체도 API 다(`const toast = createToast(); toast.error(...)`) — API 클라이언트의 onError 처럼 컴포넌트 밖에서 쓸 때.

## 확인 창

```ts
app.use(createConfirm()) // main.ts
const ok = await useConfirm().ask({
  title: '내보내기',
  message: '목록을 내려받습니다.',
  reversible: true,
})
```

`App.vue` 에 `<AdminConfirm />` 한 번. 그러면 `useDirtyGuard` 의 이탈 확인이 브라우저 기본 창 대신 킷 `ConfirmDialog`("머물기" · 빨간 "떠나기")로 뜬다. 🔴 플러그인이 없거나 `<AdminConfirm />` 을 두지 않은 앱은 브라우저 기본 창 그대로다 — 답할 창이 없는데 이동이 멈추지 않게. 새로고침 · 탭 닫기 경고는 브라우저가 바꾸지 못하게 막아 늘 기본 창이다 — 띄우지 않으려면 `useDirtyGuard(isDirty, { beforeUnload: false })`(묻지 않고 버린다 · 라우트 이탈 확인은 그대로). 한 번에 하나만 묻는다 — 열린 채 또 물으면 앞의 물음은 `false` 로 끝난다.

## Vuetify 프리셋

`createAdminVuetify({ theme, defaults })` — ko 로케일, `density: compact`, `hideDetails: 'auto'`, 필드 10종 outlined, `VBtn` flat primary. 테마 색은 프로젝트가 넘긴다. `vuetify/styles` 와 `@mdi/font` CSS 는 프로젝트의 `plugins/vuetify.ts` 가 import 한다.

🔴 **레이어 순서 선언 — `vite.config` 의 `plugins` 에 `vuetifyLayerOrder()` 를 넣는다(순서 무관).** admin-ui 는 `vuetify/components` 를 import 한다. 그래서 앱이 admin-ui 를 처음 import 하는 순간 Vuetify 부품 CSS(`@layer vuetify-components`)가 `vuetify/styles` 의 레이어 순서 선언보다 먼저 들어가고, reset 레이어가 `<button>` VBtn 의 `size` · 굵기를 이긴다(22px · 400 — `<a>` VBtn 은 멀쩡하다). import 순서로는 고칠 수 없다 — 개발 서버는 모듈 평가 순서, 운영 빌드는 청크 CSS 순서를 따른다. 플러그인이 개발 · 빌드 모두 `<head>` 맨 앞에 Vuetify 의 레이어 순서를 선언한다. `index.html` 은 고치지 않는다.

```ts
// vite.config.ts
import { vuetifyLayerOrder } from '@ssworks/admin-ui/vite'

export default defineConfig({
  plugins: [vuetifyLayerOrder(), vue(), vuetify()],
})
```

- 선언은 인라인 `<style>` 이다. `style-src` 를 좁힌 CSP 는 해시나 nonce 가 필요하다(Vuetify 테마 `<style>` 과 같은 처지). Vite 의 `html.cspNonce` 옵션을 주면 이 `<style>` 에도 nonce 가 자동으로 붙는다(Vite 의 nonce 훅은 개발 · 빌드 모두 일반 `transformIndexHtml` 훅 뒤에 돈다).
- 선언은 킷이 시험한 Vuetify(4.2.6)의 `lib/styles/main.css` 머리와 같다 — 킷 테스트가 대조한다. 킷보다 새 Vuetify 를 쓰는데 레이어가 바뀌었으면 킷을 올린다.
- `@ssworks/admin-ui/vite` 는 Node 에서 읽히는 빌드 설정용 서브패스다 — vue · vuetify 를 끌지 않는다.

🔴 **세로 폼은 칸 사이 간격을 앱이 준다.** 프리셋의 `hideDetails: 'auto'` 는 메시지가 없는 칸의 아래 자리를 없앤다 — 칸끼리 붙어 있다가 오류 문구가 나오면 그 문구가 아래 칸의 떠 있는 라벨(outlined)과 겹친다. 킷 폼(`PasswordChangeForm` · `IpRuleEditor`)처럼 칸 사이 `gap: 12px` 를 둔다.

```vue
<VCard>
  <VCardText>
    <div class="form">
      <VSelect v-model="form.kind" :items="kinds" label="종류" :error-messages="fieldErrors.kind" />
      <VTextField v-model="form.days" label="기간(일)" :error-messages="fieldErrors.days" />
      <VTextarea v-model="form.reason" label="사유" :error-messages="fieldErrors.reason" />
    </div>
  </VCardText>
</VCard>

<style scoped>
  .form {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
</style>
```

## 권한 훅

```ts
export const usePermission = createUsePermission<Permission>(
  () => useAppStore().userInfo?.permissions ?? [],
)
```

반환값(`PermissionCheck`)을 메뉴 필터와 라우트 가드에 그대로 넘긴다 — 판정 규칙이 한 곳이다.

## Peer 의존

| 패키지                                                                                                                                                                                                                                                                                                    | 필수 | 용도                                                                                                                                              |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@ssworks/admin-shared`                                                                                                                                                                                                                                                                                   | 예   | `>=0.16.0 <1.0.0` — 감사 카탈로그 · 오류 코드 · 스키마 · 업로드 계약 · 팀 트리 함수(이동 후보 · 기준 형제). 세 패키지를 같은 번호로 설치한다      |
| `vue`                                                                                                                                                                                                                                                                                                     | 예   |                                                                                                                                                   |
| `vuetify`                                                                                                                                                                                                                                                                                                 | 예   |                                                                                                                                                   |
| `vue-router`                                                                                                                                                                                                                                                                                              | 예   | 셸·가드·메뉴가 라우트 `meta` 를 읽는다 — Pinia 4 와 함께면 vue-router 5.2 이상(그 아래 5.x 는 optional peer `pinia ^3` 경고)                      |
| `pinia`                                                                                                                                                                                                                                                                                                   | 예   | `createAppStore` — **4.x**. Pinia 4 의 필수 peer `@vue/devtools-api` 8 을 함께 설치한다                                                           |
| `axios`                                                                                                                                                                                                                                                                                                   | 예   | `createApiClient`                                                                                                                                 |
| `@he-tree/vue`                                                                                                                                                                                                                                                                                            | 예   | `TeamTree`(팀 트리 · 드래그)                                                                                                                      |
| `@tiptap/core` · `@tiptap/pm` · `@tiptap/vue-3` · `@tiptap/starter-kit` · `@tiptap/markdown` · `@tiptap/extension-image` · `@tiptap/extension-code` · `@tiptap/extension-paragraph` · `@tiptap/extension-document` · `@tiptap/extension-code-block` · `@tiptap/extension-list` · `@tiptap/extension-text` | 예   | `MarkdownEditor` · `LegalDocumentEditor`(약관 편집기). 🔴 **정확 판 `3.32.0`** — TipTap 은 패키지끼리 정확 판 peer 라 열둘을 같은 판으로 설치한다 |
| `marked`                                                                                                                                                                                                                                                                                                  | 예   | `^17.0.6` — `@tiptap/markdown` 의 의존이기도 하다. 편집기가 `Tokenizer` 를 상속해 렌더(markdown-it)와 토큰을 맞춘다                               |
| `@floating-ui/dom`                                                                                                                                                                                                                                                                                        | 예   | `^1.0.0` — `@tiptap/vue-3` 의 필수 peer                                                                                                           |

🔴 `pinia`·`axios`·`@he-tree/vue`·`@tiptap/*`·`marked`·`@floating-ui/dom` 도 **필수**다. 엔트리가 하나(`dist/index.js`)라 그 패키지들을 최상단에서 import 한다 — `safeRedirect` 하나만 써도 번들러가 `axios` 를 해석하지 못하면 빌드가 깨진다. 서브패스 export 로 가르지 않는 대가다. 예외는 `@ssworks/admin-ui/vite` 하나다 — 브라우저 엔트리가 아니라 `vite.config` 가 읽는 빌드 설정용이다. he-tree CSS 는 import 하지 않아도 된다 — `TeamTree` 가 필요한 규칙을 `style.css` 에 담는다. TipTap 의 CSS 주입(`injectCSS`)은 쓰지 않는다 — 편집기 색은 Vuetify 테마를 따르고 필요한 규칙은 `style.css` 에 있다.

pnpm 10 이상은 의존 패키지의 설치 스크립트를 막는다. he-tree 의 하위 의존 `vue-demi` 의 postinstall 이 걸려 pnpm 12 는 `pnpm install` 이 `ERR_PNPM_IGNORED_BUILDS` 로 멈춘다. 소비자 앱의 `pnpm-workspace.yaml` 에 `allowBuilds:` / `vue-demi: false` 를 두면 된다 — Vue 3 에서는 그 스크립트가 할 일이 없다:

```yaml
# pnpm-workspace.yaml
allowBuilds:
  vue-demi: false
```

패키지는 `RouteMeta` 를 **증강하지 않는다**(`declare module 'vue-router'` 없음). `AdminRouteMeta<Permission>` 타입과 `defineAdminRoute()` 만 준다. `RouteMeta` 증강은 프로젝트의 `env.d.ts` 몫이다.

## 셸 · 내비게이션 · 인프라

| export                                                                                                                                                                                                                                                                                                                                                                                                                                   | 설명                                                                                                                                                                                                                                                                                                                                                                                  |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `createAdminUi` · `useAdminUi` · `ADMIN_UI_KEY` · `AdminUserInfo` · `AdminUiOptions` · `AdminUiContext` · `AdminUiPlugin`                                                                                                                                                                                                                                                                                                                | 셸이 호스트 앱에서 읽는 것(사용자·로그아웃·사이트명·IP 차단·표 설정)의 전부. `app.use()` 가 provide. 게터 주입. `AdminUserInfo.isPasswordChangeRequired?` = 강제 변경 표시                                                                                                                                                                                                            |
| `AdminShell` · `AdminShellMenuProps` · `AdminShellAppBarProps`                                                                                                                                                                                                                                                                                                                                                                           | 앱바 + 드로어 메뉴 + `RouterView`. 슬롯 `drawer` `app-bar` `banner` `default` `overlays` + 전달 슬롯(아래)                                                                                                                                                                                                                                                                            |
| `AuthShell`                                                                                                                                                                                                                                                                                                                                                                                                                              | 앱바·메뉴 없는 인증 전 화면 껍데기. 슬롯 `brand`                                                                                                                                                                                                                                                                                                                                      |
| `AppBar` · `AppBarMenuItem`                                                                                                                                                                                                                                                                                                                                                                                                              | 사용자 메뉴·로그아웃이 있는 앱바. 슬롯 `brand` `actions` `user-info` `user-menu`(`{ user, logout }`)                                                                                                                                                                                                                                                                                  |
| `MainMenu` · `MainMenuItem`                                                                                                                                                                                                                                                                                                                                                                                                              | 권한으로 걸러 그리는 사이드 메뉴. `groupMode: 'subheader' \| 'collapsible'`                                                                                                                                                                                                                                                                                                           |
| `IpBlockedDialog`                                                                                                                                                                                                                                                                                                                                                                                                                        | IP 차단 안내. 🔴 `App.vue` 최상위에 둔다(로그인 화면에서도 떠야 한다)                                                                                                                                                                                                                                                                                                                 |
| `MenuNode` · `filterMenu` · `buildMenu` · `flattenRoutes` · `assertParentAnyPermissionsCoverChildren`                                                                                                                                                                                                                                                                                                                                    | 메뉴 파생 — 출처는 라우트 `meta` 하나. 선언 없음 = 공개                                                                                                                                                                                                                                                                                                                               |
| `AdminRouteMeta` · `defineAdminRoute`                                                                                                                                                                                                                                                                                                                                                                                                    | 라우트 `meta` 타입과 항등 헬퍼                                                                                                                                                                                                                                                                                                                                                        |
| `createAdminGuard` · `AdminGuardDeps`                                                                                                                                                                                                                                                                                                                                                                                                    | 전역 `beforeEach`. deps 주입, 기본 fail-closed                                                                                                                                                                                                                                                                                                                                        |
| `createTitleGuard` · `installChunkRecovery` · `safeRedirect`                                                                                                                                                                                                                                                                                                                                                                             | `afterEach` 문서 제목 · 청크 404 복구(1회 새로고침) · 오픈 리다이렉트 방어                                                                                                                                                                                                                                                                                                            |
| `createApiClient` · `ApiClientOptions` · `ApiClient` · `ApiError`                                                                                                                                                                                                                                                                                                                                                                        | axios 팩토리. 봉투 벗김 · bigint · 401 갱신(공유 Promise) · `onAuthFailure`/`onError` 콜백 · `api.uploadFile`(원시 바이트 업로드)                                                                                                                                                                                                                                                     |
| `createAppStore` · `SessionNotEstablishedError` · `AppStoreOptions` · `AppStoreState` · `AppStoreActions`                                                                                                                                                                                                                                                                                                                                | 세션 pinia 스토어 팩토리(`initialize` · `login` · `logout` · `clearSession` · `refresh`)                                                                                                                                                                                                                                                                                              |
| `useDirtyGuard` · `DirtyGuardOptions` · `useTableSelection`                                                                                                                                                                                                                                                                                                                                                                              | 이탈 확인(킷 확인 창이 있으면 그것으로, 아니면 브라우저 기본 창 · `beforeUnload: false` 면 새로고침 경고 없음) · 대량 표 선택(Set + 반전 선택)                                                                                                                                                                                                                                        |
| `AdminConfirm` · `createConfirm` · `useConfirm` · `CONFIRM_KEY` · `ConfirmApi` · `ConfirmPlugin` · `ConfirmRequest` · `ConfirmState`                                                                                                                                                                                                                                                                                                     | 앱 하나의 확인 창. `App.vue` 에 `<AdminConfirm />` 한 번 — `useDirtyGuard` 가 이것으로 묻는다. 위 "확인 창"                                                                                                                                                                                                                                                                           |
| `useServerTable` · `ServerTable` · `ServerTableOptions` · `ServerTableParams`                                                                                                                                                                                                                                                                                                                                                            | 서버 페이징 목록 — 조회 1번 · 늦은 응답 무시 · 필터/쪽 크기 변경 시 1쪽 · 정렬 보정 · bigint `total` · `urlSync`                                                                                                                                                                                                                                                                      |
| `useQuerySyncedFilter` · `QuerySyncOptions` · `queryCodec` · `withDefault` · `bindQueryCodecs` · `QueryCodec` · `DefaultedQueryCodec` · `QueryCodecSpec` · `QuerySyncBinding` · `RawQueryValue`                                                                                                                                                                                                                                          | 목록 상태 ↔ URL 쿼리. 타이밍 핵심(`read`·`toQuery`) + 선택형 코덱(기본 6종 · 커스텀)                                                                                                                                                                                                                                                                                                  |
| `useWriteFlow` · `WriteFlow` · `WriteRunOptions` · `ConfirmDialogBindings` · `ReauthDialogBindings`                                                                                                                                                                                                                                                                                                                                      | 쓰기 관문(확인 · 재인증) · busy · 오류 분류. 다이얼로그는 `v-bind="confirmDialog"`                                                                                                                                                                                                                                                                                                    |
| `toFieldErrors`                                                                                                                                                                                                                                                                                                                                                                                                                          | `ERR_COMMON_VALIDATION` 의 `details.issues` → 필드 키별 메시지(`'members.0.name'`)                                                                                                                                                                                                                                                                                                    |
| `PermissionMatrix` · `assertMatrixCoversPermissions` · `PermissionMatrixCategory` · `PermissionMatrixColumn` · `PermissionMatrixRow`                                                                                                                                                                                                                                                                                                     | 자원 행 × 액션 열 권한 격자(`v-model` = 권한 키 배열) · 카탈로그 누락 검사. 아래 "역할 · 설정"                                                                                                                                                                                                                                                                                        |
| `useRoleEditor` · `RoleEditor` · `RoleEditorApi` · `RoleEditorOptions` · `RoleEditorAction` · `RoleDialogText` · `RoleForm` · `RoleWriteContext` · `PermissionMatrixBindings`                                                                                                                                                                                                                                                            | 역할 편집 headless 상태 · 규칙(목록 · 선택 · 폼 · 함의 · 권한 상승 방지 · revision 충돌 · 관문)                                                                                                                                                                                                                                                                                       |
| `SettingsShell`                                                                                                                                                                                                                                                                                                                                                                                                                          | 설정 2단 셸 — 라우트 직속 자식 `meta` 에서 파생한 좌측 메뉴 + `RouterView`. 부모로 들어오면 허용된 첫 자식으로                                                                                                                                                                                                                                                                        |
| `SessionTable` · `SessionTableRow` · `SessionTableMessages` · `SessionLabelView` · `DEFAULT_SESSION_TABLE_MESSAGES`                                                                                                                                                                                                                                                                                                                      | 세션 표(기기 · 접속 IP · 최근 활동 · 끝내기, 선택 열 `showUser` · `showIp` · `showLoginAt` · `showExpireAt`). `useSessions().table` 을 `v-bind`. 아래 "세션 · 비밀번호" · 문구 `messages`                                                                                                                                                                                             |
| `useSessions` · `Sessions` · `UseSessionsOptions` · `SessionTableBindings` · `SessionMessages` · `SessionDialogText` · `SessionAction` · `SessionRevokedEvent`                                                                                                                                                                                                                                                                           | 세션 목록 headless — 전량(`list`) · 서버 페이징(`fetch`), 끝내기 · 다른 세션 모두 · 사용자 전체, 확인 관문                                                                                                                                                                                                                                                                            |
| `TemporaryPasswordDialog`                                                                                                                                                                                                                                                                                                                                                                                                                | 임시 비밀번호 1회 표시 · 복사. `v-model` 이 곧 값(닫으면 `null`)                                                                                                                                                                                                                                                                                                                      |
| `PasswordChangeForm`                                                                                                                                                                                                                                                                                                                                                                                                                     | 비밀번호 변경 · 강제 변경 폼 — 정책 검증 · 이중 제출 방지 · 서버 필드 오류 포커스                                                                                                                                                                                                                                                                                                     |
| `copyText` · `CopyResult`                                                                                                                                                                                                                                                                                                                                                                                                                | 클립보드 복사. 결과 3갈래(`done` · `failed` · `unavailable`) — 비보안 컨텍스트 대체 경로는 없다                                                                                                                                                                                                                                                                                       |
| `TeamTree` · `TeamAction` · `TeamEdit` · `TeamEditTarget` · `TeamCommitSource` · `TeamMoveSource` · `TeamTreeMessages` · `DEFAULT_TEAM_TREE_MESSAGES`                                                                                                                                                                                                                                                                                    | 팀 트리(he-tree). 평소엔 고르기(`pick`) · 부모 포함 검색, 아래 막대의 [팀 편집] 으로 들어가는 편집 모드에서 ⋮ 메뉴(이름 변경 · 하위 팀 추가 · 위로 · 아래로 · 다른 팀 아래로 이동… · 삭제) · 끌어 옮기기 · 휴지통 · 노드 안 입력칸. `draggable`(기본 true — 편집 모드에서 끌기 허용) · `showOrderButtons`(기본 false — 편집 모드의 ↑↓). `useTeamTree().tree` 를 `v-bind`. 아래 "조직" |
| `TeamMoveDialog` · `TeamMoveDialogMessages` · `DEFAULT_TEAM_MOVE_DIALOG_MESSAGES`                                                                                                                                                                                                                                                                                                                                                        | 「다른 팀 아래로 이동…」 창 — 상위 팀(지금 상위 팀 포함) + 위치(맨 앞 · 「{형제} 다음」). `@confirm(placement)`. `useTeamTree().moveDialog` 를 `v-bind`                                                                                                                                                                                                                               |
| `useTeamTree` · `UseTeamTreeOptions` · `TeamTreeController` · `TeamTreeBindings` · `TeamMoveDialogBindings` · `TeamMessages` · `TeamDialogText` · `TeamDoneEvent` · `TeamDoneAction` · `DEFAULT_TEAM_MESSAGES`                                                                                                                                                                                                                           | 팀 트리 headless — 조회 경합 · 편집 모드(`editing`) · 쓰기 넷(만들기 · 이름 · 삭제 · 이동) · 끌기 확인과 원위치 · 입력칸 오류는 그 자리에                                                                                                                                                                                                                                             |
| `TeamUserList` · `TeamUserRow` · `TeamUserQuery` · `TeamUserPage` · `TeamUserListMessages` · `DEFAULT_TEAM_USER_LIST_MESSAGES`                                                                                                                                                                                                                                                                                                           | 팀 화면 2열 인원 목록 — `load` 어댑터 · 치는 대로 ID 검색 · 하위 팀 포함(기본 켜짐) · 기본 행(아이디 · 팀 이름 · 역할) · 스크롤하면 다음 쪽 · `pick`                                                                                                                                                                                                                                  |
| `MarkdownView`                                                                                                                                                                                                                                                                                                                                                                                                                           | 마크다운 본문 보기 — `renderMarkdown` 결과를 그리는 킷 유일의 `v-html`. `linkTarget="_blank"` 면 본문 링크를 새 탭으로. `#empty` 슬롯                                                                                                                                                                                                                                                 |
| `MarkdownEditor` · `MarkdownEditorMode` · `MarkdownEditorMessages` · `DEFAULT_MARKDOWN_EDITOR_MESSAGES`                                                                                                                                                                                                                                                                                                                                  | WYSIWYG(TipTap) + 「원문」 전환 편집기 `v-model`(Markdown 문자열). `readonly` · `label`(aria) · `height` · `defaultMode` · `messages` · `attachments`(그림 첨부), `editor` · `flush()` expose. 아래 「마크다운 편집기」                                                                                                                                                               |
| `useImageAttachments` · `UseImageAttachmentsOptions` · `ImageAttachments` · `ImageAttachmentProgress` · `ImageAttachmentMessages` · `ImageAttachmentRejection` · `ImageAttachmentRejectReason` · `DEFAULT_IMAGE_ATTACHMENT_MESSAGES` · `uploadErrorMessage` · `UploadErrorMessages` · `DEFAULT_UPLOAD_ERROR_MESSAGES`                                                                                                                    | 편집기 그림 첨부 레지스트리 — 편집 중 `blob:` · 저장 때 올린다(`commit`). 업로드 오류 문구. 아래 「그림 첨부」                                                                                                                                                                                                                                                                        |
| `useLegalDocuments` · `UseLegalDocumentsOptions` · `LegalDocumentsController` · `LegalDocumentEditorBindings` · `LegalDetailDialogBindings` · `LegalDoneEvent` · `LegalKindOption` · `LegalPublishBlock` · `LegalMessages` · `LegalDialogText` · `DEFAULT_LEGAL_MESSAGES`                                                                                                                                                                | 약관 흐름 headless — 종류 전환(초안 확인) · 현재본 · 이력 · 원문 · 발행(확인 → 저장 → revision 충돌)                                                                                                                                                                                                                                                                                  |
| `LegalDocumentEditor` · `LegalDocumentEditorMessages` · `DEFAULT_LEGAL_DOCUMENT_EDITOR_MESSAGES`                                                                                                                                                                                                                                                                                                                                         | 약관 화면 한 벌 — 탭 · 시행 정보 · 편집기 \| 미리보기 · 발행 · 이력 · 대화상자 셋. `v-bind="legal.editor.value"`                                                                                                                                                                                                                                                                      |
| `AuditLogViewer` · `useAuditLogs` · `UseAuditLogsOptions` · `AuditLogs` · `AuditLogViewerBindings` · `AuditActorOption` · `AuditActionGroup` · `AuditLogDraft` · `AuditLogFilter` · `AuditFilterItem` · `AuditLogMessages` · `DEFAULT_AUDIT_LOG_MESSAGES` · `CORE_AUDIT_ACTION_GROUPS`                                                                                                                                                   | 감사 로그 조회(「감사 로그」)                                                                                                                                                                                                                                                                                                                                                         |
| `IpAccessManager` · `useIpAccessRules` · `UseIpAccessRulesOptions` · `IpAccessRules` · `IpAccessManagerBindings` · `IpRuleDoneEvent` · `IpRuleForm` · `IpPreviewState` · `IpPreviewView` · `IpUserOption` · `IpWriteContext` · `IpSelectItem` · `IpAccessAlert` · `IpAccessMessages` · `DEFAULT_IP_ACCESS_MESSAGES` · `IpExtraScopeOption` · `IpTargetOption` · `IpRuleFocus` · `IpRulePrefill` · `IpExtraTargetView` · `IpScopeCatalog` | IP 접근 제어 관리(「IP 접근 제어」)                                                                                                                                                                                                                                                                                                                                                   |

`DEFAULT_*_MESSAGES` 는 그 화면의 기본 문구다(얼려 있다 — 대입하면 던진다). 덮을 키를 고르고 테스트에서 비교할 때 쓴다 — 덮기는 펼쳐서 `messages` 로 넘긴다.

#### `AdminShell` 슬롯

| 슬롯                                                                            | 받는 props                         | 하는 일                                                                               |
| ------------------------------------------------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------- |
| `drawer`                                                                        | `{ show, rail, setShow }`          | 기본 `MainMenu` 를 통째로 바꾼다                                                      |
| `app-bar`                                                                       | `{ toggleNav }`                    | 기본 `AppBar` 를 통째로 바꾼다. `toggleNav` = nav 아이콘(모바일 열림 · 데스크톱 레일) |
| `menu-prepend` · `menu-append`                                                  | `{ rail }`                         | 기본 `MainMenu` 의 `prepend` · `append` 로 간다(브랜드 로고 자리)                     |
| `app-bar-brand` · `app-bar-actions` · `app-bar-user-info` · `app-bar-user-menu` | `AppBar` 의 해당 슬롯 props 그대로 | 기본 `AppBar` 의 `brand` · `actions` · `user-info` · `user-menu` 로 간다              |
| `banner` · `default` · `overlays`                                               | —                                  | `VMain` 안 본문 앞 · 본문(기본 `RouterView`) · `VMain` 뒤                             |

기본 메뉴·앱바를 살린 채 일부만 바꿀 때는 전달 슬롯을 쓴다 — `#app-bar` 로 통째로 바꾸면 nav 토글을 직접 이어야 한다.

```vue
<AdminShell :menu-props="{ items }">
  <template #app-bar-actions><NotificationBell /></template>
  <template #menu-prepend="{ rail }"><BrandLogo :compact="rail" /></template>
</AdminShell>
```

스토어·라우터·API 사이에 import 순환이 없다 — 가드는 deps, API 클라이언트는 콜백, 컴포넌트는 inject 로 받는다(`src/no-cycles.test.ts` 가 막는다).

### 최소 배선

import 방향은 `main.ts → router → stores → api → (plugins/toast · state/ip-block)` 한 줄이다. 🔴 `api/client.ts` 는 라우터도 스토어도 import 하지 않는다 — 하면 `api → router → store → api` 순환이 된다. 라우터·스토어가 필요한 콜백(`onAuthFailure`)은 `main.ts` 에서 `client.onAuthFailure()` 로 단다. 아래 배선은 `src/wiring.integration.test.ts` 가 패키지 실물로 돌린다.

```ts
// plugins/toast.ts
import { createToast } from '@ssworks/admin-ui'

export const toast = createToast()
```

```ts
// plugins/confirm.ts — 이탈 확인을 킷 확인 창으로(App.vue 의 <AdminConfirm /> 와 한 벌)
import { createConfirm } from '@ssworks/admin-ui'

export const confirm = createConfirm()
```

```ts
// state/ip-block.ts — IpBlockedDialog 가 읽는 플래그. 앱 모듈을 import 하지 않는다(순환 0).
import { reactive } from 'vue'

export const ipBlock = reactive({ blocked: false, ip: '' })

export function resetIpBlock(): void {
  ipBlock.blocked = false
  ipBlock.ip = ''
}
```

```ts
// api/client.ts — 🔴 라우터·스토어를 import 하지 않는다
import { createApiClient } from '@ssworks/admin-ui'
import { toast } from '../plugins/toast'
import { ipBlock } from '../state/ip-block'

export const client = createApiClient({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  refreshPath: '/auth/refresh',
  noRetryPaths: ['/auth/login'],
  // 🔴 onError 는 한 매크로태스크 뒤에 불리고, 호출처가 화면에 직접 보인 오류(`error.handled`)는
  //    오지 않는다 — useWriteFlow 의 재인증 실패 · 필드 오류 · 충돌 안내가 토스트로 또 뜨지 않는다.
  onError: (error) => {
    // IP 차단은 토스트가 아니라 App.vue 의 IpBlockedDialog 가 알린다. 코드는 프로젝트의 에러 카탈로그 것.
    if (error.code === 'ERR_IP_NOT_ALLOWED') {
      ipBlock.blocked = true
      ipBlock.ip = (error.details as { clientIp?: string } | undefined)?.clientIp ?? ''
      return
    }
    // 🔴 401 은 토스트하지 않는다. 갱신까지 실패한 401 은 "로그인 필요" 라는 정상 경로다 — 안 거르면
    //    로그인 화면에 처음 올 때마다(`/auth/me` 401) 오류 토스트가 뜨고, 비밀번호를 틀리면 로그인
    //    화면 문구와 토스트로 두 번 알린다. 401 뒤의 이동은 main.ts 의 onAuthFailure 와 가드 몫이다.
    if (error.status === 401) return
    toast.error(error.message)
  },
})

export const { api } = client
```

admin-server 를 쓰는 앱은 라우트가 모두 `routePrefix`(기본 `'admin'`) 아래라는 것을 baseURL 과 경로 중 **한 곳에서만** 셈한다. 한 앱 안에서 둘 중 하나로 맞춘다.

- (가) `baseURL: '/api/admin'`(global prefix + routePrefix) — 위 `refreshPath` · `noRetryPaths`, 아래 스토어의 `'/auth/…'`, 「세션 · 비밀번호」 예제의 `'/sessions/…'` · `'/users/…'` · `'/auth/password'` 가 그대로 맞는다. 「조직」 · 「약관」의 「Phase 2 서버를 쓰는 새 서비스」 예제는 `'/admin'` 을 떼고 쓴다. admin-server README 「admin-ui 와 맞물리기」가 이 갈래다.
- (나) `baseURL: '/api'`(global prefix 만) — 모든 경로에 `'/admin'` 을 붙인다: `refreshPath: '/admin/auth/refresh'`, `noRetryPaths: ['/admin/auth/login']`, 스토어 `'/admin/auth/me'` · `'/admin/auth/login'` · `'/admin/auth/logout'`, `'/admin/auth/password'` · `'/admin/sessions/…'` · `'/admin/users/…'`. 「Phase 2 서버를 쓰는 새 서비스」 예제가 이 갈래다.

🔴 섞으면 갱신만 404 다(`/api/auth/refresh` 나 `/api/admin/admin/auth/refresh`) — 액세스 토큰이 만료될 때마다(기본 15분) 로그인 화면으로 튕기고, 개발 중에는 바로 안 보인다.

```ts
// stores/app.ts
import { ApiError, createAppStore, type AdminUserInfo } from '@ssworks/admin-ui'
import { api } from '../api/client'
import { resetIpBlock } from '../state/ip-block'

export const useAppStore = createAppStore<AdminUserInfo>('app', {
  fetchMe: () => api.get<AdminUserInfo>('/auth/me'),
  // 🔴 IP 차단 플래그는 로그인·로그아웃 때 비운다(hangang 스토어가 그랬다). 안 비우면 대화상자의
  //    "로그아웃" 을 눌러 로그인 화면으로 가도 대화상자가 그대로 떠 있다. 여전히 차단이면 다음
  //    요청의 onError 가 다시 세운다.
  login: async (credentials) => {
    resetIpBlock()
    await api.post('/auth/login', credentials)
  },
  logout: async () => {
    try {
      await api.post('/auth/logout')
    } finally {
      resetIpBlock()
    }
  },
  isForbidden: (error) => error instanceof ApiError && error.status === 403,
})
```

```ts
// composables/usePermission.ts
import { createUsePermission } from '@ssworks/admin-ui'
import { useAppStore } from '../stores/app'
import type { Permission } from '../permissions'

export const usePermission = createUsePermission<Permission>(
  () => useAppStore().userInfo?.permissions ?? [],
)
```

```ts
// router/index.ts
import { createRouter, createWebHistory } from 'vue-router'
import {
  createAdminGuard,
  createTitleGuard,
  defineAdminRoute,
  installChunkRecovery,
} from '@ssworks/admin-ui'
import { usePermission } from '../composables/usePermission'
import { useAppStore } from '../stores/app'
import type { Permission } from '../permissions'

export const routes = [
  defineAdminRoute<Permission>({
    path: '/users',
    component: () => import('../pages/UsersPage.vue'),
    meta: { title: '사용자', permissions: ['org.users:read'], menu: { icon: 'mdi-account' } },
  }),
  defineAdminRoute<Permission>({
    path: '/login',
    component: () => import('../pages/LoginPage.vue'),
    meta: { title: '로그인', layout: 'auth', isPublic: true, needNonAuth: true },
  }),
  // 가드가 권한 없음으로 보내는 곳(기본 `paths.forbidden`). 인증은 됐고 권한만 없는 상태로 오는 화면이다.
  defineAdminRoute<Permission>({
    path: '/403',
    component: () => import('../pages/ForbiddenPage.vue'),
    meta: { title: '접근 권한 없음', layout: 'auth', selfOnly: true },
  }),
]

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

router.beforeEach(
  createAdminGuard<Permission>({
    ensureInitialized: () => useAppStore().initialize(),
    isAuthorized: () => useAppStore().authorized,
    isPermissionDenied: () => useAppStore().permissionDenied,
    check: usePermission(),
  }),
)
router.afterEach(createTitleGuard('My Admin'))
installChunkRecovery(router)
```

```ts
// main.ts
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { START_LOCATION } from 'vue-router'
import { createAdminUi } from '@ssworks/admin-ui'
import '@ssworks/admin-ui/style.css'
import App from './App.vue'
import { client } from './api/client'
import { confirm } from './plugins/confirm'
import { toast } from './plugins/toast'
import { vuetify } from './plugins/vuetify'
import { router } from './router'
import { ipBlock } from './state/ip-block'
import { useAppStore } from './stores/app'

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.use(vuetify)
app.use(toast)
app.use(confirm)
app.use(
  createAdminUi({
    siteName: 'My Admin',
    user: () => useAppStore().userInfo, // 호출 시점마다 평가된다 — 값을 캐시하지 않는다
    // 🔴 거부하면 안 된다 — 거부하면 로그아웃 뒤 이동이 건너뛰어진다. createAppStore().logout 은
    //    서버 호출이 실패해도 세션을 비우고 resolve 한다.
    logout: () => useAppStore().logout(),
    ipBlocked: () => ipBlock,
  }),
)

// 갱신까지 실패 = 로그아웃 상태. api/client.ts 가 라우터·스토어를 모르도록 여기서 잇는다(gise main.ts).
client.onAuthFailure(() => {
  useAppStore().clearSession()
  const current = router.currentRoute.value
  // 🔴 첫 내비게이션 중(START_LOCATION)에는 이동하지 않는다 — 미인증 첫 진입은 정상 경로라 가드가
  //    /login 으로 보낸다. 여기서 또 보내면 진행 중인 내비게이션을 기다리는 체인과 엉켜
  //    `/login?redirect=/` 가 생기거나 isReady() 가 안 풀려 화면이 백지가 된다(hangang api/client.ts).
  //    이미 로그인 화면이면 그대로 둔다.
  if (current === START_LOCATION || current.path === '/login') return
  void router.replace({ path: '/login', query: { redirect: current.fullPath } })
})

app.mount('#app')
```

```vue
<!-- App.vue — 🔴 IpBlockedDialog 는 여기(AdminShell #overlays 가 아니다). default 레이아웃 안에만 두면
     로그인 화면에서 안 뜬다 -->
<script setup lang="ts">
  import { computed } from 'vue'
  import { useRoute } from 'vue-router'
  import { VApp } from 'vuetify/components'
  import { AdminConfirm, AdminToast, IpBlockedDialog } from '@ssworks/admin-ui'
  import AuthLayout from './layouts/auth.vue'
  import DefaultLayout from './layouts/default.vue'

  const route = useRoute()
  const layout = computed(() => (route.meta.layout === 'auth' ? AuthLayout : DefaultLayout))
</script>

<template>
  <VApp>
    <component :is="layout" />
    <AdminToast />
    <AdminConfirm />
    <IpBlockedDialog />
  </VApp>
</template>
```

```vue
<!-- layouts/default.vue -->
<script setup lang="ts">
  import { AdminShell, buildMenu } from '@ssworks/admin-ui'
  import { routes } from '../router'
  import type { Permission } from '../permissions'

  const items = buildMenu<Permission>(routes, { groups: [{ key: 'org', title: '조직' }] })
</script>

<template>
  <AdminShell :menu-props="{ items }" :app-bar-props="{ showTeamRole: true }" />
</template>
```

`layouts/auth.vue` 는 `<AuthShell />` 하나다.

#### 파일 기반 라우팅이면 `depth: 'all'`

`vue-router/auto-routes` + `setupLayouts()`(vite-plugin-vue-layouts-next)는 최상위 레코드를 레이아웃 래퍼(`{ path: '/users', component: Layout, children: [{ path: '', meta, component: Page }] }`)로 낸다. 기본 `depth: 1` 은 그 래퍼만 보므로 메뉴가 비어 있다 — **`depth: 'all'`** 을 켠다. 메뉴의 `id`·`to` 는 레코드의 `path` 가 아니라 부모에 이은 전체 경로(`''` → 부모 경로, `invite` → `/users/invite`)다.

```ts
import { routes } from 'vue-router/auto-routes'

const items = buildMenu<Permission>(routes, { groups, depth: 'all' }) // setupLayouts(routes) 를 넘겨도 같다
```

`assertParentAnyPermissionsCoverChildren` 은 `meta.anyPermissions` 를 **선언한** 레코드만 검사한다(그 값을 상속하는 후손의 `permissions` 를 덮어야 한다). 선언 없는 `setupLayouts` 래퍼·폴더 노드는 건너뛰므로 파일 기반 라우팅에서도 쓸 수 있다.

🔴 `depth: 'all'` 은 **`meta.menu` 를 가진 모든 깊이의 레코드**를 드로어 항목으로 만든다 — 설정 셸(`SettingsShell`)의 자식이 좌측 메뉴용으로 `meta.menu`(아이콘 · 순서)를 가지면 드로어에도 올라간다. 하위 페이지를 폴더(`users/index.vue`) 대신 점 표기(`users.new.vue` · `users.[id].vue` — 중첩 없는 최상위 라우트)로 두면 날 `routes` 를 기본 depth 1 로 넘겨도 된다(템플릿 `kim5257-project-template` `preset/admin` 이 이 갈래다).

## 목록 · 쓰기

아래는 hangang 형 서버 예다 — admin-server 는 검색이 `filter[keyword]`(아이디 · 이름 부분일치)이고 퇴사 본문에 `resignDate` 가 필수다(admin-server README 「사용자 · 계정」).

```ts
const applied = ref({ userId: '', teamNo: undefined as bigint | undefined })
const { page, itemsPerPage, sortBy, items, total, loading, error, isFiltered, reload } =
  useServerTable({
    fetch: (params) => api.get<Paginated<UserRow>>('/users', { params }),
    sort: { keys: ['userId', 'joinAt'], default: { key: 'joinAt', order: 'desc' } },
    filters: () => ({ userId: applied.value.userId || undefined, teamNo: applied.value.teamNo }),
    urlSync: bindQueryCodecs(applied, {
      userId: withDefault(queryCodec.string(), ''),
      teamNo: queryCodec.bigint(),
    }),
  })

const { run, submitting, fieldErrors, confirmDialog, reauthDialog } = useWriteFlow()
function resign(no: bigint) {
  void run({
    gate: 'reauth',
    message: '이 계정을 퇴사 처리합니다.',
    action: ({ currentPassword }) => api.post(`/users/${no}/resign`, { currentPassword }),
    onSuccess: () => reload(),
  })
}

function saveUser() {
  void run({
    action: () => api.post('/users', form.value),
    // 폼이 그리는 키. 검증 오류의 키가 전부 여기 있을 때만 처리됨(전역 토스트 없음)
    fields: ['userId', 'userName'],
    onSuccess: () => reload(),
  })
}
```

```vue
<DataTableBody
  v-model:page="page"
  v-model:items-per-page="itemsPerPage"
  v-model:sort-by="sortBy"
  :headers="headers"
  :items="items"
  :items-length="total"
  :loading="loading"
>
  <template #no-data>
    <!-- 🔴 조회 실패면 "아직 없음" 이 아니라 오류와 다시 시도 — 실패 중에 만들기를 권하지 않는다 -->
    <div v-if="error" role="alert">목록을 불러오지 못했습니다. <VBtn variant="text" @click="reload">다시 시도</VBtn></div>
    <EmptyState v-else :filtered="isFiltered" title="아직 없습니다" filtered-title="조건에 맞는 항목이 없습니다" />
  </template>
</DataTableBody>
<VTextField v-model="form.userId" label="아이디" :error-messages="fieldErrors.userId" />
<VBtn :disabled="submitting" @click="resign(no)">퇴사 처리</VBtn>
<ConfirmDialog v-bind="confirmDialog" />
<ReauthDialog v-bind="reauthDialog" />
```

- 반환값은 ref 묶음이다 — 구조 분해해서 템플릿에 건다(템플릿은 최상위 바인딩만 언래핑한다).
- 조회가 실패하면 `error` 가 서고 `items` 는 빈 배열이다 — `#no-data` 는 `error` 를 먼저 본다(아니면 실패가 '아직 없음' 으로 보인다).
- 표는 "적용된" 필터만 본다. 입력값과 적용값을 나눠 Enter · 버튼으로 적용한다.
- 정렬 헤더는 오름 → 내림 → 기본 정렬로 돈다. 🔴 기본 정렬 열만은 내림 ↔ 오름을 오간다(0.9.0 — 그 전에는 기본 열이 오름에 닿지 못했다). URL 에는 기본값만 빠진다(`sort=joinAt:asc` 는 남는다). 코드로 기본 정렬로 되돌리려면 `sortBy.value = [{ key: 'joinAt', order: 'desc' }]` — 이미 기본 정렬일 때 `[]` 를 넣으면 반대 방향이 된다.
- `urlSync` 를 쓰는 화면은 동적 세그먼트 상세 라우트(`/users/:id`)가 아니어야 한다 — 같은 컴포넌트가 재사용돼 URL 감시가 꺼진다.
- 목록이 중첩 자식 라우트(`/users` 아래 `/users/:id` 드로어) 밑에서도 마운트된 채 남는 구조라면 상태와 URL 이 어긋날 수 있다 — 그런 화면에서는 `urlSync` 를 피하거나 쓰지 않는다.
- 🔴 검증 오류는 `fields` 가 키를 **전부** 덮을 때만 처리됨으로 표시돼 전역 토스트가 뜨지 않는다. 하나라도 밖이면(루트 `''` · 중첩 경로 포함) 전역 토스트가 알린다 — `fields` 를 안 주면 늘 그렇다. `fieldErrors` 는 어느 경우든 채운다. 키는 정확히 일치해야 한다(`permissions` 는 `permissions.3` 을 덮지 않는다).
- 재인증 관문의 `currentPassword` 검증 오류는 재인증 다이얼로그 안에 보이고, 다이얼로그는 열린 채 남는다.
- 서버는 revision 충돌에 `ERR_COMMON_REVISION_CONFLICT`, 검증 실패에 `ERR_COMMON_VALIDATION` + `details.issues[{ path: (string|number)[], message }]` 를 보낸다.

## 역할 · 설정

```ts
const categories: PermissionMatrixCategory[] = [
  {
    id: 'org',
    label: '조직',
    columns: [
      { action: 'read', label: '읽기' },
      { action: 'write', label: '편집' },
    ],
    rows: [
      { resource: 'org.users', label: '직원' },
      { resource: 'org.roles', label: '역할' },
    ],
  },
]

const {
  roles,
  selected,
  select,
  startCreate,
  form,
  matrix,
  canToggleAll,
  conflicted,
  canSave,
  save,
  remove,
  move,
  canMove,
  submitting,
  fieldErrors,
  confirmDialog,
  reauthDialog,
} = useRoleEditor({
  api: rolesApi, // list · create · update · remove · move — 프로젝트 API 어댑터
  permissions: permissions.ALL_PERMISSION_VALUES,
  canWrite: () => check.hasPermission(PERMISSIONS.ORG_ROLES_WRITE),
  implies: permissions.implies, // 서버 정규화와 같은 표
  fullAccessOnly: permissions.fullAccessOnly, // 전권 전용 칸 — 꺼져 있으면 켤 수 없다(켜진 기존 역할은 끌 수 있다)
  reauth: true,
  fields: ['roleName', 'isDefault'], // 폼이 그리는 키 — 이 키의 검증 오류만 처리됨(기본 ['roleName'])
  onSelfRoleSaved: async () => {
    await appStore.refresh()
    if (!check.hasPermission(PERMISSIONS.ORG_ROLES_READ)) await router.replace('/403')
  },
})
```

```vue
<VTextField
  v-model="form.roleName"
  label="역할 이름"
  name="roleName"
  :error-messages="fieldErrors.roleName"
/>
<VSwitch v-model="form.isDefault" label="기본 역할" :error-messages="fieldErrors.isDefault" />
<VSwitch v-model="form.isAll" :disabled="!canToggleAll" label="전체 권한" />
<VAlert
  v-if="conflicted"
  type="warning"
>다른 사람이 먼저 바꿨습니다. 역할을 다시 선택하면 최신 값으로 열립니다.</VAlert>
<PermissionMatrix v-bind="matrix" :categories="categories" />
<VBtn :disabled="!canSave" :loading="submitting" @click="onSave">저장</VBtn>
<ConfirmDialog v-bind="confirmDialog" />
<ReauthDialog v-bind="reauthDialog" />
```

- 템플릿 테스트에서 `assertMatrixCoversPermissions(categories, permissions.ALL_PERMISSION_VALUES)` 를 부른다 — 권한을 카탈로그에 더하고 매트릭스에 안 넣으면 그 권한은 화면에서 줄 길이 없다.
- 🔴 전체 권한은 매트릭스 행이 아니라 `form.isAll` 스위치다. `categories` 에 `'*'` 행을 만들지 않는다.
- 어댑터 `list()` 는 전량을 `displayOrder` 오름차순으로 준다 — 쪽을 나누는 서버면 끝까지 받아 이어 붙인다.
- 수정 · 삭제 본문에는 `revision` 이 실린다. 서버는 불일치에 409 `ERR_COMMON_REVISION_CONFLICT` 를 보낸다. 이동은 `revision` 과 무관하고 재인증도 없다.
- 성공 문구는 `save()` · `remove()` · `move()` 가 `true` 를 돌려줄 때 화면이 띄운다. 처리 안 된 실패는 전역 `onError` 가 알린다.
- 저장 검증 오류 중 `fields`(기본 `['roleName']`) 에 든 키만 처리됨이다 — 폼이 `isDefault` · `permissions` 오류를 그리면 `fields` 에 더한다. 나머지는 `fieldErrors` 에 채워지고 전역 토스트도 뜬다.
- `isDirty` 를 `useDirtyGuard` 에 이으면 다른 역할로 옮길 때 경고할 수 있다.
- 관문 문구의 용어(직책 · 권한 그룹)는 `dialogText` 로 바꾼다.

#### `PermissionMatrix` props · 슬롯

| prop / 슬롯                      | 내용                                                                                                                                |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `v-model`                        | 체크된 권한 키 배열. 칸 키는 `자원:액션`(`'org.users:read'`)                                                                        |
| `categories`                     | 한 표에 카테고리마다 머리 줄 + 행(자원) × 열(액션). 같은 순번 열이 카테고리를 넘어 한 줄로 선다 — 열이 적은 카테고리는 끝 칸이 빈다 |
| `permissions`                    | 유효 권한 목록(카탈로그). 칸 키가 여기 없으면 그 칸은 비활성 · 미체크                                                               |
| `disabled`                       | 기본 `false`. 칸 전부 비활성                                                                                                        |
| `canPick`                        | `(permission) => boolean`. false 인 칸은 비활성(권한 상승 방지)                                                                     |
| `#row-extra="{ row, category }"` | 행 끝 열 — scope 선택 상자 같은 프로젝트 몫. 슬롯을 주지 않으면 열이 생기지 않는다                                                  |

### 설정 셸

```ts
defineAdminRoute<Permission>({
  path: '/settings',
  component: () => import('./pages/settings.vue'), // <SettingsShell />
  meta: { anyPermissions: [P.SETTING_READ, P.ORG_ROLES_READ] }, // 🔴 자식 권한의 합집합 이상
  children: [
    { path: 'site', component: SitePage, meta: { title: '사이트', permissions: [P.SETTING_READ] } },
    {
      path: 'roles',
      component: RolesPage,
      meta: { title: '역할', permissions: [P.ORG_ROLES_READ], menu: { icon: 'mdi-account-key' } },
    },
  ],
})
```

| prop / 슬롯     | 내용                                                                        |
| --------------- | --------------------------------------------------------------------------- |
| `check`         | `PermissionCheck`. 생략하면 `useAdminUi().user()?.permissions`(게터)로 판정 |
| `forbiddenPath` | 허용된 자식이 없을 때 갈 곳. 기본 `'/403'`(가드 기본값과 같음)              |
| `menuWidth`     | 메뉴 pane 너비. 기본 `'240px'`                                              |
| default 슬롯    | 기본 내용 `<RouterView />`. 전환 효과 등으로 감쌀 자리                      |

🔴 **`SettingsShell` 은 부모가 정한 높이(definite height)를 받는다.** 셸 · 메뉴 pane · 자식 페이지의 `ColumnPane` 이 모두 `height: 100%` 다 — 높이가 없으면 `scrollable` pane 의 본문이 0 높이로 접히거나 페이지 전체가 스크롤된다(`PanelLayout` 과 같다). 앱바 높이는 숫자로 박지 않고 Vuetify 가 `VMain` 에 다는 `--v-layout-top` 으로 뺀다 — 프리셋(compact) 앱바는 48px 다.

```vue
<!-- pages/settings.vue -->
<template>
  <div class="settings"><SettingsShell /></div>
</template>

<style scoped>
  .settings {
    height: calc(100dvh - var(--v-layout-top, 64px));
  }
</style>
```

- `AdminShell` 의 `banner` 슬롯에 내용이 있으면 그 높이만큼 넘친다 — 배너 높이도 뺀다.
- `PanelLayout` · 팀 화면처럼 높이를 받아야 하는 다른 페이지도 같은 식이다.

- 메뉴는 직속 자식의 `meta` 에서 만든다(인덱스 `path: ''` · `:id` 자식 제외, 제목은 `meta.menu.title` → `meta.title`, 순서는 `meta.menu.order` → 선언 순서). 부모로 들어오면 권한이 있는 첫 자식으로 보내고, 없으면 `forbiddenPath`(기본 `/403`).
- 🔴 부모의 `anyPermissions` 가 자식 권한을 덮지 않으면 가드가 셸을 열기 전에 막는다 — 라우트 테스트에서 `assertParentAnyPermissionsCoverChildren(routes)` 를 부른다.
- 설정 자식은 사이드바에 올리지 않는다(`buildMenu` 의 `depth: 1` 기본값).
- 자식 페이지는 자기 루트에서 `ColumnPane` 을 낸다 — 셸의 메뉴 pane 옆에 나란히 붙는다.

## 세션 · 비밀번호

### 내 세션

```ts
const mine = useSessions({
  list: () => api.get<{ items: AdminSession[] }>('/sessions/me').then((r) => r.items),
  revoke: (row) => api.del(`/sessions/me/${row.sessionNo}`),
  revokeOthers: () => api.post<AdminSessionRevokeResult>('/sessions/me/revoke-others'),
  onRevoked: ({ action, revokedCount }) =>
    toast.success(
      action === 'revokeOthers' && revokedCount != null
        ? `다른 세션 ${revokedCount}개를 끝냈습니다.`
        : '세션을 끝냈습니다.',
    ),
})
```

```vue
<SessionTable v-bind="mine.table.value">
  <template #no-data>{{ mine.loadError.value ? '세션을 불러오지 못했습니다.' : '로그인된 세션이 없습니다.' }}</template>
</SessionTable>
<VBtn
  :disabled="!mine.canRevokeOthers.value"
  @click="mine.revokeOthers()"
>다른 세션 모두 끝내기</VBtn>
<ConfirmDialog v-bind="mine.confirmDialog.value" />
```

### 관리자 전체 목록

```ts
const applied = ref({ keyword: '' })
const all = useSessions({
  fetch: (params) => api.get<Paginated<AdminSessionListItem>>('/sessions', { params }),
  filters: () => ({ keyword: applied.value.keyword || undefined }),
  revoke: (row) => api.del(`/sessions/${row.sessionNo}`),
  revokeUser: (row) => api.del<AdminSessionRevokeResult>(`/sessions/user/${row.userNo}`),
  canWrite: () => check.hasPermission(PERMISSIONS.SESSIONS_WRITE),
  onSelfSignedOut: async () => {
    appStore.clearSession()
    await router.replace('/login')
  },
})
```

```vue
<SessionTable v-bind="all.table.value" show-user show-login-at>
  <template #no-data>{{ all.loadError.value ? '세션을 불러오지 못했습니다.' : '세션이 없습니다.' }}</template>
</SessionTable>
<ConfirmDialog v-bind="all.confirmDialog.value" />
```

- 🔴 지금 쓰는 세션 행에는 "끝내기" 가 없다 — 로그아웃 버튼이 정상 경로다. 서버도 거부해야 한다.
- 내 계정 전체 끊기는 1인칭 경고로 확인받고, 성공하면 재조회 대신 `onSelfSignedOut` 을 부른다.
- 성공 문구는 `onRevoked` 로 화면이 띄운다. 서버가 `revokedCount` 를 주지 않으면 개수를 지어내지 않는다.
- 계정별 세션 다이얼로그는 대상마다 자식 컴포넌트를 새로 마운트한다 — `<AccountSessions v-if="target" :key="String(target.userNo)" :user="target" />` — 이 컴포넌트의 setup 이 `useSessions({ list: () => …(props.user.userNo), … })` 를 부른다(immediate). 전량 모드는 실패해도 rows 를 두므로 인스턴스를 재사용하면 앞 사람의 세션이 남는다. 내 계정 · 상위 계정 행의 버튼을 막는 판단은 사용자 목록 화면의 몫이다.

#### 표 문구

열 제목 · 버튼 · 접근 이름은 `useSessions({ messages })` 로 바꾼다 — 확인 창 문구와 같은 곳이다. `revokeUserButton` 을 바꾸면 그 접근 이름과 "사용자 전체 끊기" 확인 창 제목(남 · 본인)이 따라온다.

- `revokeButton` 을 바꾸면 접근 이름은 그대로 "… 세션 끝내기 (마지막 활동 …)" 이므로 같은 말을 쓰려면 `revokeButtonLabel` 도 함께 준다.

```ts
const all = useSessions({
  // … 위와 같음
  messages: { userColumn: '운영자', revokeUserButton: '운영자 전체 끊기' },
})
```

| 키                                                                                                     | 기본값                                                      |
| ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| `userColumn` · `deviceColumn` · `ipColumn` · `loginAtColumn` · `lastAccessAtColumn` · `expireAtColumn` | 사용자 · 기기 · IP · 로그인 · 마지막 활동 · 만료            |
| `currentDevice` · `currentDeviceNote`                                                                  | 이 기기 · 이 기기는 로그아웃으로 끝냅니다.                  |
| `revokeButton` · `revokeButtonLabel(row, view)`                                                        | 끝내기 · `{이름 · }{기기} 세션 끝내기 (마지막 활동 {시각})` |
| `revokeUserButton` · `revokeUserButtonLabel(row, view)`                                                | 사용자 전체 끊기 · `{이름}({아이디}) {view.button}`         |

- `view` = `{ device, lastAccessAt, showUser, button }` — 표가 셈한 기기 요약 · `formatDate` 를 거친 시각 · 사용자 열 표시 여부 · 그 버튼의 문구.
- 🔴 `v-bind="all.table.value"` 뒤에 `:messages` 를 따로 주면 바인딩의 것을 통째로 덮는다(병합하지 않는다) — `useSessions` 한 곳에서 바꾼다. `useSessions` 없이 표만 쓸 때는 `SessionTable` 의 `messages` prop 으로 바꾼다.
- 빈 목록 문구는 그대로 `emptyText` · `#no-data` 다.

### 임시 비밀번호

```ts
const issued = ref<string | null>(null)
const target = ref<UserRow | null>(null) // 초기화를 시작한 대상 — 다이얼로그 문구에 쓴다
async function resetPassword(user: UserRow) {
  if (user.userId === me.value?.userId) return // 자기 계정 초기화는 막는다 — 비밀번호 변경 화면이 정규 경로다
  target.value = user
  await run({
    gate: 'reauth', // 또는 { gate: 'confirm', reversible: false } — 프로젝트 정책
    message: `「${user.userName}」의 비밀번호를 임시 비밀번호로 바꾸고 접속 세션을 모두 끊습니다.`,
    action: ({ currentPassword }) =>
      api.post<AdminTemporaryPassword>(`/users/${user.userNo}/password-reset`, { currentPassword }),
    onSuccess: (r) => {
      issued.value = r.temporaryPassword
      void reload()
    },
  })
}
```

```vue
<TemporaryPasswordDialog v-model="issued" mode="reset" :target="target" sessions-revoked />
```

- 🔴 `v-model` 이 곧 값이다 — 닫으면 `null` 이 되어 값이 남지 않는다. 값을 다른 상태에 복사해 두지 않는다.
- 🔴 초기화 뒤에 세션 끊기 API 를 또 부르지 않는다 — 서버가 같은 트랜잭션에서 이미 끊었고, 또 부르면 일어나지 않은 강제 종료가 감사 로그에 남는다.
- 복사 결과는 다이얼로그 안에 나온다. 클립보드를 못 쓰는 사내 http 주소에서도 값은 화면에 글자로 남는다.

### 비밀번호 변경 · 강제 변경

```ts
// 프로젝트 shared 패키지에서 한 번 정의해 서버와 화면이 같이 쓴다
export const passwordPolicy = definePasswordPolicy() // 기본 8 · 200

const { run, fieldErrors } = useWriteFlow()
const submit = (body: { currentPassword: string; newPassword: string }) =>
  run({
    action: () => api.patch('/auth/password', body),
    fields: ['currentPassword', 'newPassword'], // 🔴 재인증 관문을 쓰지 않는다 — 본문이 이미 현재 비밀번호를 받는다
    onSuccess: async () => {
      await appStore.refresh() // 🔴 강제 변경 표시를 서버 값으로 되돌린다
      toast.success('비밀번호를 바꿨습니다.')
      await router.replace(safeRedirect(route.query.redirect))
    },
  })
```

```vue
<PasswordChangeForm
  :policy="passwordPolicy"
  :submit="submit"
  :errors="fieldErrors"
  :user-id="me?.userId"
/>
```

```ts
createAdminGuard({
  // …
  isPasswordChangeRequired: () => appStore.userInfo?.isPasswordChangeRequired === true,
  paths: { passwordChange: '/password' },
})
```

- 서버는 본문을 `passwordPolicy.changePasswordSchema` 로 검증하고, 틀린 현재 비밀번호를 `ERR_COMMON_VALIDATION` + `details.issues[{ path: ['currentPassword'] }]` 로 보낸다 — 폼은 그 칸 옆에 낸다.
- 강제 변경 화면(auth 레이아웃, "임시 비밀번호로 로그인했습니다" 안내, 변경 필요 상태에서 돌아가기 숨김, 로그아웃 버튼)은 템플릿이 조립한다.

## 조직

팀 트리와 2열 인원 목록. 3열(사용자 폼)과 페이지 배치는 템플릿 몫이다. 화면 UX 의 정본은 ssworks-axion-admin 이다(0.16.0 — `docs/superpowers/specs/2026-12-09-admin-ui-teams-axion-ux-design.md`).

### Phase 2 서버를 쓰는 새 서비스

```ts
const teams = useTeamTree({
  load: () => api.get<AdminTeamTree>('/admin/teams/tree').then((r) => r.items),
  create: (body) => api.post('/admin/teams', body),
  rename: (teamNo, body) => api.patch(`/admin/teams/${teamNo}`, body),
  remove: (teamNo) => api.del(`/admin/teams/${teamNo}`),
  move: ({ teamNo, ...body }) => api.patch(`/admin/teams/${teamNo}/move`, body),
  topLevel: true,
  canWrite: () => can('org.teams:write'),
  onDone: (e) => toast.success(e.message),
})
```

```vue
<VBtn
  v-if="teams.editing.value"
  prepend-icon="mdi-plus"
  @click="teams.startCreate(null)"
>최상위 팀 추가</VBtn>
<ColumnLayout divider>
  <ColumnPane width="400px">
    <TeamTree v-bind="teams.tree.value" />
  </ColumnPane>
  <ColumnPane width="320px">
    <TeamUserList ref="userList" v-model="selectedUserNo" :team-no="teams.selected.value" :load="loadMembers">
      <template #bottom><VBtn block :disabled="teams.selected.value == null" prepend-icon="mdi-account-plus" variant="tonal" @click="startAdd">사용자 추가</VBtn></template>
    </TeamUserList>
  </ColumnPane>
  <ColumnPane>…사용자 폼(템플릿)…</ColumnPane>
</ColumnLayout>
<TeamMoveDialog v-bind="teams.moveDialog.value" />
<ConfirmDialog v-bind="teams.confirmDialog.value" />
```

```ts
// Member 에 teamName · roleName 을 채우면 기본 행이 부제 「아이디 · 팀 이름」 과 오른쪽 역할을 그린다
const loadMembers = (q: TeamUserQuery) =>
  api.get<{ items: Member[]; total: number | bigint }>('/admin/users', {
    params: {
      page: q.page,
      itemsPerPage: q.itemsPerPage,
      filter: { teamNo: q.teamNo, recursive: q.recursive, keyword: q.keyword },
    },
  })
// 제네릭 SFC 의 ref 는 노출한 모양으로 적는다
const userList = useTemplateRef<{ reload(): Promise<void> }>('userList')
// 3열에서 사용자를 저장한 뒤 — 같은 조건으로 다시
userList.value?.reload()
```

- **평소엔 고르기, 쓰기는 편집 모드.** 행을 누르면 그 팀을 고르고(`teams.selected`) 2열이 바뀐다. 트리 아래 [팀 편집] 을 누르면 편집 모드다 — ⋮ 메뉴 · 끌어 옮기기 · 휴지통이 생기고, 검색어가 비워지고 검색 칸이 꺼지며, 행을 눌러도 고르지 않는다. [편집 완료] 로 나온다. `canWrite` 가 거짓이면 [팀 편집] 이 없다. 편집 상태는 `useTeamTree` 가 가진다(`teams.editing` — `v-bind="teams.tree.value"` 한 줄에 실린다).
- **⋮ 메뉴** — 이름 변경 · 하위 팀 추가 · 위로 이동 · 아래로 이동 · 다른 팀 아래로 이동… · 삭제. `canAct` 가 거부한 동작은 항목이 빠진다(이동 셋은 `'move'`, 삭제는 `'remove'` 판정). 하나도 없으면 ⋮ 도 없다.
- 이동 요청은 기준 형제 번호 `{ teamNo, parentTeamNo, beforeTeamNo }`(`beforeTeamNo: null` = 맨 끝)다. 위로 · 아래로 · 끌기 · 이동 창이 모두 같은 모양이고, 순서 값은 서버가 계산한다.
- **끌어 옮기기**는 같은 상위 팀 안이라도 「팀 이동」 확인을 받는다. 취소 · 실패면 놓기 전 모양으로 돌아가고, 제자리에 놓으면 아무것도 하지 않는다. 편집 모드에서도 끌기를 막으려면 `:draggable="false"`(휴지통도 없어진다). Alt+화살표 이동은 막는다.
- **키보드** — ⋮ 의 위로 · 아래로는 확인 없이 바로 저장한다. 「다른 팀 아래로 이동…」 창은 상위 팀과 위치(맨 앞 · 「{형제} 다음」)를 고른다 — 지금 상위 팀도 후보라 같은 상위 안에서 원하는 자리로 옮기는 길이기도 하다. 행에 ↑↓ 단추를 두려면 `:show-order-buttons="true"`(편집 모드에서만 보인다).
- **삭제** — 편집 모드 아래 막대의 휴지통에 끌어 놓거나 ⋮ 삭제 → 「팀 삭제」 확인. 지울 수 없는 팀(`canAct(…, 'remove')` 가 거짓)은 휴지통 위에서 금지 커서다. 좁은 화면에서는 휴지통이 없다(⋮ 삭제).
- 만들기 · 이름 바꾸기는 노드 안 입력칸이다. Enter · ✓ · **바깥 누르기**가 저장, Esc · ✕ 가 취소. 실패하면 입력칸과 글자를 두고 그 아래 서버 문구를 보인다(토스트 없음). [편집 완료] 는 열린 입력칸을 건드리지 않는다 — 누르는 순간 바깥 누르기 저장이 먼저 돈다.
- 시스템 팀처럼 막을 노드는 `canAct: (node, action) => …` 로 막는다(`'addChild' | 'rename' | 'remove' | 'move'`). 어댑터를 주지 않은 동작은 아예 생기지 않는다.
- 최상위 팀을 화면에서 만들고 옮기려면 `topLevel: true` 와 페이지의 [최상위 팀 추가](`teams.startCreate(null)` — 편집 모드를 함께 켠다). 버튼은 `teams.editing.value` 일 때만 보이기를 권한다.
- **2열** — 치는 대로 서버 검색이다(300ms 멈추면, Enter · ✕ 는 바로). `TeamUserQuery.keyword` 는 칸에 보이는 글자(앞뒤 공백 제거)다. 하위 팀 포함 스위치는 기본 켜짐. 기본 행은 이름 · 부제(하위 팀 포함이면 「아이디 · 팀 이름」) · 오른쪽 역할이다 — `#item` 슬롯을 주면 행 안쪽 전체(역할 포함)를 덮는다. 사람을 누를 때마다 `pick`. `#bottom` 은 킷이 트리 아래 막대와 같은 여백 상자(8px)로 감싼다 — 단추만 넣는다(여백을 더 두면 트리 [팀 편집] 과 어긋난다).
- **문구** — 확인 창은 `useTeamTree({ messages })`, 메뉴 · 단추는 `<TeamTree v-bind="teams.tree.value" :messages="…" />`, 이동 창은 `<TeamMoveDialog … :messages="…" />`(`DEFAULT_TEAM_MOVE_DIALOG_MESSAGES`). 킷 기본은 「인원」 이다 — 「직원」 같은 말은 여기서 덮는다.

### 좁은 화면

창이 좁으면 세 칸을 한 칸씩 보인다. 보이는 칸은 쿼리(`?pane=`)라 뒤로 가기 · 새로 고침 · 링크가 칸을 지킨다.

```vue
<script setup lang="ts">
  const compact = useCompact('lg')
  const { isVisible, open, back } = useCompactPane({
    steps: ['tree', 'members', 'user'] as const,
    reachable: (step) =>
      step === 'members'
        ? teams.selected.value != null
        : step === 'user'
          ? selectedUserNo.value != null
          : true,
    compact,
  })
</script>

<template>
  <ColumnLayout :compact="compact" divider>
    <ColumnPane v-show="isVisible('tree')" width="400px">
      <TeamTree v-bind="teams.tree.value" @pick="open('members')" />
    </ColumnPane>
    <ColumnPane v-show="isVisible('members')" width="320px">
      <template #top><CompactBackBar v-if="compact" label="팀 목록" @back="back" /></template>
      <TeamUserList … @pick="open('user')" />
    </ColumnPane>
    <ColumnPane v-show="isVisible('user')" scrollable>
      <template #top><CompactBackBar v-if="compact" label="인원 목록" @back="back" /></template>
      …
    </ColumnPane>
  </ColumnLayout>
</template>
```

- 판정은 페이지 한 곳(`useCompact`)이다 — `ColumnLayout` 이 안쪽(`ColumnPane` · `PanelLayout` · `TeamTree` · `TeamUserList`)에 내려 준다. 좁은 화면에서는 높이가 내용에 맡겨지고 페이지가 스크롤한다(2열은 페이지 스크롤로 다음 쪽을 부른다). 🔴 그래서 페이지 감싸개에 준 고정 높이(「설정 셸」 처럼 `calc(100dvh - …)`)는 좁은 화면에서 풀고, 감싸개에 `overflow: hidden` 을 두지 않는다 — 쌓인 칸이 잘린다(`:style="compact ? undefined : { height: … }"`).
- 닿을 수 없는 칸(고른 팀 없이 `?pane=members`)이면 앞 칸이 보인다. 뒤로 막대는 직전 기록이 앞 칸이면 history back, 아니면(링크로 바로 들어옴) 바꿔 끼운다 — 앱 밖으로 나가지 않는다.
- `pick` 은 같은 팀 · 사람을 다시 눌러도 온다 — 앞 칸으로 돌아왔다가 같은 것을 다시 눌러도 칸이 넘어간다.

### hangang 형 서버(루트 하나 · 순서 값)

```ts
const teams = useTeamTree({
  load: async () => {
    const { item } = await teamsApi.tree()
    return item ? [item] : []
  },
  move: async (move) => {
    const body = toDisplayOrderMove(teams.nodes.value, move) // { parentTeamNo?, displayOrder } | null(제자리)
    if (body) await teamsApi.move(move.teamNo, body)
  },
  // 루트는 시드가 만든다 — 지우거나 옮기지 않는다
  canAct: (node, action) => !(node.teamNo === rootNo && (action === 'remove' || action === 'move')),
  // create · rename · remove · canWrite · onDone 은 위 「Phase 2 서버」 예와 같다
})
```

## 마크다운 편집기

`MarkdownEditor` 는 보이는 대로 쓰는(WYSIWYG) 편집기다. 엔진은 TipTap 3 + `@tiptap/markdown`, 값(`v-model`)은 언제나 Markdown 문자열이라 서버 · 렌더(`renderMarkdown`) · `LegalDocumentEditor` 는 그대로다. 편집기에 보이는 것이 `renderMarkdown` 결과와 같아지게 편집기 쪽을 맞췄다(충실도 어댑터 — `src/components/markdown/editor-markdown.ts` 머리 주석).

```vue
<MarkdownEditor v-model="body" label="운영 원칙" height="360px" />
<MarkdownEditor v-model="body" default-mode="source" :messages="{ modeSource: 'Markdown' }" />
```

- **두 모드** — 도구 막대 오른쪽 「서식 | 원문」. 원문은 평문 textarea(같은 값 · 변환 없음)다. 옛 원고를 그대로 붙여 넣거나 표기를 정확히 다듬을 때, 한글 입력이 말썽일 때 쓴다. `defaultMode: 'source'` 로 원문부터 열 수 있다.
- **도구 막대** — 굵게 · 기울임 · 취소선 | 제목 2 · 3 | 인용 · 글머리 · 번호 | 링크 · 구분선 | 되돌리기 · 다시 실행. 제목 1 과 코드 단추는 없다(문서 제목은 페이지 몫 · 코드는 입력 규칙으로). 문구는 `messages`(기본값 `DEFAULT_MARKDOWN_EDITOR_MESSAGES`).
- **키** — Enter 는 새 문단, Shift+Enter 는 줄바꿈(`  \n`). 입력 규칙: `**굵게**` · `*기울임*` · `# ` · `- ` · `1. ` · `> ` · `` `코드` `` · ` ``` ` · `---` · `![alt](주소)`(앞이 공백이어야 한다). 목록 안 Tab 은 들여쓰기다.
- **링크** — 글자를 고른 뒤 링크 단추 → 대화상자(브라우저 `prompt` 없음). 스킴이 없으면 `https://` 를 붙이고(`/경로` · `#조각` · `?쿼리` · `./` 같은 같은 사이트 안 주소는 그대로) 공백 · 괄호는 퍼센트 인코딩한다. `javascript:` 같은 주소는 거부한다. 코드(`` ` ``) 구간에 걸치는 서식 · 링크는 구간 전체를 덮을 때만 남는다 — Markdown 코드 스팬 안에는 서식이 없다.
- **그림** — `![alt](주소)` 를 치거나 붙여 넣은 HTML 의 `<img>` 가 그림 노드가 된다. 킷은 그림 주소를 거르지 않는다(거르기는 앱 몫 — 렌더 쪽에서). 파일을 올려 넣으려면 `attachments` — 아래 「그림 첨부」.
- 🔴 **emit 은 첫 변경은 즉시, 이어지는 변경은 200ms 멈추면**(최대 1초마다 한 번) — 큰 본문에서 입력마다 전체를 직렬화하지 않기 위해서다. 첫 변경이 바로 나가므로 `useDirtyGuard` 같은 더티 판정은 즉시 선다. 포커스를 잃으면 · 원문으로 바꾸면 · `readonly` 가 켜지면 · 언마운트 · `pagehide` 때 바로 나간다. 라우트 가드나 단축키 저장처럼 blur 없이 값을 읽는 자리에서는 expose 된 `flush()` 를 먼저 부른다(`useTemplateRef<{ flush(): void }>('editor')`). 입력 직후 값을 재는 앱 테스트는 편집 영역(`.ProseMirror`)에 `blur` 를 보내거나 `flush()` 한 뒤 잰다. 원문 textarea 는 즉시 emit.
- 🔴 **표기가 바뀐다** — 한 글자만 고쳐도 본문 전체가 다시 직렬화된다. 인라인 기호 `\*` `\_` `\[` `\~` · 줄머리 `1\.` `\-` `\#` · `<` `>` `&` → `&lt;` `&gt;` `&amp;` · 줄 하나 바꿈 → `  \n` · 목록 들여쓰기 2칸 · 빈 문단 → `&nbsp;` · 끝 개행 없음. **렌더는 같다**(왕복 테스트가 지킨다). 약관처럼 원문이 그대로 보관되는 곳에서는 "표기만 다른 새 판"이 생길 수 있다 — 표기를 지키며 고치려면 「원문」에서 고친다. 건드리지 않은 본문은 emit 되지 않아 그대로다.
- **붙여넣기** — HTML 은 서식으로, 평문은 줄마다 문단으로 들어온다. 평문으로 붙여넣은 **Markdown 원문은 Markdown 으로 읽히지 않는다**(`1.` · `-` · `#` 로 시작하는 줄은 글자로 지킨다) — 원문 탭에 붙여 넣는다.
- **큰 본문** — 5만 자(문단 125개)에서 키당 수백 ms 였던 직렬화가 디바운스로 키 경로에서 빠진다. 수십만 자는 원문 탭을 권한다.
- **알려진 차이**(렌더가 같거나 보이는 모양만 다르다 — 어댑터 테스트가 기대 출력으로 고정): 이름 있는 엔티티(`&copy;`)는 글자 · 할 일 목록 `- [ ]` 는 보통 목록 · 느슨한 목록은 촘촘하게 · 기호가 섞인 이웃 목록은 `-` 하나 · 목록 안 빈 줄은 편집기에만 · 문서 끝 빈 문단은 렌더하지 않음 · 맨 `www.` 주소는 링크가 된다(렌더가 바뀌는 드문 경우) · 표는 편집기에 파이프 글자로 보이고 렌더는 표 · 붙여넣은 HTML 의 `data:` 그림은 들어오지 않는다 · 링크 걸린 그림은 링크를 잃는다 · 글자 문단 속 그림은 따로 선 블록이 된다.
- **`editor` · `flush()`**(`defineExpose`) — TipTap `Editor` 인스턴스(마운트 뒤)와 대기 중 emit 을 바로 보내는 함수. `editor` 는 테스트 · 고급 소비자의 탈출구이고, 안정성 약속은 props · emit · `flush()` 까지다 — `editor` 는 TipTap 판을 올리면 바뀔 수 있다.
- 테스트가 잴 수 없어 사람이 확인하는 것 — 한글 입력(데스크톱 · Android Chrome · iOS Safari), 붙여넣기(스크린숏 · Word · 한글 문서), 도구 단추 클릭 뒤 포커스, 되돌리기 범위, 다크 테마 색.

### 그림 첨부

`attachments`(`useImageAttachments`)를 주면 도구 막대에 「이미지 넣기」 단추가 생기고, 파일 붙여넣기 · 끌어 놓기를 받는다. 편집 중 그림은 브라우저 안(`blob:`)에만 있고 **저장할 때** 올라간다 — 작성하다 그만두면 서버에 아무것도 남지 않는다. 서버는 admin-server README 「이미지 업로드」(`AdminUploadsModule` · `AdminMediaModule`).

아래 경로는 위 baseURL 갈래 (나)(`'/api'`) 기준이다 — (가) 앱은 `/admin` 을 뗀다(`'/uploads'` · `` `/uploads/${key}` ``).

```ts
const attachments = useImageAttachments({
  upload: (file) =>
    api.uploadFile<AdminUploadCreated>('/admin/uploads', file, { params: { purpose: 'notice' } }),
  remove: (key) => api.del(`/admin/uploads/${key}`),
  onRejected: (notice) => toast.warning(notice.message),
})
const flow = useWriteFlow() // 확인 · 재인증은 action(commit) 앞에서 끝나 헛업로드가 없다
const bodyError = ref('') // 편집기는 칸 오류를 그리지 않는다 — 앱이 편집기 아래에 그린다

function save() {
  // 🔴 등록에 없는 그림(아래 strays)은 업로드 전에 칸 오류로 멈춘다 — commit 도 거부하지만 평범한 Error 라 칸에 붙지 않는다
  const strays = attachments.strays(draft.value).length
  bodyError.value = strays > 0 ? DEFAULT_IMAGE_ATTACHMENT_MESSAGES.stray(strays) : ''
  if (strays > 0) return
  const snapshot = draft.value // 업로드 동안 사용자가 더 고쳤는지 보려고
  void flow.run({
    // 업로드 → 치환본으로 저장. 409 충돌은 원래 오류라 onConflict 가 그대로 돈다
    action: () =>
      attachments.commit(snapshot, async (final) => {
        await api.put(`/admin/notices/${noticeNo}`, { body: final })
        savedBody.value = final
        // 🔴 저장 뒤 초안을 치환본으로(아래) — 그사이 고쳤으면 덮지 않는다
        if (draft.value === snapshot) draft.value = final
      }),
  })
}
```

```vue
<MarkdownEditor
  v-model="draft"
  :attachments="attachments"
  :readonly="flow.submitting.value || attachments.busy.value"
/>
<div v-if="bodyError" class="text-error text-caption">{{ bodyError }}</div>
```

저장 중에는 편집기를 잠근다(킷이 잠그지 않는다 — `useLegalDocuments` 는 스스로 잠근다). `attachments` 는 보통 객체라 템플릿에서 `busy` · `progress` 는 `.value` 가 필요하다(자동으로 풀리지 않는다).

- **넣기** — 단추(여러 장) · 파일만 든 붙여넣기(스크린숏 · 이미지 복사 — 글자가 함께 오면 기본 붙여넣기다. Word · 엑셀 복사는 글자와 함께 그림 한 장을 싣는다) · 파일 끌어 놓기(놓은 자리). 「원문」 탭에서도 캐럿 자리에 `![](blob:…)` 줄이 들어간다. `readonly` 면 셋 다 꺼진다. 서식 모드에서 단추(와 놓은 자리를 못 찾은 끌어 놓기)는 선택 끝에 넣는데, 한 번도 포커스를 받지 않은 편집기는 최상위 맨 **끝**(마지막 블록이 빈 문단이면 그 문단을 그림이 대신한다 — 목록 · 인용 안으로 들어가지 않는다)에 넣는다(TipTap 의 처음 선택은 문서 맨 앞이라 — 원문은 늘 끝에 넣고, 사용자는 본문을 누르기 전에 단추부터 누른다). 포커스를 받은 뒤에는 선택 끝이다. 편집기의 입력이 사라진 뒤(파일 선택창이 열린 채 언마운트)에 온 파일은 등록하지 않는다.
- **거르기** — 형식(JPG · PNG · WebP · GIF) → 장당 크기(`policy.maxBytes`, 기본 10MB) → 남은 칸. 남은 칸은 `policy.maxPerBody`(기본 20) − 본문의 우리 그림(`mediaPath`, 기본 `/api/media`) − 본문 안 `blob:`. 거른 것은 사유마다 `onRejected` 한 번(편집기는 토스트를 띄우지 않는다). 최종 판정은 서버다.
- **저장(`commit`)** — 본문에 **남아 있는** 그림만 등록 순서로 하나씩 올리고 주소를 모두 바꿔 `save` 를 부른다. 지웠다 되돌린 그림도 저장 순간 본문에 있으면 올라간다. 업로드 · `save` 어느 쪽이 실패하든 이번에 올린 그림을 지우고(`remove` — 기다리지 않는다) 원래 예외를 다시 던진다. 초안(`blob:`)은 그대로라 다시 저장하면 다시 올린다. 진행 중에 다시 부르면 거부한다. `busy` · `progress`(`{ done, total }`)로 진행을 그릴 수 있다(`DEFAULT_IMAGE_ATTACHMENT_MESSAGES.uploading`).
- 🔴 **저장 뒤 초안을 치환본으로 바꾼다** — 성공하면 그 `blob:` 주소는 해제된다. `save` 안에서 받은 `final(s)` 로 초안과 「바뀜」 판정 기준을 바꾸지 않으면 편집기의 그림이 깨지고 「바뀜」 이 남는다. 초안은 저장 시작 때와 같을 때만 바꾼다(`if (draft.value === snapshot)`) — 업로드 중에 더 친 글을 덮지 않게. `useLegalDocuments` 는 이것을 스스로 한다.
- **실패 문구** — **업로드 단계** 실패만 같은 `ApiError` 의 문구를 킷 표(`DEFAULT_UPLOAD_ERROR_MESSAGES` — `errorMessages` 로 덮는다)로 바꾼다. 503 은 서버가 문구를 가리므로 코드로 고르고, 413 은 상한을 붙인다(「이미지가 너무 큽니다. (장당 최대 10MB)」). 전역 토스트(`onError`)가 그 문구를 띄운다. 직접 그리는 화면은 `uploadErrorMessage(error)`. `save` 에서 난 오류(저장 때 서버의 409 `ERR_UPLOAD_LIMIT` 등)는 서버 문구 그대로다.
- **본문 여럿 · 합 한도**(카드 하나에 편집기 여럿 · 본문 밖 사진과 합친 한도) — 레지스트리 하나를 편집기 여럿에 넘기고 `room` 으로 남은 칸을 앱이 센다. 🔴 `room` 은 킷의 셈(`maxPerBody − 본문의 올라간 그림 − blob:`) **전체를 대신한다** — 이미 올라간 그림(`/api/media/<키>`)도 앱이 센다(빼먹으면 서버가 저장 때 409 `ERR_UPLOAD_LIMIT` 로 거절한다). 그때 `messages.rejectedFull` 은 앱의 말로. 저장은 `attachments.commit(본문들, async (finals) => …)` — 같은 길이 · 순서의 치환본.

```ts
import { collectUploadKeys } from '@ssworks/admin-shared' // 비기본 mediaPath 면 둘째 인자로

const LIMIT = 20
const attachments = useImageAttachments({
  upload,
  remove,
  // 사진 키 · 본문들의 올라간 그림 키(겹침 없이) + 본문들의 blob: 수
  room: () => {
    const keys = new Set([...photoKeys.value, ...bodies.value.flatMap((b) => collectUploadKeys(b))])
    return LIMIT - keys.size - attachments.count(bodies.value)
  },
  messages: { rejectedFull: (n) => `사진과 본문 그림은 합쳐 ${LIMIT}장까지입니다. (${n}장 제외)` },
})
```

편집기는 그림을 넣기 전에 자기 디바운스를 내보내(`flush`) `room()` 이 늦은 값을 보지 않게 한다 — 다른 편집기의 디바운스(200ms 안에 편집기를 바꿔 붙여넣기)는 앱의 저장 전 검사(`count`)와 서버 첨부(409)가 막는다.

- 🔴 **등록에 없는 그림(`strays`)** — 본문의 `![](blob:…)` 중 이 레지스트리에 등록되지 않은 주소는 올라가지 않는다. 그대로 저장되면 관리자 화면에서는 보여도 공개 화면에서 깨진다. 생기는 길은 셋이다 — (a) 다른 편집기 · 레지스트리의 그림을 복사해 붙여 넣음(카드마다 레지스트리를 따로 두는 앱 — ProseMirror 복사 · `<img src="blob:…">` HTML 붙여넣기 모두 주소를 그대로 옮긴다), (b) 저장에 성공하기 전에 복사해 둔 그림을 저장 뒤 다시 붙여 넣음(그 주소는 해제돼 등록에서 빠졌다), (c) 「원문」 탭에서 `blob:` 주소를 손으로 고침. 앱은 저장 전에 `attachments.strays(본문 | 본문들)`(서로 다른 주소를 처음 나온 순서로)로 먼저 보고 칸 오류를 띄운다 — 위 `save()` 의 첫머리(본문 여럿이면 `strays(bodies.value)`). `commit` 도 이런 본문은 올리지도 저장하지도 않고 평범한 `Error`(`messages.stray(n)` — 「저장할 수 없는 그림이 n장 있습니다(다른 곳에서 복사한 그림). …」)로 거부한다. `ApiError` 가 아니라 칸 오류로 가지 않으니, 사용자가 문구를 보게 하려면 앱이 먼저 확인한다. 약관(`useLegalDocuments` 에 `attachments`)은 스스로 발행을 막는다(`publishBlock` 이 `'strayImages'` — 버튼 옆 글자).
- **`strays` 의 한계** — 본문 글자에서 `](blob:` 를 찾는 셈이라, 인라인 코드 · 코드 블록 안의 `](blob:` 도 센다(오탐 — 그 글자를 고쳐야 저장된다). `![](<blob:…>)` · 참조 정의 `[r]: blob:…` · 「원문」 에 직접 친 `<img src="blob:…">` 는 잡지 못한다(그대로 저장된다).
- **해제** — 레지스트리는 만든 스코프(컴포넌트)가 끝날 때 남은 주소를 해제한다(`dispose`). 편집기 하나가 사라져도 등록은 남는다 — 본문은 앱이 갖고 있다. `dispose()` 뒤 `add` 는 빈 배열이고 `commit` 은 던진다(`Error('useImageAttachments: dispose 뒤에는 commit 할 수 없다')` — 해제된 `blob:` 주소를 서버에 그대로 저장하지 않게). 진행 중인 `commit` 중에 `dispose()` 가 불려도 그 `commit` 은 끝까지 가고, 주소는 한 번씩만 해제된다.
- **본문에서 뺀 그림의 `File`** 은 레지스트리를 `dispose` 할 때까지 메모리에 남는다 — 지웠다 되돌린 그림이 다음 저장에서 올라가게 하기 위해서다(C8).
- **`readonly` 편집기는 파일을 받지 않는다** — 넣지도 등록하지도 않는다. 다만 `attachments` 를 주면 편집기 뿌리(도구 막대 · 본문 · 원문)가 파일 끌기(`dragover` · `drop`)의 기본 동작을 막아, 놓아도 브라우저가 파일을 열어 SPA 를 떠나지 않는다(초안 · 발행 중 약관 보호).
- **CSP** — 편집 중 미리보기가 `blob:` 그림이라 `img-src` 에 `blob:` 이 있어야 한다.
- **스코프 밖에서 만든 레지스트리** — 컴포넌트 setup(이펙트 스코프) 밖에서 만들면 자동으로 해제되지 않는다. `dispose()` 를 직접 부른다.
- **`commit` 오버로드** — 인자가 `string` 이거나 `string[]` 이다. `string | string[]` 유니온이면 먼저 좁힌 뒤 부른다.
- **앱 테스트에서 `URL.createObjectURL` 을 대역으로 바꿀 때** 같은 길이의 주소를 돌려준다(`blob:test/u001` · `blob:test/u002`). 본문 속 주소는 부분 문자열로 찾기 때문에 `blob:x/1` 은 `blob:x/10` 안에서도 맞는다.
- 편집기 밖(페이지)에 놓은 파일은 브라우저 기본 동작(파일 열기)이다 — 킷은 페이지 전역 끌어 놓기를 막지 않는다(앱 몫).
- 테스트가 잴 수 없어 사람이 확인하는 것 — OS 클립보드 스크린숏 붙여넣기 · 탐색기에서 끌어 놓기 · 한글 조합 중 붙여넣기 · 모바일.

## 약관

이용약관 · 개인정보처리방침 같은 법적 문서의 편집 · 발행 · 이력 화면. 발행은 append-only 라 되돌릴 수 없다 — 확인을 거치고, 다른 관리자가 그사이 발행했으면 서버가 revision 충돌로 거절한다(내 초안은 남는다). 페이지 제목 · 카드 틀 · 메뉴는 템플릿 몫이다.

### Phase 2 서버를 쓰는 새 서비스

```ts
const attachments = useImageAttachments({
  upload: (file) =>
    api.uploadFile<AdminUploadCreated>('/admin/uploads', file, {
      params: { purpose: LEGAL_UPLOAD_PURPOSE },
    }),
  remove: (key) => api.del(`/admin/uploads/${key}`),
  onRejected: (notice) => toast.warning(notice.message),
})
const legal = useLegalDocuments({
  kinds: [
    { value: 'TERMS', label: '이용약관' },
    { value: 'PRIVACY', label: '개인정보처리방침' },
  ],
  loadCurrent: (kind) =>
    api
      .get<AdminLegalCurrent>('/admin/legal-documents/current', { params: { kind } })
      .then((r) => r.item),
  loadHistory: (kind) =>
    api.get<AdminLegalHistory>('/admin/legal-documents', { params: { kind } }).then((r) => r.items),
  loadOne: (legalDocNo) => api.get<AdminLegalDocument>(`/admin/legal-documents/${legalDocNo}`),
  publish: (body) => api.post('/admin/legal-documents', body),
  canWrite: () => can('settings.legal:publish'),
  onDone: (e) => toast.success(e.message),
  attachments, // 그림 첨부(선택) — 서버에 AdminUploadsModule · AdminMediaModule 이 있을 때
})
useDirtyGuard(() => legal.isDirty.value) // 라우트 이탈 · 새로고침 때 미발행 초안 확인 — 라우터는 페이지 몫
```

```vue
<PanelLayout title="약관 · 개인정보처리방침">
  <LegalDocumentEditor v-bind="legal.editor.value" />
</PanelLayout>
```

- `publish` 를 주지 않거나 `canWrite()` 가 false 면 읽기 전용이다. 버튼 옆에 "발행 권한이 없습니다." 가 보인다.
- 탭 전환은 초안이 있으면 "편집 중인 내용 버리기" 확인을 거친다. 취소하면 탭도 초안도 그대로다.
- 쿼리(`?kind=`)와 맞추려면 `initialKind` 로 시작하고 `legal.kind` 를 지켜본다.
- 편집 중에 현재본을 다시 불러왔는데(`legal.reload()`) 그사이 다른 판이 발행됐으면, 409 때와 같은 충돌 안내가 뜬다. 초안은 그대로 남고, 다시 발행하면 그 판을 대체한다.
- `attachments`(선택) — 편집기에 그림 넣기가 켜지고 발행이 `attachments.commit(초안, 발행)` 이 된다. 업로드 · 발행 어느 쪽이 실패하든 올린 그림을 지우고 초안(`blob:`)은 남는다(409 충돌 안내는 그대로). 성공하면 초안을 치환본으로 바꾼다. 초안에 등록에 없는 `blob:` 그림(다른 곳에서 복사한 그림 — 「그림 첨부」 의 `strays`)이 있으면 발행이 막힌다(`'strayImages'` — 「발행할 수 없는 그림이 있습니다(다른 곳에서 복사한 그림). 그 그림을 지우고 파일로 다시 넣으세요.」). 용도는 `LEGAL_UPLOAD_PURPOSE`(`'legal'` — 서버는 `AdminLegalModule` 이 있으면 자동 등록, 권한은 `legal.publish` 슬롯) — 「마크다운 편집기」 → 「그림 첨부」.

### 이력 표에 열 더하기

```vue
<LegalDocumentEditor
  v-bind="legal.editor.value"
  :history-headers="[{ title: '동의', key: 'consentCount', width: 90 }]"
>
  <template #item.consentCount="{ item }">{{ item.consentCount }}건</template>
</LegalDocumentEditor>
```

행 타입은 `useLegalDocuments<'TERMS' | 'PRIVACY', AdminLegalHistoryItem & { consentCount: number }>(…)` 처럼 넓힌다.

### 미발행을 404 로 내는 서버(axion · gise 형)

```ts
const NOT_PUBLISHED = 'ERR_LEGAL_NOT_PUBLISHED' // axion. gise 는 'ERR_NOT_FOUND'

loadCurrent: async (kind) => {
  try {
    return await legalApi.current(kind)
  } catch (error) {
    // 🔴 미발행만 null 로 — 그 밖의 실패는 그대로 던져 "불러오지 못함"(발행 잠금)으로 보이게 한다
    if (error instanceof ApiError && error.status === 404 && error.code === NOT_PUBLISHED) {
      error.handled = true // 전역 토스트를 막는다(정상 시작 상태다)
      return null
    }
    throw error
  }
},
publish: ({ kind, body }) => legalApi.publish({ kind, body }), // 기준 판 번호를 모르는 서버 — 동시 발행 보호 없음
```

킷은 404 를 스스로 "미발행" 으로 읽지 않는다. 잘못 설정한 주소의 404 가 미발행으로 보이면, 비교할 본 없이 발행하게 되기 때문이다. 어댑터도 상태 코드만이 아니라 서버의 미발행 코드까지 본다. 서버가 "없는 주소" 에도 같은 코드를 쓴다면 구분이 약하다 — Phase 2 계약(`{ item: null }`)을 권한다.

### 알려진 한계 · 수동 확인

- 미리보기는 입력마다 다시 렌더한다. 실제 약관 크기(수십 KB)에서는 문제가 없고, 상한(100만 자) 근처에서는 느려질 수 있다.
- 편집기(TipTap · marked)는 개행을 `\n` 으로 정규화한다. CRLF 로 저장된 본문은 첫 입력부터 LF 로 바뀐다.
- 서식 모드에서 Enter 는 새 문단, Shift+Enter 는 줄바꿈이다. 원문 모드는 Markdown 그대로(`renderMarkdown` 의 `breaks: true` — Enter 한 번이 줄바꿈, 빈 줄이 문단). 편집기 아래 도움말(`messages.editorHint`)이 이것을 알린다. 한 글자만 고쳐도 본문 전체의 Markdown 표기가 다시 쓰인다 — 「마크다운 편집기」.
- 테스트가 잴 수 없어 사람이 확인하는 것 — 한글 입력(조합 · 끼워 쓰기 · 되돌리기 · 발행까지)과 다크 테마 색(편집기 · 미리보기 · 대화상자). CodeMirror 판은 2026-10-08 Windows 브라우저에서 통과했고, TipTap 판(0.10.0)은 사람 확인이 남아 있다(HANDOFF 「PR #3j 가 넘긴 것」).

## 감사 로그

관리자 쓰기 · 인증 사건의 기록을 읽는 화면이다. 읽기 전용이고 내보내기는 없다. 필터는 입력한 뒤 [적용]을 눌러야 조회한다 — 입력 중에 조회하지 않는다. 페이지 제목 · 카드 틀 · 메뉴는 템플릿 몫이다.

### Phase 2 서버를 쓰는 새 서비스

```ts
// api/audit.ts
export const auditApi = {
  list: (params: ServerTableParams<AuditLogFilter>) =>
    api.get<Paginated<AdminAuditLog>>('/admin/audit-logs', { params }),
  // 행위자 자동완성 — /users 의 검색어(아이디 · 이름 부분일치). 퇴사자의 지난 행위도 감사 대상이라 상태로 거르지 않는다
  searchActors: (keyword: string) =>
    api
      .get<Paginated<AdminUser>>('/admin/users', {
        params: { page: 1, itemsPerPage: 20, filter: { keyword } },
      })
      .then((r) =>
        r.items.map((u) => ({
          userNo: u.userNo,
          userId: u.userId,
          userName: u.userName,
          resigned: u.resignAt != null,
        })),
      ),
}
```

```ts
const audit = useAuditLogs({
  fetch: auditApi.list,
  catalog: auditCatalog, // 프로젝트 defineAuditCatalog — 서버 audit.catalog 와 같은 객체
  searchActors: auditApi.searchActors,
  canSearchActors: () => can(P.USERS_READ), // 거짓이면 번호 칸 — /users 를 부르지 않는다
  urlSync: true,
  fieldLabels: { roleName: '역할 이름', permissions: '권한', cidr: 'CIDR', description: '설명' },
})
```

```vue
<CardLayout>
  <VCardTitle>감사 로그</VCardTitle>
  <AuditLogViewer v-bind="audit.viewer.value" />
</CardLayout>
```

- **동작 필터**: "[묶음] 역할 (org.role.\*)" 은 그 계열 전체, "역할 수정 (org.role.update)" 은 그 동작 하나다. 프로젝트 액션 묶음은 `actionGroups: [{ prefix: 'members.points', label: '포인트' }]` 로 더한다. 걸리는 액션이 둘 이상일 때만 항목이 된다.
- **바뀐 항목**: 서버 `attachAuditDiff` 의 `before` · `after` 를 표로 보인다. 같은 값은 빼고, 서버가 가린 값(`***`)은 이름만 적는다. 항목 이름은 `fieldLabels` 가 있으면 라벨, 없으면 키 원문이다.
- **기간**: 날짜 두 칸은 브라우저 시간대 기준이고 끝 날짜의 하루 전체를 포함한다(다음 날 0시 전까지).

### 다른 화면에서 걸러진 감사 기록으로 보내기

`urlSync: true` 면 필터가 주소에 실린다. 키는 `actor` · `action` · `targetType` · `targetRefNo` · `from` · `to`(로컬 `YYYY-MM-DD`)다. 형식이 틀린 키는 없는 것으로 친다.

```ts
// 사용자 상세 → 그 사람이 한 일
router.push({ path: '/settings/audit-logs', query: { actor: String(user.userNo) } })
// 역할 화면 → 그 역할에 일어난 일
router.push({
  path: '/settings/audit-logs',
  query: { targetType: 'role', targetRefNo: String(role.roleNo) },
})
// 묶음은 값 끝에 점 — 로그인 사건 전체(성공 · 실패 · 차단)
router.push({ path: '/settings/audit-logs', query: { action: 'auth.login.' } })
```

### 알려진 한계 · 수동 확인

- 행위자 칸에 번호로만 들어온 사람(URL · 셀 버튼)은 목록에 그 사람의 행이 보이기 전까지 `#번호` 로 보인다. 번호로 이름을 찾으려고 따로 부르지 않는다.
- 테스트가 잴 수 없어 사람이 확인하는 것 — 좁은 폭에서 필터 칸 일곱이 줄바꿈되는지, 자동완성 디바운스(300ms)와 검색 중 표시의 체감.

## IP 접근 제어

관리자가 어디서 접속할 수 있는지 정하는 규칙(사용자 > 팀 > 전체 중 가장 가까운 층 하나 · 규칙이 없으면 거부)을 고치는 화면이다. 위에서 아래로 접속 상태와 변경 영향 카드(늘) · 편집 패널(열렸을 때) · 규칙 목록이고, 확인 · 재인증 · 고친 값 버리기 창이 화면 안에 있다. 페이지 제목 · 카드 틀 · 메뉴는 템플릿 몫이다.

### Phase 2 서버를 쓰는 새 서비스

```ts
// api/ip-access.ts
export const ipAccessApi = {
  list: () => api.get<AdminIpRuleList>('/admin/ip-access').then((r) => r.items),
  preview: (query: AdminIpPreviewQuery) =>
    api.get<AdminIpPreview>('/admin/ip-access/preview', { params: query }),
  create: (body: AdminIpRuleCreate, ctx: IpWriteContext) =>
    api.post('/admin/ip-access', { ...body, ...ctx }),
  update: (rule: AdminIpRule, body: AdminIpRuleUpdate, ctx: IpWriteContext) =>
    api.patch(`/admin/ip-access/${rule.ruleNo}`, { ...body, ...ctx }),
  // 🔴 두 번째 인자가 본문이다 — 빠뜨리면 revision 이 사라져 400
  remove: (rule: AdminIpRule, body: AdminIpRuleRemove, ctx: IpWriteContext) =>
    api.del(`/admin/ip-access/${rule.ruleNo}`, { ...body, ...ctx }),
}
```

```ts
const ip = useIpAccessRules({
  ...ipAccessApi,
  canManage: () => can(P.IP_ACCESS_MANAGE), // 거짓이면 목록만 — 미리보기 · 쓰기를 부르지 않는다
  reauth: true, // 서버 AdminServerModule 의 reauth 와 같게. false 여도 쓰기는 확인 창을 거친다
  loadTeams: () => api.get<AdminTeamTree>('/admin/teams/tree').then((r) => r.items),
  canLoadTeams: () => can(P.TEAMS_READ), // 거짓이면 팀 번호 칸
  searchUsers: (keyword) =>
    api
      .get<Paginated<AdminUser>>('/admin/users', {
        params: { page: 1, itemsPerPage: 20, filter: { keyword, status: 'active' } },
      })
      .then((r) =>
        r.items.map((u) => ({ userNo: u.userNo, userId: u.userId, userName: u.userName })),
      ),
  canSearchUsers: () => can(P.USERS_READ), // 거짓이면 사용자 번호 칸
  onDone: () => toast.success('IP 규칙을 바꿨습니다.'),
  messages: { hintRecovery: '잠긴 사람은 … 복구 절차는 docs/runbook/ip-lockout.md' },
})
```

```vue
<CardLayout>
  <VCardTitle>IP 접근 제어</VCardTitle>
  <IpAccessManager v-bind="ip.manager.value" />
</CardLayout>
```

- **미리보기**: 편집하는 동안 300ms 뒤 서버 미리보기를 불러, 지금 접속 IP · 그 변경 뒤에도 통과하는지 · 새로 잠기는 사람 · 규칙만 바뀌는 사람을 보인다. 미리보기는 예고다 — 실제로 막는 것은 저장할 때 요청자 주소를 다시 평가하는 서버 검사(409)이고, 그 검사는 요청자 본인만 본다.
- **저장**: 칸 검증(서버와 같은 CIDR 파서) → 미리보기 마무리 → 확인 또는 재인증 창(문구에 그 변경의 최종 영향) → 요청 → 목록 재조회. 전체 허용(`0.0.0.0/0` · `::/0`)을 지우거나 좁히면 카드와 창 문구에 경고가 붙는다.
- **세션 끊기 제안이 없는 이유**: 킷 서버는 로그인 · 매 요청 · 토큰 갱신에서 IP 를 본다. 막힌 주소의 요청은 저장 직후 다음 요청부터 403 이고, 규칙을 풀면 같은 세션이 다시 된다. 끊어야 하면 세션 화면에서 끊는다.
- **오류**: 자기 잠금 · 전권자 잔존 409 는 서버 문구 그대로 빨간 알림(자기 잠금이면 서버가 본 주소를 덧붙인다). 다른 관리자가 먼저 고쳤으면(revision 충돌) 고치던 값을 두고 새 값을 노란 알림으로 보인다 — 한 번 더 저장해야 덮는다.
- **본인 표시**: 잠기는 사람 목록의 본인 판정은 `createAdminUi` 의 `user().userId` 다. 아이디가 바뀌는 서비스면 `isSelf` 를 넘긴다.
- **팀 없는 앱**: `AdminTeamsModule` 을 켜지 않았으면 `scopes: ['user', 'global']` 을 준다 — 층 선택에서 "팀" 이 빠진다(안 주면 팀 번호 칸이 남고 저장은 늘 400). 표시 순서는 늘 사용자 → 팀 → 전체다. 목록 밖 층의 기존 규칙을 열면 그 층은 그 규칙을 고치는 동안만 선택지에 남는다. 팀 모듈이 있는데 팀 목록 권한만 없는 앱은 `scopes` 를 두지 않는다(번호 칸). 층 설명 문구(`hintLayerShadow` — "사용자 → 팀 → 전체")는 `messages` 로 맞춘다.
- **확장 범위**(서버 `ipAccess.extraScopes` 와 같은 이름 — 한 상수에서): 범위 칸에 「출고 토큰」(대상 하나 — 쓰는 쪽 검색 칸)과 「모든 출고 USB」(범위 전체 — `wholeLabel` 을 줄 때만)이 붙는다. 확장 규칙에는 미리보기를 부르지 않고 「관리자 접속과 무관」 으로 보인다. 확장 규칙을 고칠 때는 그 범위 안에서만 바꿀 수 있다. 대상이 지워진 규칙은 `출고 토큰 #12` 아래 줄 「대상 없음 — 아무에게도 걸리지 않음」 으로 보인다 — 같은 대상으로는 고칠 수 없고(서버가 대상을 다시 잠가 400 — 대상 칸 오류로 보인다) 있는 대상 · 범위 전체로 바꾸거나 지운다. 수정 버튼은 미리 막지 않는다. 🔴 화면이 모르는 범위(`extraScopes` 에 없는 이름)의 행은 `<이름>` · `<이름> 전체`(대상 행은 `<이름> #12` + 「대상 없음」 줄)로 보이고 삭제만 된다 — 서버 옵션과 화면 옵션을 한 상수에서 만든다.

  ```ts
  const shippingScope: IpExtraScopeOption = {
    type: SHIPPING_TOKEN_SCOPE,
    label: '출고 토큰',
    wholeLabel: '모든 출고 USB', // 서버 wholeScope: true 와 맞춘다
    search: (keyword) => api.get('/shipping/tokens/search', { params: { keyword } }), // → { refNo, name }[]
    canSearch: () => can(P.SHIPPING_TOKENS_READ), // 거짓이면 번호 칸
  }
  const ip = useIpAccessRules({ ...ipAccessApi, canManage, extraScopes: [shippingScope] })
  ```

- **한 범위 모드**(`focus`): 토큰 상세처럼 한 대상의 규칙만 보일 때 `focus: { scopeType: SHIPPING_TOKEN_SCOPE, scopeRefNo: token.tokenNo }` — 그 대상 + 범위 전체 규칙만, 선택지는 그 범위 둘, 대상 칸은 고정(아는 이름이 없으면 `#<번호>` — 새 토큰이면 `openCreate` 에 `scopeName` 을 넘긴다), 접속 상태 카드는 없다. 서버 미리보기도 부르지 않는다(마운트 · `reload()` · 다시 시도 · 편집 · 저장 · 삭제 모두). `openEdit(rule)` 은 범위 밖 규칙(목록에서 걸러진 규칙)에 `false` 다. 값이라 대상이 바뀌면 `:key` 로 다시 만든다(`scopeRefNo` 를 빼면 그 범위 전부).
- **다른 화면에서 만들기**(`openCreate(prefill)`): 「출고 시도」 의 [이 IP 허용]처럼 미리 채운 편집 패널을 연다 — 같은 화면에 그 composable 의 `<IpAccessManager v-bind="…" />` 가 있어야 한다(대화상자 · 옆 패널 배치는 쓰는 쪽). 미리 채운 값은 고친 값이다(고치던 값이 있으면 버리기 확인을 먼저 묻고, 그 뒤 권한 · 진행 중을 다시 본다 — `openEdit` 도 같다). 고를 수 없는 선택지 · 권한 없음 · 진행 중 · 버리기 확인 취소면 `false`.

  ```ts
  await tokenIp.openCreate({
    scopeType: SHIPPING_TOKEN_SCOPE,
    scopeRefNo: attempt.tokenNo, // null = 모든 출고 USB
    scopeName: attempt.tokenName,
    cidr: `${attempt.ip}/32`, // IPv6 는 쓰는 쪽이 /64 로
    description: '출고 시도에서 허용',
  })
  ```

### 알려진 한계 · 수동 확인

- 팀 후보는 편집을 열 때마다 트리 전체를 다시 부른다(팀은 많지 않다는 전제).
- 테스트가 잴 수 없어 사람이 확인하는 것 — 좁은 폭에서 편집 패널 칸 넷이 줄바꿈되는지, 카드의 긴 문단이 읽히는지, 실제 브라우저에서 대상 사용자를 고른 뒤 다시 타이핑하면 검색이 나가는지.

## 용어 바꾸기

킷 화면은 코어 `users` 를 "사용자" 라 부른다. 다른 말(예: 서비스 회원과 가르려는 "운영자")을 쓰는 앱은 아래를 맞춘다.

| 어디              | 바꾸는 법                                                                                                                                                        |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 세션 표 · 확인 창 | `useSessions({ messages: { userColumn, revokeUserButton } })` — 「관리자 전체 목록」                                                                             |
| IP 화면           | `useIpAccessRules({ messages })` — "사용자" 가 든 키는 `DEFAULT_IP_ACCESS_MESSAGES` 에서 찾는다(함수 문구 포함)                                                  |
| 감사 로그         | 라벨은 admin-shared `defineAuditCatalog({ labels, targetLabels })`, 동작 묶음은 같은 prefix 로 덮는다(`actionGroups: [{ prefix: 'org.user', label: '운영자' }]`) |
| 서버 오류 문구    | admin-server `AdminServerModule` 옵션 `messages` — admin-server README 「오류 문구 바꾸기」                                                                      |

🔴 한 단어를 일괄 치환하는 옵션은 없다 — 한국어 조사(을/를 · 은/는)가 단어의 받침에 따라 바뀐다. 키별로 덮는다.

덮은 결과에 옛 말이 남지 않았는지는 테스트로 잰다 — 킷을 올려 문구가 늘면 잡힌다. 함수 문구는 불러서 잰다.
IP 문구는 숫자 하나로 불러도 던지지 않는다 — 다른 표(세션 표의 `(row, view)` 꼴 문구)는 키별 인자로 부른다.

```ts
import { DEFAULT_IP_ACCESS_MESSAGES } from '@ssworks/admin-ui'
import { ipMessages } from './ip-messages'

/** 함수 문구는 불러서 글자로 — IP 문구는 숫자 하나로 불러도 던지지 않는다 */
const textOf = (value: unknown): unknown =>
  typeof value === 'function' ? String((value as (...args: unknown[]) => unknown)(3)) : value

it('IP 화면 문구에 "사용자" 가 남지 않았다', () => {
  const merged = { ...DEFAULT_IP_ACCESS_MESSAGES, ...ipMessages }
  const left = Object.entries(merged)
    .map(([key, value]) => [key, textOf(value)] as const)
    .filter(([, text]) => typeof text === 'string' && text.includes('사용자'))
  expect(left).toEqual([])
})
```
