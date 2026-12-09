# @ssworks/admin-ui

## 0.16.0

### Minor Changes

- f689b0c: 팀 관리 UX 를 ssworks-axion-admin 정본으로 맞춘다(PR #3l — `docs/superpowers/specs/2026-12-09-admin-ui-teams-axion-ux-design.md`). 서버와 이동 계약(`{ teamNo, parentTeamNo, beforeTeamNo }`)은 그대로다.

  **쓰는 쪽이 할 일**

  1. 🔴 admin-ui 의 peer `@ssworks/admin-shared` 하한이 `>=0.16.0` 이 됐다 — 세 패키지를 같은 번호로 설치한다.
  2. 깨지는 것 — 해당하면 고친다.
     - `TeamMoveDialog` 의 `@confirm` 값이 `parentTeamNo` 에서 `TeamPlacement`(`{ parentTeamNo, beforeTeamNo }`)로 바뀌었다. `TeamMoveDialogBindings.onConfirm` 도 같다. `v-bind="teams.moveDialog.value"` 로만 쓰면 고칠 것이 없다.
     - `TeamUserListMessages.searchButton` 을 없앴다(검색 단추가 없다) — 이 키를 넘기던 `messages` 에서 지운다.
     - `TeamUserQuery.keyword` 의 뜻이 「마지막으로 제출한 검색어」 에서 「칸에 보이는 글자(앞뒤 공백 제거)」 로 바뀌었다 — 치는 대로(300ms 멈추면) 요청이 간다. 서버는 그대로다.
     - `TeamTreeMessages` 에 필수 키 `moveUp` · `moveDown` · `editStart` · `editEnd` · `trash` 가 더해졌다 — `messages` prop 은 `Partial` 이라 일부만 덮는 쪽은 그대로지만, `TeamTreeMessages` 전체 객체를 손으로 만드는 코드(`DEFAULT_TEAM_TREE_MESSAGES` 를 펼치지 않는 경우)는 다섯 키를 채운다.
     - admin-shared `TeamMoveTarget` 에 `siblings` 가 더해졌다 — `TeamMoveTarget` 을 손으로 만드는 코드(시험 등)는 채운다.
  3. 바뀐 기본 동작 — 화면에서 확인한다.
     - `useTeamTree().startCreate(…)` 가 편집 모드도 함께 켠다.
     - 평소 트리는 고르기만 한다. ⋮ 메뉴 · 끌기 · 휴지통은 트리 아래 [팀 편집] 으로 들어가는 편집 모드에서만이다(`useTeamTree().editing` — `v-bind="teams.tree.value"` 에 실린다). 편집 모드에서는 검색이 꺼지고 행을 눌러도 고르지 않는다.
     - `TeamTree` 의 `draggable` 기본이 `true` 이고 뜻이 「편집 모드에서 끌기 허용」 이다 — `<TeamTree … draggable />` 는 둬도 되고 지워도 된다.
     - `showOrderButtons` 기본이 `false` 이고 켜도 편집 모드에서만 보인다. 키보드 사용자의 기본 길은 ⋮ 의 위로 · 아래로 · 다른 팀 아래로 이동…이다.
     - 끌기는 같은 상위 팀 안이라도 「팀 이동」 확인을 받는다. 위로 · 아래로(⋮ · ↑↓)는 확인 없이 바로 저장한다.
     - 「옮기기」 가 「다른 팀 아래로 이동…」 창이 됐다 — 상위 팀과 위치를 고른다(지금 상위 팀도 후보).
     - 휴지통(편집 모드 아래 막대)에 끌어 놓으면 ⋮ 삭제와 같은 「팀 삭제」 확인이 뜬다.
     - 2열은 하위 팀 포함이 기본 켜짐(스위치)이고, 검색 단추 없이 치는 대로 찾으며, 기본 행에 부제 「아이디 · 팀 이름」 과 오른쪽 역할이 보인다. 치는 동안 이미 버린 검색의 실패는 토스트를 띄우지 않고, 한글 조합을 끝내는 Enter(Safari)는 검색으로 치지 않는다.
     - 2열의 `#bottom` 을 킷이 트리 아래 막대와 같은 여백 상자(8px)로 감싼다 — 단추를 감싸던 `pa-2` 같은 여백은 뺀다. 2열 행은 트리 행처럼 칸 안쪽 8px · 둥근 바탕이고, 행 글자 · 하위 팀 포함 스위치가 검색 칸 테두리에 맞는다.
     - 메뉴(「이름 변경」 · 「다른 팀 아래로 이동…」 …)와 확인 창(제목 「팀 이동」 · 「팀 삭제」, 「…하위 팀과 소속 인원이 함께 이동합니다.」) 문구가 바뀌었다 — 덮으려면 `messages`.

  **새 API**

  - admin-shared: `moveTargets(…, { includeCurrentParent })` · `TeamMoveTarget.siblings` · `beforeTeamNoAfter(siblings, afterTeamNo)` · 타입 `TeamSibling`.
  - admin-ui `TeamTree`: prop `editing` · 이벤트 `set-editing` · `pick` · 문구 키 `moveUp` · `moveDown` · `editStart` · `editEnd` · `trash`.
  - `useTeamTree`: `editing`(Ref) · 바인딩 `editing` · `onSetEditing` · `TeamMoveDialogBindings.current`.
  - `TeamMoveDialog`: prop `current` · `messages` · `TeamMoveDialogMessages` · `DEFAULT_TEAM_MOVE_DIALOG_MESSAGES`.
  - `TeamUserList`: 이벤트 `pick` · `TeamUserRow.teamName` · `roleName`(선택).
  - 좁은 화면: `useCompact(below)` · `CompactBreakpoint` · `useCompactPane` · `CompactPaneOptions` · `CompactPaneController` · `CompactBackBar` · `ColumnLayout` prop `compact`.

## 0.15.0

### Minor Changes

- 75b87a3: IP 접근 제어에 확장 범위(관리자 밖 주체 — 장치 토큰 · 외부 API 키)를 더한다.

  - admin-shared: `evaluateScopedIpAccess`(두 층 판정 — 대상 → 범위 전체 → 거부) · `isIpExtraScopeTypeName` · `isCoreIpScopeType` · `ipRuleScopeTypeSchema` · `IP_EXTRA_SCOPE_TYPE_PATTERN` · 타입 `IpScopedSubject` · 문구 `IP_ACCESS_SCHEMA_MESSAGES.scopeTypeInvalid`. 규칙 응답 · 본문 스키마의 `scopeType` 이 확장 이름을 받는다.
  - admin-server: 코어 옵션 `ipAccess.extraScopes`(`type` · `wholeScope` · `target.lock` · `target.names` — 타입 `AdminIpAccessOptions` · `AdminIpExtraScope` · `AdminIpScopeTarget`), `AdminIpExtraScopeService`(`allows` · `rulesOf` · `countRulesOf` · `clientIpOf` — `countRulesOf` 의 셋째 인자에 쓰는 쪽 `Transaction<Database>` 를 형변환 없이 넘긴다). 확장 규칙은 관리자 판정 · 잔존 · 자기 잠금 · 미리보기에 쓰이지 않고, 코어 규칙은 확장 판정에 쓰이지 않는다. 옵션에서 지운 범위의 행은 삭제만 된다(수정은 재인증 앞 400).
  - admin-ui: `useIpAccessRules` 의 `extraScopes` · `focus` · `openCreate(prefill)`, 타입 `IpExtraScopeOption` · `IpTargetOption` · `IpRuleFocus` · `IpRulePrefill` · `IpExtraTargetView` · `IpScopeCatalog`, 미리보기 상태 `'unrelated'`. 화면이 모르는 범위의 행은 삭제만 된다. `openCreate` · `openEdit` 는 버리기 확인 뒤 권한 · 진행 중을 다시 본다. 한 범위 모드(`focus`)는 접속 카드를 그리지 않고, 서버 미리보기를 부르지 않으며, 범위 밖 규칙을 열지 않는다(`openEdit` → `false`).
  - peer: admin-server · admin-ui 의 `@ssworks/admin-shared` 하한 `>=0.15.0` — 세 패키지를 함께 올린다.

  소비자: 확장 범위를 쓰지 않으면 새 장도 옵션도 없다. 다만 셋을 확인한다.

  - `scopeType` 이 `string` 으로 넓어졌다 — admin-shared `IpRule.scopeType` · `AdminIpRule['scopeType']` · `AdminIpRuleCreate['scopeType']` · `AdminIpRuleUpdate['scopeType']`, admin-server 표 타입 `AdminIpAccessRulesTable.scopeType`(`interface Database extends AdminDatabase` 로 받는 `ipAccessRules`). `'global' | 'team' | 'user'` 로 좁혀 쓰던 코드는 admin-shared `isCoreIpScopeType` 으로 좁힌다. admin-ui `IpRuleForm.scopeType` 은 이제 선택지 키다 — 확장 범위의 범위 전체는 `<이름>:*` 일 수 있다(서버 이름이 아니다).
  - 모르는 `scopeType` 의 400 칸 오류(`issues[scopeType]`)를 옛 zod enum 문구로 맞추던 시험은 고친다 — 형식은 맞는데 등록되지 않은 이름은 「등록되지 않은 범위입니다.」, 형식 밖 이름(`Global` · `a_b` · 17자 이상)은 「범위 이름이 형식에 맞지 않습니다.」(상태 · 코드 · 칸은 그대로).
  - `IpAccessMessages` 에 필수 키 열 개가 더해졌다(`scopeWhole` · `previewUnrelated` · `hintExtraScopes` · `gateImpactUnrelated` · `targetLabel` · `targetNumberLabel` · `targetSearchHint` · `targetSearchEmpty` · `targetSearchFailed` · `targetNoPermissionHint`). `messages`(`Partial`)로 일부만 덮는 쪽은 고칠 것이 없고, `IpAccessMessages` 를 통째로 만드는 쪽은 그 열 개를 더한다 — `{ ...DEFAULT_IP_ACCESS_MESSAGES, … }` 로 펼치면 된다.

  확장 범위를 쓰려면 서버 옵션 `ipAccess.extraScopes` · 화면 옵션 `extraScopes` 를 한 상수에서 만들고, 쓰는 쪽 가드에서 `AdminIpExtraScopeService.allows` 를 부른다(admin-server README 「확장 범위」).

## 0.14.0

### Minor Changes

- 10d7b1e: 편집기 그림 첨부(PR #3k — `docs/superpowers/specs/2026-11-01-admin-kit-image-uploads-design.md` §2-4 · §4-3 · §14 · §15). 편집 중 그림은 브라우저 안(`blob:`)에만 두고 **저장할 때** 올려 주소를 바꾼 뒤 저장한다 — 작성하다 그만두면 서버에 아무것도 남지 않는다. 서버는 admin-server 0.11.0 의 `AdminUploadsModule` · `AdminMediaModule`.

  - `useImageAttachments({ upload, remove?, policy?, mediaPath?, room?, onRejected?, messages?, errorMessages? })` → `add(files, body)` · `commit(본문, save)` · `commit([본문들], save)` · `count(본문 | 본문들)` · `strays(본문 | 본문들)` · `busy` · `progress` · `dispose`. 거르기(형식 → 장당 크기 → 남은 칸)는 사유마다 `onRejected` 한 번. 업로드 · 저장 어느 쪽이 실패하든 이번에 올린 그림을 지우고(`remove`) 원래 예외를 다시 던진다. `room` 이 있으면 남은 칸을 앱이 센다(본문 밖 사진 · 본문 여럿과 합친 한도).
  - 등록에 없는 그림 — `strays(본문 | 본문들)` 은 본문의 `![](blob:…)` 중 이 레지스트리에 등록되지 않은 주소(다른 편집기에서 복사한 그림 · 저장 뒤 다시 붙인 그림 · 「원문」 에서 고친 주소 — 올라가지 않아 그대로 저장되면 공개 화면에서 깨진다)를 처음 나온 순서로 돌려준다. `commit` 은 그런 그림이 있으면 업로드 전에 `Error(messages.stray(n))` 로 거부한다(새 문구 `ImageAttachmentMessages.stray`). 약관은 스스로 발행을 막는다 — `LegalPublishBlock` 에 `'strayImages'` · 기본 문구 `DEFAULT_LEGAL_DOCUMENT_EDITOR_MESSAGES.blocked.strayImages`.
  - `MarkdownEditor` prop `attachments` — 도구 막대 「이미지 넣기」 · 파일만 든 붙여넣기 · 파일 끌어 놓기(서식 · 원문). 문구 `messages.image`. 레지스트리 하나를 편집기 여럿이 나눠 써도 된다.
  - `useLegalDocuments` 옵션 `attachments` · `LegalDocumentEditor` prop `attachments` — 발행이 그림을 올리고 치환본을 보낸다(성공하면 초안도 치환본으로).
  - `ApiClient.api.uploadFile(url, file, config?)` — 파일을 원시 바이트로 POST(`Content-Type` = 파일 형식).
  - 업로드 오류 문구 `DEFAULT_UPLOAD_ERROR_MESSAGES` · `uploadErrorMessage(error)` — 503 은 서버가 문구를 가리므로 코드로 고르고 413 은 상한을 붙인다. 레지스트리는 업로드 실패의 같은 `ApiError` 문구를 이것으로 바꾼다(전역 토스트가 그 문구를 띄운다).
  - 기본 문구 `DEFAULT_IMAGE_ATTACHMENT_MESSAGES`(얼림).

  **쓰는 쪽이 할 일**

  1. 🔴 peer `@ssworks/admin-shared` 하한이 `>=0.11.0` 이 됐다 — 세 패키지를 같은 번호로 설치한다.
  2. 공개 타입이 넓어졌다 — 그림을 쓰지 않는 앱도 아래에 해당하면 고친다(해당하지 않으면 할 일 없음).
     - `MarkdownEditorMessages` 를 자기 타입으로 **전부** 채워 두는 앱(부분 덮기가 아닌)은 `image` 키를 더한다.
     - 🔴 `LegalDocumentEditor` 는 `messages` 를 **얕게** 합친다 — `messages.blocked` 를 통째로 덮는 앱은 `strayImages` 를 더한다(빠지면 타입 오류 · 타입을 건너뛴 앱은 그 막힘의 안내 글자가 비어 단추만 꺼진다).
     - `LegalPublishBlock` 을 빠짐없이 다루는 `switch`(`never` 검사)는 `'strayImages'` 갈래가 없어 타입 오류가 난다 — 갈래를 더한다.
     - 킷의 `DEFAULT_*_MESSAGES` export 를 세는 앱 테스트는 둘(`DEFAULT_IMAGE_ATTACHMENT_MESSAGES` · `DEFAULT_UPLOAD_ERROR_MESSAGES`)이 늘어 깨진다 — 목록에 더한다.
  3. 그림을 쓰는 앱: 서버에 `AdminUploadsModule` · `AdminMediaModule`(admin-server README 「이미지 업로드」), 화면에 `useImageAttachments` → 편집기 `:attachments`, 저장은 `attachments.commit(초안, save)`. 저장 전에 `attachments.strays(초안)` 으로 먼저 보고 칸 오류를 띄운다(`commit` 의 거부는 평범한 `Error` 라 칸에 붙지 않는다). 🔴 `save` 안에서 받은 치환본으로 초안 · 「바뀜」 기준을 바꾼다 — 성공 뒤 `blob:` 주소는 해제된다(admin-ui README 「그림 첨부」).

## 0.13.0

## 0.12.0

### Minor Changes

- 66008da: `useDirtyGuard` 옵션 `beforeUnload`(기본 `true`) — `false` 면 새로고침 · 탭 닫기 · 주소창 이동 때 브라우저 기본 경고(「사이트를 새로고침하시겠습니까?」)를 띄우지 않는다(`beforeunload` 수신기를 달지 않는다). 브라우저가 이 창의 문구 · 모양을 바꾸지 못하게 막아, 기본 창을 원하지 않는 앱의 길은 끄는 것뿐이다. 라우트 이탈 확인(킷 확인 창 · `window.confirm`)은 그대로다.

  **쓰는 쪽이 할 일:** 없다 — 기본값이 지금과 같다. 끄려면 `useDirtyGuard(isDirty, { beforeUnload: false })`(저장하지 않은 변경은 새로고침 때 묻지 않고 버려진다).

## 0.11.0

## 0.10.0

### Minor Changes

- 1c28aec: `MarkdownEditor` 를 WYSIWYG(TipTap 3 + `@tiptap/markdown`) + 「원문」 전환으로 바꿨다(PR #3j — `docs/superpowers/specs/2026-11-01-admin-ui-wysiwyg-editor-design.md`). v-model 은 그대로 Markdown 문자열이고 props(`modelValue` · `readonly` · `label` · `height`)도 그대로라 `LegalDocumentEditor` · 앱 코드는 바뀌지 않는다.

  **쓰는 쪽이 할 일:** CodeMirror peer 둘을 빼고 TipTap peer 를 **같은 판**으로 더한다.

  ```
  pnpm remove codemirror @codemirror/state
  pnpm add @tiptap/core@3.32.0 @tiptap/pm@3.32.0 @tiptap/vue-3@3.32.0 @tiptap/starter-kit@3.32.0 @tiptap/markdown@3.32.0 @tiptap/extension-image@3.32.0 @tiptap/extension-code@3.32.0 @tiptap/extension-paragraph@3.32.0 @tiptap/extension-document@3.32.0 @tiptap/extension-code-block@3.32.0 @tiptap/extension-list@3.32.0 @tiptap/extension-text@3.32.0 marked@^17.0.6 @floating-ui/dom@^1.0.0
  ```

  - 🔴 `@tiptap/*` 열둘은 **정확 판 3.32.0** 으로 — TipTap 은 패키지끼리 정확 판 peer 다. 킷을 올릴 때 열둘을 함께 올린다.
  - 편집기: 도구 막대(굵게 · 기울임 · 취소선 | 제목 2 · 3 | 인용 · 글머리 · 번호 | 링크 · 구분선 | 되돌리기 · 다시) · 「서식 | 원문」 토글(원문은 평문 textarea, 같은 값) · 링크 대화상자(`BaseDialog` — 브라우저 `prompt` 없음). 새 선택 props `defaultMode`(`'wysiwyg' | 'source'`) · `messages`(`MarkdownEditorMessages`, 기본 `DEFAULT_MARKDOWN_EDITOR_MESSAGES` export) · `defineExpose({ editor, flush })`. 링크 주소는 스킴이 없으면 `https://`(같은 사이트 안 `/` · `#` · `?` · `./` 는 그대로).
  - 편집기에 보이는 것이 `renderMarkdown` 과 같아지게 어댑터 열(줄바꿈 `breaks` · 원문 HTML 은 글자 · 밑줄 없음 · 그림 보존 · 줄머리 이스케이프 · 빈 문단 `&nbsp;` · 코드 펜스 길이 · 중첩 목록 관용 읽기 · 글자 문단 속 그림 분리)을 둔다 — 왕복 테스트(렌더 동일 · 구조 · 4회 왕복 · `doc.check()`)가 지킨다.
  - 🔴 `update:modelValue` 는 서식 모드에서 **첫 변경은 즉시, 이어지는 변경은 200ms 멈추면**(최대 1초마다) 나간다 — 더티 판정은 바로 서고, 마지막 글자들은 조금 늦을 수 있다. 포커스를 잃으면 · 원문 전환 · `readonly` · 언마운트 · `pagehide` 때 즉시. 라우트 가드 · 단축키 저장 앞에서는 expose 된 `flush()` 를 부른다. 입력 직후 값을 재는 앱 테스트는 편집 영역(`.ProseMirror`)에 `blur` 를 보내거나 `flush()` 한 뒤 잰다.
  - 🔴 첫 사용자 편집에서 본문 전체가 다시 직렬화돼 Markdown 표기가 바뀐다(`\*` · `1\.` · `&lt;` · `  \n` · `&nbsp;` · 끝 개행 없음 …). 렌더는 같다. 표기를 지키며 고치려면 「원문」.
  - `LegalDocumentEditor` 기본 도움말(`messages.editorHint`)이 "Enter 는 새 문단, Shift+Enter 는 줄바꿈입니다. Markdown 원문을 직접 고치려면 「원문」으로 바꾸세요." 로 바뀌었다 — 덮어 쓰는 앱은 그대로.
  - README 「마크다운 편집기」(모드 · 키 · 표기 변화 · 붙여넣기 · 알려진 차이).

## 0.9.0

### Minor Changes

- 68c4343: ringside 둘째 보고 반영(PR 2g — `docs/superpowers/specs/2026-10-20-admin-kit-ringside-feedback-2-design.md`).

  - admin-shared: `definePermissions(…, { fullAccessOnly })` · 카탈로그 `fullAccessOnly` — 전체 권한(`'*'`) 역할만 가질 수 있는 키. 표시 없는 키가 표시된 키를 함의하면 정의할 때 던진다.
  - admin-server:
    - 역할 만들기 · 권한 수정에 전권 전용 키가 있고 `'*'` 가 아니면 400 `ERR_COMMON_VALIDATION`(`issues[{ path: ['permissions'] }]`). 이름 · 기본 표시만 고치는 수정 · 사용자 배정은 보지 않는다 — 업그레이드 전에 그 키를 받은 역할은 효력이 그대로다(README 「역할 · 권한」 정리 절차).
    - 🔴 IP 접근 제어(`AdminIpAccessModule`)를 켠 앱은 카탈로그에 `fullAccessOnly: [<ipAccess.manage 키>]` 를 더해야 `AdminRolesModule` 이 기동한다. 그 키를 다른 슬롯이나 앱 기능의 권한으로도 쓰고 있었다면 그것까지 전권 전용이 된다 — IP 관리 전용 키로 나눈다.
    - 🔴 peer `@ssworks/admin-shared` 하한 0.9.0(`>=0.9.0 <1.0.0`) — 카탈로그 모양 검사가 `fullAccessOnly` 를 요구한다.
    - `AdminServerModule` 옵션 `messages` — 서버 오류 문구를 키별로 덮는다(키는 `ADMIN_SERVER_DEFAULT_MESSAGES`, 타입 `AdminServerMessages`). 같은 기본 글자는 함께 바뀌고, 오타 · 같은 글자를 다르게 덮기는 기동에서 멈춘다. 5xx 고정 문구 · 로그 · 감사는 그대로.
  - admin-ui: `useRoleEditor({ fullAccessOnly })` — 표시된 칸은 꺼져 있으면 켤 수 없다(켜진 기존 역할은 끌 수 있다). 보통 `catalog.fullAccessOnly` 를 넘긴다.

- c4b49d5: ringside 둘째 보고 반영(PR #3i — `docs/superpowers/specs/2026-10-20-admin-kit-ringside-feedback-2-design.md`).

  - `useIpAccessRules({ scopes })` — 층 목록. 팀 모듈(`AdminTeamsModule`)을 켜지 않은 앱은 `scopes: ['user', 'global']` 을 준다(안 주면 "팀" 층이 남고 저장은 늘 400). 표시 순서는 늘 사용자 → 팀 → 전체.
  - 기본 문구를 공개한다 — `DEFAULT_SESSION_TABLE_MESSAGES` · `DEFAULT_IP_ACCESS_MESSAGES` · `DEFAULT_AUDIT_LOG_MESSAGES` · `DEFAULT_TEAM_TREE_MESSAGES` · `DEFAULT_TEAM_USER_LIST_MESSAGES` · `DEFAULT_TEAM_MESSAGES` · `DEFAULT_LEGAL_MESSAGES` · `DEFAULT_LEGAL_DOCUMENT_EDITOR_MESSAGES` · `CORE_AUDIT_ACTION_GROUPS`. 모두 얼려 있다 — 대입하면 던진다. 덮으려면 펼쳐서 `messages` 로 넘긴다.
  - `ReauthDialog` — 설명(`message`)과 안내를 다른 문단으로 그리고, 안내는 `prompt` prop 으로 바꾼다(기본 「현재 비밀번호를 입력하세요.」). 🔴 두 문구를 한 문단 글자로 재던 앱 테스트는 문단별로 고친다.
  - 🔴 `useServerTable` — 기본 정렬 열은 헤더로 내림 ↔ 오름을 오간다(그 전에는 기본 열이 오름에 닿지 못했다). 동작 변경: 이미 기본 정렬일 때 `sortBy.value = []` 로 되돌리던 코드는 반대 방향이 된다 — `sortBy.value = [{ ...기본 }]` 으로 바꾼다.
  - README: 세로 폼은 칸 사이 `gap: 12px`(프리셋 `hideDetails: 'auto'`) · 「용어 바꾸기」.

## 0.8.0

### Minor Changes

- c858dd6: ringside 보고 반영(PR #3h)

  - 🔴 **Vuetify CSS 레이어 순서** — `@ssworks/admin-ui/vite` 의 `vuetifyLayerOrder()` 를 더했다. admin-ui 가 `vuetify/components` 를 import 해서 부품 CSS 가 `vuetify/styles` 의 레이어 순서 선언보다 먼저 들어가, reset 레이어가 `<button>` VBtn 의 `size` · 굵기를 이겼다(22px · 400). **쓰는 쪽은 `vite.config` 의 `plugins` 에 `vuetifyLayerOrder()` 를 넣는다(순서 무관)** — `index.html` 은 고치지 않는다(README 「Vuetify 프리셋」).
  - `SessionTable` 문구 — `messages` prop(부분 덮어쓰기)과 `useSessions({ messages })` 의 표 문구 키(`userColumn` · `revokeUserButton` …)를 더했다. `table` 바인딩이 그대로 싣고, "사용자 전체 끊기" 확인 창 제목 · 접근 이름의 기본값은 `revokeUserButton` 을 따른다. 공개 타입 `SessionTableMessages` · `SessionLabelView`. 기본 문구는 그대로다.
  - 타입 — `SessionMessages<R>` 가 `SessionTableMessages`(필수 키 12개)를 확장하고 `SessionTableBindings<R>` 에 필수 `messages` 가 생겼다. `SessionMessages<R>` 를 전부 적어 쓰거나 바인딩 객체를 손으로 만드는 코드(테스트 대역 등)는 컴파일이 깨진다. 옵션 `messages` 는 그대로 `Partial` 이라 보통의 사용은 영향이 없다.
  - `PermissionMatrix` — 카테고리마다 `<table>` 을 그리던 것을 `<table>` 하나 + 카테고리마다 `<tbody>`(첫 줄이 카테고리 머리 줄)로 바꿨다. 같은 순번 열이 카테고리를 넘어 한 줄로 선다. props · 슬롯은 그대로다 — **표 단위로 DOM 을 재는 테스트(`querySelectorAll('table')` · `thead th`)는 고친다.**
  - README 「설정 셸」 — 부모 높이 요구와 `calc(100dvh - var(--v-layout-top, 64px))` 예시.

## 0.7.0

### Minor Changes

- bab7ec0: PR #3g — IP 접근 제어 관리 화면.

  - 소비자가 할 일은 없다(새 peer 없음 · admin-shared 하한 그대로).
  - admin-ui 새 API: `useIpAccessRules` · `IpAccessManager`, 타입 `UseIpAccessRulesOptions` · `IpAccessRules` · `IpAccessManagerBindings` · `IpRuleDoneEvent` · `IpRuleForm` · `IpPreviewState` · `IpPreviewView` · `IpUserOption` · `IpWriteContext` · `IpSelectItem` · `IpAccessAlert` · `IpAccessMessages`.
    - 접속 상태와 변경 영향 카드(현재 IP 상시 · 통과 여부 · 새로 잠기는 사람 · 규칙만 바뀌는 사람 · 본인 표시 · 전체 허용 제거 경고).
    - 편집은 표 위 인라인 패널, 대상은 팀 경로 select · 사용자 서버 검색(권한이 없으면 번호 칸).
    - 관문은 미리보기를 마친 뒤 열리고 문구가 최종 영향이다. `reauth` 면 재인증 창, 아니면 확인 창 — 관문 없는 쓰기는 없다.
    - revision 충돌 · 409 자기 잠금(서버 문구 + 주소) · 고친 값 버리기 확인.
  - 감사 로그의 행위자 칸이 공용 내부 부품으로 바뀌었다 — 동작은 같다.
  - 서버 계약은 그대로다(`/admin/ip-access` 다섯 라우트). 기존 API 동작은 바뀌지 않는다.

## 0.6.0

### Minor Changes

- d39dbb1: PR #3f — 감사 로그 조회 화면.

  - **소비자가 할 일:** admin-ui 의 peer `@ssworks/admin-shared` 하한이 `>=0.4.0` 이 됐다(감사 카탈로그를 런타임에 쓴다). 세 패키지를 같은 번호로 설치하면 할 일이 없다.
  - admin-ui 새 API: `useAuditLogs` · `AuditLogViewer`, 타입 `UseAuditLogsOptions` · `AuditLogs` · `AuditLogViewerBindings` · `AuditLogDraft` · `AuditLogFilter` · `AuditActorOption` · `AuditActionGroup` · `AuditFilterItem` · `AuditLogMessages`.
    - 입력값/적용값 분리 · 같은 조건 재적용 · 검증 실패면 조회 안 함.
    - 동작 필터 묶음(prefix · 값 끝 점)과 개별(exact).
    - 행위자 서버 검색(`searchActors` + 권한 게터, 없으면 번호 칸) · "이 사람 기록만".
    - 선택 옵션 `urlSync`(`actor` · `action` · `targetType` · `targetRefNo` · `from` · `to`).
    - 펼친 행의 바뀐 항목 diff(가린 값은 이름만) · `fieldLabels`.
  - 서버 계약은 그대로다(`GET /admin/audit-logs`). 기존 API 동작은 바뀌지 않는다.

## 0.5.0

### Minor Changes

- e0ed863: **쓰는 쪽이 할 일:** admin-ui 를 쓰는 앱은 `pnpm add pinia@^4 @vue/devtools-api@^8` — admin-ui 의 peer `pinia` 가 `^4.0.0` 이 됐다(Pinia 3 은 더 받지 않는다). `@vue/devtools-api` 는 Pinia 4 의 필수 peer 다(admin-ui 는 import 하지 않아 peer 로 두지 않는다). admin-shared · admin-server 만 쓰는 앱은 할 일 없음.

  admin-ui: peer `pinia ^4.0.0`. 코드는 바뀌지 않았다 — Pinia 4 의 변경은 ESM 전용 · devtools-api 8 뿐이다(4.1.0 에서 시험).

  세 패키지: 셋 모두 TypeScript 6.0.3 으로 빌드한 dist · d.ts. 동작 변경 없음 — 발행물 차이는 표기뿐이다(admin-ui d.ts 7곳의 유니온 순서 · 슬롯 임시 이름 · `PermissionCheck<string>` 기본값 펼침과 번들 제어 흐름 표기, admin-server 주석 한 줄이고 admin-shared 는 같다). export · 타입 · 런타임 동작은 같다. 저장소 도구는 TypeScript 6.0.3 · Vitest 5 · ESLint 10 · typescript-eslint 8.71 이고, 실 DB 테스트는 MariaDB 11.4 · 12.3 두 버전에서 돈다.

## 0.4.1

### Patch Changes

- 6a034e2: `createApiClient` 의 쿼리 직렬화가 boolean 을 `'1'` · `''` 대신 `'true'` · `'false'` 로 보낸다 — admin-shared `queryBooleanSchema`(admin-server 목록 필터)가 받는 모양이다. 전에는 `TeamUserList` 의 "하위 팀 포함" 같은 boolean 필터가 admin-server 에서 400 이었다.

  쓰는 쪽이 할 일: admin-server 와 `'true'` · `'false'` 를 받는 서버는 없음. 🔴 boolean 쿼리를 `z.coerce.boolean()` 으로 받는 자체 서버는 이제 `'false'` 를 참으로 읽는다(`Boolean('false') === true`) — 400 없이 뒤집힌 목록이 나온다. admin-shared `queryBooleanSchema` 나 `'true'` · `'false'` 를 가리는 스키마로 바꾼다. `'1'` · `''` 만 받던 서버도 `'true'` · `'false'` 를 받게 한다.

## 0.4.0

## 0.3.0

### Minor Changes

- 4d15d2b: 확인 창 — `createConfirm` · `<AdminConfirm />` · `useConfirm`. `useDirtyGuard` 의 이탈 확인이 브라우저 기본 창 대신 킷 `ConfirmDialog` 로 뜬다.

  - **소비자가 할 일(선택):** `plugins/confirm.ts` 에서 `export const confirm = createConfirm()`, `main.ts` 에 `app.use(confirm)`, `App.vue` 에 `<AdminConfirm />` 한 번(README 최소 배선). 안 하면 지금처럼 브라우저 기본 창이다.
  - 이탈 확인 창: 제목 "화면 떠나기" · 기존 문구 · "머물기" / "떠나기". `DirtyGuardOptions.title` 로 제목을 바꾼다. 새로고침 · 탭 닫기 경고는 브라우저 기본 그대로다.
  - 앱도 `useConfirm().ask({ title, message, reversible })` → `Promise<boolean>` 으로 쓸 수 있다. 한 번에 하나만 묻는다.

- ce1a85f: PR #3e — 약관(법적 문서 편집 · 발행 · 이력).

  - **소비자가 할 일: `pnpm add codemirror @codemirror/state`** — admin-ui 의 새 필수 peer 다. 엔트리가 하나라 약관 화면을 안 써도 번들러가 해석해야 한다. CodeMirror 테마 패키지는 필요 없다(편집기 색은 Vuetify 테마).
  - admin-shared 새 API: `renderMarkdown`(markdown-it `html: false` · `breaks: true` — Enter 한 번이 줄바꿈, 새 의존 `markdown-it`). axion · gise 의 렌더러는 `breaks: false` 였으므로, 그 본문을 옮겨 오면 문단 안의 줄 하나 바꿈이 줄바꿈으로 보인다. 약관 스키마 — `adminLegalDocumentSchema` · `adminLegalHistoryItemSchema` · `adminLegalCurrentSchema` · `adminLegalHistorySchema` · `adminLegalPublishSchema` · `adminLegalPublishResultSchema` · `legalBodySchema` · `LEGAL_BODY_MAX_LENGTH`.
  - admin-ui 새 API: `MarkdownView` · `MarkdownEditor`(CodeMirror) · `useLegalDocuments` · `LegalDocumentEditor`.
  - 서버 계약:
    - 현재본 `{ item | null }`(미발행 = null), 이력 `{ items }`(최신순 전량).
    - 발행 `{ kind, body, baseLegalDocNo }` → `{ legalDocNo, contentHash }`. 해시는 서버만 계산한다.
    - 기준 판이 지금 시행본이 아니면 409 `ERR_COMMON_REVISION_CONFLICT`, 본문이 같으면 409 `ERR_COMMON_CONFLICT`.
    - 미발행을 404 로 내는 기존 서버는 어댑터에서 `null` 로 바꾼다(README).
  - 기존 API 동작은 바뀌지 않는다.

- b6edaa9: PR #3a — 목록 · 쓰기 기반.

  - admin-ui 새 API: `useServerTable` · `useQuerySyncedFilter` · 코덱 층(`queryCodec` · `withDefault` · `bindQueryCodecs`) · `useWriteFlow` · `toFieldErrors`.
  - admin-shared 새 오류 코드 `ERR_COMMON_REVISION_CONFLICT`(409). `ERR_COMMON_CONFLICT` 는 상태 전이 충돌 전용이다 — 서버는 revision 불일치에 새 코드를 보낼 것.
  - **동작 변경:** `createApiClient` 의 `onError` 가 **한 매크로태스크 뒤에** 불리고, 호출처가 `error.handled = true` 로 표시한 오류는 건너뛴다. `onError` 가 거부 직후 동기로 불린다고 기대하던 코드·테스트는 한 틱 기다리도록 고칠 것.
  - `ApiError` 에 `handled: boolean` 필드가 생겼다.

- 02c1bdb: PR #3b — 역할 · 설정.

  - admin-shared 새 스키마: `adminRoleSchema` · `adminRoleCreateSchema` · `adminRoleUpdateSchema` · `adminRoleMoveSchema` · `adminRoleRemoveSchema` 와 각 타입. 🔴 수정 · 삭제 본문에 `revision` 이 필수다. 이동은 `revision` 을 싣지도 올리지도 않는다.
  - admin-ui 새 API: `PermissionMatrix` · `assertMatrixCoversPermissions` · `useRoleEditor` · `SettingsShell`, 앱 스토어 `refresh()`. `useRoleEditor` 의 `fields` 옵션(기본 `['roleName']`)은 저장 검증 오류 중 처리됨(전역 토스트 없음)으로 볼 키다 — 폼이 `isDefault` · `permissions` 오류도 그리면 더할 것.
  - `useWriteFlow` 의 `run({ fields })`: 검증 오류는 키가 전부 `fields` 안일 때만 처리됨(전역 토스트 없음)이다. `fields` 를 안 주면 `fieldErrors` 는 채우되 전역 토스트도 뜬다 — 폼을 그리는 쓰기는 `fields` 를 넘길 것. 재인증 관문의 `currentPassword` 오류는 다이얼로그 안에 보인다.
  - 서버 계약: 역할 목록은 전량 · `displayOrder` 오름차순, revision 불일치는 409 `ERR_COMMON_REVISION_CONFLICT`, 이동 목표는 이웃의 `displayOrder` 이고 서버가 구간을 재번호한다.

- 62478d8: PR #3c — 세션 · 비밀번호.

  - admin-shared 새 API: `adminSessionSchema` · `adminSessionListItemSchema` · `adminSessionRevokeResultSchema`, `describeUserAgent()`, `definePasswordPolicy()`(기본 8 · 200자, `changePasswordSchema` 는 새 = 현재를 `newPassword` 경로 오류로), `adminTemporaryPasswordSchema`.
  - admin-ui 새 API: `SessionTable` · `useSessions`(전량 · 서버 페이징, 끝내기 · 다른 세션 모두 · 사용자 전체) · `TemporaryPasswordDialog`(`v-model` 이 곧 값) · `PasswordChangeForm` · `copyText`.
  - `AdminUserInfo.isPasswordChangeRequired?` — `createAdminGuard({ isPasswordChangeRequired })` 에 잇는다.
  - 서버 계약: 세션 행의 `isCurrent` · `lastAccessAt` · `userAgent`, 현재 세션은 목록에서 끊지 못함, 임시 비밀번호 응답 키 `temporaryPassword`, 틀린 현재 비밀번호는 `ERR_COMMON_VALIDATION` + `currentPassword` 경로.
  - `PasswordField` 가 호출하는 쪽의 `autocomplete` 를 덮어쓰지 않는다(이전에는 늘 `off` — `ReauthDialog` 의 `current-password` 포함).

- d2e2384: TeamTree 에 `showOrderButtons`(기본 `true`) — 행의 ↑↓(형제 순서) 버튼을 숨긴다.

  - 기본값이 지금과 같아 기존 화면은 바뀌지 않는다. `useTeamTree().tree` 바인딩에는 없다 — `draggable` 처럼 화면이 직접 붙인다: `<TeamTree v-bind="teams.tree.value" :show-order-buttons="false" />`.
  - 숨기면 ⋮ 메뉴와 드래그는 그대로이고, 형제 순서는 드래그로만 바뀐다. 키보드로는 순서를 바꿀 수 없게 되니 키보드 사용자가 있는 화면에서는 켜 둔다.

- 81d9ce8: PR #3d — 조직(팀 트리 · 팀 인원).

  - **소비자가 할 일: `pnpm add @he-tree/vue@^2.10.5`** — admin-ui 의 새 필수 peer 다(엔트리가 하나라 `TeamTree` 를 안 써도 번들러가 해석해야 한다). he-tree CSS 는 import 하지 않아도 된다.
  - **pnpm 10 이상이면 `vue-demi` 빌드 스크립트를 명시로 정한다.** he-tree 의 하위 의존 `vue-demi` 의 postinstall 을 pnpm 이 막고, pnpm 12 는 `pnpm install` 이 `ERR_PNPM_IGNORED_BUILDS` 로 멈춘다. `pnpm-workspace.yaml` 에 `allowBuilds:` / `vue-demi: false` 를 둔다(Vue 3 에서는 그 스크립트가 Vue 2 용 파일 전환뿐이라 필요 없다).
  - admin-shared 새 API: 팀 스키마(`adminTeamNodeSchema` · `adminTeamTreeSchema` · `adminTeamCreateSchema` · `adminTeamRenameSchema` · `adminTeamMoveSchema` · `adminTeamMoveBodySchema` · `teamNameSchema`, 이름 64자), 트리 함수(`sortTeamTree` · `flattenTeamTree` · `filterTeamTree` · `findTeamPlacement` · `siblingMove` · `moveTargets` · `toDisplayOrderMove` · `indentTeamName`).
  - admin-ui 새 API: `TeamTree`(he-tree, 노드 안 입력칸 · `draggable`) · `useTeamTree` · `TeamMoveDialog` · `TeamUserList`(쪽 나눔).
  - 서버 계약: 트리 응답 `{ items }`(루트 여럿), 이동 본문은 기준 형제 번호 `{ parentTeamNo, beforeTeamNo }`(서버가 순서 값을 계산, 순환 검사), 소속 계정이 있는 팀 삭제는 `ERR_TEAM_HAS_MEMBERS`. 기존 순서 값 서버는 `toDisplayOrderMove()` 로 맞춘다.
  - 기존 API 동작은 바뀌지 않는다.

### Patch Changes

- 73097db: 브라우저 확인(2026-10-08) 수정.

  - **`useRoleEditor` 결함 수정:** 수정 저장은 성공했는데 이어지는 재조회가 실패(예: 자기 직책에서 읽기 권한을 꺼 403)하면 `isDirty` 가 참으로 남아, 화면을 떠날 때 `useDirtyGuard` 가 "저장하지 않은 변경 사항" 을 물었다. 이제 비교 기준을 방금 저장한 값으로 맞춘다. 자기 직책 저장 뒤의 재조회 403 은 처리됨으로 표시해 오류 토스트가 깜빡이지 않는다.
  - **`TeamUserList` 결함 수정:** 목록이 스스로 스크롤 상자가 되어, 스크롤하기 전에 다음 쪽을 끝까지 다 불렀다(큰 팀이면 모든 쪽을 한꺼번에). 이제 스크롤은 목록 칸 한 곳에서 일어나고 끝에 닿을 때만 다음 쪽을 부른다.
  - **토스트 결함 수정:** 떠 있는 토스트를 새 토스트가 바꾸면 남은 시간만큼만 보였다(오류를 띄우고 4초 뒤 다른 오류를 띄우면 2초). 이제 표시 시간을 처음부터 센다.
  - **대화상자 포커스:** `BaseDialog` · `ConfirmDialog` · `ReauthDialog`(와 그 위의 대화상자)는 닫히면 연 곳으로 포커스를 돌려준다. `ReauthDialog` 는 열면 비밀번호 칸에 포커스를 둔다 — 누르지 않고 바로 친다.
  - **`TemporaryPasswordDialog`:** 복사 버튼이 값 칸 오른쪽 아이콘 버튼(접근 이름 "임시 비밀번호 복사")으로 옮겨졌다. 아래 동작 줄의 "복사" 버튼은 없어지고 "닫기" 만 남는다. 버튼 글자 "복사" 로 찾던 소비자 E2E 테스트는 접근 이름으로 찾도록 고칠 것.
  - **admin-shared 타입 결함 수정:** `adminTeamNodeSchema` 의 타입을 `z.ZodType<AdminTeamNode>` 로 적었다. 발행 d.ts 가 재귀를 지워 `AdminTeamTree['items']` 가 `AdminTeamNode[]` 에 들어가지 않던 것(README 의 `useTeamTree` load 예시가 컴파일되지 않음)을 고친다. 노드 스키마의 `.extend()` 같은 객체 메서드는 이제 없다.

- b8d2408: TeamTree 드래그 — 자리 표시 결함 수정과 미리보기.

  - **결함 수정:** `draggable` 로 팀을 끌 때 he-tree 가 놓일 자리에 자리 표시를 끼우면, 행 키 함수가 그것을 팀으로 읽다가 던져 렌더가 멈췄다(놓일 자리가 보이지 않고 콘솔에 `TypeError`). 이제 자리 표시를 따로 읽는다.
  - 놓일 자리에 끄는 팀의 행(이름 · `#badge` · 하위 팀이 있으면 ▸)을 옅게 그린다. 버튼은 없고 화면 낭독기에서는 숨는다(위치는 he-tree 가 알린다). 자리 표시 높이를 실제 행 높이(36px)에 맞췄다.
  - 공개 API 는 바뀌지 않는다.

## 0.2.0

### Minor Changes

- 14e4b9f: Phase 1 첫 발행.

  - admin-shared: `definePermissions` · `defineScopes` · `defineErrorCodes` / `BusinessError` · 응답 봉투 스키마 · `createQuerySchema` / `createPaginatedRespSchema` · BigInt JSON 코덱
  - admin-ui: `CardLayout` `PanelLayout` `ColumnLayout` `ColumnPane` · `BaseDialog` `ConfirmDialog` `ReauthDialog` `EmptyState` `PasswordField` · `DataTablePanel` `DataTableBody` · `createToast` / `AdminToast` / `useToast` · `createAdminVuetify` · `createUsePermission`
  - admin-ui (셸·내비게이션·인프라): `createAdminUi` / `useAdminUi` · `AdminShell` `AuthShell` `AppBar` `MainMenu` `MainMenuItem` `IpBlockedDialog` · `filterMenu` `buildMenu` `flattenRoutes` `assertParentAnyPermissionsCoverChildren` · `defineAdminRoute` / `AdminRouteMeta` `createAdminGuard` `createTitleGuard` `installChunkRecovery` `safeRedirect` · `createApiClient` / `ApiError` · `createAppStore` / `SessionNotEstablishedError` · `useDirtyGuard` `useTableSelection`
  - 패키지는 같은 번호로 함께 오른다. admin-ui 의 `@ssworks/admin-shared` peer 범위는 0.x 동안 `^0` 이니 같은 번호끼리 설치한다.
  - admin-ui 새 peer 의존: `vue-router` · `pinia` · `axios` — 셋 다 **필수**. 엔트리가 하나라 `createAppStore`·`createApiClient` 를 안 써도 번들러가 `pinia`·`axios` 를 해석해야 한다. 패키지는 `RouteMeta` 를 증강하지 않는다 — 소비 프로젝트의 `env.d.ts` 가 한다.
