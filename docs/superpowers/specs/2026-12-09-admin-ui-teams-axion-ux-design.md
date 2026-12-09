# admin-ui 팀 관리 UX — ssworks-axion-admin 정본으로 맞춤 설계

작성일: 2026-12-09 · 상태: 확정(구현 전) · 브랜치 `feat/admin-ui-teams-axion-ux` · 계기: atlas-launcher-admin(브랜치 `plan-11-org`, `apps/admin/src/pages/teams.vue` — 읽기만)이 0.15.0 의 팀 UI 로 「조직 → 팀」 3열을 붙여 손으로 써 본 뒤의 사용자 결정 · 선행: 3d 스펙 `docs/superpowers/specs/2026-10-07-admin-ui-teams-design.md`(이 문서가 뒤집는 줄은 §2-1 · §9), 3a 스펙(`useWriteFlow`), 3i 스펙(기본 문구 공개 · 얼림 E1 · E3)

## 1. 목표

**사용자 결정(2026-12-09): 킷 팀 관리 UX 의 정본은 `../ssworks-axion-admin` 이다.** 1열(팀 트리) · 2열(인원 목록)의 모양과 동작을 axion 에 맞춘다. 서버는 바꾸지 않는다 — `admin-server` 팀 모듈과 이동 계약 O3 `{ teamNo, parentTeamNo, beforeTeamNo }` 는 그대로다. 일은 `admin-ui` 와 `admin-shared` 의 트리 함수에서 한다.

소비자: 이 PC(`C:\workspace`)에서 킷 팀 UI 를 import 하는 곳은 atlas-launcher-admin 하나다(ssworks-tradingview-bot · 1stgen-crm 의 `TeamTree` 는 각자 만든 컴포넌트). 그래서 기본 동작을 axion 쪽으로 바꾼다 — changeset **minor**, CHANGELOG 에 바뀐 동작 · 없어진 키를 적는다.

끝 상태:

- **1열** — 평소에는 보기 · 고르기만, 트리 아래 [팀 편집] 으로 편집 모드(⋮ 메뉴 · 끌기 · 휴지통). 끌기는 같은 상위 안이라도 확인을 받는다. ⋮ 의 「다른 팀 아래로 이동…」 은 상위 팀과 **위치**를 고른다.
- **2열** — 하위 팀 포함 스위치 기본 켜짐, 치는 대로 서버 검색, 기본 행에 팀 이름 · 역할.
- **좁은 화면** — `ColumnLayout` 이 한 칸씩 보이는 모드를 갖는다(`?pane=` 쿼리, 뒤로 막대). 휴지통은 숨긴다.

## 2. 결정

### 2-1. 경계 결정 (2026-12-09, 브레인스토밍)

| #                       | 확정                                                                                                                                                                                                                                                                          |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ① 정본                  | axion `pages/org/team.vue` · `components/team/{TeamTree,TeamTreeNode,TeamDropbox,TeamMoveDialog,TeamMemberList}.vue` · `team-move.util.ts`. 3d 의 ① R1 · ② P2 · ③ M1 · ⑥ X1 · ⑧ L1(검색 · 하위 포함 부분)을 뒤집는다(§9)                                                      |
| ② 좁은 화면(P2)         | **넣는다, 플랜의 맨 뒤 Task**(사용자 선택). 칸 전환은 axion 처럼 `?pane=` 쿼리 — 킷은 이미 `vue-router` 가 peer 이고 `useQuerySyncedFilter` 가 `useRoute` · `useRouter` 를 쓴다                                                                                               |
| ③ ↑↓ 단추               | **옵션으로 남긴다, 기본 `false`**(사용자 선택). 켜면 편집 모드에서만 보인다. 키보드 사용자의 기본 길은 ⋮ 의 위로 · 아래로 · 다른 팀 아래로 이동…                                                                                                                              |
| ④ 문구                  | **구조 · 동작 · 문장 모양은 axion, 단어는 중립 「인원」**(사용자 선택). axion 의 「직원」 은 소비자가 `messages` 로 덮는다                                                                                                                                                    |
| ⑤ 편집 단추 · 휴지통    | **`TeamTree` 가 자기 아래 막대에 그린다**(사용자 선택). 편집 상태는 `useTeamTree` 가 가지고(D4 와 같은 결), `editing` · `set-editing` 이 `tree` 바인딩에 실린다 — 소비자 조립은 `<TeamTree v-bind="teams.tree.value" />` 한 줄 그대로                                         |
| ⑥ 이동 · 삭제 메뉴 판정 | 지시의 "못 옮기는 팀에는 이동 셋과 **삭제**를 두지 않는다" 를 **이동 셋은 `move`, 삭제는 `remove` 판정으로 따로** 바꾼다(사용자 승인). 묶으면 `move` 어댑터를 안 준 소비자가 삭제까지 잃는다(D12). 킷에는 「루트」 개념이 없다 — 루트를 막는 것은 지금처럼 소비자 `canAct` 다 |
| 릴리스                  | changeset minor(admin-shared · admin-ui, `fixed` 묶음). admin-ui 의 admin-shared peer 하한을 이번 판으로 올린다(새 export `beforeTeamNoAfter`)                                                                                                                                |

### 2-2. 설계 결정

