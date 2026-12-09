---
'@ssworks/admin-shared': minor
'@ssworks/admin-ui': minor
---

팀 관리 UX 를 ssworks-axion-admin 정본으로 맞춘다(PR #3l — `docs/superpowers/specs/2026-12-09-admin-ui-teams-axion-ux-design.md`). 서버와 이동 계약(`{ teamNo, parentTeamNo, beforeTeamNo }`)은 그대로다.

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