| #   | 결정                                                                                                                                                                                                                                                                                                                                                                            |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A1  | 🔴 `draggable` prop 을 **지우지 않는다** — 기본을 `true` 로, 뜻을 「편집 모드에서 끌기 허용」 으로 바꾼다. 지우면 atlas 의 `<TeamTree … draggable />` 가 폴스루 속성이 되어 루트 div 에 HTML `draggable="true"` 가 붙고 패널 전체가 네이티브로 끌린다                                                                                                                           |
| A2  | 편집 모드에서 행을 누르거나 Enter 를 쳐도 팀을 고르지 않고, 고른 행 강조도 숨긴다(axion `:active="selectable && selected"`). `modelValue` 는 그대로라 2열은 바뀌지 않는다                                                                                                                                                                                                       |
| A3  | 편집 모드에 들어가면 검색어를 비우고 검색 칸을 끈다(T2). 편집 모드에서는 늘 실제 트리 전체를 다룬다 — D9(검색 중 순서 잠금)는 저절로 지켜진다                                                                                                                                                                                                                                   |
| A4  | [편집 완료] 는 열린 노드 안 입력칸을 건드리지 않는다. 단추를 누르는 순간 입력칸 포커스가 빠지므로 D5 대로 바깥 누르기 저장이 먼저 돈다. 저장이 실패하면 입력칸 · 오류는 남고(D11) ⋮ 만 사라진다                                                                                                                                                                                 |
| A5  | ⋮ 메뉴는 허용되지 않은 동작의 항목을 **비활성이 아니라 뺀다**(axion · D12 의 "어댑터 없는 동작은 생기지 않는다" 와 같은 결). 항목이 하나도 없으면 ⋮ 단추도 없다. 남는 비활성은 가장자리(첫째의 위로 · 막내의 아래로)와 「다른 팀 아래로 이동…」 의 갈 곳 없음뿐이다                                                                                                             |
| A6  | 휴지통은 끄는 팀을 **트리 안 상태**(`onBeforeDragStart` 가 잡는 번호)로 안다 — he-tree 전역 `dragContext` · `Stat` 을 쓰지 않는다(D14). he-tree 는 트리 밖에 놓으면 `dragend` 에서 숨긴 행을 되살리기만 하고 모델을 바꾸지 않는다(소스 확인 — `onDragEnd` 는 `dragNode.hidden = false` 뿐). 끄는 팀 상태는 네이티브 `dragend` 에서도 비운다(`change` 가 오지 않는 드롭이 있다)  |
| A7  | 끌기는 **실제로 옮겨졌으면 같은 상위 안이라도** 확인한다(T5). 실제 이동 판정은 그대로 he-tree `change` + `findTeamPlacement` 비교다 — 제자리 드롭은 아무것도 내지 않는다(D8. axion 은 `after-drop` 을 써서 제자리에도 확인 창을 띄웠다 — 결함이라 가져오지 않는다)                                                                                                              |
| A8  | 🔴 킷 `ConfirmDialog` 는 `persistent` 라 Esc · 바깥 누르기로 닫히지 않는다 — 닫히는 길은 [취소] 하나다. 그래도 어떤 길로든 닫히면(`update:modelValue(false)`) `useWriteFlow` 가 `ok: false` 로 끝내고 `useTeamTree` 가 원위치한다. axion 이 `watch(moveConfirm)` 로 막은 함정(Esc · 바깥 닫힘이 `cancel` 을 안 낸다)은 처음부터 없다. 시험은 `update:modelValue(false)` 로 잰다 |
| A9  | 확인 창 문구는 axion 문장 모양에 「인원」. `ConfirmDialog` 의 `message` 는 평문 한 문단이라 axion 의 굵은 이름 대신 킷 관례 「」 를 쓰고 두 문장을 한 문단에 잇는다. 삭제는 하위 팀이 0개면 「모든 하위 팀」 을 빼는 갈래를 둔다(시그니처 `removeConfirm(teamName, descendantCount)` 그대로)                                                                                    |
| A10 | 🔴 이동 창은 **지금 상위 팀도 후보에 넣는다** — 같은 상위 안에서 원하는 자리로 옮기는 키보드의 유일한 길이다. 지금 상위 팀은 `canReceive`(= `addChild` 판정)와 상관없이 넣는다(같은 상위 안 끌기가 `addChild` 를 보지 않는 `eachDroppable` 과 같은 규칙). 「최상위」 는 `topLevel` 이거나 그 팀이 이미 최상위일 때(R4 와 같은 규칙)                                             |
| A11 | 이동 창의 [이동] 은 고른 자리가 **지금 자리와 같으면 꺼진다** — 헛 요청을 막는다. 「다른 팀 아래로 이동…」 메뉴 항목은 지금 자리 말고 갈 자리가 하나도 없으면 꺼진다                                                                                                                                                                                                            |
| A12 | 2열 검색은 단추가 없으니 「제출한 검색어」 가 「칸에 **보이는** 글자(앞뒤 공백 제거)」 로 바뀐다. 입력은 300ms 멈추면, Enter · ✕ 는 바로 첫 쪽을 다시 부른다. 팀 · 하위 포함이 바뀌면 남은 지연을 걷고 보이는 글자로 부른다. 한글 조합 중에도 입력 이벤트가 지연을 다시 걸므로 멈춘 순간의 글자로 한 번 부른다 — 따로 막지 않는다                                               |
| A13 | 좁은 화면 판정은 한 곳이다 — 페이지가 `useCompact(below)` 로 센 값을 `ColumnLayout` 의 `compact` prop 으로 넘기고, `ColumnLayout` 이 provide 한다. `ColumnPane` · `PanelLayout` · `TeamTree` 가 inject 한다(axion 은 `ColumnLayout` 과 페이지가 각자 셌다)                                                                                                                      |
| A14 | 🔴 좁은 화면에서 `PanelLayout` · `ColumnPane` 은 스크롤 상자를 정적 흐름으로 되돌린다(axion 과 같다 — 높이 `auto`, 안쪽 `position: static`). 그러면 `TeamUserList` 의 "더 불러오기" 관찰 기준(`.panel-layout__content-inner`)이 스크롤 상자가 아니다 — 좁은 화면이면 관찰 기준을 뷰포트(`root: null`)로 바꾼다(3d R14 와 같은 "스크롤 전에 다 부르기" 사고를 막는다)            |

## 3. 정본과 흡수 목록

| 산출물               | 정본(axion `packages/frontend/src/`)                                                                 | 흡수할 것                                                                                                           | 버릴 것                                                                                                                         |
| -------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `TeamTree` 편집 모드 | `pages/org/team.vue` 116-147 · `TeamTree.vue` 56-64 · 419 · `TeamTreeNode.vue`                       | [팀 편집] · [편집 완료] 단추 모양, 편집 모드에서만 ⋮ · 끌기, 편집 중 고르기 · 강조 없음, 검색 비우고 끄기           | 페이지가 `editMode` 를 들고 `:edit` · `:selectable` 둘로 넘기는 것(→ `useTeamTree` 의 `editing` 하나)                           |
| `TeamTree` ⋮ 메뉴    | `TeamTreeNode.vue` 67-123                                                                            | 항목 · 순서 · 아이콘, 가장자리 꺼짐, 허용 안 되면 항목을 뺌                                                         | 이용 정지 · 해제, 비활성 사유 부제(`hint`), 전용 팀 · 시스템 칩(→ `#badge` · `canAct`)                                          |
| `TeamTree` 휴지통    | `TeamDropbox.vue`                                                                                    | 문구 · 빨간 점선 · 끌어 올리면 강조, 못 지우는 팀은 `dropEffect = 'none'`, 놓으면 ⋮ 삭제와 같은 확인                | `dragContext` 전역 · `Stat` 을 내는 이벤트(→ 팀 번호), 페이지에 놓는 별도 컴포넌트(→ `TeamTree` 아래 막대)                      |
| 끌기 확인            | `TeamTree.vue` 103-180                                                                               | 같은 상위 안이라도 확인, 확인 문구, 취소 · 닫힘이면 원위치                                                          | `after-drop`(제자리 확인 결함), 서버 재조회로 원위치(→ `resetKey`), 컴포넌트 안 API 호출                                        |
| `TeamMoveDialog`     | `TeamMoveDialog.vue` · `team-move.util.ts` `positionOptions`                                         | 제목 · 안내 · 상위 팀 + 위치 두 칸, 상위 팀을 바꾸면 「맨 앞」, 자기 빼기                                           | `v-model:show`(→ `modelValue`), 비 persistent, 확정 즉시 닫기(→ 요청이 끝나면 닫기), `displayOrder` 인덱스(→ O3 `beforeTeamNo`) |
| 행 모양              | `TeamTreeNode.vue` 173-258 · `TeamTree.vue` 426-439 · 530-535                                        | `VListItem` `active` · `rounded`, chevron 단추, 들여쓰기 28, 트리 선, 자리 표시 40px primary 점선                   | `VListItem` 의 클릭(→ he-tree `click:node`), he-tree CSS import(D15 유지)                                                       |
| `TeamUserList`       | `TeamMemberList.vue`                                                                                 | 스위치 기본 켜짐 · 검색 칸 아래, 돋보기 · ✕, 부제 「아이디 · 팀 이름」, 오른쪽 역할, `pick` 이벤트                  | 받은 100명만 화면에서 거르기(→ 서버 검색 — D16 쪽 나눔과 맞지 않는다), `selectable` prop, API 직접 호출                         |
| 좁은 화면            | `useCompact.ts` · `useCompactPane.ts` · `CompactBackBar.vue` · `column-layout/*` · `PanelLayout.vue` | `?pane=` 쿼리 칸 전환 · 닿을 수 없는 칸은 앞 칸으로 · 직전 기록이 부모 칸이면 `history.back`, 세로 쌓기 · 정적 흐름 | 고정 문턱값(→ Vuetify `useDisplay().thresholds`), `ColumnLayout` 과 페이지의 이중 판정(A13)                                     |

## 4. 공개 API

### 4-1. admin-shared 트리 함수 (`src/team-tree.ts` — 추가만)

```ts
export interface TeamSibling {
  teamNo: bigint
  teamName: string
}

export interface TeamMoveTarget {
  parentTeamNo: bigint | null
  teamName: string | null
  title: string
  depth: number
  /** 새 필드 — 그 상위 팀 아래 형제(정렬 순서), 옮기는 팀 자신은 뺀다. 「최상위」 면 최상위 팀들 */
  siblings: TeamSibling[]
}

export function moveTargets(
  nodes: readonly AdminTeamNode[],
  teamNo: bigint,
  options?: {
    topLevel?: boolean
    canReceive?: (node: AdminTeamNode) => boolean
    /** 새 옵션. 기본 false(지금 동작) */
    includeCurrentParent?: boolean
  },
): TeamMoveTarget[]

/** 「맨 앞」(afterTeamNo = null) → 첫 형제(형제가 없으면 null). 「A 다음」 → A 의 다음 형제(A 가 막내면 null). */
export function beforeTeamNoAfter(
  siblings: readonly TeamSibling[],
  afterTeamNo: bigint | null,
): bigint | null
```

- `includeCurrentParent: true` — 지금 상위 팀을 `canReceive` 와 상관없이 넣는다. 「최상위」 는 `topLevel || 그 팀이 최상위` 일 때(A10). `false` 면 지금 규칙(지금 상위 팀 제외, 「최상위」 는 `topLevel && 그 팀이 최상위 아님`) 그대로.
- `beforeTeamNoAfter` 는 `siblings` 에 없는 `afterTeamNo` 를 받으면 `Error` 를 던진다(킷 화면이 만들지 않는 값 — 소비자 결함).

### 4-2. `TeamTree`

| prop · 모델 · 이벤트 | 0.15.0                        | 바뀐 것                                                                                                                                                                                                           |
| -------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `editing`            | —                             | **새** `boolean`, 기본 `false`(fail-closed — 바인딩 없이 쓰면 보기 전용)                                                                                                                                          |
| `@set-editing(on)`   | —                             | **새** — [팀 편집] · [편집 완료]                                                                                                                                                                                  |
| `@pick(teamNo)`      | —                             | **새** — 편집 모드가 아닐 때 팀을 누를 때마다(같은 팀을 다시 눌러도). 좁은 화면 칸 넘기기용                                                                                                                       |
| `draggable`          | 기본 `false`, 「끌기를 켠다」 | 기본 **`true`**, 「편집 모드에서 끌기 허용」(A1)                                                                                                                                                                  |
| `showOrderButtons`   | 기본 `true`, 늘 보임          | 기본 **`false`**, 켜도 편집 모드에서만                                                                                                                                                                            |
| 나머지               | —                             | 그대로(`nodes` · `v-model` · `canWrite` · `busy` · `loading` · `loadFailed` · `topLevel` · `canAct` · `edit` · `resetKey` · `messages` · `#badge` 와 이벤트 `move` · `reparent` · `remove` · `edit-*` · `reload`) |

`TeamTreeMessages`:

| 키                      | 기본                      | 변화                      |
| ----------------------- | ------------------------- | ------------------------- |
| `rename`                | 이름 변경                 | 바뀜(이름 바꾸기)         |
| `reparent`              | 다른 팀 아래로 이동…      | 바뀜(옮기기)              |
| `moveUp` · `moveDown`   | 위로 이동 · 아래로 이동   | 새(⋮ 항목)                |
| `editStart` · `editEnd` | 팀 편집 · 편집 완료       | 새                        |
| `trash`                 | 여기로 드래그하여 팀 삭제 | 새                        |
| `up` · `down`           | 「{팀}」 위로 · 아래로    | 그대로(↑↓ 단추 접근 이름) |
| 그 밖                   | —                         | 그대로                    |

#### 4-2-1. 동작 계약 (3d §4-3-1 을 고친 것만)

1. **잠금.** `locked = !canWrite || busy || edit != null` 그대로. 쓰기 핸들러 첫 줄은 `!editing || locked` 를 다시 본다(두 겹).
2. **아래 막대**(`PanelLayout` `#bottom`) — `canWrite` 일 때만. 편집 모드가 아니면 [팀 편집](`VBtn` block · tonal · `mdi-pencil`), 편집 모드면 휴지통(아래 5.) + [편집 완료](block · primary · `mdi-check`). 두 단추는 잠금과 무관하게 누를 수 있다(A4).
3. **편집 모드.** `editing` 이 참이 되면 검색어를 비운다. 검색 칸은 `editing || edit != null` 이면 꺼진다. ⋮ 는 편집 모드에서만 그린다(잠기면 `:disabled`). `dragOn = editing && draggable && !locked`. 선택(`click:node`)은 편집 모드면 아무것도 하지 않는다(A2).
4. **⋮ 메뉴** — 항목 순서 · 아이콘 · 판정:

   | 항목                 | 아이콘           | 있음                      | 꺼짐                               |
   | -------------------- | ---------------- | ------------------------- | ---------------------------------- |
   | 이름 변경            | `mdi-pencil`     | `canAct(node,'rename')`   | —                                  |
   | 하위 팀 추가         | `mdi-plus`       | `canAct(node,'addChild')` | —                                  |
   | 위로 이동            | `mdi-arrow-up`   | `canAct(node,'move')`     | 첫째 형제                          |
   | 아래로 이동          | `mdi-arrow-down` | `canAct(node,'move')`     | 막내                               |
   | 다른 팀 아래로 이동… | `mdi-file-tree`  | `canAct(node,'move')`     | 지금 자리 말고 갈 자리가 없음(A11) |
   | 삭제                 | `mdi-delete`     | `canAct(node,'remove')`   | —                                  |

   위로 · 아래로는 `siblingMove` 로 `@move(move, 'button')` 을 낸다(확인 없음). 「다른 팀 아래로 이동…」 은 `@reparent(teamNo)`, 삭제는 `@remove(teamNo)`.

5. **휴지통.** 편집 모드 · `draggable` · 좁은 화면 아님 · 끌 수 있고 지울 수 있는 팀(`canAct(node,'move')` · `canAct(node,'remove')`)이 하나라도 있을 때 그린다(최종 리뷰 — 끌어 올 수 없는 팀만 지울 수 있으면 휴지통은 쓸 데가 없다). 모양: `mdi-delete` + `trash` 문구, 빨간(`error`) 2px 점선, 끌어 올리면 `error` 0.2 바탕. `dragover`(`preventDefault`)에서 끄는 팀이 있고 `canAct(team,'remove')` 이며 잠기지 않았으면 `dropEffect = 'move'` · 강조, 아니면 `dropEffect = 'none'`. `drop` 에서 같은 판정을 다시 보고 `@remove(teamNo)`. `dragleave` · `drop` 에서 강조를 끈다. 화면 낭독기에는 숨기지 않되(글자) 포커스는 받지 않는다 — 키보드 사용자는 ⋮ 삭제.
6. **끌기.** `eachDraggable` · `eachDroppable` · `rootDroppable` · `change` 판정 그대로(3d §4-3-1 #9 · R4). 끄는 팀 상태는 `change` 와 감싸개의 네이티브 `dragend` 에서 비운다(A6).
7. **행 모양(T7).** 행은 `VListItem`(`rounded` · `density="compact"` · `:active="!editing && 고름"` · `color="primary"`) — 클릭 · `link` · tabindex 를 달지 않는다(포커스는 he-tree 의 `treeitem` 하나). 펼침은 `VBtn`(`mdi-chevron-right` / `mdi-chevron-down`, `size="small"`, `variant="text"`, `tabindex="-1"`, 접근 이름 `toggle(팀, open)`, `aria-expanded`). he-tree `indent` 28, 트리 선 위치는 브라우저에서 맞춘다(axion `tree-line-offset` 20). 끄는 자리 표시는 높이 40px · primary 점선 1px · primary 0.12 바탕 — 3d R12 ② 의 옅은 행 미리보기(`#placeholder`)는 뺀다(R12 ① 의 자리 표시 키는 그대로).
8. **포커스(K1 · R8).** ⋮ 의 위로 · 아래로 뒤 재조회가 오면 옮긴 팀의 ⋮ 단추로 포커스를 돌려준다. ↑↓ 단추(`showOrderButtons`)로 옮겼으면 지금처럼 같은 방향 단추 → 반대 방향 → 행. Alt+화살표 가로채기(D7 · R11)는 그대로 — 끌기가 편집 모드에서만 켜지므로 그때만 가로챈다.
9. **좁은 화면.** `ColumnLayout` 이 provide 한 `compact` 가 참이면 휴지통을 그리지 않는다.

### 4-3. `useTeamTree`

```ts
export interface TeamTreeBindings {
  // …0.15.0 그대로 +
  editing: boolean
  onSetEditing: (on: boolean) => void
}

export interface TeamMoveDialogBindings {
  modelValue: boolean
  'onUpdate:modelValue': (open: boolean) => void
  teamName: string
  /** 지금 상위 팀 포함(A10) — 각 후보에 siblings */
  targets: readonly TeamMoveTarget[]
  /** 새 — 옮기는 팀의 지금 자리(A11). 창이 닫혀 있으면 null */
  current: TeamPlacement | null
  submitting: boolean
  /** 바뀜 — 0.15.0 은 (parentTeamNo) */
  onConfirm: (placement: TeamPlacement) => void
}

export interface TeamTreeController {
  // …0.15.0 그대로 +
  /** 새 — 편집 모드. 쓰기 가능(페이지가 [최상위 팀 추가] 를 편집 모드에서만 보일 때) */
  editing: Ref<boolean>
}
```

1. **편집 상태.** 바인딩 `editing = editing.value && canWrite()`. `onSetEditing(true)` 는 `canWrite()` 가 거짓이면 무시한다. 끌 때(`false`)는 늘 받는다.
2. **편집 모드 재확인.** 트리에서 오는 쓰기(`onMove` · `onReparent` · `onRemove` · `onEditStart`)는 핸들러 첫 줄에서 `editing` 을 다시 본다. 편집 모드가 아니면 요청 없이 끝난다(끌기면 `resetKey++`).
3. **`startCreate(parentTeamNo)`** — `canWrite()` 면 편집 모드를 켠 뒤 입력칸을 연다(노드 안 입력칸은 편집 모드의 일이다).
4. **흐름표**(3d §4-4-2 #5 에서 바뀐 줄만 — 나머지 그대로):

   | 동작                                 | 관문                                              | 요청                        | 성공                                                  | 실패                                |
   | ------------------------------------ | ------------------------------------------------- | --------------------------- | ----------------------------------------------------- | ----------------------------------- |
   | ⋮ 위로 · 아래로 · ↑↓(`'button'`)     | 없음                                              | `move`                      | 재조회 · `onDone(move)`                               | 재조회 · 전역 토스트                |
   | 끌기(같은 상위 · 다른 상위 **모두**) | `confirm` · `reversible: true` · `moveConfirm`    | `move`                      | 재조회 · `onDone(같은 상위 → move · 다른 → reparent)` | `resetKey++` · 재조회 · 전역 토스트 |
   | 이동 창                              | 없음(창이 곧 확인)                                | `move`(고른 `beforeTeamNo`) | 창 닫기 · 재조회 · `onDone(move · reparent)`          | 창 닫기 · 재조회 · 전역 토스트      |
   | 휴지통 · ⋮ 삭제                      | `confirm` · `reversible: false` · `removeConfirm` | `remove`                    | 재조회 · `onDone(remove)`                             | 재조회 · 전역 토스트                |

   끌기 확인을 [취소](또는 어떤 길로든 닫힘 — A8)하면 `resetKey++` 만 하고 요청 · 재조회는 없다.

5. **이동 창 확정.** 열린 팀 · `canWrite()` · `editing` · `canAct(node,'move')` 를 다시 본다. 후보(`moveTargets(…, { topLevel, canReceive: addChild 판정, includeCurrentParent: true })`)에 그 `parentTeamNo` 가 있고, `beforeTeamNo` 가 `null` 이거나 그 후보의 `siblings` 에 있어야 한다. 지금 자리와 같으면 요청 없이 끝난다.
6. **기본 문구**(`DEFAULT_TEAM_MESSAGES`, 바뀐 것):

   | 키              | 기본                                                                                                                                                                                                          |
   | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | `removeConfirm` | 제목 「팀 삭제」 · 「{팀}」 팀과 모든 하위 팀을 삭제하시겠습니까? 소속 인원이 있으면 삭제할 수 없습니다. 먼저 다른 팀으로 옮기세요. — 하위 팀 0개면 앞 문장이 「{팀}」 팀을 삭제하시겠습니까? · 단추 「삭제」 |
   | `moveConfirm`   | 제목 「팀 이동」 · 「{팀}」 팀을 「{상위}」 아래로 옮깁니다. 하위 팀과 소속 인원이 함께 이동합니다. — 상위가 null 이면 「{팀}」 팀을 최상위로 옮깁니다. … · 단추 「이동」                                     |

   `created` · `renamed` · `removed` · `moved` · `reparented` · `nameRequired` · `nameTooLong` · `saveFailed` 는 그대로.

### 4-4. `TeamMoveDialog`

| prop · 모델 · 이벤트    | 내용                                                         |
| ----------------------- | ------------------------------------------------------------ |
| `v-model`(`modelValue`) | 열림                                                         |
| `teamName`              | 옮길 팀 이름                                                 |
| `targets`               | `readonly TeamMoveTarget[]`(각 `siblings`)                   |
| `current`               | **새** `TeamPlacement \| null` — 지금 자리                   |
| `submitting`            | 기본 `false`                                                 |
| `messages?`             | **새** `Partial<TeamMoveDialogMessages>`                     |
| `@confirm(placement)`   | **바뀜** — `TeamPlacement`(`{ parentTeamNo, beforeTeamNo }`) |

```ts
export interface TeamMoveDialogMessages {
  title: string // '팀 이동'
  message: (teamName: string) => string // '「영업1팀」과(와) 하위 팀이 함께 옮겨집니다.'
  parentLabel: string // '상위 팀'
  positionLabel: string // '위치'
  first: string // '맨 앞'
  after: (teamName: string) => string // '영업2팀 다음'
  noData: string // '맞는 팀이 없습니다.'
  cancel: string // '취소'
  confirm: string // '이동'
}
export const DEFAULT_TEAM_MOVE_DIALOG_MESSAGES: Readonly<TeamMoveDialogMessages> // 얼린다(3i E1 · E3)
```

1. `BaseDialog` persistent 그대로. 본문: 안내 + **상위 팀**(`VAutocomplete`, `name="parentTeamNo"` — 들여쓴 `title` 로 보이고 원래 `teamName` 으로 찾는다, 최상위는 내부 키 — 3d §4-5 #2 그대로) + **위치**(`VSelect`, `name="position"` — 「맨 앞」 · 「{형제} 다음」…, 상위 팀을 고르기 전엔 꺼짐).
2. 🔴 열 때마다 상위 팀 · 검색어 · 위치를 비운다(3d R5). 상위 팀을 바꾸면 위치를 「맨 앞」 으로.
3. 확정 값: `parentTeamNo` = 고른 후보, `beforeTeamNo = beforeTeamNoAfter(후보.siblings, 고른 위치)`.
4. [이동] 은 상위 팀을 고르기 전 · 고른 자리가 `current` 와 같을 때 · 제출 중 꺼진다(`:loading` 과 한 벌). 제출 중엔 [취소] 도 잠근다.

### 4-5. `TeamUserList`

```ts
export interface TeamUserRow {
  userNo: bigint
  userId: string
  userName: string
  /** 새 — 하위 팀 포함일 때 기본 행 부제에 */
  teamName?: string | null
  /** 새 — 기본 행 오른쪽 작은 글자 */
  roleName?: string | null
}
```

| 키 · prop · 이벤트      | 변화                                                                                            |
| ----------------------- | ----------------------------------------------------------------------------------------------- |
| `messages.searchButton` | **없앰**(단추가 없다)                                                                           |
| `@pick(userNo)`         | **새** — 사람을 누를 때마다(같은 사람을 다시 눌러도). 좁은 화면 칸 넘기기용                     |
| `TeamUserQuery.keyword` | 뜻 바뀜 — 「마지막으로 제출한 검색어」 → 「칸에 보이는 글자(앞뒤 공백 제거)」. 비면 싣지 않는다 |

1. **배치.** `#top`: 검색 칸(`VTextField`, `name="userId"`, `mdi-magnify`, `clearable`) → 하위 팀 포함(`VSwitch`, `name="recursive"`, `color="primary"`, 팀이 없으면 꺼짐) → 알림 · 총계. `form` · [검색] 단추는 없다.
2. **하위 팀 포함 기본 켜짐**(U1).
3. **검색**(A12) — 입력 → 300ms 뒤 첫 쪽 다시. Enter · ✕(값이 비면)는 바로. 같은 글자면 다시 부르지 않는다. 팀 · 하위 포함 바뀜 → 지연을 걷고 보이는 글자로. 언마운트에 타이머 정리. 응답 경합 순번 · 쪽 나눔 · 겹침 제거 · 실패 처리는 3d §4-6-1 그대로.
4. **기본 행**(U3) — 제목 `userName`, 부제 `userId`(하위 팀 포함이 켜졌고 `teamName` 이 있으면 `userId · teamName`), 오른쪽 `roleName` 작은 글자. 🔴 `#item` 슬롯을 주면 행 안쪽 **전체(역할 포함)**를 덮는다 — 역할을 부제에 이미 그리는 소비자(atlas)에게 역할이 두 번 보이지 않게. 그래서 역할은 `VListItem` `#append` 가 아니라 기본 내용(슬롯 대체 내용) 안에 둔다.
5. **좁은 화면**(A14) — inject 한 `compact` 가 참이면 IntersectionObserver `root` 를 `null`(뷰포트)로.

### 4-6. 좁은 화면 (P2)

```ts
export type CompactBreakpoint = 'sm' | 'md' | 'lg' | 'xl' | 'xxl'
/** Vuetify `useDisplay()` 의 `thresholds` 로 「below 보다 좁은가」 — 소비자 breakpoint 설정을 따른다 */
export function useCompact(below?: CompactBreakpoint /* 기본 'md' */): ComputedRef<boolean>

export function useCompactPane<T extends string>(options: {
  steps: readonly T[]
  /** 그 칸으로 갈 수 있는가 — 고른 팀이 없는데 ?pane=members 면 앞 칸으로 */
  reachable: (step: T) => boolean
  compact: Readonly<Ref<boolean>>
  /** 기본 'pane' */
  queryKey?: string
}): {
  pane: ComputedRef<T>
  isVisible: (step: T) => boolean
  open: (step: T) => Promise<void>
  back: () => Promise<void>
}
```

- `ColumnLayout` 새 prop `compact`(기본 `false`) — 켜지면 세로로 쌓고 높이 `auto`, `divider` 의 세로선을 지운다. 그 값을 provide 한다(A13). 기존 사용처는 바뀌지 않는다.
- `ColumnPane` · `PanelLayout` — inject 한 `compact` 가 참이면 높이 `auto`, 스크롤 상자를 정적 흐름으로(A14). `ColumnPane` 은 `width` 를 무시한다.
- `useCompactPane` — axion `useCompactPane.ts` 그대로(`resolvePane` · `parentPane` · 직전 기록이 부모 칸이면 `router.back()`, 아니면 `router.replace`). 첫 칸이면 쿼리 키를 지운다. 좁은 화면이 아니면 `open` 은 아무것도 하지 않고 `isVisible` 은 늘 참.
- `CompactBackBar` — `label`(필수) · `@back`. `VBtn`(`mdi-arrow-left`, `variant="text"`).

조립 예(README 「조직」 에 싣는다):

```vue
<script setup lang="ts">
  const compact = useCompact('lg')
  const { isVisible, open, back } = useCompactPane({
    steps: ['tree', 'members', 'user'] as const,
    reachable: (step) =>
      step === 'members'
        ? teams.selected.value != null
        : step === 'user'
          ? target.value != null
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

## 5. 가져오지 않는 것 · 지키는 것

- **가져오지 않는다**: axion 도메인(이용 정지 · 해제, 전용 팀 · 시스템 칩, 메뉴의 비활성 사유 부제 — 칩은 `#badge` · `canAct` 로 소비자가), 제자리 드롭 확인(A7), 컴포넌트 안 API 호출 · `-1n` 임시 번호 · 페이지가 `Stat` 을 들고 다니기(D2 · D14), axion 의 「받은 쪽만 거르기」 검색.
- **지킨다**: D1 ~ D16(D9 는 A3 로 저절로), K1(Alt+화살표 막기 — 키보드는 ⋮ 위로 · 아래로 · 다른 팀 아래로 이동…), 팀 이름을 넣은 접근 이름, 노드 안 입력칸(`TeamNameInput` — D5 · D6), 쓰기 잠금 두 겹, 재조회 규칙(D10 · D13), 킷 규약(`v-model:show` 같은 이름 있는 모델 없음 · 확인은 `ConfirmDialog` · 브라우저 `confirm` 없음 · Vuetify 명시 import · scoped CSS · 테스트 전용 `data-testid` 없음).
- **범위 밖**: 3열 사용자 폼(템플릿 B · 소비자), atlas `pages/teams.vue` 조립 고치기(§8).

## 6. 파일

| 파일                                                                                                                                                                       | 내용                                    |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| `packages/admin-shared/src/team-tree.ts` · `team-tree.test.ts`                                                                                                             | §4-1                                    |
| `packages/admin-ui/src/components/team/team-tree.ts`                                                                                                                       | 문구 키 · 기본값(§4-2)                  |
| `packages/admin-ui/src/components/team/TeamTree.vue` · `team-tree.render.test.ts`                                                                                          | §4-2                                    |
| `packages/admin-ui/src/components/team/team-move-dialog.ts`(새)                                                                                                            | `TeamMoveDialogMessages` · 기본값       |
| `packages/admin-ui/src/components/team/TeamMoveDialog.vue` · `team-move-dialog.render.test.ts`                                                                             | §4-4                                    |
| `packages/admin-ui/src/components/team/team-user-list.ts` · `TeamUserList.vue` · `team-user-list.render.test.ts`                                                           | §4-5                                    |
| `packages/admin-ui/src/composables/useTeamTree.ts` · `useTeamTree.render.test.ts`                                                                                          | §4-3                                    |
| `packages/admin-ui/src/components/ui/{ColumnLayout,ColumnPane,PanelLayout}.vue` · `column-layout.ts`(새 — provide 키) · `CompactBackBar.vue`(새) · `layout.render.test.ts` | §4-6                                    |
| `packages/admin-ui/src/composables/useCompact.ts` · `useCompactPane.ts`(새) · 시험                                                                                         | §4-6                                    |
| `packages/admin-ui/src/index.ts`                                                                                                                                           | 새 export                               |
| `packages/admin-ui/package.json`                                                                                                                                           | admin-shared peer 하한                  |
| `packages/admin-ui/README.md` · `.changeset/*.md`                                                                                                                          | §7                                      |
| `docs/superpowers/specs/2026-10-07-admin-ui-teams-design.md`                                                                                                               | 뒤집는 결정에 「⛔ 정정 → 새 스펙」(§9) |
| `docs/verification/2026-12-xx-admin-ui-teams-axion-ux.md`(새)                                                                                                              | 브라우저 확인 기록                      |

## 7. 시험 · 확인 · 릴리스

### 7-1. 시험 계약 (happy-dom 렌더 — 접근 이름 · 글자 · `name` 으로 찾는다)

- **admin-shared**: `moveTargets` — `siblings`(정렬 순서 · 자기 빼기 · 「최상위」 면 최상위 팀들), `includeCurrentParent`(지금 상위 팀이 `canReceive` 거짓이어도 들어감 · 「최상위」 규칙 두 갈래 · 꺼짐이면 지금 동작 그대로). `beforeTeamNoAfter` — 맨 앞 · 중간 · 막내 다음(null) · 형제 없음(null) · 없는 번호면 던짐.
- **`TeamTree`**:
  - 편집 모드 꺼짐 — ⋮ · 휴지통 · ↑↓ 없음, 끌기 꺼짐(`disable-drag`), 행을 누르면 `update:modelValue` · `pick`, 고른 행 `active`.
  - 켜짐 — ⋮ 보임, 검색어가 비워지고 검색 칸 꺼짐, 행을 눌러도 선택 · `pick` 없음, `active` 없음.
  - `canWrite` 거짓이면 [팀 편집] 이 없다. [팀 편집] · [편집 완료] 가 `set-editing(true/false)`.
  - ⋮ 항목 · 순서 · 아이콘, 첫째의 위로 · 막내의 아래로 꺼짐, `canAct` 가 거부한 동작은 항목 없음(이동 셋 · 삭제 따로 — ⑥), 항목이 없으면 ⋮ 없음, 갈 자리 없으면 「다른 팀 아래로 이동…」 꺼짐.
  - 휴지통 — 끄기 시작(he-tree `before-drag-start`) 뒤 합성 `dragover` · `drop` → `remove(teamNo)`. `canAct` 가 거부한 팀 · 잠김이면 `dropEffect === 'none'` 이고 `drop` 해도 이벤트 없음. `dragend` 뒤 `drop` 은 무시. 끌 수 있으면서 `remove` 할 수 있는 팀이 없으면 휴지통 없음. 좁은 화면이면 없음.
  - 끌기 — 같은 상위 안 순서 바꿈도 `@move(…, 'drag')`, 제자리는 없음(3d 시험 그대로). ⋮ 위로 · 아래로 → `@move(…, 'button')` · 포커스가 ⋮ 로 돌아옴. `showOrderButtons` 는 편집 모드에서만.
  - 3d 의 기존 시험(잠금 두 겹 · 입력칸 · 접힘 유지 · 조회 실패 · Alt+화살표 …)은 편집 모드를 켠 채로 옮긴다.
- **`useTeamTree`**(실제 `TeamTree` · `ConfirmDialog` · `TeamMoveDialog` 를 붙인 렌더): `editing` 바인딩(`canWrite` 거짓이면 켜지지 않음), 편집 모드가 아니면 트리 쓰기 핸들러가 요청 없이 끝남, `startCreate` 가 편집 모드를 켬, 같은 상위 끌기도 확인 → 확정이면 `move` 요청 · `onDone(move)`, [취소] · `update:modelValue(false)` 면 `resetKey++` · 요청 없음, 이동 창 확정이 고른 `beforeTeamNo` 로 요청(맨 앞 · 중간 · 막내 다음 · 다른 상위) · 같은 상위면 `onDone(move)` · 지금 자리면 요청 없음 · 후보 밖 값은 요청 없음, 삭제 확인 문구(하위 0개 · 여럿).
- **`TeamMoveDialog`**: 두 칸, 상위 팀 고르기 전 위치 꺼짐, 상위 팀 바꾸면 「맨 앞」, 위치 선택지(자기 빠짐), `confirm` 값, 지금 자리면 [이동] 꺼짐, 다시 열면 비워짐, 제출 중 잠금, `messages`.
- **`TeamUserList`**: 하위 포함 기본 켜짐(첫 요청 `recursive: true`), 가짜 타이머로 300ms 전엔 요청 없음 · 뒤엔 `keyword`, Enter · ✕ 는 바로, 같은 글자면 다시 안 부름, 팀 바뀜이 지연을 걷고 보이는 글자로, 응답 경합(검색 중 늦은 응답 버림), 쪽 나눔 · 다음 쪽 그대로, 기본 행(부제 두 모양 · 역할), `pick` 이 같은 사람에도, 좁은 화면이면 관찰 `root: null`. 3d 의 기존 시험 중 「제출한 검색어만」 은 A12 로 바꾼다.
- **좁은 화면**: `resolvePane`(없는 값 · 닿을 수 없는 칸 → 앞 칸), `useCompactPane` `open` · `back`(직전 기록이 부모면 `back`, 아니면 `replace`, 첫 칸이면 키 지움, 좁은 화면 아니면 `open` 무시), `useCompact` 문턱값, `ColumnLayout` `compact` 클래스 · provide, `ColumnPane` · `PanelLayout` 의 좁은 화면 클래스.

### 7-2. 브라우저 확인

happy-dom 은 끌기 · 휴지통 · 모양 · 레이아웃을 못 잰다. 패킹 tarball 을 임시 Vite 소비 앱(`/smoke` 와 같은 꼴)에 설치하고 메모리 어댑터(트리 · 인원 150명)로 실제 Chrome 에서 본다:

1. 평소 — ⋮ · 끌기 없음, 행 클릭이 고르기, 고른 행 강조.
2. [팀 편집] — 검색 비워지고 꺼짐, ⋮ · 끌기, 행 클릭이 고르지 않음, 휴지통.
3. 같은 상위 안 끌기 → 「팀 이동」 확인 → 취소면 원위치 · 확정이면 저장. 다른 상위로 끌기도 같다. 제자리 드롭은 창 없음.
4. 휴지통 — 끌어 올리면 강조, 거부 팀은 금지 커서, 놓으면 「팀 삭제」 확인.
5. ⋮ — 항목 · 아이콘, 위로 · 아래로 뒤 포커스, 「다른 팀 아래로 이동…」 창의 위치.
6. 모양 — chevron · 들여쓰기 28 · 트리 선 · 자리 표시 40px 점선(트리 선 위치를 여기서 맞춘다).
7. 2열 — 스위치 기본 켜짐, 치는 대로 검색(300ms), 부제 「아이디 · 팀 이름」 · 역할, 스크롤하면 다음 쪽(스크롤 전 요청은 첫 쪽 하나 — R14).
8. 좁은 화면(창 폭 `lg` 아래) — 한 칸씩, 뒤로 막대, 브라우저 뒤로 가기, 휴지통 없음, 2열 스크롤하면 다음 쪽(스크롤 전 요청 첫 쪽 하나 — A14).

결과는 `docs/verification/2026-12-xx-admin-ui-teams-axion-ux.md`.

### 7-3. 릴리스 · 문서

- changeset **minor**(admin-shared · admin-ui). 첫머리에 **소비자가 할 일**:
  - 바뀐 기본값 — `showOrderButtons` `false` · `draggable` 의 뜻(편집 모드에서 끌기 허용, 기본 `true`) · 하위 팀 포함 켜짐 · 끌기는 같은 상위 안도 확인 · ⋮ 는 편집 모드에서만 · 확인 창 · 메뉴 문구.
  - 깨지는 것 — `TeamMoveDialog` `@confirm` 값(`TeamPlacement`) · `TeamMoveDialogBindings.onConfirm` · `TeamUserListMessages.searchButton` 없앰 · `TeamUserQuery.keyword` 의 뜻.
  - 새 API — `editing` · `set-editing` · `pick` · `TeamMoveDialogMessages` · `TeamUserRow.teamName` · `roleName` · `useCompact` · `useCompactPane` · `CompactBackBar` · `ColumnLayout` `compact` · `beforeTeamNoAfter` · `moveTargets` `includeCurrentParent` · `TeamMoveTarget.siblings`.
- README 「조직」 — 조립 예(편집 모드 · 좁은 화면), 바뀐 설명(끌기 확인 · ↑↓ 옵션 · 휴지통 · 이동 창 위치 · 2열 검색).
- 3d 스펙의 ①②③⑥⑧ 행 · README 의 옛 설명에 「⛔ 정정 → 새 스펙」(§9).
- `CLAUDE.md` 진행표 · `docs/HANDOFF.md` · `docs/01-phase0.md` §8 갱신. push · 발행은 사람이(release 워크플로).

## 8. atlas-launcher-admin 으로 돌려줄 것 (구현 뒤)

새 판 번호 · 바뀐 공개 API 표(§7-3) · README 의 새 조립 예 · 브라우저 확인 결과와 남긴 일. 참고로 atlas 쪽에서 할 일(킷은 하지 않는다): `pages/teams.vue` 조립 — 지금 `topLevel: true` 와 페이지의 [최상위 팀 추가](→ `teams.editing` 이 참일 때만 보이기를 권함)를 쓰는데 axion 처럼 루트를 하나 둘지 정한다 · `draggable` 은 지워도 된다(기본 `true`) · 좁은 화면 조립(§4-6) · 3열 `UserEditForm` 을 axion `components/team/UserInfoCard.vue` 처럼.

## 9. 3d 스펙에서 뒤집는 결정

| 3d                       | 0.15.0                                                      | 이 스펙                                                                        |
| ------------------------ | ----------------------------------------------------------- | ------------------------------------------------------------------------------ |
| ① R1 트리 바탕           | 드래그는 켜는 옵션(기본 꺼짐), ↑↓ 버튼이 기본               | 편집 모드에서 끌기(`draggable` 기본 `true` — A1), ↑↓ 는 옵션 기본 꺼짐(§2-1 ③) |
| ② P2 상위 팀 변경        | 옮기기 대화상자 — 새 상위 팀 아래 맨 끝                     | 「다른 팀 아래로 이동…」 — 상위 팀 + 위치(§4-4), 지금 상위 팀도 후보(A10)      |
| ③ M1 드래그 확정         | 확인은 상위 팀이 바뀔 때만                                  | 실제로 옮겨진 끌기는 모두 확인(A7)                                             |
| ⑥ X1 삭제 수단           | 행 메뉴 + `ConfirmDialog`, 휴지통 없음                      | 휴지통 + ⋮ 삭제, 같은 확인 창(§4-2-1 #5)                                       |
| ⑧ L1 의 검색 · 하위 포함 | 제출 때만 검색 · 하위 팀 포함 체크박스 기본 꺼짐            | 치는 대로 서버 검색(A12) · 스위치 기본 켜짐                                    |
| §11 R12 ② · R13          | 끄는 팀의 옅은 행 미리보기 · `showOrderButtons` 기본 `true` | 자리 표시는 점선 상자만 · `showOrderButtons` 기본 `false`(편집 모드에서만)     |

## 10. 구현 중 정정

- Task 5 휴지통 — he-tree 의 `before-drag-start` 는 끌기 시작이 아니라 **누르는 순간**(mousedown — `@he-tree/dnd-utils` DragEventService `start`)에 나온다 → 끌지 않고 클릭만 해도 끄는 팀이 남아, 나중에 바깥 파일 · 글자를 휴지통에 놓으면 그 팀의 삭제를 물었다. 휴지통은 네이티브 `dragstart` 가 실제로 난 끌기(`dragStarted`)만 받고, 트리 몸통의 `pointerdown` 캡처가 지난 누름을 잊는다(Task 5).
- Task 5 휴지통 — `TeamTrash` 의 `dragover` 는 받는 경우에만이 아니라 **늘** `preventDefault` 한다 → 받을 때만 부르면 바깥 파일을 휴지통에 놓을 때 브라우저가 그 파일을 열어 SPA 를 떠난다. 못 받는 끌기는 `dropEffect = 'none'` 으로 금지 커서를 보이고 `drop` 에서 다시 거른다(Task 5).
- Task 5 후속(Task 4 리뷰) — 팀 이름의 포인터 커서는 편집 모드 밖에서만(루트 클래스 `team-tree--viewing`) · 초안 행의 `before-drag-start` 도 끄는 팀을 비운다(Task 4 리뷰 → Task 5).
- Task 7 `TeamUserList` — 이미 버린 요청(`mine !== seq`)의 실패에는 `ApiError.handled` 를 표시한다 → 치는 대로 검색은 앞 검색을 흔히 버리는데, 사용자가 이미 떠난 검색의 실패가 전역 토스트로 뜨던 것을 막는다. `keyCode === 229` 의 Enter 도 무시한다 → Safari 는 한글 조합을 끝내는 Enter 에서 `isComposing` 이 거짓이다(Task 7).
- Task 7 시험 기반 — `installIntersectionObserver().roots(selector?)` 가 관찰 대상 요소로 거른다 → Vuetify 가 자기 IntersectionObserver 를 따로 만든다. `useCompact` 의 resize 시험은 `await nextTick()` 이 필요하다 → Vuetify display 상태가 watchEffect 로 갱신된다(Task 7).
- Task 1 · 2 · 4 · 6 — 정정할 만한 변경 없음. 브라우저 확인의 정정은 아래 Task 9 줄이다.
- Task 9 휴지통(브라우저 확인) — `TeamTrash` 는 `dragenter` 도 `dragover` 와 같은 처리기로 받는다(§4-2-1 #5 의 「`dragover`(`preventDefault`)」 를 「`dragenter` · `dragover`」 로) → Chrome 은 취소된 `dragenter` 로 놓을 곳을 정한다. `dragover` 만 취소하면 빨리 끌어 들어와 다음 `dragover` 전에 놓을 때 `drop` 이 오지 않아 삭제 확인이 뜨지 않았다(끌기 기록: 휴지통 `dragenter` 뒤 `dragover` 없이 `dragend`). he-tree 는 자기 놓을 곳에서 `dragenter` 를 취소해 트리 안 놓기는 멀쩡했다(커밋 `4a334f1`).
- Task 9 `useCompactPane`(브라우저 확인) — `open` 은 보이는 칸이 아니라 **쿼리**와 견준다 → 링크로 닿을 수 없는 칸(`?pane=user`)에 들어와 앞 칸이 보이는 중에 팀을 고르면 보이는 칸이 이미 `members` 라 `open('members')` 가 아무것도 하지 않아 주소가 `?pane=user` 로 남았다. 보이던 칸과 어긋난 기록은 push 대신 replace 로 바꿔 끼운다(§4-6 에 더함 · 커밋 `69a6942`).
- Task 9 `TeamUserList` 여백(브라우저 확인 · 사람 보고) — 2열을 트리와 같은 기하로: ① `#bottom` 을 킷이 `.team-user-list__bottom`(트리 `.team-tree__bottom` 과 같은 8px 상자)으로 감싼다 — 슬롯이 없으면 그리지 않는다. 쓰는 쪽이 단추만 넣으면 칸 끝까지 붙어 트리 [팀 편집] 과 어긋났다(README 예시가 그랬다) ② 목록 `padding: 4px 8px` · 행 `rounded` · 행 안쪽 4px — 고른 행 바탕이 트리 행처럼 칸 안쪽 8px 이고 이름 · 역할이 검색 칸 테두리(칸 안쪽 12px)에 맞는다(Vuetify 기본 16px 이라 4px 안쪽이었다) ③ 하위 팀 포함 스위치 `margin-inline-start: 4px` — compact 입력 칸(28px)보다 막대(36px)가 넓어 막대가 검색 칸보다 4px 바깥에 있었다.
- Task 10 최종 리뷰(Critical · Important 없음) — ① 휴지통은 끌 수 있고 지울 수 있는 팀이 있을 때만(§4-2-1 #5 정정) ② 위로 · 아래로 뒤 포커스 약속(`pendingFocus`)은 트리를 다시 누르거나 키를 치면 잊는다 — 재조회가 실패해 남은 약속이 나중 재조회에서 포커스를 끌어가지 않게 ③ ⋮ 항목 키는 문구가 아니라 아이콘. 이동 창 뒤 포커스(옮긴 팀의 ⋮ 로)는 후속으로 넘겼다 — 확인 기록 §6.
