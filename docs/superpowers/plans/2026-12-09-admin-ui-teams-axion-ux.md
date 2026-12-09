# admin-ui 팀 관리 UX — axion 정본 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** admin-ui 팀 관리 1열(팀 트리) · 2열(인원 목록)의 모양과 동작을 `../ssworks-axion-admin` 에 맞춘다 — 편집 모드 · ⋮ 메뉴 · 휴지통 · 같은 상위 안 끌기 확인 · 이동 창의 위치 · 치는 대로 검색 · 좁은 화면. 서버는 바꾸지 않는다.

**Architecture:** admin-shared 트리 함수에 후보별 형제 목록(`siblings`) · 지금 상위 팀 포함(`includeCurrentParent`) · `beforeTeamNoAfter` 를 더한다. `useTeamTree` 가 편집 상태(`editing`)를 갖고 `tree` 바인딩에 싣는다 — 소비자 조립은 `<TeamTree v-bind="teams.tree.value" />` 한 줄 그대로다. `TeamTree` 는 편집 모드 · 아래 막대 · 휴지통(내부 컴포넌트 `TeamTrash`) · `VListItem` 행을, `TeamMoveDialog` 는 상위 팀 + 위치 두 칸을, `TeamUserList` 는 지연 검색 · 스위치 · 기본 행을 갖는다. 좁은 화면은 페이지의 `useCompact` → `ColumnLayout` `compact` prop → provide 한 곳에서 정하고, 칸 전환은 `useCompactPane`(`?pane=` 쿼리) · `CompactBackBar` 다.

**Tech Stack:** Vue 3.5 · Vuetify 4 · `@he-tree/vue` 2.10 · vue-router 4/5 · TypeScript 6 · vitest 5 + happy-dom

**스펙:** `docs/superpowers/specs/2026-12-09-admin-ui-teams-axion-ux-design.md` — 경계 결정 §2-1 ①~⑥ · 설계 결정 A1~A14 · 공개 API §4 · 시험 계약 §7-1. 이 플랜의 이름(함수 · 키 · 문구)은 스펙과 같다. 스펙과 어긋나면 스펙이 맞다 — 멈추고 보고한다.

**브랜치:** `feat/admin-ui-teams-axion-ux`(이미 있다 — 스펙 커밋 `b4cbf84`). Task 마다 로컬 커밋. 🔴 push · 발행 · `pnpm stage approve` 는 하지 않는다(사람 몫 — release 워크플로).

**공통 규칙(모든 Task):**

- 저장소 `CLAUDE.md` 를 따른다 — prettier(세미콜론 없음 · 작은따옴표 · 100자 · `vueIndentScriptAndStyle`), `import type` 분리, 상대 import `.js`(`.vue` 는 그대로), `console.log` 금지, `/dev/null` 금지(Windows), 파일을 python 으로 다시 쓰지 않는다(LF).
- admin-ui SFC 는 Vuetify 컴포넌트를 `vuetify/components` 에서 **명시 import** 한다. 스타일은 `<style scoped>` 순수 CSS. 이름 있는 `v-model:이름` 을 새로 만들지 않는다(Vuetify 컴포넌트 자체의 `v-model:search` 는 기존 그대로 둔다). 확인은 `ConfirmDialog`, 브라우저 `confirm` · `prompt` 없음. Boolean prop 에 `undefined` 기본값을 주지 않는다. `:loading` 단추는 늘 `:disabled` 와 한 벌.
- 시험: `src/**/*.test.ts`. DOM 시험은 머리에 `// @vitest-environment happy-dom`, 오버레이(VDialog · VMenu)를 여는 파일은 모듈 최상단에서 `installVisualViewport()`. **테스트 전용 `data-testid` 를 심지 않는다** — 접근 이름 · 사람이 읽는 글자 · `name` 으로 찾는다. 색 · 높이는 못 잰다 — 구조 · 클래스 · 문구 · 속성을 잰다.
- 새 파일 머리 주석에 `정본:` 과 `바꾼 점:`(정본이 없으면 `정본: 없음 — 축 UX 스펙 …`)을 적는다. `🔴` 주석은 지우기 전에 아직 참인지 본다.
- admin-shared 를 고친 Task 는 `pnpm --filter @ssworks/admin-shared build` 를 돌린 뒤 admin-ui 를 잰다(admin-ui 는 `dist/` 를 import 한다).
- 한 파일 시험: `pnpm --filter @ssworks/admin-ui exec vitest run <src 아래 경로>`(admin-shared 는 `--filter @ssworks/admin-shared`). 타입: `pnpm --filter @ssworks/admin-ui typecheck`.
- 커밋 메시지는 한국어 conventional commits, 끝 줄은 `Co-Authored-By: Claude <noreply@anthropic.com>`. 커밋 전 `pnpm exec prettier --write <바꾼 파일>`.
- 계획에 없는 타입 오류 · 시험 실패가 나와 고칠 길이 스펙 밖이면 멈추고 **BLOCKED** 로 보고한다(스펙을 넘어 즉흥으로 고치지 않는다). Vuetify · he-tree 가 이 플랜이 적은 것과 다르게 그리면(클래스 · 속성 이름) 같은 뜻을 재는 쪽으로 시험만 맞추고 보고서에 적는다.

## 파일 지도

| 파일                                                                                                                                                                        | 책임                                                                      | Task  |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ----- |
| `packages/admin-shared/src/team-tree.ts` · `team-tree.test.ts` · `index.ts`                                                                                                 | `TeamSibling` · `siblings` · `includeCurrentParent` · `beforeTeamNoAfter` | 1     |
| `packages/admin-ui/src/components/team/team-move-dialog.ts`(새)                                                                                                             | `TeamMoveDialogMessages` · 기본값(얼림)                                   | 2     |
| `packages/admin-ui/src/components/team/TeamMoveDialog.vue` · `team-move-dialog.render.test.ts`                                                                              | 상위 팀 + 위치 · `current` · `confirm(TeamPlacement)`                     | 2     |
| `packages/admin-ui/src/composables/useTeamTree.ts` · `useTeamTree.render.test.ts`                                                                                           | `editing` · 편집 재확인 · 끌기 늘 확인 · 이동 창 확정 · 새 문구           | 3     |
| `packages/admin-ui/src/components/team/team-tree.ts`                                                                                                                        | 문구 키 · 기본값                                                          | 4     |
| `packages/admin-ui/src/components/team/TeamTree.vue` · `team-tree.render.test.ts`                                                                                           | 편집 모드 · 아래 막대 · ⋮ 메뉴 · VListItem 행 · 자리 표시                 | 4 · 5 |
| `packages/admin-ui/src/components/team/TeamTrash.vue`(새 — 내보내지 않는다)                                                                                                 | 휴지통                                                                    | 5     |
| `packages/admin-ui/src/components/team/team-user-list.ts` · `TeamUserList.vue` · `team-user-list.render.test.ts`                                                            | 스위치 기본 켜짐 · 지연 검색 · 기본 행 · `pick`                           | 6 · 7 |
| `packages/admin-ui/src/components/ui/column-layout.ts`(새) · `ColumnLayout.vue` · `ColumnPane.vue` · `PanelLayout.vue` · `CompactBackBar.vue`(새) · `layout.render.test.ts` | 좁은 화면 provide · 정적 흐름 · 뒤로 막대                                 | 7     |
| `packages/admin-ui/src/composables/useCompact.ts` · `useCompactPane.ts`(새) · 시험                                                                                          | 문턱값 판정 · `?pane=` 칸 전환                                            | 7     |
| `packages/admin-ui/src/test/setup.ts`                                                                                                                                       | 가짜 IntersectionObserver 가 `root` 를 기록                               | 7     |
| `packages/admin-ui/src/index.ts`                                                                                                                                            | 새 export                                                                 | 2 · 7 |
| `packages/admin-ui/package.json` · `README.md` · `.changeset/admin-ui-teams-axion-ux.md`(새)                                                                                | peer 하한 · 문서 · 판                                                     | 8     |
| `CLAUDE.md` · `docs/HANDOFF.md` · `docs/01-phase0.md` · 3d 스펙 · 이 스펙 §10                                                                                               | 기록                                                                      | 8     |
| `docs/verification/2026-12-09-admin-ui-teams-axion-ux.md`(새)                                                                                                               | 브라우저 확인 기록                                                        | 9     |

**Task 순서의 이유:** Task 3(`useTeamTree`)을 Task 4(`TeamTree`)보다 먼저 한다 — 옛 `TeamTree` 는 모르는 `editing` · `onSetEditing` 을 폴스루 속성으로 받아 무해하다. Task 3 은 DOM ↑↓ 단추에 기대던 `useTeamTree` 시험을 바인딩 호출로 바꿔, Task 4 가 ↑↓ 를 기본으로 숨겨도 깨지지 않게 한다. Task 7(좁은 화면)은 사용자 선택대로 기능 Task 의 맨 뒤다.

---

### Task 1: admin-shared — 후보별 형제 · 지금 상위 팀 · `beforeTeamNoAfter` (모델: `haiku`)

스펙 §4-1 · A10. 추가만 한다 — `includeCurrentParent` 를 주지 않으면 지금 동작 그대로다(기존 시험은 `siblings` 칸만 더한다).

**Files:**

- Modify: `packages/admin-shared/src/team-tree.ts`
- Modify: `packages/admin-shared/src/index.ts`(team-tree export 목록, 현재 177-191줄)
- Test: `packages/admin-shared/src/team-tree.test.ts`

- [ ] **Step 1: 실패하는 시험을 쓴다**

`packages/admin-shared/src/team-tree.test.ts` 의 import 목록에 `beforeTeamNoAfter` 를 더한다(알파벳 순 — `TEAM_INDENT_UNIT,` 다음 줄):

```ts
import {
  TEAM_BRANCH_MARK,
  TEAM_INDENT_UNIT,
  beforeTeamNoAfter,
  filterTeamTree,
  findTeamPlacement,
  flattenTeamTree,
  indentTeamName,
  moveTargets,
  siblingMove,
  sortTeamTree,
  toDisplayOrderMove,
} from './team-tree.js'
```

기존 `describe('moveTargets — 옮기기 선택지', …)` 의 첫 시험과 topLevel 시험을 `siblings` 를 넣어 고친다(나머지 둘은 그대로):

```ts
it('🔴 자기 · 자기 하위 팀(순환) · 지금 상위 팀을 빼고 조직도 순서 · 들여쓰기로', () => {
  expect(moveTargets(TREE(), 2n)).toEqual([
    {
      parentTeamNo: 3n,
      teamName: '관리본부',
      title: '└ 관리본부',
      depth: 1,
      siblings: [{ teamNo: 7n, teamName: '인사팀' }],
    },
    { parentTeamNo: 7n, teamName: '인사팀', title: '　└ 인사팀', depth: 2, siblings: [] },
    {
      parentTeamNo: 9n,
      teamName: '시스템 관리',
      title: '└ 시스템 관리',
      depth: 1,
      siblings: [],
    },
  ])
  expect(moveTargets(TREE(), 5n).map((t) => t.parentTeamNo)).toEqual([1n, 4n, 6n, 3n, 7n, 9n])
})
```

```ts
it('topLevel 이면 맨 앞에 최상위 — 이미 최상위인 팀에는 없다', () => {
  const targets = moveTargets(TREE(), 5n, { topLevel: true })
  expect(targets[0]).toEqual({
    parentTeamNo: null,
    teamName: null,
    title: '최상위',
    depth: 0,
    siblings: [{ teamNo: 1n, teamName: '한강투자그룹' }],
  })
  expect(targets).toHaveLength(7)
  expect(moveTargets(TREE(), 1n, { topLevel: true })).toEqual([])
})
```

> 🔴 `'　└ 인사팀'` 의 첫 글자는 U+3000(전각 공백)이다 — 기존 줄을 지우지 말고 그 줄에 `, siblings: []` 만 더한다(Write/Edit 가 글자를 바꾸지 않게. 메모리 「Write/Edit 가 \uXXXX 를 글자로 디코드」).

`describe('moveTargets — 옮기기 선택지', …)` 블록 바로 뒤에 붙인다:

```ts
describe('moveTargets — 형제 · 지금 상위 팀(축 UX 스펙 A10)', () => {
  it('각 후보에 형제(정렬 순서) — 옮기는 팀 자신은 뺀다', () => {
    const targets = moveTargets(TREE(), 5n, { includeCurrentParent: true })
    expect(targets.find((t) => t.parentTeamNo === 2n)!.siblings).toEqual([
      { teamNo: 4n, teamName: '강남지점' },
      { teamNo: 6n, teamName: '분당지점' },
    ])
    expect(targets.find((t) => t.parentTeamNo === 1n)!.siblings.map((s) => s.teamNo)).toEqual([
      2n,
      3n,
      9n,
    ])
  })

  it('includeCurrentParent — 지금 상위 팀을 조직도 순서 제자리에 넣는다', () => {
    const targets = moveTargets(TREE(), 5n, { includeCurrentParent: true })
    expect(targets.map((t) => t.parentTeamNo)).toEqual([1n, 2n, 4n, 6n, 3n, 7n, 9n])
  })

  it('🔴 지금 상위 팀은 canReceive 가 거짓이어도 들어간다 — 다른 팀은 빠진다', () => {
    const targets = moveTargets(TREE(), 5n, {
      includeCurrentParent: true,
      canReceive: (node) => node.teamNo === 3n,
    })
    expect(targets.map((t) => t.parentTeamNo)).toEqual([2n, 3n])
  })

  it('includeCurrentParent 의 최상위 — topLevel 이거나 이미 최상위일 때', () => {
    const first = (teamNo: bigint, topLevel: boolean) =>
      moveTargets(TREE(), teamNo, { includeCurrentParent: true, topLevel })[0]?.parentTeamNo
    expect(first(5n, true)).toBeNull()
    expect(first(5n, false)).toBe(1n)
    // 이미 최상위인 팀 — topLevel 이 꺼져도 지금 자리(최상위)가 후보다
    expect(moveTargets(TREE(), 1n, { includeCurrentParent: true })).toEqual([
      { parentTeamNo: null, teamName: null, title: '최상위', depth: 0, siblings: [] },
    ])
  })

  it('최상위 후보의 형제는 최상위 팀들(자기 빼고)', () => {
    const forest = [...TREE(), n(8, '외부감사', 1)]
    expect(moveTargets(forest, 8n, { includeCurrentParent: true })[0]).toEqual({
      parentTeamNo: null,
      teamName: null,
      title: '최상위',
      depth: 0,
      siblings: [{ teamNo: 1n, teamName: '한강투자그룹' }],
    })
  })
})

describe('beforeTeamNoAfter — 이동 창의 위치 → 기준 형제(O3)', () => {
  const siblings = [
    { teamNo: 4n, teamName: '강남지점' },
    { teamNo: 6n, teamName: '분당지점' },
  ]

  it('맨 앞(null) → 첫 형제', () => {
    expect(beforeTeamNoAfter(siblings, null)).toBe(4n)
  })

  it('「A 다음」 → A 의 다음 형제', () => {
    expect(beforeTeamNoAfter(siblings, 4n)).toBe(6n)
  })

  it('막내 다음 → null(맨 끝)', () => {
    expect(beforeTeamNoAfter(siblings, 6n)).toBeNull()
  })

  it('형제가 없으면 맨 앞도 null', () => {
    expect(beforeTeamNoAfter([], null)).toBeNull()
  })

  it('🔴 형제 목록에 없는 번호는 던진다 — 킷 화면이 만들지 않는 값(소비자 결함)', () => {
    expect(() => beforeTeamNoAfter(siblings, 5n)).toThrow('beforeTeamNoAfter')
  })
})
```

- [ ] **Step 2: 실패를 본다**

Run: `pnpm --filter @ssworks/admin-shared exec vitest run src/team-tree.test.ts`
Expected: FAIL — `beforeTeamNoAfter` 가 export 되지 않았고, `siblings` 칸이 없어 `toEqual` 이 틀린다.

- [ ] **Step 3: 구현한다**

`packages/admin-shared/src/team-tree.ts` — `TeamMoveTarget` 바로 앞에 `TeamSibling` 을 두고 `TeamMoveTarget` 에 칸을 더한다:

```ts
/** 이동 창의 「위치」 선택지 — 그 상위 팀 아래 형제 하나 */
export interface TeamSibling {
  teamNo: bigint
  teamName: string
}

export interface TeamMoveTarget {
  /** null = 최상위 */
  parentTeamNo: bigint | null
  /** 원래 이름(검색용). 최상위면 null */
  teamName: string | null
  /** 들여쓴 표시 이름. 최상위면 '최상위' */
  title: string
  depth: number
  /** 그 상위 팀 아래 형제(정렬 순서) — 옮기는 팀 자신은 뺀다. 「최상위」 면 최상위 팀들 */
  siblings: TeamSibling[]
}
```

`moveTargets` 를 통째로 바꾼다(머리 주석 포함):

```ts
/**
 * "옮기기" 선택지 — 조직도 순서 · 들여쓴 제목 · 후보마다 형제 목록(이동 창의 「위치」).
 * 🔴 자기 자신 · 자기 하위 팀(순환) · `canReceive` 가 거짓인 팀을 뺀다.
 * 🔴 지금 상위 팀은 `includeCurrentParent` 일 때만 넣고, 그때는 `canReceive` 를 보지 않는다 — 같은 상위 안에서 원하는
 *    자리로 옮기는 키보드의 유일한 길이다(축 UX 스펙 A10 — 같은 상위 안 끌기가 하위 팀 추가 판정을 안 보는 것과 같은 규칙).
 *    「최상위」 는 `includeCurrentParent` 면 `topLevel || 이미 최상위`, 아니면 `topLevel && 최상위가 아님`.
 */
export function moveTargets(
  nodes: readonly AdminTeamNode[],
  teamNo: bigint,
  options: {
    topLevel?: boolean
    canReceive?: (node: AdminTeamNode) => boolean
    includeCurrentParent?: boolean
  } = {},
): TeamMoveTarget[] {
  const sorted = sortTeamTree(nodes)
  const at = locate(sorted, teamNo)
  if (at == null) return []
  const currentParent = at.parent?.teamNo ?? null
  const includeCurrent = options.includeCurrentParent === true
  const byNo = new Map<bigint, AdminTeamNode>()
  const index = (list: readonly AdminTeamNode[]) =>
    list.forEach((node) => {
      byNo.set(node.teamNo, node)
      index(node.children)
    })
  index(sorted)
  const siblingsOf = (list: readonly AdminTeamNode[]): TeamSibling[] =>
    list
      .filter((node) => node.teamNo !== teamNo)
      .map((node) => ({ teamNo: node.teamNo, teamName: node.teamName }))

  const targets: TeamMoveTarget[] = []
  const topAllowed = includeCurrent
    ? options.topLevel === true || currentParent === null
    : options.topLevel === true && currentParent !== null
  if (topAllowed) {
    targets.push({
      parentTeamNo: null,
      teamName: null,
      title: '최상위',
      depth: 0,
      siblings: siblingsOf(sorted),
    })
  }
  for (const row of flattenTeamTree(sorted)) {
    if (row.teamNo === teamNo || contains(at.node, row.teamNo)) continue
    const node = byNo.get(row.teamNo)!
    if (row.teamNo === currentParent) {
      if (!includeCurrent) continue
    } else if (options.canReceive && !options.canReceive(node)) {
      continue
    }
    targets.push({
      parentTeamNo: row.teamNo,
      teamName: row.teamName,
      title: indentTeamName(row.teamName, row.depth),
      depth: row.depth,
      siblings: siblingsOf(node.children),
    })
  }
  return targets
}

/**
 * 이동 창의 「위치」 → 기준 형제 번호(O3). `afterTeamNo` null = 「맨 앞」 → 첫 형제(형제가 없으면 null),
 * 「A 다음」 → A 의 다음 형제(A 가 막내면 null = 맨 끝).
 * 🔴 `siblings` 에 없는 번호는 던진다 — 킷 화면이 만들지 않는 값이다(소비자 결함).
 */
export function beforeTeamNoAfter(
  siblings: readonly TeamSibling[],
  afterTeamNo: bigint | null,
): bigint | null {
  if (afterTeamNo === null) return siblings[0]?.teamNo ?? null
  const at = siblings.findIndex((sibling) => sibling.teamNo === afterTeamNo)
  if (at < 0) throw new Error(`beforeTeamNoAfter: 팀 ${afterTeamNo} 은 형제 목록에 없다`)
  return siblings[at + 1]?.teamNo ?? null
}
```

`packages/admin-shared/src/index.ts` 의 team-tree export 블록을 바꾼다:

```ts
export {
  sortTeamTree,
  flattenTeamTree,
  filterTeamTree,
  findTeamPlacement,
  siblingMove,
  moveTargets,
  beforeTeamNoAfter,
  toDisplayOrderMove,
  indentTeamName,
  TEAM_INDENT_UNIT,
  TEAM_BRANCH_MARK,
  type TeamTreeRow,
  type TeamMoveTarget,
  type TeamSibling,
  type TeamPlacement,
} from './team-tree.js'
```

- [ ] **Step 4: 통과를 본다 · admin-shared 를 빌드한다**

Run: `pnpm --filter @ssworks/admin-shared exec vitest run src/team-tree.test.ts`
Expected: PASS.

Run: `pnpm --filter @ssworks/admin-shared typecheck && pnpm --filter @ssworks/admin-shared build && pnpm --filter @ssworks/admin-ui typecheck`
Expected: 셋 다 exit 0(admin-ui 는 `siblings` 가 생긴 `TeamMoveTarget` 을 만들어 쓰기만 하니 깨지지 않는다).

- [ ] **Step 5: 커밋**

```bash
git add packages/admin-shared/src/team-tree.ts packages/admin-shared/src/team-tree.test.ts packages/admin-shared/src/index.ts
git commit -m "feat(admin-shared): 이동 후보의 형제 목록 · 지금 상위 팀 포함 · beforeTeamNoAfter

- TeamMoveTarget.siblings — 그 상위 팀 아래 형제(정렬 순서, 자기 빼고). 최상위면 최상위 팀들
- moveTargets 옵션 includeCurrentParent — 지금 상위 팀을 canReceive 와 무관하게 넣는다(축 UX 스펙 A10)
- beforeTeamNoAfter(siblings, afterTeamNo) — 이동 창의 위치를 기준 형제 번호로. 없는 번호는 던진다

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 2: `TeamMoveDialog` — 상위 팀 + 위치 (모델: `sonnet`)

스펙 §4-4 · A10 · A11. `@confirm` 의 값이 `parentTeamNo` 에서 `TeamPlacement` 로 바뀐다 — `useTeamTree` 의 `onConfirm` 은 Task 3 이 맞춘다. 이 Task 뒤 Task 3 전까지 `useTeamTree.render.test.ts` 의 이동 창 시험 하나(「고르면 맨 끝으로 요청」)는 바인딩을 직접 부르므로 그대로 통과한다(바인딩 시그니처는 Task 3 에서 바뀐다).

**Files:**

- Create: `packages/admin-ui/src/components/team/team-move-dialog.ts`
- Modify: `packages/admin-ui/src/components/team/TeamMoveDialog.vue`(전부 바꿈)
- Test: `packages/admin-ui/src/components/team/team-move-dialog.render.test.ts`(전부 바꿈)
- Modify: `packages/admin-ui/src/index.ts`(조직 export)

- [ ] **Step 1: 실패하는 시험을 쓴다** — `team-move-dialog.render.test.ts` 를 통째로 바꾼다:

```ts
// @vitest-environment happy-dom
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import type { Component } from 'vue'
import { VAutocomplete, VDialog, VSelect } from 'vuetify/components'
import { moveTargets, type AdminTeamNode } from '@ssworks/admin-shared'
import { buttonByText, installVisualViewport, vuetify } from '../../test/setup.js'
import TeamMoveDialog from './TeamMoveDialog.vue'
import { DEFAULT_TEAM_MOVE_DIALOG_MESSAGES } from './team-move-dialog.js'

installVisualViewport()

const n = (
  teamNo: number,
  teamName: string,
  displayOrder: number,
  children: AdminTeamNode[] = [],
): AdminTeamNode => ({ teamNo: BigInt(teamNo), teamName, displayOrder, children })

/** 정렬하면 한강 → [영업(강남 · 판교 · 분당) · 관리(인사)] */
const TREE = (): AdminTeamNode[] => [
  n(1, '한강투자그룹', 0, [
    n(3, '관리본부', 5, [n(7, '인사팀', 0)]),
    n(2, '영업본부', 0, [n(6, '분당지점', 9), n(4, '강남지점', 0), n(5, '판교지점', 5)]),
  ]),
]

/** 판교지점의 지금 자리 — 영업본부 아래 분당지점 앞 */
const CURRENT = { parentTeamNo: 2n, beforeTeamNo: 6n }

interface Option {
  key: string
  title: string
  teamName: string | null
}
interface Position {
  key: string
  title: string
}

let wrapper: VueWrapper | null = null

afterEach(() => {
  wrapper?.unmount()
  wrapper = null
  document.body.innerHTML = ''
})

async function setup(props: Record<string, unknown> = {}) {
  wrapper = mount(TeamMoveDialog as Component, {
    attachTo: document.body,
    props: {
      modelValue: true,
      teamName: '판교지점',
      targets: moveTargets(TREE(), 5n, { includeCurrentParent: true }),
      current: CURRENT,
      ...props,
    },
    global: { plugins: [vuetify] },
  })
  await flushPromises()
  return wrapper
}

const dialog = () => document.querySelector<HTMLElement>('.v-overlay--active') ?? document.body
const autocomplete = () => wrapper!.findComponent(VAutocomplete)
const position = () => wrapper!.findComponent(VSelect)
const confirmButton = () => buttonByText('이동', dialog())!

async function choose(key: string) {
  autocomplete().vm.$emit('update:modelValue', key)
  await flushPromises()
}
async function place(key: string) {
  position().vm.$emit('update:modelValue', key)
  await flushPromises()
}

describe('TeamMoveDialog — 상위 팀 + 위치', () => {
  it('제목 · 안내 · 두 칸 — 상위 팀은 지금 상위 팀을 포함한 조직도 순서', async () => {
    await setup()
    expect(dialog().textContent).toContain('팀 이동')
    expect(dialog().textContent).toContain('「판교지점」과(와) 하위 팀이 함께 옮겨집니다.')
    expect(autocomplete().props('name')).toBe('parentTeamNo')
    expect(autocomplete().props('label')).toBe('상위 팀')
    expect(position().props('name')).toBe('position')
    expect(position().props('label')).toBe('위치')
    expect((autocomplete().props('items') as Option[]).map((o) => o.title)).toEqual([
      '한강투자그룹',
      '└ 영업본부',
      '　└ 강남지점',
      '　└ 분당지점',
      '└ 관리본부',
      '　└ 인사팀',
    ])
  })

  it('상위 팀을 고르기 전엔 위치 · 이동이 꺼져 있다', async () => {
    await setup()
    expect(position().props('disabled')).toBe(true)
    expect(position().props('modelValue')).toBeNull()
    expect(confirmButton().disabled).toBe(true)
  })

  it('위치 선택지 — 맨 앞 + 「형제 다음」, 옮기는 팀 자신은 빠진다', async () => {
    await setup()
    await choose('2')
    expect(position().props('disabled')).toBe(false)
    expect(position().props('modelValue')).toBe('first')
    expect((position().props('items') as Position[]).map((p) => p.title)).toEqual([
      '맨 앞',
      '강남지점 다음',
      '분당지점 다음',
    ])
  })

  it('confirm 은 { parentTeamNo, beforeTeamNo } — 맨 앞 · 막내 다음 · 다른 상위 팀', async () => {
    await setup()
    await choose('2')
    confirmButton().click()
    await place('6')
    confirmButton().click()
    await choose('3')
    confirmButton().click()
    expect(wrapper!.emitted('confirm')).toEqual([
      [{ parentTeamNo: 2n, beforeTeamNo: 4n }],
      [{ parentTeamNo: 2n, beforeTeamNo: null }],
      [{ parentTeamNo: 3n, beforeTeamNo: 7n }],
    ])
  })

  it('🔴 지금 자리와 같으면 이동이 꺼진다 — 헛 요청을 막는다(A11)', async () => {
    await setup()
    await choose('2')
    await place('4')
    expect(confirmButton().disabled).toBe(true)
    confirmButton().click()
    expect(wrapper!.emitted('confirm')).toBeUndefined()
    await place('6')
    expect(confirmButton().disabled).toBe(false)
  })

  it('상위 팀을 바꾸면 위치는 「맨 앞」 으로 돌아간다', async () => {
    await setup()
    await choose('2')
    await place('6')
    await choose('3')
    expect(position().props('modelValue')).toBe('first')
    expect((position().props('items') as Position[]).map((p) => p.title)).toEqual([
      '맨 앞',
      '인사팀 다음',
    ])
  })

  it('🔴 최상위는 내부 키로 고르고 null 로 나간다 — 형제는 최상위 팀들', async () => {
    await setup({
      targets: moveTargets(TREE(), 5n, { includeCurrentParent: true, topLevel: true }),
    })
    expect((autocomplete().props('items') as Option[])[0]!.title).toBe('최상위')
    await choose('top')
    expect((position().props('items') as Position[]).map((p) => p.title)).toEqual([
      '맨 앞',
      '한강투자그룹 다음',
    ])
    confirmButton().click()
    expect(wrapper!.emitted('confirm')).toEqual([[{ parentTeamNo: null, beforeTeamNo: 1n }]])
  })

  it('들여쓰기 글자가 아니라 원래 이름으로 찾는다', async () => {
    await setup({
      targets: moveTargets(TREE(), 5n, { includeCurrentParent: true, topLevel: true }),
    })
    const filter = autocomplete().props('customFilter') as (
      value: string,
      query: string,
      item?: { raw: Option },
    ) => boolean
    const items = autocomplete().props('items') as Option[]
    const hr = items.find((o) => o.teamName === '인사팀')!
    expect(filter('', '인사', { raw: hr })).toBe(true)
    expect(filter('', '└', { raw: hr })).toBe(false)
    expect(filter('', '최상', { raw: items[0]! })).toBe(true)
  })

  it('🔴 다시 열면 상위 팀 · 검색어 · 위치가 비워진다(지연 마운트 — 3d R5)', async () => {
    await setup()
    autocomplete().vm.$emit('update:search', '인사')
    await flushPromises()
    await wrapper!.setProps({ modelValue: false })
    await wrapper!.setProps({ modelValue: true })
    await flushPromises()
    expect(autocomplete().props('search')).toBe('')

    await choose('2')
    await place('6')
    await wrapper!.setProps({ modelValue: false })
    await wrapper!.setProps({ modelValue: true })
    await flushPromises()
    expect(autocomplete().props('modelValue')).toBeNull()
    expect(position().props('modelValue')).toBeNull()
    await choose('2')
    expect(position().props('modelValue')).toBe('first')
  })

  it('제출 중엔 취소 · 이동 · 두 칸이 잠긴다', async () => {
    await setup()
    await choose('3')
    await wrapper!.setProps({ submitting: true })
    expect(buttonByText('취소', dialog())!.disabled).toBe(true)
    expect(confirmButton().disabled).toBe(true)
    expect(autocomplete().props('disabled')).toBe(true)
    expect(position().props('disabled')).toBe(true)
  })

  it('바깥 누르기 · Esc 로 닫히지 않는다(persistent), 취소로 닫는다', async () => {
    await setup()
    expect(wrapper!.findComponent(VDialog).props('persistent')).toBe(true)
    buttonByText('취소', dialog())!.click()
    expect(wrapper!.emitted('update:modelValue')).toEqual([[false]])
  })

  it('messages 로 문구를 덮는다 — 기본 문구는 얼어 있다', async () => {
    await setup({
      messages: {
        title: '직원 팀 옮기기',
        after: (teamName: string) => `${teamName} 뒤`,
        confirm: '옮기기',
      },
    })
    expect(dialog().textContent).toContain('직원 팀 옮기기')
    await choose('2')
    expect((position().props('items') as Position[])[1]!.title).toBe('강남지점 뒤')
    expect(buttonByText('옮기기', dialog())).toBeTruthy()
    expect(Object.isFrozen(DEFAULT_TEAM_MOVE_DIALOG_MESSAGES)).toBe(true)
  })
})
```

> `'　└ 강남지점'` 들의 첫 글자는 U+3000 이다. 새 파일을 쓸 때 이 글자가 그대로 들어가는지(`　` 이 아니라 글자) 확인하고, 시험이 들여쓰기 글자 때문에 틀리면 `indentTeamName('강남지점', 2)` 로 기대값을 만들어 바꾼다(admin-shared 에서 import).

- [ ] **Step 2: 실패를 본다**

Run: `pnpm --filter @ssworks/admin-ui exec vitest run src/components/team/team-move-dialog.render.test.ts`
Expected: FAIL — `./team-move-dialog.js` 가 없다.

- [ ] **Step 3: 문구 파일을 만든다** — `packages/admin-ui/src/components/team/team-move-dialog.ts`:

```ts
// TeamMoveDialog 의 기본 문구 — 공개 · 얼림(3i E1 · E3).
//
// 정본: ssworks-axion-admin packages/frontend/src/components/team/TeamMoveDialog.vue(제목 · 안내 · 「맨 앞」 · 「{팀} 다음」)
// 바꾼 점: 하드코딩 문구를 키로 뺐다. 단어는 중립 「인원」 · 「팀」(축 UX 스펙 §2-1 ④).

export interface TeamMoveDialogMessages {
  title: string
  message: (teamName: string) => string
  parentLabel: string
  positionLabel: string
  first: string
  after: (teamName: string) => string
  noData: string
  cancel: string
  confirm: string
}

/** 기본 문구 — 공개(3i E1). 🔴 얼린다(E3) — 앱이 펼쳐 일부만 덮는다 */
export const DEFAULT_TEAM_MOVE_DIALOG_MESSAGES: Readonly<TeamMoveDialogMessages> =
  Object.freeze<TeamMoveDialogMessages>({
    title: '팀 이동',
    message: (teamName) => `「${teamName}」과(와) 하위 팀이 함께 옮겨집니다.`,
    parentLabel: '상위 팀',
    positionLabel: '위치',
    first: '맨 앞',
    after: (teamName) => `${teamName} 다음`,
    noData: '맞는 팀이 없습니다.',
    cancel: '취소',
    confirm: '이동',
  })
```

- [ ] **Step 4: 컴포넌트를 바꾼다** — `TeamMoveDialog.vue` 를 통째로:

```vue
<script setup lang="ts">
  import { computed, ref, watch } from 'vue'
  import { VAutocomplete, VBtn, VSelect } from 'vuetify/components'
  import { beforeTeamNoAfter, type TeamMoveTarget, type TeamPlacement } from '@ssworks/admin-shared'
  import BaseDialog from '../common/BaseDialog.vue'
  import {
    DEFAULT_TEAM_MOVE_DIALOG_MESSAGES,
    type TeamMoveDialogMessages,
  } from './team-move-dialog.js'

  // 팀 이동 창 — 상위 팀과 그 아래 위치를 고른다(축 UX 스펙 §4-4).
  //
  // 정본: ssworks-axion-admin packages/frontend/src/components/team/TeamMoveDialog.vue · team-move.util.ts
  //       (상위 팀 + 위치 두 칸 · 상위 팀을 바꾸면 「맨 앞」 · 자기 빼기)
  //       + hangang-home apps/admin/src/pages/org/teams.vue(들여쓴 조직도 순서 · 값 수동 초기화)
  // 바꾼 점:
  //  - 선택지는 부르는 쪽이 `moveTargets(…, { includeCurrentParent: true })` 로 만든다 — 지금 상위 팀도 후보다(A10).
  //  - 위치는 axion 의 `displayOrder` 인덱스가 아니라 기준 형제 번호(O3) — `beforeTeamNoAfter` 하나로 센다.
  //  - `v-model:show` 대신 `modelValue`, 비 persistent 대신 persistent, 확정 즉시 닫기 대신 부르는 쪽이 요청 뒤 닫는다.
  //  - 지금 자리와 같은 자리를 고르면 [이동] 이 꺼진다(A11).
  //
  // 🔴 최상위 선택지는 `null` 대신 내부 키로 구분한다 — Vuetify 선택 상자는 `null` 을 "고르지 않음"으로 본다.
  // 🔴 열릴 때마다 상위 팀 · 검색어 · 위치를 비운다 — VDialog 는 지연 마운트라 setup 상태가 다음 열림에 남는다(hangang).

  const props = withDefaults(
    defineProps<{
      teamName: string
      targets: readonly TeamMoveTarget[]
      /** 옮기는 팀의 지금 자리 — 같은 자리를 고르면 [이동] 이 꺼진다 */
      current?: TeamPlacement | null
      submitting?: boolean
      messages?: Partial<TeamMoveDialogMessages>
    }>(),
    { current: null, submitting: false, messages: () => ({}) },
  )

  const open = defineModel<boolean>({ default: false })

  const emit = defineEmits<{
    confirm: [placement: TeamPlacement]
  }>()

  const text = computed<TeamMoveDialogMessages>(() => ({
    ...DEFAULT_TEAM_MOVE_DIALOG_MESSAGES,
    ...props.messages,
  }))

  interface Option {
    key: string
    title: string
    teamName: string | null
    target: TeamMoveTarget
  }
  interface Position {
    key: string
    title: string
  }

  const TOP_KEY = 'top'
  const FIRST_KEY = 'first'

  const options = computed<Option[]>(() =>
    props.targets.map((target) => ({
      key: target.parentTeamNo == null ? TOP_KEY : String(target.parentTeamNo),
      title: target.title,
      teamName: target.teamName,
      target,
    })),
  )

  const choice = ref<string | null>(null)
  const chosen = computed(() => options.value.find((option) => option.key === choice.value) ?? null)
  const search = ref('')
  const position = ref(FIRST_KEY)

  const positions = computed<Position[]>(() => [
    { key: FIRST_KEY, title: text.value.first },
    ...(chosen.value?.target.siblings ?? []).map((sibling) => ({
      key: String(sibling.teamNo),
      title: text.value.after(sibling.teamName),
    })),
  ])

  watch(open, (value) => {
    if (!value) return
    choice.value = null
    search.value = ''
    position.value = FIRST_KEY
  })

  // 상위 팀을 바꾸면 위치는 「맨 앞」 — 앞 상위 팀의 형제 번호가 남지 않게(axion)
  watch(choice, () => {
    position.value = FIRST_KEY
  })

  /** 고른 자리 — 상위 팀이 없거나 위치가 선택지에 없으면 null */
  const placement = computed<TeamPlacement | null>(() => {
    const target = chosen.value?.target
    if (target == null) return null
    let after: bigint | null = null
    if (position.value !== FIRST_KEY) {
      const sibling = target.siblings.find((s) => String(s.teamNo) === position.value)
      if (sibling == null) return null
      after = sibling.teamNo
    }
    return {
      parentTeamNo: target.parentTeamNo,
      beforeTeamNo: beforeTeamNoAfter(target.siblings, after),
    }
  })

  const unchanged = computed(() => {
    const at = placement.value
    const now = props.current
    return (
      at != null &&
      now != null &&
      at.parentTeamNo === now.parentTeamNo &&
      at.beforeTeamNo === now.beforeTeamNo
    )
  })

  /** 들여쓴 제목(U+3000 · └)이 아니라 원래 이름으로 찾는다 */
  function filter(_value: string, query: string, item?: { raw: Option }): boolean {
    const needle = query.trim().toLowerCase()
    if (needle === '') return true
    const raw = item?.raw
    return (raw?.teamName ?? raw?.title ?? '').toLowerCase().includes(needle)
  }

  function onPosition(value: unknown): void {
    if (typeof value === 'string') position.value = value
  }

  function onConfirm(): void {
    const at = placement.value
    if (props.submitting || at == null || unchanged.value) return
    emit('confirm', at)
  }

  function onCancel(): void {
    if (props.submitting) return
    open.value = false
  }
</script>

<template>
  <BaseDialog v-model="open" :closable="false" :max-width="480" :title="text.title" type="none">
    <p class="team-move-dialog__message">{{ text.message(teamName) }}</p>
    <VAutocomplete
      v-model="choice"
      v-model:search="search"
      autocomplete="off"
      :custom-filter="filter"
      density="compact"
      :disabled="submitting"
      item-title="title"
      item-value="key"
      :items="options"
      :label="text.parentLabel"
      name="parentTeamNo"
      :no-data-text="text.noData"
      variant="outlined"
    />
    <VSelect
      density="compact"
      :disabled="submitting || chosen == null"
      item-title="title"
      item-value="key"
      :items="positions"
      :label="text.positionLabel"
      :model-value="chosen == null ? null : position"
      name="position"
      variant="outlined"
      @update:model-value="onPosition"
    />
    <template #actions>
      <VBtn :disabled="submitting" variant="text" @click="onCancel">{{ text.cancel }}</VBtn>
      <VBtn
        color="primary"
        :disabled="submitting || placement == null || unchanged"
        :loading="submitting"
        @click="onConfirm"
      >
        {{ text.confirm }}
      </VBtn>
    </template>
  </BaseDialog>
</template>

<style scoped>
  .team-move-dialog__message {
    margin-bottom: 16px;
  }
</style>
```

`packages/admin-ui/src/index.ts` — 조직 블록의 `TeamMoveDialog` export 줄 바로 아래에 더한다:

```ts
export {
  DEFAULT_TEAM_MOVE_DIALOG_MESSAGES,
  type TeamMoveDialogMessages,
} from './components/team/team-move-dialog.js'
```

- [ ] **Step 5: 통과를 본다**

Run: `pnpm --filter @ssworks/admin-ui exec vitest run src/components/team/team-move-dialog.render.test.ts`
Expected: PASS.

Run: `pnpm --filter @ssworks/admin-ui typecheck && pnpm --filter @ssworks/admin-ui exec vitest run src/composables/useTeamTree.render.test.ts`
Expected: 둘 다 통과. `useTeamTree` 의 `onConfirm(parentTeamNo)` 바인딩은 `v-bind` 로 넘어가 컴포넌트 타입과 이어지지 않고, 그 시험은 바인딩을 직접 부른다 — 바인딩 모양은 Task 3 이 바꾼다. 다른 오류가 나면 BLOCKED.

- [ ] **Step 6: 커밋**

```bash
git add packages/admin-ui/src/components/team/team-move-dialog.ts packages/admin-ui/src/components/team/TeamMoveDialog.vue packages/admin-ui/src/components/team/team-move-dialog.render.test.ts packages/admin-ui/src/index.ts
git commit -m "feat(admin-ui): TeamMoveDialog — 상위 팀 + 위치, 지금 자리면 이동 꺼짐, 문구 키

- 위치 칸(VSelect name=position) — 맨 앞 · 「형제 다음」. 상위 팀을 바꾸면 맨 앞
- confirm 값이 TeamPlacement({ parentTeamNo, beforeTeamNo })로 바뀐다(beforeTeamNoAfter)
- current prop — 지금 자리와 같으면 [이동] 꺼짐(축 UX 스펙 A11)
- TeamMoveDialogMessages · DEFAULT_TEAM_MOVE_DIALOG_MESSAGES(얼림)

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 3: `useTeamTree` — 편집 모드 · 끌기는 늘 확인 · 이동 창 확정 · 문구 (모델: `sonnet`)

스펙 §4-3 · A4 · A7 · A8 · A10 · A11. 이 Task 는 **옛 `TeamTree`** 를 붙인 채로 잰다 — 바인딩의 새 칸(`editing` · `onSetEditing`)은 옛 컴포넌트에 폴스루 속성으로 떨어져 무해하다. DOM ↑↓ 단추에 기대던 시험은 바인딩 호출로 바꾼다(Task 4 가 ↑↓ 를 기본으로 숨긴다).

**Files:**

- Modify: `packages/admin-ui/src/composables/useTeamTree.ts`
- Test: `packages/admin-ui/src/composables/useTeamTree.render.test.ts`

- [ ] **Step 1: 시험을 고친다(실패하게)**

1. import 에 `VAutocomplete` 를 더한다(파일 머리 `import { defineComponent, h, type Component } from 'vue'` 다음 줄):

```ts
import { VAutocomplete } from 'vuetify/components'
```

2. `button` 도우미(현재 79-80줄 `const button = (label: string) => …`)를 **지운다** — 쓰던 세 곳이 바인딩 호출로 바뀐다.

3. `setup` 을 바꾼다 — 편집 모드를 기본으로 켠다(바인딩을 거친다 — `canWrite` 가 거짓이면 켜지지 않는 것까지 실제와 같다):

```ts
async function setup(
  options: Partial<UseTeamTreeOptions> = {},
  { editing = true }: { editing?: boolean } = {},
) {
  wrapper?.unmount()
  let teams!: TeamTreeController
  wrapper = mount(
    defineComponent({
      setup() {
        teams = useTeamTree({ load: vi.fn(async () => TREE()), ...options })
        return () =>
          h('div', [
            h(TeamTree as Component, teams.tree.value),
            h(TeamMoveDialog as Component, teams.moveDialog.value),
            h(ConfirmDialog as Component, teams.confirmDialog.value),
          ])
      },
    }),
    { attachTo: document.body, global: { plugins: [vuetify] } },
  )
  await flushPromises()
  if (editing) teams.tree.value.onSetEditing(true)
  await flushPromises()
  return teams
}
```

4. `describe('useTeamTree — 판정', …)` 의 첫 시험에서 마지막 줄 `expect(button('「판교지점」 위로')!.disabled).toBe(true)` 를 지운다.

5. `describe('useTeamTree — ↑↓ · 드래그', …)` 블록 전체를 이것으로 바꾼다:

```ts
describe('useTeamTree — 순서 · 끌기', () => {
  it('⋮ 위로 · 아래로(button)는 확인 없이 요청 → 재조회 → onDone(move)', async () => {
    const load = vi.fn(async () => TREE())
    const move = vi.fn(async () => {})
    const onDone = vi.fn()
    const teams = await setup({ load, move, onDone })
    teams.tree.value.onMove({ teamNo: 5n, parentTeamNo: 2n, beforeTeamNo: 4n }, 'button')
    await flushPromises()
    expect(document.querySelector('.v-overlay--active')).toBeNull()
    expect(move).toHaveBeenCalledWith({ teamNo: 5n, parentTeamNo: 2n, beforeTeamNo: 4n })
    expect(load).toHaveBeenCalledTimes(2)
    expect(onDone).toHaveBeenCalledWith({
      action: 'move',
      teamNo: 5n,
      teamName: '판교지점',
      message: '「판교지점」의 순서를 바꿨습니다.',
    })
  })

  it('실패해도 재조회하고 onDone 은 없다', async () => {
    const load = vi.fn(async () => TREE())
    const move = vi.fn(async () => {
      throw apiError('잠금 경합', 'ERR_COMMON_CONFLICT', 409)
    })
    const onDone = vi.fn()
    const teams = await setup({ load, move, onDone })
    teams.tree.value.onMove({ teamNo: 5n, parentTeamNo: 2n, beforeTeamNo: 4n }, 'button')
    await flushPromises()
    expect(load).toHaveBeenCalledTimes(2)
    expect(onDone).not.toHaveBeenCalled()
  })

  it('🔴 끌기는 같은 상위 팀 안이라도 확인한다 — 확정하면 요청 → onDone(move)(A7)', async () => {
    const move = vi.fn(async () => {})
    const onDone = vi.fn()
    const teams = await setup({ move, onDone })
    teams.tree.value.onMove({ teamNo: 6n, parentTeamNo: 2n, beforeTeamNo: 4n }, 'drag')
    await flushPromises()
    expect(activeDialog().textContent).toContain('팀 이동')
    expect(activeDialog().textContent).toContain(
      '「분당지점」 팀을 「영업본부」 아래로 옮깁니다. 하위 팀과 소속 인원이 함께 이동합니다.',
    )
    expect(move).not.toHaveBeenCalled()
    await clickInDialog('이동')
    expect(move).toHaveBeenCalledWith({ teamNo: 6n, parentTeamNo: 2n, beforeTeamNo: 4n })
    expect(onDone).toHaveBeenCalledWith({
      action: 'move',
      teamNo: 6n,
      teamName: '분당지점',
      message: '「분당지점」의 순서를 바꿨습니다.',
    })
  })

  it('끌기 · 다른 상위 팀 — 확인 문구 → 확정하면 요청 → onDone(reparent)', async () => {
    const move = vi.fn(async () => {})
    const onDone = vi.fn()
    const teams = await setup({ move, onDone, create: vi.fn() })
    teams.tree.value.onMove({ teamNo: 5n, parentTeamNo: 3n, beforeTeamNo: null }, 'drag')
    await flushPromises()
    expect(activeDialog().textContent).toContain(
      '「판교지점」 팀을 「관리본부」 아래로 옮깁니다. 하위 팀과 소속 인원이 함께 이동합니다.',
    )
    expect(activeDialog().textContent).toContain('이 작업은 되돌릴 수 있습니다.')
    expect(move).not.toHaveBeenCalled()
    await clickInDialog('이동')
    expect(move).toHaveBeenCalledWith({ teamNo: 5n, parentTeamNo: 3n, beforeTeamNo: null })
    expect(onDone).toHaveBeenCalledWith({
      action: 'reparent',
      teamNo: 5n,
      teamName: '판교지점',
      message: '「판교지점」을(를) 「관리본부」 아래로 옮겼습니다.',
    })
  })

  it('🔴 확인을 취소하면 요청 · 재조회 없이 resetKey 만 오른다(원위치)', async () => {
    const load = vi.fn(async () => TREE())
    const move = vi.fn(async () => {})
    const teams = await setup({ load, move, create: vi.fn() })
    const before = teams.tree.value.resetKey
    teams.tree.value.onMove({ teamNo: 5n, parentTeamNo: 3n, beforeTeamNo: null }, 'drag')
    await flushPromises()
    await clickInDialog('취소')
    expect(move).not.toHaveBeenCalled()
    expect(load).toHaveBeenCalledTimes(1)
    expect(teams.tree.value.resetKey).toBe(before + 1)
  })

  it('🔴 확인 창이 어떤 길로든 닫히면 원위치다 — update:modelValue(false)(A8)', async () => {
    const load = vi.fn(async () => TREE())
    const move = vi.fn(async () => {})
    const teams = await setup({ load, move })
    const before = teams.tree.value.resetKey
    teams.tree.value.onMove({ teamNo: 6n, parentTeamNo: 2n, beforeTeamNo: 4n }, 'drag')
    await flushPromises()
    teams.confirmDialog.value['onUpdate:modelValue'](false)
    await flushPromises()
    expect(move).not.toHaveBeenCalled()
    expect(load).toHaveBeenCalledTimes(1)
    expect(teams.tree.value.resetKey).toBe(before + 1)
  })

  it('🔴 드래그가 성공했는데 재조회가 실패하면 resetKey 를 올려 트리를 판정 기준에 맞춘다', async () => {
    const load = vi.fn().mockResolvedValueOnce(TREE()).mockRejectedValueOnce(new Error('네트워크'))
    const move = vi.fn(async () => {})
    const teams = await setup({ load, move, create: vi.fn() })
    const before = teams.tree.value.resetKey
    teams.tree.value.onMove({ teamNo: 5n, parentTeamNo: 3n, beforeTeamNo: null }, 'drag')
    await flushPromises()
    await clickInDialog('이동')
    expect(move).toHaveBeenCalledTimes(1)
    expect(teams.tree.value.loadFailed).toBe(true)
    expect(teams.tree.value.resetKey).toBe(before + 1)
  })

  it('드래그가 실패하면 resetKey 가 오르고 재조회한다', async () => {
    const load = vi.fn(async () => TREE())
    const move = vi.fn(async () => {
      throw apiError('실패', 'ERR_COMMON_CONFLICT', 409)
    })
    const teams = await setup({ load, move })
    const before = teams.tree.value.resetKey
    teams.tree.value.onMove({ teamNo: 6n, parentTeamNo: 2n, beforeTeamNo: 4n }, 'drag')
    await flushPromises()
    await clickInDialog('이동')
    expect(teams.tree.value.resetKey).toBe(before + 1)
    expect(load).toHaveBeenCalledTimes(2)
  })
})
```

6. `describe('useTeamTree — 옮기기 대화상자', …)` 블록 전체를 이것으로 바꾼다:

```ts
describe('useTeamTree — 이동 창', () => {
  it('「다른 팀 아래로 이동…」 이 창을 연다 — 지금 상위 팀을 포함한 후보 · 지금 자리', async () => {
    const teams = await setup({ move: vi.fn(), create: vi.fn() })
    teams.tree.value.onReparent(5n)
    expect(teams.moveDialog.value.modelValue).toBe(true)
    expect(teams.moveDialog.value.teamName).toBe('판교지점')
    expect(teams.moveDialog.value.targets.map((t) => t.parentTeamNo)).toEqual([
      1n,
      2n,
      4n,
      6n,
      3n,
      7n,
    ])
    expect(teams.moveDialog.value.current).toEqual({ parentTeamNo: 2n, beforeTeamNo: 6n })
  })

  it('🔴 지금 상위 팀은 하위 팀 추가가 막혀도 후보다 — 다른 팀은 빠진다(A10)', async () => {
    const teams = await setup({
      move: vi.fn(),
      create: vi.fn(),
      canAct: (team, action) =>
        !(action === 'addChild' && (team.teamNo === 2n || team.teamNo === 3n)),
    })
    teams.tree.value.onReparent(5n)
    const parents = teams.moveDialog.value.targets.map((t) => t.parentTeamNo)
    expect(parents).toContain(2n)
    expect(parents).not.toContain(3n)
  })

  it('만들기 어댑터가 없으면 받을 수 있는 곳은 지금 상위 팀뿐이다(addChild ↔ create)', async () => {
    const teams = await setup({ move: vi.fn() })
    teams.tree.value.onReparent(5n)
    expect(teams.moveDialog.value.targets.map((t) => t.parentTeamNo)).toEqual([2n])
  })

  it('🔴 옮기던 팀이 재조회로 사라지면 창이 닫힌다', async () => {
    const load = vi.fn().mockResolvedValueOnce(TREE()).mockResolvedValueOnce(WITHOUT_SALES())
    const teams = await setup({ load, move: vi.fn(), create: vi.fn() })
    teams.tree.value.onReparent(5n)
    expect(teams.moveDialog.value.modelValue).toBe(true)
    await teams.reload()
    await flushPromises()
    expect(teams.moveDialog.value.modelValue).toBe(false)
  })

  it('다른 상위 팀 — 고른 자리로 요청 → 닫기 → 재조회 → onDone(reparent)', async () => {
    const load = vi.fn(async () => TREE())
    const move = vi.fn(async () => {})
    const onDone = vi.fn()
    const teams = await setup({ load, move, onDone, create: vi.fn() })
    teams.tree.value.onReparent(5n)
    teams.moveDialog.value.onConfirm({ parentTeamNo: 3n, beforeTeamNo: 7n })
    await flushPromises()
    expect(move).toHaveBeenCalledWith({ teamNo: 5n, parentTeamNo: 3n, beforeTeamNo: 7n })
    expect(teams.moveDialog.value.modelValue).toBe(false)
    expect(load).toHaveBeenCalledTimes(2)
    expect(onDone).toHaveBeenCalledWith({
      action: 'reparent',
      teamNo: 5n,
      teamName: '판교지점',
      message: '「판교지점」을(를) 「관리본부」 아래로 옮겼습니다.',
    })
  })

  it('같은 상위 팀 안의 다른 자리 — onDone(move)', async () => {
    const move = vi.fn(async () => {})
    const onDone = vi.fn()
    const teams = await setup({ move, onDone, create: vi.fn() })
    teams.tree.value.onReparent(5n)
    teams.moveDialog.value.onConfirm({ parentTeamNo: 2n, beforeTeamNo: 4n })
    await flushPromises()
    expect(move).toHaveBeenCalledWith({ teamNo: 5n, parentTeamNo: 2n, beforeTeamNo: 4n })
    expect(onDone).toHaveBeenCalledWith({
      action: 'move',
      teamNo: 5n,
      teamName: '판교지점',
      message: '「판교지점」의 순서를 바꿨습니다.',
    })
  })

  it('topLevel 이면 최상위가 맨 앞이고, 고르면 최상위로 옮겼다고 알린다', async () => {
    const move = vi.fn(async () => {})
    const onDone = vi.fn()
    const teams = await setup({ move, onDone, topLevel: true, create: vi.fn(async () => {}) })
    teams.tree.value.onReparent(5n)
    expect(teams.moveDialog.value.targets[0]!.parentTeamNo).toBeNull()
    teams.moveDialog.value.onConfirm({ parentTeamNo: null, beforeTeamNo: 1n })
    await flushPromises()
    expect(move).toHaveBeenCalledWith({ teamNo: 5n, parentTeamNo: null, beforeTeamNo: 1n })
    expect(onDone).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'reparent',
        message: '「판교지점」을(를) 최상위로 옮겼습니다.',
      }),
    )
  })

  it('🔴 창이 만들지 않는 값 · 지금 자리는 요청하지 않는다', async () => {
    const move = vi.fn(async () => {})
    const teams = await setup({ move, create: vi.fn() })
    teams.tree.value.onReparent(5n)
    const confirm = teams.moveDialog.value.onConfirm
    confirm({ parentTeamNo: 2n, beforeTeamNo: 6n }) // 지금 자리
    confirm({ parentTeamNo: null, beforeTeamNo: 1n }) // topLevel 없는 최상위
    confirm({ parentTeamNo: 3n, beforeTeamNo: 4n }) // 관리본부 아래가 아닌 기준 형제
    confirm({ parentTeamNo: 5n, beforeTeamNo: null }) // 자기 자신
    await flushPromises()
    expect(move).not.toHaveBeenCalled()
    expect(teams.moveDialog.value.modelValue).toBe(true)
  })

  it('편집 모드가 꺼지면 확정해도 요청하지 않는다', async () => {
    const move = vi.fn(async () => {})
    const teams = await setup({ move, create: vi.fn() })
    teams.tree.value.onReparent(5n)
    teams.tree.value.onSetEditing(false)
    teams.moveDialog.value.onConfirm({ parentTeamNo: 3n, beforeTeamNo: null })
    await flushPromises()
    expect(move).not.toHaveBeenCalled()
  })

  it('창에서 상위 팀을 고르고 [이동] — 실제 TeamMoveDialog 와 이어진다', async () => {
    const move = vi.fn(async () => {})
    const teams = await setup({ move, create: vi.fn() })
    teams.tree.value.onReparent(5n)
    await flushPromises()
    wrapper!.findComponent(VAutocomplete).vm.$emit('update:modelValue', '3')
    await flushPromises()
    await clickInDialog('이동')
    expect(move).toHaveBeenCalledWith({ teamNo: 5n, parentTeamNo: 3n, beforeTeamNo: 7n })
  })
})
```

7. `describe('useTeamTree — 삭제', …)` 의 문구 시험 둘을 바꾼다(나머지 셋은 그대로):

```ts
it('확인(하위 팀 · 소속 인원 안내) → 요청 → 재조회 → onDone(remove)', async () => {
  const load = vi.fn(async () => TREE())
  const remove = vi.fn(async () => {})
  const onDone = vi.fn()
  const teams = await setup({ load, remove, onDone })
  teams.tree.value.onRemove(2n)
  await flushPromises()
  expect(activeDialog().textContent).toContain(
    '「영업본부」 팀과 모든 하위 팀을 삭제하시겠습니까? 소속 인원이 있으면 삭제할 수 없습니다. 먼저 다른 팀으로 옮기세요.',
  )
  await clickInDialog('삭제')
  expect(remove).toHaveBeenCalledWith(2n)
  expect(load).toHaveBeenCalledTimes(2)
  expect(onDone).toHaveBeenCalledWith({
    action: 'remove',
    teamNo: 2n,
    teamName: '영업본부',
    message: '「영업본부」을(를) 지웠습니다.',
  })
})

it('하위 팀이 없으면 「모든 하위 팀」 을 빼고 묻는다(A9)', async () => {
  const teams = await setup({ remove: vi.fn() })
  teams.tree.value.onRemove(4n)
  await flushPromises()
  expect(activeDialog().textContent).toContain(
    '「강남지점」 팀을 삭제하시겠습니까? 소속 인원이 있으면 삭제할 수 없습니다. 먼저 다른 팀으로 옮기세요.',
  )
})
```

8. `describe('useTeamTree — 노드 안 입력칸', …)` 의 `startCreate(null) 은 topLevel 일 때만 …` 시험을 바꾼다:

```ts
it('startCreate 는 입력칸을 열면서 편집 모드를 켠다 — 최상위는 topLevel 일 때만', async () => {
  const create = vi.fn(async () => {})
  let teams = await setup({ create }, { editing: false })
  teams.startCreate(null)
  expect(teams.tree.value.edit).toBeNull()
  expect(teams.editing.value).toBe(false)
  teams.startCreate(2n)
  expect(teams.tree.value.edit).toMatchObject({ kind: 'create', parentTeamNo: 2n })
  expect(teams.editing.value).toBe(true)
  teams = await setup({ create, topLevel: true }, { editing: false })
  teams.startCreate(null)
  expect(teams.tree.value.edit).toMatchObject({ kind: 'create', parentTeamNo: null })
  expect(teams.tree.value.editing).toBe(true)
})
```

9. `describe('useTeamTree — 판정', …)` 블록 바로 뒤에 새 블록을 붙인다:

```ts
describe('useTeamTree — 편집 모드', () => {
  it('꺼진 채 시작하고 바인딩으로 켜고 끈다', async () => {
    const teams = await setup({}, { editing: false })
    expect(teams.editing.value).toBe(false)
    expect(teams.tree.value.editing).toBe(false)
    teams.tree.value.onSetEditing(true)
    expect(teams.editing.value).toBe(true)
    expect(teams.tree.value.editing).toBe(true)
    teams.tree.value.onSetEditing(false)
    expect(teams.tree.value.editing).toBe(false)
  })

  it('🔴 쓸 수 없으면 켜지지 않고, 바깥에서 켜도 바인딩은 거짓이다(fail-closed)', async () => {
    const teams = await setup({ canWrite: () => false }, { editing: false })
    teams.tree.value.onSetEditing(true)
    expect(teams.editing.value).toBe(false)
    teams.editing.value = true
    expect(teams.tree.value.editing).toBe(false)
  })

  it('🔴 편집 모드가 아니면 트리에서 오는 쓰기는 요청 없이 끝난다 — 끌기는 원위치(§4-3 #2)', async () => {
    const move = vi.fn(async () => {})
    const remove = vi.fn(async () => {})
    const teams = await setup(
      { move, remove, rename: vi.fn(), create: vi.fn() },
      { editing: false },
    )
    const before = teams.tree.value.resetKey
    teams.tree.value.onMove({ teamNo: 5n, parentTeamNo: 2n, beforeTeamNo: 4n }, 'button')
    teams.tree.value.onMove({ teamNo: 6n, parentTeamNo: 2n, beforeTeamNo: 4n }, 'drag')
    teams.tree.value.onRemove(4n)
    teams.tree.value.onReparent(5n)
    teams.tree.value.onEditStart({ kind: 'rename', teamNo: 5n })
    await flushPromises()
    expect(move).not.toHaveBeenCalled()
    expect(remove).not.toHaveBeenCalled()
    expect(document.querySelector('.v-overlay--active')).toBeNull()
    expect(teams.moveDialog.value.modelValue).toBe(false)
    expect(teams.tree.value.edit).toBeNull()
    expect(teams.tree.value.resetKey).toBe(before + 1)
  })

  it('🔴 [편집 완료] 는 열린 입력칸을 건드리지 않는다 — 바깥 누르기 저장은 그대로 된다(A4)', async () => {
    const rename = vi.fn(async () => {})
    const teams = await setup({ rename })
    teams.tree.value.onEditStart({ kind: 'rename', teamNo: 5n })
    teams.tree.value.onEditInput('판교센터')
    teams.tree.value.onSetEditing(false)
    expect(teams.tree.value.edit).not.toBeNull()
    teams.tree.value.onEditCommit('blur')
    await flushPromises()
    expect(rename).toHaveBeenCalledWith(5n, { teamName: '판교센터' })
    expect(teams.tree.value.edit).toBeNull()
  })
})
```

- [ ] **Step 2: 실패를 본다**

Run: `pnpm --filter @ssworks/admin-ui exec vitest run src/composables/useTeamTree.render.test.ts`
Expected: FAIL — `onSetEditing is not a function`(setup 이 부른다) 등.

- [ ] **Step 3: 구현한다** — `packages/admin-ui/src/composables/useTeamTree.ts`

3-1. admin-shared import 를 바꾼다:

```ts
import {
  TEAM_NAME_MAX_LENGTH,
  findTeamPlacement,
  flattenTeamTree,
  moveTargets,
  sortTeamTree,
  type AdminTeamCreate,
  type AdminTeamMove,
  type AdminTeamNode,
  type AdminTeamRename,
  type TeamMoveTarget,
  type TeamPlacement,
  type TeamTreeRow,
} from '@ssworks/admin-shared'
```

3-2. 머리 주석의 ③ 두 줄을 바꾸고 ⑦ 을 더한다:

```ts
//  ③ 끌기는 실제로 옮겨졌으면 같은 상위 안이라도 확인한다(축 UX 스펙 A7 — 3d ③ 을 뒤집었다). 취소 · 실패면 `resetKey` 를
//     올려 트리가 놓기 전 모양으로 돌아간다 — axion 은 트리를 서버에서 다시 읽어 펼침이 처음으로 돌아갔다.
```

```ts
//  ⑦ 편집 모드(`editing`)를 여기서 가진다(축 UX 스펙 §2-1 ⑤ — axion 은 페이지가 `editMode` 를 들었다). 트리에서 오는 쓰기는
//     핸들러 첫 줄에서 편집 모드를 다시 본다. 이동 창은 상위 팀과 위치를 고른다(지금 상위 팀도 후보 — A10).
```

(⑦ 은 ⑥ 줄 바로 아래.)

3-3. 바인딩 · 컨트롤러 타입을 바꾼다:

```ts
/** `<TeamTree v-bind="tree" />` — props 와 리스너 이름은 컴포넌트 그대로 */
export interface TeamTreeBindings {
  nodes: readonly AdminTeamNode[]
  modelValue: bigint | null
  'onUpdate:modelValue': (teamNo: bigint | null) => void
  canWrite: boolean
  busy: boolean
  loading: boolean
  loadFailed: boolean
  /** 편집 모드 — `canWrite()` 가 거짓이면 늘 false */
  editing: boolean
  topLevel: boolean
  canAct: (node: AdminTeamNode, action: TeamAction) => boolean
  edit: TeamEdit | null
  resetKey: number
  onSetEditing: (on: boolean) => void
  onMove: (move: AdminTeamMove, source: TeamMoveSource) => void
  onReparent: (teamNo: bigint) => void
  onRemove: (teamNo: bigint) => void
  onEditStart: (target: TeamEditTarget) => void
  onEditInput: (name: string) => void
  onEditCommit: (source: TeamCommitSource) => void
  onEditCancel: () => void
  onReload: () => void
}

/** `<TeamMoveDialog v-bind="moveDialog" />` */
export interface TeamMoveDialogBindings {
  modelValue: boolean
  'onUpdate:modelValue': (open: boolean) => void
  teamName: string
  /** 지금 상위 팀 포함(A10) — 각 후보에 `siblings` */
  targets: readonly TeamMoveTarget[]
  /** 옮기는 팀의 지금 자리(A11). 창이 닫혀 있으면 null */
  current: TeamPlacement | null
  submitting: boolean
  onConfirm: (placement: TeamPlacement) => void
}
```

`TeamTreeController` 에서 `selectedRow` 줄 다음에 더하고, `startCreate` 주석을 바꾼다:

```ts
/** 편집 모드. 쓰기 가능 — 페이지가 [최상위 팀 추가] 를 편집 모드에서만 보일 때 읽는다 */
editing: Ref<boolean>
```

```ts
  /** 페이지의 "최상위 팀 추가" 버튼용(topLevel 일 때 null). 입력칸이 열리면 편집 모드를 켠다 */
  startCreate: (parentTeamNo: bigint | null) => void
```

3-4. `DEFAULT_TEAM_MESSAGES` 의 `removeConfirm` · `moveConfirm` 을 바꾼다(나머지 키는 그대로):

```ts
  removeConfirm: (teamName, descendantCount) => ({
    title: '팀 삭제',
    message: `${
      descendantCount > 0
        ? `「${teamName}」 팀과 모든 하위 팀을 삭제하시겠습니까?`
        : `「${teamName}」 팀을 삭제하시겠습니까?`
    } 소속 인원이 있으면 삭제할 수 없습니다. 먼저 다른 팀으로 옮기세요.`,
    confirmLabel: '삭제',
  }),
  moveConfirm: (teamName, parentTeamName) => ({
    title: '팀 이동',
    message: `「${teamName}」 팀을 ${
      parentTeamName == null ? '최상위로' : `「${parentTeamName}」 아래로`
    } 옮깁니다. 하위 팀과 소속 인원이 함께 이동합니다.`,
    confirmLabel: '이동',
  }),
```

3-5. `const resetKey = ref(0)` 바로 아래에 편집 상태를 둔다:

```ts
/** 편집 모드 — ⋮ · 끌기 · 휴지통 · 노드 안 입력칸은 이 안의 일이다(축 UX 스펙 §2-1 ⑤) */
const editing = ref(false)
```

3-6. `canAct` 함수 바로 아래에 더한다:

```ts
/** 🔴 트리에서 오는 쓰기의 둘째 겹 — 편집 모드가 아니면 화면이 단추를 안 그려도 요청을 내지 않는다(§4-3 #2) */
const isEditing = (): boolean => editing.value && canWrite()

function setEditing(on: boolean): void {
  // 끄기는 늘 받는다 — 켜기는 쓸 수 있을 때만(fail-closed)
  if (on && !canWrite()) return
  editing.value = on
}
```

3-7. `moveTeam` 의 첫 판정 줄과 관문을 바꾼다:

```ts
if (doMove == null || node == null || !isEditing() || !canAct(node, 'move')) return rollback()
```

```ts
// 🔴 끌기는 같은 상위 안이라도 확인한다(A7) — 실제로 옮겨진 끌기만 여기 온다(제자리는 트리가 내지 않는다, D8)
const gate: Gate =
  source === 'drag'
    ? {
        gate: 'confirm',
        reversible: true,
        text: messages.moveConfirm(node.teamName, parentName),
      }
    : { gate: 'none' }
```

3-8. `removeTeam` 의 첫 판정 줄을 바꾼다:

```ts
if (doRemove == null || node == null || !isEditing() || !canAct(node, 'remove')) return
```

3-9. `// ── 옮기기 대화상자 ──…` 구역(`moving` 부터 `confirmReparent` 끝까지)을 통째로 바꾼다:

```ts
// ── 이동 창 ───────────────────────────────────────────────────────

const moving = ref<bigint | null>(null)
const moveOpen = ref(false)

/** 이동 창의 후보 — 지금 상위 팀 포함(A10), 받는 쪽은 하위 팀 추가와 같은 판정(addChild ↔ create) */
const destinationsOf = (teamNo: bigint): TeamMoveTarget[] =>
  moveTargets(nodes.value, teamNo, {
    topLevel,
    canReceive: (target) => canAct(target, 'addChild'),
    includeCurrentParent: true,
  })

/** 그 팀의 지금 자리 — 서버가 준 순서가 아니라 화면 순서(정렬)로 읽는다 */
const placementOf = (teamNo: bigint): TeamPlacement | null =>
  findTeamPlacement(sortTeamTree(nodes.value), teamNo)

function openReparent(teamNo: bigint): void {
  const node = nodeByNo.value.get(teamNo)
  if (node == null || busy.value || !isEditing() || !canAct(node, 'move')) return
  moving.value = teamNo
  moveOpen.value = true
}

async function confirmMove(placement: TeamPlacement): Promise<void> {
  const teamNo = moving.value
  const doMove = options.move
  const node = teamNo == null ? undefined : nodeByNo.value.get(teamNo)
  if (teamNo == null || node == null || doMove == null || !isEditing()) return
  if (!canAct(node, 'move')) return
  // 창이 만들지 않는 값은 보내지 않는다 — 후보 밖 상위 팀 · 그 아래가 아닌 기준 형제
  const target = destinationsOf(teamNo).find((t) => t.parentTeamNo === placement.parentTeamNo)
  if (target == null) return
  const before = placement.beforeTeamNo
  if (before !== null && !target.siblings.some((sibling) => sibling.teamNo === before)) return
  const now = placementOf(teamNo)
  // 지금 자리면 헛 요청이다(A11)
  if (now != null && now.parentTeamNo === placement.parentTeamNo && now.beforeTeamNo === before)
    return
  const reparent = (now?.parentTeamNo ?? null) !== placement.parentTeamNo
  const move: AdminTeamMove = {
    teamNo,
    parentTeamNo: placement.parentTeamNo,
    beforeTeamNo: before,
  }
  const parentName = parentNameOf(placement.parentTeamNo)
  const { ok, attempted } = await write({ gate: 'none' }, () => doMove(move))
  if (!attempted) return
  moveOpen.value = false
  await reload()
  if (!ok) return
  await done(
    reparent ? 'reparent' : 'move',
    teamNo,
    node.teamName,
    reparent ? messages.reparented(node.teamName, parentName) : messages.moved(node.teamName),
  )
}
```

3-10. `startEdit` 이 열었는지를 돌려주게 바꾼다(본문의 `return` 들을 모두 `return false`, 입력칸을 연 두 곳 뒤에 `return true`):

```ts
/** 노드 안 입력칸을 연다 — 열었으면 true */
function startEdit(target: TeamEditTarget): boolean {
  if (edit.value != null || busy.value || !canWrite()) return false
  if (target.kind === 'rename') {
    const node = nodeByNo.value.get(target.teamNo)
    if (node == null || !canAct(node, 'rename')) return false
    edit.value = {
      kind: 'rename',
      teamNo: target.teamNo,
      name: node.teamName,
      pending: false,
      error: null,
    }
    return true
  }
  if (target.parentTeamNo == null) {
    if (!topLevel || options.create == null) return false
  } else {
    const parent = nodeByNo.value.get(target.parentTeamNo)
    if (parent == null || !canAct(parent, 'addChild')) return false
  }
  edit.value = {
    kind: 'create',
    parentTeamNo: target.parentTeamNo,
    name: '',
    pending: false,
    error: null,
  }
  return true
}
```

> `commitEdit` 은 편집 모드를 다시 보지 **않는다** — [편집 완료] 를 누르는 순간의 바깥 누르기 저장이 먼저 돈다(A4).

3-11. `tree` 바인딩 — `loadFailed` 다음에 `editing`, `resetKey` 다음에 `onSetEditing` 을 넣고 `onEditStart` 를 감싼다:

```ts
    loadFailed: loadError.value != null,
    editing: editing.value && canWrite(),
    topLevel,
    canAct,
    edit: edit.value,
    resetKey: resetKey.value,
    onSetEditing: setEditing,
```

```ts
    onEditStart: (target) => {
      if (isEditing()) startEdit(target)
    },
```

3-12. `moveDialog` 바인딩의 `targets` · `onConfirm` 을 바꾸고 `current` 를 더한다:

```ts
      targets: teamNo == null || node == null ? [] : destinationsOf(teamNo),
      current: teamNo == null || node == null || !moveOpen.value ? null : placementOf(teamNo),
      submitting: flow.submitting.value,
      onConfirm: (placement) => {
        void confirmMove(placement)
      },
```

3-13. 반환 객체 — `selectedRow,` 다음에 `editing,` 을 더하고 `startCreate` 를 바꾼다:

```ts
    startCreate: (parentTeamNo) => {
      // 노드 안 입력칸은 편집 모드의 일이다 — 입력칸이 열렸을 때만 켠다(§4-3 #3)
      if (startEdit({ kind: 'create', parentTeamNo })) editing.value = true
    },
```

- [ ] **Step 4: 통과를 본다**

Run: `pnpm --filter @ssworks/admin-ui exec vitest run src/composables/useTeamTree.render.test.ts src/components/team`
Expected: PASS(옛 `team-tree.render.test.ts` 도 그대로 통과 — 컴포넌트는 아직 안 바뀌었다).

Run: `pnpm --filter @ssworks/admin-ui typecheck && pnpm exec eslint packages/admin-ui/src/composables`
Expected: exit 0.

- [ ] **Step 5: 커밋**

```bash
git add packages/admin-ui/src/composables/useTeamTree.ts packages/admin-ui/src/composables/useTeamTree.render.test.ts
git commit -m "feat(admin-ui): useTeamTree 편집 모드 · 끌기는 늘 확인 · 이동 창은 고른 자리로

- editing(Ref) · 바인딩 editing/onSetEditing — canWrite 가 거짓이면 켜지지 않는다
- 트리 쓰기 핸들러는 편집 모드를 다시 본다(끌기면 원위치). startCreate 는 입력칸을 열며 편집 모드를 켠다
- 끌기는 같은 상위 안이라도 확인(축 UX 스펙 A7)
- 이동 창: 지금 상위 팀 포함 후보 · current · onConfirm(TeamPlacement) — 후보 · 형제 밖 · 지금 자리는 요청 없음
- 확인 문구: 「팀 삭제」 · 「팀 이동」(인원 · 이동)

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 4: `TeamTree` — 편집 모드 · 아래 막대 · ⋮ 메뉴 · `VListItem` 행 · 자리 표시 (모델: `sonnet`)

스펙 §4-2 · §4-2-1 #1~#4 · #6~#8 · A1 · A2 · A3 · A5 · A11. 휴지통(#5)은 Task 5, 좁은 화면(#9)은 Task 7. 컴포넌트와 시험을 **통째로** 바꾼다 — 아래 전문을 그대로 쓴다.

**Files:**

- Modify: `packages/admin-ui/src/components/team/team-tree.ts`(문구 키 · 기본값)
- Modify: `packages/admin-ui/src/components/team/TeamTree.vue`(전부 바꿈)
- Test: `packages/admin-ui/src/components/team/team-tree.render.test.ts`(전부 바꿈)

- [ ] **Step 1: 실패하는 시험을 쓴다** — `team-tree.render.test.ts` 를 통째로 바꾼다:

```ts
// @vitest-environment happy-dom
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick, type Component } from 'vue'
import { VBtn } from 'vuetify/components'
import { Draggable } from '@he-tree/vue'
import type { AdminTeamNode } from '@ssworks/admin-shared'
import { buttonByText, installVisualViewport, vuetify } from '../../test/setup.js'
import TeamTree from './TeamTree.vue'
import type { TeamEdit } from './team-tree.js'

// 정본: hangang-home apps/admin/src/components/org/team-tree.render.test.ts(평탄화 순서 · 두 겹 잠금 · 부모 포함 검색)
//       — 깊이는 `data-team-depth` 대신 he-tree 의 `aria-level` 로, 버튼은 팀 이름이 든 접근 이름으로 찾는다.
//       + 축 UX 스펙 §7-1(편집 모드 · ⋮ 메뉴 · 아래 막대 · 모양).

installVisualViewport()

const n = (
  teamNo: number,
  teamName: string,
  displayOrder: number,
  children: AdminTeamNode[] = [],
): AdminTeamNode => ({ teamNo: BigInt(teamNo), teamName, displayOrder, children })

/** 서버가 형제를 뒤집어 보낸 모양 — 정렬해서 그려야 한다 */
const TREE = (): AdminTeamNode[] => [
  n(1, '한강투자그룹', 0, [
    n(3, '관리본부', 5, [n(7, '인사팀', 0)]),
    n(2, '영업본부', 0, [n(6, '분당지점', 9), n(4, '강남지점', 0), n(5, '판교지점', 5)]),
  ]),
]
const ALL = ['한강투자그룹', '영업본부', '강남지점', '판교지점', '분당지점', '관리본부', '인사팀']
/** 판교지점이 영업본부 맨 앞으로 간 트리 — 위로 이동 뒤 재조회 */
const MOVED = (): AdminTeamNode[] => [
  n(1, '한강투자그룹', 0, [
    n(3, '관리본부', 5, [n(7, '인사팀', 0)]),
    n(2, '영업본부', 0, [n(6, '분당지점', 9), n(4, '강남지점', 1), n(5, '판교지점', 0)]),
  ]),
]

const renaming = (over: Partial<Extract<TeamEdit, { kind: 'rename' }>> = {}): TeamEdit => ({
  kind: 'rename',
  teamNo: 5n,
  name: '판교지점',
  pending: false,
  error: null,
  ...over,
})
const creating = (parentTeamNo: bigint | null): TeamEdit => ({
  kind: 'create',
  parentTeamNo,
  name: '',
  pending: false,
  error: null,
})

let wrapper: VueWrapper | null = null

afterEach(() => {
  wrapper?.unmount()
  wrapper = null
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

/** 기본은 편집 모드 — 쓰기 시험이 많다. 보기 · 고르기 · 검색 시험은 `editing: false` 를 준다 */
async function setup(props: Record<string, unknown> = {}, slots: Record<string, unknown> = {}) {
  wrapper = mount(TeamTree as Component, {
    attachTo: document.body,
    props: { nodes: TREE(), canWrite: true, editing: true, ...props },
    slots,
    global: { plugins: [vuetify] },
  })
  await flushPromises()
  return wrapper
}

const names = () =>
  [...document.querySelectorAll('.team-tree__name')].map((e) => (e.textContent ?? '').trim())
const levels = () =>
  [...document.querySelectorAll('[role="treeitem"]')].map((e) => e.getAttribute('aria-level'))
const button = (label: string) =>
  document.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)
const input = () => document.querySelector<HTMLInputElement>('input[name="teamName"]')
const nameEl = (team: string) =>
  [...document.querySelectorAll<HTMLElement>('.team-tree__name')].find(
    (e) => (e.textContent ?? '').trim() === team,
  )!
const treeItemOf = (team: string) => nameEl(team).closest<HTMLElement>('[role="treeitem"]')!

async function openMenu(team: string) {
  button(`「${team}」 메뉴`)!.click()
  await flushPromises()
  await nextTick()
}
const menuItems = () => [
  ...document.querySelectorAll<HTMLElement>('.v-overlay--active .v-list-item'),
]
const menuItem = (title: string) => menuItems().find((e) => (e.textContent ?? '').trim() === title)
const menuTitles = () => menuItems().map((e) => (e.textContent ?? '').trim())
const menuIcons = () =>
  menuItems().map((e) =>
    [...(e.querySelector('.v-icon')?.classList ?? [])].find((c) => c.startsWith('mdi-')),
  )
const isOff = (title: string) => menuItem(title)!.classList.contains('v-list-item--disabled')

function key(target: Element, init: KeyboardEventInit) {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init })
  target.dispatchEvent(event)
  return event
}

interface HeStatLike {
  data: { team?: AdminTeamNode; draft?: true }
}
interface HeTreeVm {
  statsFlat: HeStatLike[]
  move(stat: HeStatLike, parent: HeStatLike | null, index: number): boolean
  add(data: unknown): HeStatLike
  getStat(data: unknown): HeStatLike
  ignoreUpdate(fn: () => void): void
  placeholderData: unknown
}

/** he-tree 의 끌어 놓기를 흉내 낸다 — 인스턴스 move() 는 change 를 내지 않아(he-tree 계약 시험) 직접 내보낸다 */
async function dragTo(team: string, parent: string, index: number) {
  const tree = wrapper!.findComponent(Draggable)
  const vm = tree.vm as unknown as HeTreeVm
  const stat = (name: string) => vm.statsFlat.find((s) => s.data.team?.teamName === name)!
  tree.vm.$emit('before-drag-start', stat(team))
  vm.move(stat(team), stat(parent), index)
  tree.vm.$emit('change')
  await flushPromises()
}

/** 끄는 중 놓을 자리 위 — he-tree 가 dragover 에서 하는 그대로 자리 표시를 끼워 그 자리로 옮긴다(놓지는 않는다) */
async function hoverAt(team: string, parent: string, index: number) {
  const tree = wrapper!.findComponent(Draggable)
  const vm = tree.vm as unknown as HeTreeVm
  const stat = (name: string) => vm.statsFlat.find((s) => s.data.team?.teamName === name)!
  tree.vm.$emit('before-drag-start', stat(team))
  vm.ignoreUpdate(() => {
    vm.add(vm.placeholderData)
    vm.move(vm.getStat(vm.placeholderData), stat(parent), index)
  })
  await flushPromises()
}
const placeholder = () => document.querySelector<HTMLElement>('.he-tree-drag-placeholder')

describe('TeamTree — 그리기', () => {
  it('displayOrder 로 정렬해 깊이 우선으로 그리고, 깊이는 aria-level 로 잰다', async () => {
    await setup()
    expect(names()).toEqual(ALL)
    expect(levels()).toEqual(['1', '2', '3', '3', '3', '2', '3'])
    expect(document.querySelector('[role="tree"]')?.getAttribute('aria-label')).toBe('팀 트리')
  })

  it('🔴 nodes 를 고치지 않는다(D2)', async () => {
    const nodes = TREE()
    const before = structuredClone(nodes)
    await setup({ nodes })
    await dragTo('판교지점', '관리본부', 0)
    expect(nodes).toEqual(before)
  })

  it('#badge 슬롯이 이름 옆에 그려진다', async () => {
    await setup(
      {},
      {
        badge: ({ node }: { node: AdminTeamNode }) =>
          node.teamNo === 2n ? h('span', { class: 'chip' }, '본부') : null,
      },
    )
    expect([...document.querySelectorAll('.chip')].map((e) => e.textContent)).toEqual(['본부'])
  })
})

describe('TeamTree — 고르기(편집 모드 아님)', () => {
  it('행을 누르면 고르고 pick — 같은 팀을 다시 눌러도 pick', async () => {
    await setup({ editing: false, modelValue: 5n })
    nameEl('판교지점').click()
    await flushPromises()
    expect(wrapper!.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper!.emitted('pick')).toEqual([[5n]])
    nameEl('강남지점').click()
    await flushPromises()
    expect(wrapper!.emitted('update:modelValue')).toEqual([[4n]])
    expect(wrapper!.emitted('pick')).toEqual([[5n], [4n]])
  })

  it('선택은 읽기 동작이다 — 잠겨 있어도 고른다', async () => {
    await setup({ editing: false, canWrite: false, busy: true })
    nameEl('판교지점').click()
    await flushPromises()
    expect(wrapper!.emitted('update:modelValue')).toEqual([[5n]])
  })

  it('고른 행이 강조된다(VListItem active)', async () => {
    await setup({ editing: false, modelValue: 5n })
    expect(
      document.querySelector('.v-list-item--active .team-tree__name')?.textContent?.trim(),
    ).toBe('판교지점')
  })
})

describe('TeamTree — 편집 모드', () => {
  it('편집 모드가 아니면 ⋮ · ↑↓ 가 없고 끌기가 꺼진다', async () => {
    await setup({ editing: false, showOrderButtons: true })
    expect(button('「판교지점」 메뉴')).toBeNull()
    expect(button('「판교지점」 위로')).toBeNull()
    expect(wrapper!.findComponent(Draggable).props('disableDrag')).toBe(true)
  })

  it('🔴 편집 모드에서는 행을 눌러도 고르지 않고 강조도 없다(A2)', async () => {
    await setup({ modelValue: 5n })
    expect(document.querySelector('.v-list-item--active')).toBeNull()
    nameEl('강남지점').click()
    await flushPromises()
    expect(wrapper!.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper!.emitted('pick')).toBeUndefined()
  })

  it('🔴 편집 모드에 들어가면 검색어를 비우고 검색 칸을 끈다(A3)', async () => {
    await setup({ editing: false })
    await wrapper!.find('input[name="teamSearch"]').setValue('판교')
    await flushPromises()
    expect(names()).toEqual(['한강투자그룹', '영업본부', '판교지점'])
    await wrapper!.setProps({ editing: true })
    await flushPromises()
    const search = document.querySelector<HTMLInputElement>('input[name="teamSearch"]')!
    expect(search.value).toBe('')
    expect(search.disabled).toBe(true)
    expect(names()).toEqual(ALL)
  })

  it('아래 막대 — [팀 편집] · [편집 완료] 가 set-editing 을 낸다', async () => {
    await setup({ editing: false })
    expect(buttonByText('편집 완료')).toBeUndefined()
    buttonByText('팀 편집')!.click()
    await wrapper!.setProps({ editing: true })
    expect(buttonByText('팀 편집')).toBeUndefined()
    buttonByText('편집 완료')!.click()
    expect(wrapper!.emitted('set-editing')).toEqual([[true], [false]])
  })

  it('🔴 canWrite 가 거짓이면 아래 막대가 없다', async () => {
    await setup({ editing: false, canWrite: false })
    expect(buttonByText('팀 편집')).toBeUndefined()
  })

  it('🔴 [편집 완료] 는 잠겨 있어도 누를 수 있고 입력칸은 건드리지 않는다(A4)', async () => {
    await setup({ busy: true, edit: renaming() })
    expect(buttonByText('편집 완료')!.disabled).toBe(false)
    buttonByText('편집 완료')!.click()
    expect(wrapper!.emitted('set-editing')).toEqual([[false]])
    expect(wrapper!.emitted('edit-cancel')).toBeUndefined()
  })
})

describe('TeamTree — ⋮ 메뉴', () => {
  it('항목 · 순서 · 아이콘', async () => {
    await setup()
    await openMenu('판교지점')
    expect(menuTitles()).toEqual([
      '이름 변경',
      '하위 팀 추가',
      '위로 이동',
      '아래로 이동',
      '다른 팀 아래로 이동…',
      '삭제',
    ])
    expect(menuIcons()).toEqual([
      'mdi-pencil',
      'mdi-plus',
      'mdi-arrow-up',
      'mdi-arrow-down',
      'mdi-file-tree',
      'mdi-delete',
    ])
  })

  it.each([
    ['이름 변경', 'edit-start', [{ kind: 'rename', teamNo: 5n }]],
    ['하위 팀 추가', 'edit-start', [{ kind: 'create', parentTeamNo: 5n }]],
    ['위로 이동', 'move', [{ teamNo: 5n, parentTeamNo: 2n, beforeTeamNo: 4n }, 'button']],
    ['아래로 이동', 'move', [{ teamNo: 5n, parentTeamNo: 2n, beforeTeamNo: null }, 'button']],
    ['다른 팀 아래로 이동…', 'reparent', [5n]],
    ['삭제', 'remove', [5n]],
  ] as const)('「%s」 가 %s 를 낸다', async (title, event, payload) => {
    await setup()
    await openMenu('판교지점')
    menuItem(title)!.click()
    await flushPromises()
    expect(wrapper!.emitted(event)).toEqual([payload])
  })

  it.each([
    ['강남지점', '위로 이동', true],
    ['강남지점', '아래로 이동', false],
    ['분당지점', '아래로 이동', true],
    ['분당지점', '위로 이동', false],
  ] as const)('%s 의 「%s」 꺼짐 = %s — 형제 가장자리', async (team, title, off) => {
    await setup()
    await openMenu(team)
    expect(isOff(title)).toBe(off)
  })

  it('🔴 canAct 가 거부한 동작은 항목이 빠진다 — 이동 셋은 move 판정(⑥)', async () => {
    await setup({
      canAct: (node: AdminTeamNode, action: string) => !(node.teamNo === 5n && action === 'move'),
    })
    await openMenu('판교지점')
    expect(menuTitles()).toEqual(['이름 변경', '하위 팀 추가', '삭제'])
  })

  it('🔴 삭제는 remove 판정으로 따로 — 막아도 이동 셋은 남는다(⑥)', async () => {
    await setup({
      canAct: (node: AdminTeamNode, action: string) => !(node.teamNo === 5n && action === 'remove'),
    })
    await openMenu('판교지점')
    expect(menuTitles()).toEqual([
      '이름 변경',
      '하위 팀 추가',
      '위로 이동',
      '아래로 이동',
      '다른 팀 아래로 이동…',
    ])
  })

  it('항목이 하나도 없으면 ⋮ 도 없다(A5)', async () => {
    await setup({ canAct: (node: AdminTeamNode) => node.teamNo !== 5n })
    expect(button('「판교지점」 메뉴')).toBeNull()
    expect(button('「강남지점」 메뉴')).not.toBeNull()
  })

  it('갈 자리가 없으면 「다른 팀 아래로 이동…」 이 꺼진다(A11)', async () => {
    await setup({ nodes: [n(1, '본사', 0)] })
    await openMenu('본사')
    expect(isOff('다른 팀 아래로 이동…')).toBe(true)
  })

  it('🔴 다른 팀이 못 받아도 같은 상위 안에 다른 자리가 있으면 켜진다(A10)', async () => {
    await setup({
      nodes: [n(1, '본사', 0, [n(2, '가팀', 0), n(3, '나팀', 1)])],
      canAct: (_node: AdminTeamNode, action: string) => action !== 'addChild',
    })
    await openMenu('가팀')
    expect(isOff('다른 팀 아래로 이동…')).toBe(false)
  })

  it('🔴 잠겨 있으면 ⋮ 가 꺼지고, 비활성을 우회해도 아무것도 내지 않는다(두 겹)', async () => {
    await setup({ canWrite: false, showOrderButtons: true })
    expect(button('「판교지점」 메뉴')!.disabled).toBe(true)
    expect(button('「판교지점」 위로')!.disabled).toBe(true)
    const up = wrapper!
      .findAllComponents(VBtn)
      .find((b) => b.attributes('aria-label') === '「판교지점」 위로')!
    up.vm.$emit('click', new MouseEvent('click'))
    await flushPromises()
    expect(wrapper!.emitted('move')).toBeUndefined()
  })

  it('busy 도 같은 잠금이다', async () => {
    await setup({ busy: true })
    expect(button('「판교지점」 메뉴')!.disabled).toBe(true)
  })

  it('🔴 위로 · 아래로 뒤 재조회가 오면 포커스는 그 팀의 ⋮ 로 돌아온다(K1 · R8)', async () => {
    await setup()
    await openMenu('판교지점')
    menuItem('위로 이동')!.click()
    await flushPromises()
    await wrapper!.setProps({ nodes: MOVED() })
    await flushPromises()
    expect(document.activeElement?.getAttribute('aria-label')).toBe('「판교지점」 메뉴')
  })
})

describe('TeamTree — ↑↓ 단추(showOrderButtons)', () => {
  it('기본은 없다 — 켜도 편집 모드에서만 보인다', async () => {
    await setup()
    expect(document.querySelectorAll('button[aria-label$=" 위로"]')).toHaveLength(0)
    await wrapper!.setProps({ showOrderButtons: true })
    expect(button('「판교지점」 위로')).not.toBeNull()
    await wrapper!.setProps({ editing: false })
    expect(document.querySelectorAll('button[aria-label$=" 위로"]')).toHaveLength(0)
  })

  it('↑↓ 는 형제 순서 이동을 낸다', async () => {
    await setup({ showOrderButtons: true })
    button('「판교지점」 위로')!.click()
    button('「판교지점」 아래로')!.click()
    expect(wrapper!.emitted('move')).toEqual([
      [{ teamNo: 5n, parentTeamNo: 2n, beforeTeamNo: 4n }, 'button'],
      [{ teamNo: 5n, parentTeamNo: 2n, beforeTeamNo: null }, 'button'],
    ])
  })

  it('첫째의 ↑ · 막내의 ↓ · 하나뿐인 루트 · move 가 막힌 팀은 비활성', async () => {
    await setup({
      showOrderButtons: true,
      canAct: (node: AdminTeamNode, action: string) => !(node.teamNo === 3n && action === 'move'),
    })
    expect(button('「강남지점」 위로')!.disabled).toBe(true)
    expect(button('「분당지점」 아래로')!.disabled).toBe(true)
    expect(button('「한강투자그룹」 위로')!.disabled).toBe(true)
    expect(button('「관리본부」 위로')!.disabled).toBe(true)
    expect(button('「강남지점」 아래로')!.disabled).toBe(false)
  })

  it('🔴 ↑↓ 뒤 재조회가 와도 포커스는 옮긴 팀의 버튼에 남는다 — 옆 팀 버튼이 되지 않는다', async () => {
    await setup({ showOrderButtons: true })
    const up = button('「판교지점」 위로')!
    up.focus()
    up.click()
    await wrapper!.setProps({ nodes: MOVED() })
    await flushPromises()
    // 판교지점이 맨 위가 되어 ↑ 는 꺼졌다 — 같은 팀의 ↓ 로
    expect(document.activeElement?.getAttribute('aria-label')).toBe('「판교지점」 아래로')
  })
})

describe('TeamTree — 검색 · 펼침', () => {
  it('일치한 팀과 그 조상만 보인다', async () => {
    await setup({ editing: false })
    await wrapper!.find('input[name="teamSearch"]').setValue('판교')
    await flushPromises()
    expect(names()).toEqual(['한강투자그룹', '영업본부', '판교지점'])
  })

  it('결과가 없으면 문구, 검색어를 지우면 전체로', async () => {
    await setup({ editing: false })
    const search = wrapper!.find('input[name="teamSearch"]')
    await search.setValue('없는팀')
    await flushPromises()
    expect(document.body.textContent).toContain('검색 결과가 없습니다.')
    await search.setValue('')
    await flushPromises()
    expect(names()).toEqual(ALL)
  })

  it('펼침 단추 — chevron 아이콘 · 접근 이름 · aria-expanded · Tab 순서 밖 · 고르지 않음', async () => {
    await setup({ editing: false })
    const toggle = button('「영업본부」 접기')!
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(toggle.getAttribute('tabindex')).toBe('-1')
    expect(toggle.querySelector('.mdi-chevron-down')).not.toBeNull()
    toggle.click()
    await flushPromises()
    const closed = button('「영업본부」 펼치기')!
    expect(closed.getAttribute('aria-expanded')).toBe('false')
    expect(closed.querySelector('.mdi-chevron-right')).not.toBeNull()
    expect(wrapper!.emitted('update:modelValue')).toBeUndefined()
  })

  it('🔴 접은 팀은 nodes 가 새로 와도 · resetKey 가 바뀌어도 접혀 있다(D3)', async () => {
    await setup()
    button('「영업본부」 접기')!.click()
    await flushPromises()
    expect(names()).toEqual(['한강투자그룹', '영업본부', '관리본부', '인사팀'])
    await wrapper!.setProps({ nodes: TREE() })
    await flushPromises()
    expect(names()).toEqual(['한강투자그룹', '영업본부', '관리본부', '인사팀'])
    await wrapper!.setProps({ resetKey: 1 })
    await flushPromises()
    expect(names()).toEqual(['한강투자그룹', '영업본부', '관리본부', '인사팀'])
    expect(button('「영업본부」 펼치기')).not.toBeNull()
  })
})

describe('TeamTree — 모양', () => {
  it('행은 VListItem — 클릭 · tabindex 가 없고 포커스는 treeitem 하나(R8)', async () => {
    await setup({ editing: false })
    const row = treeItemOf('판교지점').querySelector<HTMLElement>('.v-list-item')!
    expect(row).not.toBeNull()
    expect(row.hasAttribute('tabindex')).toBe(false)
    expect(row.classList.contains('v-list-item--link')).toBe(false)
  })

  it('he-tree 들여쓰기 28 · 트리 선', async () => {
    await setup()
    const tree = wrapper!.findComponent(Draggable)
    expect(tree.props('indent')).toBe(28)
    expect(tree.props('treeLine')).toBe(true)
  })
})

describe('TeamTree — 조회 상태', () => {
  it('트리가 비었는데 조회가 실패했으면 그 자리에 문구와 다시 시도', async () => {
    await setup({ nodes: [], loadFailed: true })
    expect(document.body.textContent).toContain('팀을 불러오지 못했습니다.')
    buttonByText('다시 시도')!.click()
    expect(wrapper!.emitted('reload')).toHaveLength(1)
  })

  it('트리가 있는데 재조회가 실패했으면 트리는 두고 위에 한 줄', async () => {
    await setup({ loadFailed: true })
    expect(names()).toEqual(ALL)
    expect(document.querySelector('.team-tree__alert')?.textContent).toContain(
      '팀을 불러오지 못했습니다.',
    )
  })

  it('팀이 없으면 문구', async () => {
    await setup({ nodes: [] })
    expect(document.body.textContent).toContain('팀이 없습니다.')
  })
})
```

이어서 **기존 파일의 `describe('TeamTree — 노드 안 입력칸', …)` 블록을 그대로 옮겨 붙이되** 두 시험만 아래로 바꾼다(나머지 열넷은 한 글자도 바꾸지 않는다 — `setup()` 이 편집 모드를 켜므로 그대로 통과해야 한다):

```ts
it('입력칸이 열려 있으면 다른 쓰기 버튼이 잠긴다', async () => {
  await setup({ edit: renaming(), showOrderButtons: true })
  expect(button('「강남지점」 아래로')!.disabled).toBe(true)
  expect(button('「강남지점」 메뉴')!.disabled).toBe(true)
})

it('입력칸이 열려 있으면 검색이 잠긴다 — 걸러진 화면이 열린 입력칸을 가리지 않게', async () => {
  await setup({ editing: false, edit: renaming() })
  expect(document.querySelector<HTMLInputElement>('input[name="teamSearch"]')!.disabled).toBe(true)
})
```

그 뒤에 끌기 · 자리 표시 블록을 붙인다(기존 `드래그` · `드래그 미리보기` 블록을 대신한다):

```ts
describe('TeamTree — 끌기', () => {
  it('편집 모드 · draggable · 잠금 · 입력칸에 따라 he-tree 끌기를 켜고 끈다', async () => {
    const tree = () => wrapper!.findComponent(Draggable)
    await setup({ editing: false })
    expect(tree().props('disableDrag')).toBe(true)
    await wrapper!.setProps({ editing: true })
    expect(tree().props('disableDrag')).toBe(false)
    expect(tree().props('disableDrop')).toBe(false)
    await wrapper!.setProps({ draggable: false })
    expect(tree().props('disableDrag')).toBe(true)
    await wrapper!.setProps({ draggable: true, busy: true })
    expect(tree().props('disableDrag')).toBe(true)
    await wrapper!.setProps({ busy: false, edit: renaming() })
    expect(tree().props('disableDrag')).toBe(true)
  })

  it('같은 상위 팀 안에서 순서를 바꾸면 move(…, drag)', async () => {
    await setup()
    await dragTo('분당지점', '영업본부', 0)
    expect(wrapper!.emitted('move')).toEqual([
      [{ teamNo: 6n, parentTeamNo: 2n, beforeTeamNo: 4n }, 'drag'],
    ])
  })

  it('다른 상위 팀 아래로 놓으면 그 자리', async () => {
    await setup()
    await dragTo('판교지점', '관리본부', 1)
    expect(wrapper!.emitted('move')).toEqual([
      [{ teamNo: 5n, parentTeamNo: 3n, beforeTeamNo: null }, 'drag'],
    ])
  })

  it('🔴 제자리에 놓으면 아무것도 내지 않는다(D8)', async () => {
    await setup()
    await dragTo('강남지점', '영업본부', 0)
    expect(wrapper!.emitted('move')).toBeUndefined()
  })

  it('resetKey 가 바뀌면 놓기 전 모양으로 돌아간다', async () => {
    await setup()
    await dragTo('판교지점', '관리본부', 1)
    expect(names()).not.toEqual(ALL)
    await wrapper!.setProps({ resetKey: 1 })
    await flushPromises()
    expect(names()).toEqual(ALL)
  })

  it('canAct(…, move) 가 거짓인 팀은 끌 수 없다', async () => {
    await setup({
      canAct: (node: AdminTeamNode, action: string) => !(node.teamNo === 5n && action === 'move'),
    })
    const tree = wrapper!.findComponent(Draggable)
    const vm = tree.vm as unknown as HeTreeVm
    const eachDraggable = tree.props('eachDraggable') as (stat: HeStatLike) => boolean
    const stat = (name: string) => vm.statsFlat.find((s) => s.data.team?.teamName === name)!
    expect(eachDraggable(stat('판교지점'))).toBe(false)
    expect(eachDraggable(stat('강남지점'))).toBe(true)
  })

  it('🔴 Alt+화살표는 가로챈다 — he-tree 키보드 이동은 확인 · 잠금을 건너뛴다(D7)', async () => {
    await setup()
    key(treeItemOf('분당지점'), { key: 'ArrowUp', altKey: true })
    await flushPromises()
    expect(names()).toEqual(ALL)
    expect(wrapper!.emitted('move')).toBeUndefined()
  })

  it('끌기가 꺼져 있으면(편집 모드 아님) Alt+화살표를 막지 않는다 — 브라우저의 뒤로 · 앞으로', async () => {
    await setup({ editing: false })
    const event = key(treeItemOf('분당지점'), { key: 'ArrowLeft', altKey: true })
    expect(event.defaultPrevented).toBe(false)
  })
})

describe('TeamTree — 끄는 자리 표시', () => {
  it('🔴 he-tree 가 자리 표시를 끼워도 그린다 — 행 키가 자리 표시를 팀으로 읽지 않는다', async () => {
    await setup()
    await hoverAt('판교지점', '관리본부', 1)
    expect(placeholder()).not.toBeNull()
    expect(names()).toEqual(expect.arrayContaining(ALL))
  })

  it('자리 표시는 빈 점선 상자다 — 끄는 팀의 행을 그리지 않는다(3d R12 ② 뺌)', async () => {
    await setup()
    await hoverAt('판교지점', '관리본부', 1)
    expect(placeholder()!.textContent?.trim()).toBe('')
    expect(placeholder()!.querySelectorAll('button')).toHaveLength(0)
  })
})
```

> 기존 `노드 안 입력칸` 블록을 옮길 때 그 안의 `'✓ · ✕ 는 Tab 순서에 없고 …'` 시험이 `expect(wrapper!.emitted('update:modelValue')).toBeUndefined()` 를 잰다 — 편집 모드라 저절로 참이다(그대로 둔다).

- [ ] **Step 2: 실패를 본다**

Run: `pnpm --filter @ssworks/admin-ui exec vitest run src/components/team/team-tree.render.test.ts`
Expected: FAIL — 메뉴 항목 이름 · 아래 막대 · `pick` · VListItem 이 없다.

- [ ] **Step 3: 문구를 바꾼다** — `packages/admin-ui/src/components/team/team-tree.ts` 의 `TeamTreeMessages` · `DEFAULT_TEAM_TREE_MESSAGES` 를 바꾼다(나머지 타입 · `HE_TREE_I18N` 은 그대로):

```ts
export interface TeamTreeMessages {
  treeLabel: string
  searchLabel: string
  empty: string
  noResult: string
  loadFailed: string
  retry: string
  /** ↑↓ 단추(`showOrderButtons`)의 접근 이름 */
  up: (teamName: string) => string
  down: (teamName: string) => string
  menu: (teamName: string) => string
  toggle: (teamName: string, open: boolean) => string
  rename: string
  addChild: string
  moveUp: string
  moveDown: string
  reparent: string
  remove: string
  editStart: string
  editEnd: string
  trash: string
  nameInput: string
  save: string
  cancel: string
}

/** 기본 문구 — 공개(3i E1). 🔴 얼린다(E3) — 앱이 펼쳐 일부만 덮는다 */
export const DEFAULT_TEAM_TREE_MESSAGES: Readonly<TeamTreeMessages> =
  Object.freeze<TeamTreeMessages>({
    treeLabel: '팀 트리',
    searchLabel: '팀 검색',
    empty: '팀이 없습니다.',
    noResult: '검색 결과가 없습니다.',
    loadFailed: '팀을 불러오지 못했습니다.',
    retry: '다시 시도',
    up: (teamName) => `「${teamName}」 위로`,
    down: (teamName) => `「${teamName}」 아래로`,
    menu: (teamName) => `「${teamName}」 메뉴`,
    toggle: (teamName, open) => `「${teamName}」 ${open ? '접기' : '펼치기'}`,
    rename: '이름 변경',
    addChild: '하위 팀 추가',
    moveUp: '위로 이동',
    moveDown: '아래로 이동',
    reparent: '다른 팀 아래로 이동…',
    remove: '삭제',
    editStart: '팀 편집',
    editEnd: '편집 완료',
    trash: '여기로 드래그하여 팀 삭제',
    nameInput: '팀 이름',
    save: '저장',
    cancel: '취소',
  })
```

- [ ] **Step 4: 컴포넌트를 바꾼다** — `TeamTree.vue` 를 통째로:

```vue
<script setup lang="ts">
  import { computed, nextTick, ref, shallowRef, watch } from 'vue'
  import {
    VAlert,
    VBtn,
    VList,
    VListItem,
    VMenu,
    VProgressLinear,
    VTextField,
  } from 'vuetify/components'
  import { Draggable } from '@he-tree/vue'
  import {
    filterTeamTree,
    findTeamPlacement,
    flattenTeamTree,
    moveTargets,
    siblingMove,
    sortTeamTree,
    type AdminTeamMove,
    type AdminTeamNode,
    type TeamPlacement,
  } from '@ssworks/admin-shared'
  import PanelLayout from '../ui/PanelLayout.vue'
  import TeamNameInput from './TeamNameInput.vue'
  import {
    DEFAULT_TEAM_TREE_MESSAGES,
    HE_TREE_I18N,
    type TeamAction,
    type TeamCommitSource,
    type TeamEdit,
    type TeamEditTarget,
    type TeamMoveSource,
    type TeamTreeMessages,
  } from './team-tree.js'

  // 팀 트리 — 표시와 이벤트만. 서버를 모른다(조회 · 쓰기 · 확인은 `useTeamTree`).
  //
  // 정본: ssworks-axion-admin packages/frontend/src/components/team/TeamTree.vue · TeamTreeNode.vue · pages/org/team.vue
  //       (편집 모드 · ⋮ 항목 · 행 모양 · he-tree 드래그 · 편집 중 검색 끔 · 입력칸 `@keydown.stop` — 2026-12-09 사용자 결정:
  //       팀 UX 정본은 axion) + hangang-home apps/admin/src/components/org/TeamTree.vue(emit 전용 · 두 겹 잠금 · 선택은
  //       읽기 · 부모 포함 검색)
  // 바꾼 점:
  //  - 편집 모드(`editing`)는 부르는 쪽이 가진다(`useTeamTree` — axion 은 페이지가 `editMode` 를 `:edit` · `:selectable`
  //    둘로 넘겼다). [팀 편집] · [편집 완료] 는 이 컴포넌트가 아래 막대에 그린다(축 UX 스펙 §2-1 ⑤).
  //  - ⋮ 메뉴는 허용되지 않은 동작의 항목을 뺀다(A5). 이동 셋은 `move`, 삭제는 `remove` 판정으로 따로(⑥). axion 도메인
  //    (이용 정지 · 전용 팀 · 시스템 칩 · 비활성 사유 부제)은 버렸다 — 칩은 `#badge`, 막기는 `canAct`.
  //  - 만들기 · 이름 바꾸기는 노드 안 입력칸(3d ⑦). 입력칸 상태(`edit`)는 부모가 가진다 — axion 의 `-1n` 임시 번호를 버렸다.
  //  - 끌기 확정은 he-tree `change` + 자리 비교다 — 제자리면 아무것도 내지 않는다(D8 · A7. axion 은 `after-drop` 으로
  //    제자리에도 확인 창을 띄웠다).
  //  - 행은 `VListItem`(axion 모양)이되 클릭 · tabindex 를 달지 않는다 — 고르기는 he-tree `click:node`, 포커스는 treeitem 하나.
  //  - 접근 이름에 팀 이름을 넣는다 — hangang 은 모든 행의 버튼이 같은 라벨이었다. `data-team-*` 속성은 없다.
  //
  // 🔴 이 컴포넌트는 서버를 안 부른다. 잠금은 화면이 버튼을 못 누르게 하는 선까지이고, 요청의 성공 · 실패 · 재조회는
  //    전부 부르는 쪽이 진다(hangang).
  // 🔴 `nodes` 를 고치지 않는다. he-tree 는 끌어 놓을 때 받은 배열을 제자리에서 바꾼다 — 정렬한 내부 사본을 넘기고,
  //    원위치는 사본을 `nodes` 에서 다시 만드는 것이다(스펙 D2).

  const props = withDefaults(
    defineProps<{
      nodes: readonly AdminTeamNode[]
      canWrite?: boolean
      busy?: boolean
      loading?: boolean
      loadFailed?: boolean
      /** 편집 모드 — ⋮ 메뉴 · 끌기 · 휴지통. 바인딩 없이 쓰면 보기 전용(fail-closed) */
      editing?: boolean
      /**
       * 🔴 편집 모드에서 끌기 허용. 기본 true. 지우지 않는다 — 0.15.0 소비자의 `<TeamTree … draggable />` 가 폴스루
       *    속성이 되면 루트에 HTML `draggable="true"` 가 붙어 패널 전체가 네이티브로 끌린다(축 UX 스펙 A1).
       */
      draggable?: boolean
      /**
       * 행의 ↑↓(형제 순서) 단추. 기본 false, 켜도 편집 모드에서만. 키보드 사용자의 기본 길은 ⋮ 의 위로 · 아래로 ·
       * 다른 팀 아래로 이동…(축 UX 스펙 §2-1 ③)
       */
      showOrderButtons?: boolean
      /** 최상위 사이에 놓기 · 최상위 초안 행 */
      topLevel?: boolean
      /** 메서드 꼴(bivariant). 기본은 모두 허용 */
      canAct?(node: AdminTeamNode, action: TeamAction): boolean
      edit?: TeamEdit | null
      /** 바뀌면 내부 사본을 `nodes` 에서 다시 만든다 — 드래그 원위치 신호 */
      resetKey?: number
      messages?: Partial<TeamTreeMessages>
    }>(),
    {
      // 🔴 권한 가드 fail-closed 규약 — 바인딩 없이 쓰면 잠겨 있다
      canWrite: false,
      busy: false,
      loading: false,
      loadFailed: false,
      editing: false,
      draggable: true,
      showOrderButtons: false,
      topLevel: false,
      canAct: undefined,
      edit: null,
      resetKey: 0,
      messages: () => ({}),
    },
  )

  const selected = defineModel<bigint | null>({ default: null })

  const emit = defineEmits<{
    move: [move: AdminTeamMove, source: TeamMoveSource]
    reparent: [teamNo: bigint]
    remove: [teamNo: bigint]
    'edit-start': [target: TeamEditTarget]
    'edit-input': [name: string]
    'edit-commit': [source: TeamCommitSource]
    'edit-cancel': []
    'set-editing': [on: boolean]
    /** 편집 모드가 아닐 때 팀을 누를 때마다(같은 팀을 다시 눌러도) — 좁은 화면 칸 넘기기용 */
    pick: [teamNo: bigint]
    reload: []
  }>()

  defineSlots<{
    badge?(props: { node: AdminTeamNode }): unknown
  }>()

  const text = computed<TeamTreeMessages>(() => ({
    ...DEFAULT_TEAM_TREE_MESSAGES,
    ...props.messages,
  }))
  const inputLabels = computed(() => ({
    input: text.value.nameInput,
    save: text.value.save,
    cancel: text.value.cancel,
  }))

  // ── 판정 ──────────────────────────────────────────────────────────

  /** 검색으로 가지가 잘린 사본이 아니라 원래 팀을 `canAct` 에 넘기려고 — 번호로 되짚는다 */
  const nodeByNo = computed(() => {
    const map = new Map<bigint, AdminTeamNode>()
    const walk = (list: readonly AdminTeamNode[]): void =>
      list.forEach((node) => {
        map.set(node.teamNo, node)
        walk(node.children)
      })
    walk(props.nodes)
    return map
  })
  const allowed = (node: AdminTeamNode, action: TeamAction): boolean =>
    props.canAct?.(nodeByNo.value.get(node.teamNo) ?? node, action) ?? true
  /** 🔴 쓰기 잠금 — 버튼의 `:disabled` 와 핸들러 첫 줄이 같이 본다(hangang 두 겹 방어 — `:disabled` 는 마우스만 막는다) */
  const locked = computed(() => !props.canWrite || props.busy || props.edit != null)
  const query = ref<string | null>('')
  const searchText = computed(() => (query.value ?? '').trim())
  /** 🔴 검색 중에는 순서를 못 바꾼다(D9) — 편집 모드는 검색을 비우고 끄므로(A3) 저절로 지켜지지만 판정은 남긴다 */
  const moveLocked = computed(() => locked.value || searchText.value !== '')
  const dragOn = computed(() => props.editing && props.draggable && !moveLocked.value)
  /** 형제 경계 — 위로 · 아래로 비활성 판정 */
  const rowByNo = computed(
    () => new Map(flattenTeamTree(props.nodes).map((row) => [row.teamNo, row])),
  )

  // 편집 모드는 늘 실제 트리 전체를 다룬다 — 들어가면 검색어를 비운다(A3)
  watch(
    () => props.editing,
    (on) => {
      if (on) query.value = ''
    },
  )

  function hasSibling(node: AdminTeamNode, direction: 'up' | 'down'): boolean {
    const row = rowByNo.value.get(node.teamNo)
    return direction === 'up' ? row?.prevSiblingTeamNo != null : row?.nextSiblingTeamNo != null
  }

  /**
   * 「다른 팀 아래로 이동…」 을 켤까 — 지금 자리 말고 갈 자리가 하나라도 있는가(A11). 후보는 이동 창과 같다(지금 상위
   * 팀 포함 — A10). 자리 수는 후보마다 (형제 수 + 1)이고 그중 하나가 지금 자리다.
   * 🔴 메뉴가 열릴 때만 부른다 — 팀 수의 제곱이다.
   */
  function canReparent(node: AdminTeamNode): boolean {
    const targets = moveTargets(props.nodes, node.teamNo, {
      topLevel: props.topLevel,
      canReceive: (target) => allowed(target, 'addChild'),
      includeCurrentParent: true,
    })
    return targets.reduce((count, target) => count + target.siblings.length + 1, 0) > 1
  }

  /** ⋮ 가 있는가 — 항목 판정(이동 후보 셈)은 메뉴를 열 때만 한다 */
  const hasMenu = (node: AdminTeamNode): boolean =>
    allowed(node, 'rename') ||
    allowed(node, 'addChild') ||
    allowed(node, 'move') ||
    allowed(node, 'remove')

  interface MenuEntry {
    title: string
    icon: string
    disabled: boolean
    danger: boolean
    run: () => void
  }

  /** ⋮ 항목 — 허용되지 않은 동작은 빼고(A5), 가장자리 · 갈 곳 없음만 꺼진다(축 UX 스펙 §4-2-1 #4) */
  function menuOf(node: AdminTeamNode): MenuEntry[] {
    const entries: MenuEntry[] = []
    const add = (title: string, icon: string, run: () => void, disabled = false, danger = false) =>
      entries.push({ title, icon, disabled, danger, run })
    if (allowed(node, 'rename')) add(text.value.rename, 'mdi-pencil', () => onRename(node))
    if (allowed(node, 'addChild')) add(text.value.addChild, 'mdi-plus', () => onAddChild(node))
    if (allowed(node, 'move')) {
      add(
        text.value.moveUp,
        'mdi-arrow-up',
        () => onMove(node, 'up', 'menu'),
        !hasSibling(node, 'up'),
      )
      add(
        text.value.moveDown,
        'mdi-arrow-down',
        () => onMove(node, 'down', 'menu'),
        !hasSibling(node, 'down'),
      )
      add(text.value.reparent, 'mdi-file-tree', () => onReparent(node), !canReparent(node))
    }
    if (allowed(node, 'remove')) {
      add(text.value.remove, 'mdi-delete', () => onRemove(node), false, true)
    }
    return entries
  }

  // ── 내부 사본 ─────────────────────────────────────────────────────

  interface TeamItem {
    team: AdminTeamNode
    children: TreeItem[]
  }
  interface DraftItem {
    draft: true
    children: TreeItem[]
  }
  type TreeItem = TeamItem | DraftItem
  /** he-tree 의 노드 상태 중 여기서 쓰는 것만 — `@he-tree/tree-utils` 의 `Stat` 을 들이지 않는다(스펙 D14) */
  interface HeStat {
    data: TreeItem
    parent: HeStat | null
    children: HeStat[]
    open: boolean
  }

  const isDraft = (item: TreeItem): item is DraftItem => 'draft' in item
  /** he-tree 자리 표시(`placeholderData`)는 팀도 초안도 아니다 */
  const isTeamItem = (item: TreeItem): item is TeamItem => 'team' in item

  function buildItems(
    nodes: readonly AdminTeamNode[],
    draftParent: bigint | null | undefined,
  ): TreeItem[] {
    return nodes.map((team) => {
      const children = buildItems(team.children, draftParent)
      if (draftParent === team.teamNo) children.push({ draft: true, children: [] })
      return { team, children }
    })
  }

  function toNodes(items: readonly TreeItem[]): AdminTeamNode[] {
    return items.flatMap((item) =>
      isDraft(item) ? [] : [{ ...item.team, children: toNodes(item.children) }],
    )
  }

  const items = shallowRef<TreeItem[]>([])
  /** 🔴 접은 팀 번호 — he-tree 는 배열이 바뀌면 펼침을 처음으로 되돌린다. 재조회 · 원위치 뒤에도 접힌 채 두려고 여기서 기억한다(스펙 D3) */
  const closed = new Set<bigint>()
  const body = ref<HTMLElement | null>(null)
  /** 입력칸을 열 때 · 다시 그린 뒤 쓰던 사람에게 포커스를 돌려줄 때 */
  const focusInput = ref<false | 'select' | 'end'>(false)

  const editKey = computed(() => {
    const edit = props.edit
    if (edit == null) return ''
    return edit.kind === 'rename' ? `rename:${edit.teamNo}` : `create:${edit.parentTeamNo ?? 'top'}`
  })

  function rebuild(): void {
    const edit = props.edit
    const draftParent = edit?.kind === 'create' ? edit.parentTeamNo : undefined
    // 초안 행이 접힌 가지에 숨지 않게 — 상위 팀부터 맨 위 조상까지 모두 펼친다
    let at: bigint | null = draftParent ?? null
    while (at != null) {
      closed.delete(at)
      at = rowByNo.value.get(at)?.parentTeamNo ?? null
    }
    const base =
      searchText.value === ''
        ? sortTeamTree(props.nodes)
        : filterTeamTree(props.nodes, searchText.value)
    const next = buildItems(base, draftParent)
    if (draftParent === null) next.push({ draft: true, children: [] })
    items.value = next
  }

  /** 위로 · 아래로 직후 — 재조회가 오면 포커스를 그 팀의 단추로 돌려준다(K1 · R8) */
  let pendingFocus: { teamNo: bigint; via: 'menu' | 'up' | 'down' } | null = null

  /**
   * 재조회 뒤 옮긴 팀의 단추로 — ⋮ 메뉴로 옮겼으면 그 팀의 ⋮, ↑↓ 로 옮겼으면 같은 방향(가장자리라 꺼졌으면 반대
   * 방향). 단추가 모두 꺼졌으면 그 팀의 행으로.
   */
  function restoreFocus(): void {
    const target = pendingFocus
    pendingFocus = null
    const root = body.value
    const name = target == null ? undefined : rowByNo.value.get(target.teamNo)?.teamName
    if (target == null || root == null || name == null) return
    const find = (label: string) =>
      [...root.querySelectorAll<HTMLButtonElement>('button')].find(
        (button) => button.getAttribute('aria-label') === label,
      )
    const labels =
      target.via === 'menu'
        ? [text.value.menu(name)]
        : target.via === 'up'
          ? [text.value.up(name), text.value.down(name)]
          : [text.value.down(name), text.value.up(name)]
    for (const label of labels) {
      const button = find(label)
      if (button != null && !button.disabled) {
        button.focus()
        return
      }
    }
    find(labels[0]!)?.closest<HTMLElement>('[role="treeitem"]')?.focus()
  }

  watch(
    () => [props.nodes, searchText.value, props.resetKey, editKey.value] as const,
    (current, previous) => {
      const key = current[3]
      if (pendingFocus != null && current[0] !== previous?.[0]) void nextTick(restoreFocus)
      if (key !== '' && key !== previous?.[3]) {
        focusInput.value = props.edit?.kind === 'rename' ? 'select' : 'end'
      } else if (
        body.value?.contains(document.activeElement) === true &&
        document.activeElement?.matches('input[name="teamName"]') === true
      ) {
        // 다시 그리면 입력칸이 새로 생길 수 있다 — 쓰던 사람의 포커스를 돌려준다
        focusInput.value = 'end'
      }
      rebuild()
    },
    { immediate: true },
  )

  /**
   * 🔴 행이 순서 번호가 아니라 팀을 따라가야 재조회 뒤 포커스 · 열린 메뉴가 옆 팀으로 넘어가지 않는다.
   * 🔴 he-tree 는 끄는 동안 자기 자리 표시(`placeholderData`, 빈 객체)를 목록에 끼워 이 함수에 넘긴다 — 팀으로 읽으면
   *    던지고, 렌더가 멈춰 자리 표시가 안 보인다(브라우저 확인에서 발견).
   */
  const nodeKeyOf = (stat: HeStat): string => {
    if (isDraft(stat.data)) return 'draft'
    return isTeamItem(stat.data) ? String(stat.data.team.teamNo) : 'drag-placeholder'
  }

  function statHandler<S extends HeStat>(stat: S): S {
    const item = stat.data
    stat.open = isDraft(item) || searchText.value !== '' || !closed.has(item.team.teamNo)
    return stat
  }

  function remember(stat: HeStat): void {
    if (isDraft(stat.data) || searchText.value !== '') return
    if (stat.open) closed.delete(stat.data.team.teamNo)
    else closed.add(stat.data.team.teamNo)
  }

  function toggle(stat: HeStat): void {
    stat.open = !stat.open
    remember(stat)
  }

  const isRenaming = (item: TreeItem): boolean =>
    !isDraft(item) && props.edit?.kind === 'rename' && props.edit.teamNo === item.team.teamNo

  // ── 이벤트 ────────────────────────────────────────────────────────

  function onClickNode(stat: HeStat): void {
    // 선택은 읽기 동작이다 — canWrite · busy 로 막지 않는다(hangang). 편집 모드에서는 고르지 않는다(A2)
    if (props.editing || isDraft(stat.data)) return
    const teamNo = stat.data.team.teamNo
    selected.value = teamNo
    emit('pick', teamNo)
  }

  function onMove(node: AdminTeamNode, direction: 'up' | 'down', via: 'menu' | 'button'): void {
    if (!props.editing || moveLocked.value || !allowed(node, 'move')) return
    const move = siblingMove(props.nodes, node.teamNo, direction)
    if (move == null) return
    if (via === 'menu') {
      pendingFocus = { teamNo: node.teamNo, via: 'menu' }
    } else {
      const active = document.activeElement
      pendingFocus =
        active?.closest('.team-tree__acts') != null ? { teamNo: node.teamNo, via: direction } : null
    }
    emit('move', move, 'button')
  }

  function onAddChild(node: AdminTeamNode): void {
    if (!props.editing || locked.value || !allowed(node, 'addChild')) return
    emit('edit-start', { kind: 'create', parentTeamNo: node.teamNo })
  }

  function onRename(node: AdminTeamNode): void {
    if (!props.editing || locked.value || !allowed(node, 'rename')) return
    emit('edit-start', { kind: 'rename', teamNo: node.teamNo })
  }

  function onReparent(node: AdminTeamNode): void {
    if (!props.editing || locked.value || !allowed(node, 'move') || !canReparent(node)) return
    emit('reparent', node.teamNo)
  }

  function onRemove(node: AdminTeamNode): void {
    if (!props.editing || locked.value || !allowed(node, 'remove')) return
    emit('remove', node.teamNo)
  }

  // ── 드래그 ────────────────────────────────────────────────────────

  /** 지금 끄는 팀과 그 출발 자리 — `change` 와 네이티브 `dragend` 에서 비운다(A6) */
  let dragging: ({ teamNo: bigint } & TeamPlacement) | null = null

  function onBeforeDragStart(stat: HeStat): void {
    if (isDraft(stat.data)) return
    const teamNo = stat.data.team.teamNo
    const from = findTeamPlacement(toNodes(items.value), teamNo)
    dragging = from == null ? null : { teamNo, ...from }
  }

  /** 🔴 트리 밖(휴지통 · 바깥)에 놓으면 he-tree 는 `change` 를 내지 않는다 — 끄는 팀을 여기서 비운다 */
  function onDragEnd(): void {
    dragging = null
  }

  const eachDraggable = (stat: HeStat): boolean =>
    !isDraft(stat.data) && allowed(stat.data.team, 'move')

  /** 그 팀 아래로 넣을 수 있는가 — 같은 상위 팀 안의 순서 바꾸기는 하위 팀 추가 허용과 무관하다 */
  const eachDroppable = (stat: HeStat): boolean => {
    if (isDraft(stat.data)) return false
    if (dragging != null && stat.data.team.teamNo === dragging.parentTeamNo) return true
    return allowed(stat.data.team, 'addChild')
  }

  const rootDroppable = (): boolean => props.topLevel || dragging?.parentTeamNo === null

  function onChange(): void {
    const from = dragging
    dragging = null
    if (from == null) return
    const to = findTeamPlacement(toNodes(items.value), from.teamNo)
    if (to == null) return
    // 🔴 제자리면 아무것도 내지 않는다 — axion 은 `after-drop` 을 써서 제자리 드롭에도 확인창을 띄웠다(스펙 D8)
    if (to.parentTeamNo === from.parentTeamNo && to.beforeTeamNo === from.beforeTeamNo) return
    emit('move', { teamNo: from.teamNo, ...to }, 'drag')
  }

  /**
   * 🔴 he-tree 의 Alt+화살표 이동은 확인과 "못 옮기는 팀" 잠금을 건너뛴다 — 캡처 단계에서 가로챈다(스펙 D7).
   *    he-tree 의 Alt+화살표 이동은 드래그가 켜졌을 때만 동작한다 — 꺼져 있으면 브라우저의 Alt+←/→(뒤로 · 앞으로)를 막지 않는다.
   */
  function onKeydownCapture(event: KeyboardEvent): void {
    if (!dragOn.value) return
    if (!event.altKey || !event.key.startsWith('Arrow')) return
    if ((event.target as HTMLElement | null)?.closest('input') != null) return
    event.preventDefault()
    event.stopPropagation()
  }
</script>

<template>
  <PanelLayout class="team-tree" scrollable>
    <template #top>
      <div class="team-tree__top">
        <VTextField
          v-model="query"
          autocomplete="off"
          clearable
          density="compact"
          :disabled="editing || edit != null"
          hide-details
          :label="text.searchLabel"
          name="teamSearch"
          prepend-inner-icon="mdi-magnify"
          variant="outlined"
        />
      </div>
      <VProgressLinear v-if="loading" color="primary" indeterminate />
      <VAlert
        v-if="loadFailed && nodes.length > 0"
        class="team-tree__alert"
        density="compact"
        type="error"
        variant="tonal"
      >
        {{ text.loadFailed }}
        <template #append>
          <VBtn size="small" variant="text" @click="emit('reload')">{{ text.retry }}</VBtn>
        </template>
      </VAlert>
    </template>

    <div
      ref="body"
      class="team-tree__body"
      @dragend="onDragEnd"
      @keydown.capture="onKeydownCapture"
    >
      <div v-if="loadFailed && nodes.length === 0" class="team-tree__empty" role="alert">
        <span>{{ text.loadFailed }}</span>
        <VBtn size="small" variant="text" @click="emit('reload')">{{ text.retry }}</VBtn>
      </div>
      <div v-else-if="items.length === 0 && !loading" class="team-tree__empty">
        {{ searchText === '' ? text.empty : text.noResult }}
      </div>
      <Draggable
        v-else
        :aria-label="text.treeLabel"
        :disable-drag="!dragOn"
        :disable-drop="!dragOn"
        :each-draggable="eachDraggable"
        :each-droppable="eachDroppable"
        :i18n="HE_TREE_I18N"
        :indent="28"
        :model-value="items"
        :node-key="nodeKeyOf"
        :root-droppable="rootDroppable"
        :stat-handler="statHandler"
        tree-line
        :tree-line-offset="20"
        @before-drag-start="onBeforeDragStart"
        @change="onChange"
        @click:node="onClickNode"
        @close:node="remember"
        @open:node="remember"
      >
        <template #default="{ node: item, stat }">
          <div v-if="isDraft(item)" class="team-tree__draft">
            <span class="team-tree__gap" />
            <TeamNameInput
              v-if="edit"
              :error="edit.error"
              :focus="focusInput"
              :labels="inputLabels"
              :name="edit.name"
              :pending="edit.pending"
              @cancel="emit('edit-cancel')"
              @commit="emit('edit-commit', $event)"
              @focused="focusInput = false"
              @input="emit('edit-input', $event)"
            />
          </div>
          <!-- 🔴 클릭 · link · tabindex 를 달지 않는다 — 고르기는 he-tree `click:node`, 포커스는 treeitem 하나(R8) -->
          <VListItem
            v-else
            :active="!editing && item.team.teamNo === selected"
            class="team-tree__row"
            color="primary"
            density="compact"
            rounded
          >
            <template #prepend>
              <VBtn
                v-if="stat.children.length > 0"
                :aria-expanded="stat.open"
                :aria-label="text.toggle(item.team.teamName, stat.open)"
                :icon="stat.open ? 'mdi-chevron-down' : 'mdi-chevron-right'"
                size="small"
                tabindex="-1"
                variant="text"
                @click.stop="toggle(stat)"
              />
              <span v-else class="team-tree__gap" />
            </template>
            <TeamNameInput
              v-if="edit && isRenaming(item)"
              :error="edit.error"
              :focus="focusInput"
              :labels="inputLabels"
              :name="edit.name"
              :pending="edit.pending"
              @cancel="emit('edit-cancel')"
              @commit="emit('edit-commit', $event)"
              @focused="focusInput = false"
              @input="emit('edit-input', $event)"
            />
            <div v-else class="team-tree__title">
              <span class="team-tree__name">{{ item.team.teamName }}</span>
              <slot name="badge" :node="item.team" />
            </div>
            <template v-if="editing && !isRenaming(item)" #append>
              <!-- 🔴 버튼의 클릭 · 키는 트리로 올리지 않는다 — 누른 버튼이 선택까지 바꾸면 두 가지 일을 한 것으로 읽히고(hangang),
                   he-tree 루트가 Enter · Space 를 가로채면 버튼이 키보드로 안 눌린다(스펙 D6) -->
              <span class="team-tree__acts" @click.stop @keydown.stop>
                <template v-if="showOrderButtons">
                  <VBtn
                    :aria-label="text.up(item.team.teamName)"
                    :disabled="
                      moveLocked || !allowed(item.team, 'move') || !hasSibling(item.team, 'up')
                    "
                    icon="mdi-arrow-up"
                    size="x-small"
                    variant="text"
                    @click="onMove(item.team, 'up', 'button')"
                  />
                  <VBtn
                    :aria-label="text.down(item.team.teamName)"
                    :disabled="
                      moveLocked || !allowed(item.team, 'move') || !hasSibling(item.team, 'down')
                    "
                    icon="mdi-arrow-down"
                    size="x-small"
                    variant="text"
                    @click="onMove(item.team, 'down', 'button')"
                  />
                </template>
                <VMenu v-if="hasMenu(item.team)" location="bottom end">
                  <template #activator="{ props: activator }">
                    <VBtn
                      v-bind="activator"
                      :aria-label="text.menu(item.team.teamName)"
                      :disabled="locked"
                      icon="mdi-dots-vertical"
                      size="small"
                      variant="text"
                    />
                  </template>
                  <VList density="compact">
                    <VListItem
                      v-for="entry in menuOf(item.team)"
                      :key="entry.title"
                      :base-color="entry.danger ? 'error' : undefined"
                      :disabled="entry.disabled"
                      :prepend-icon="entry.icon"
                      :title="entry.title"
                      @click="entry.run()"
                    />
                  </VList>
                </VMenu>
              </span>
            </template>
          </VListItem>
        </template>
      </Draggable>
    </div>

    <template v-if="canWrite" #bottom>
      <div class="team-tree__bottom">
        <VBtn
          v-if="!editing"
          block
          prepend-icon="mdi-pencil"
          variant="tonal"
          @click="emit('set-editing', true)"
        >
          {{ text.editStart }}
        </VBtn>
        <VBtn
          v-else
          block
          color="primary"
          prepend-icon="mdi-check"
          @click="emit('set-editing', false)"
        >
          {{ text.editEnd }}
        </VBtn>
      </div>
    </template>
  </PanelLayout>
</template>

<style scoped>
  .team-tree__top {
    padding: 12px 12px 8px;
  }

  .team-tree__alert {
    margin: 0 12px 8px;
  }

  .team-tree__body {
    padding: 4px 8px 12px;
  }

  .team-tree__empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    padding: 32px 16px;
    font-size: 0.875rem;
    color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  }

  /* 행 — axion `TeamTreeNode`(VListItem · rounded · pa-0). 들여쓰기는 he-tree 가 한다 */
  .team-tree__row {
    padding-inline: 0 4px;
    user-select: none;
  }

  .team-tree__draft {
    display: flex;
    align-items: center;
    gap: 4px;
    min-height: 40px;
  }

  /* 하위 팀이 없는 행 · 초안 행은 펼침 단추 자리를 비워 이름 줄을 맞춘다(브라우저 확인에서 폭을 맞춘다) */
  .team-tree__gap {
    flex: none;
    width: 40px;
  }

  .team-tree__title {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }

  .team-tree__name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    cursor: pointer;
  }

  .team-tree__acts {
    display: flex;
    align-items: center;
    gap: 2px;
  }

  .team-tree__bottom {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 8px;
  }

  /* he-tree 기본 CSS 중 필요한 것 — 소비자가 he-tree CSS 를 import 하지 않게 여기로 옮겼다(스펙 D15). 색은 Vuetify 토큰. */
  .team-tree__body :deep(.tree-node--with-tree-line) {
    position: relative;
  }

  .team-tree__body :deep(.tree-line) {
    position: absolute;
    background-color: rgba(var(--v-border-color), var(--v-border-opacity));
  }

  .team-tree__body :deep(.tree-vline) {
    top: 0;
    bottom: 0;
    width: 1px;
  }

  .team-tree__body :deep(.tree-hline) {
    top: 50%;
    width: 10px;
    height: 1px;
  }

  .team-tree__body :deep(.tree-node:focus-visible) {
    outline: 2px solid rgb(var(--v-theme-primary));
    outline-offset: -2px;
  }

  /* 끄는 자리 표시 — axion: 높이 40px · primary 점선 1px · primary 0.12 바탕(3d R12 ② 의 옅은 행 미리보기는 뺐다) */
  .team-tree__body :deep(.he-tree-drag-placeholder) {
    box-sizing: border-box;
    width: 100%;
    height: 40px;
    background: rgba(var(--v-theme-primary), 0.12);
    border: 1px dashed rgb(var(--v-theme-primary));
    border-radius: 4px;
  }

  .team-tree__body :deep(.sr-only) {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    clip-path: inset(50%);
    white-space: nowrap;
    border: 0;
  }

  @media (forced-colors: active) {
    .team-tree__body :deep(.tree-node:focus-visible) {
      outline-color: Highlight;
    }

    .team-tree__body :deep(.tree-line) {
      background-color: CanvasText;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .team-tree__body :deep(.he-tree),
    .team-tree__body :deep(.he-tree *) {
      transition: none !important;
    }
  }
</style>
```

- [ ] **Step 5: 통과를 본다**

Run: `pnpm --filter @ssworks/admin-ui exec vitest run src/components/team src/composables/useTeamTree.render.test.ts`
Expected: PASS. `useTeamTree.render.test.ts` 는 이제 새 `TeamTree` 에 붙어 돈다 — 실패하면 그 시험이 DOM ↑↓ 에 기대는지 먼저 본다(Task 3 이 바인딩 호출로 바꿨어야 한다).

> happy-dom 에서 `menuIcons()` 가 `undefined` 를 내면 Vuetify 가 아이콘을 `.v-icon` 이 아닌 곳에 그린 것이다 — `menuItems()[i].innerHTML` 을 찍어 아이콘 클래스가 붙는 요소를 찾고 그 선택자로 고친다(재는 뜻은 같게). 펼침 단추의 `.mdi-chevron-*` 도 같다.

Run: `pnpm --filter @ssworks/admin-ui typecheck && pnpm exec eslint packages/admin-ui/src/components/team`
Expected: exit 0.

- [ ] **Step 6: 커밋**

```bash
git add packages/admin-ui/src/components/team/team-tree.ts packages/admin-ui/src/components/team/TeamTree.vue packages/admin-ui/src/components/team/team-tree.render.test.ts
git commit -m "feat(admin-ui): TeamTree 편집 모드 — 아래 막대 · ⋮ 메뉴(axion 항목) · VListItem 행 · pick

- editing prop · set-editing · pick. 편집 모드가 아니면 ⋮ · 끌기 · ↑↓ 없음, 편집 중엔 고르기 · 강조 없음(A2)
- 편집 모드에 들어가면 검색어를 비우고 검색 칸을 끈다(A3). [팀 편집] · [편집 완료] 를 아래 막대에
- ⋮: 이름 변경 · 하위 팀 추가 · 위로 · 아래로 · 다른 팀 아래로 이동… · 삭제 — 허용 안 된 동작은 뺀다(A5 · ⑥)
- draggable 기본 true(편집 모드에서 끌기 허용 — A1) · showOrderButtons 기본 false(편집 모드에서만)
- 행은 VListItem(active · rounded), chevron VBtn, he-tree indent 28, 자리 표시 40px 점선 — 옅은 행 미리보기 뺌
- 위로 · 아래로 뒤 재조회가 오면 포커스를 그 팀의 ⋮ 로(K1)

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 5: 휴지통 — `TeamTrash` · `TeamTree` 아래 막대 (모델: `sonnet`)

스펙 §4-2-1 #5 · A6. 끄는 팀은 he-tree 전역(`dragContext`)이 아니라 `TeamTree` 안의 `dragging`(끄기 시작에서 잡은 번호)으로 판정한다. 좁은 화면에서 숨기는 것은 Task 7.

**Files:**

- Create: `packages/admin-ui/src/components/team/TeamTrash.vue`(내부 — `index.ts` 에 내보내지 않는다)
- Modify: `packages/admin-ui/src/components/team/TeamTree.vue`
- Test: `packages/admin-ui/src/components/team/team-tree.render.test.ts`(describe 하나 더함)

- [ ] **Step 1: 실패하는 시험을 쓴다** — `team-tree.render.test.ts` 끝에 붙인다(도우미는 이 블록 안에 둔다):

```ts
describe('TeamTree — 휴지통', () => {
  const LABEL = '여기로 드래그하여 팀 삭제'

  /** happy-dom 에는 DragEvent · DataTransfer 가 없다 — 판정이 쓰는 `dataTransfer.dropEffect` 만 심는다 */
  function dragEvent(type: string): Event & { dataTransfer: { dropEffect: string } } {
    const event = new Event(type, { bubbles: true, cancelable: true })
    Object.defineProperty(event, 'dataTransfer', { value: { dropEffect: 'none' } })
    return event as Event & { dataTransfer: { dropEffect: string } }
  }

  /** he-tree 가 끄기를 시작할 때 내는 이벤트 그대로 — 실제 끄기는 happy-dom 이 못 한다 */
  async function startDrag(team: string) {
    const tree = wrapper!.findComponent(Draggable)
    const vm = tree.vm as unknown as HeTreeVm
    tree.vm.$emit(
      'before-drag-start',
      vm.statsFlat.find((s) => s.data.team?.teamName === team)!,
    )
    await flushPromises()
  }

  /** 글자로 찾는다 — 휴지통 상자는 아이콘과 문구뿐이라 textContent 가 문구와 같은 첫 div 다 */
  const trash = () =>
    [...document.querySelectorAll<HTMLElement>('.team-tree div')].find(
      (e) => (e.textContent ?? '').trim() === LABEL,
    )

  it('편집 모드 · draggable 일 때만 아래 막대에 있다', async () => {
    await setup({ editing: false })
    expect(trash()).toBeUndefined()
    await wrapper!.setProps({ editing: true })
    expect(trash()).toBeDefined()
    await wrapper!.setProps({ draggable: false })
    expect(trash()).toBeUndefined()
  })

  it('끄는 팀을 올리면 move 효과 · 강조, 놓으면 remove', async () => {
    await setup()
    await startDrag('판교지점')
    const over = dragEvent('dragover')
    trash()!.dispatchEvent(over)
    await nextTick()
    expect(over.defaultPrevented).toBe(true)
    expect(over.dataTransfer.dropEffect).toBe('move')
    expect(trash()!.classList.contains('team-trash--over')).toBe(true)
    trash()!.dispatchEvent(dragEvent('drop'))
    await flushPromises()
    expect(wrapper!.emitted('remove')).toEqual([[5n]])
    expect(wrapper!.emitted('move')).toBeUndefined()
    expect(trash()!.classList.contains('team-trash--over')).toBe(false)
  })

  it.each([
    [
      'canAct 가 삭제를 거부한 팀',
      {
        canAct: (node: AdminTeamNode, action: string) =>
          !(node.teamNo === 5n && action === 'remove'),
      },
    ],
    ['잠김(busy)', { busy: true }],
  ])('🔴 %s — 금지 효과 · 강조 없음, 놓아도 아무것도 내지 않는다', async (_label, props) => {
    await setup(props)
    await startDrag('판교지점')
    const over = dragEvent('dragover')
    trash()!.dispatchEvent(over)
    await nextTick()
    expect(over.dataTransfer.dropEffect).toBe('none')
    expect(trash()!.classList.contains('team-trash--over')).toBe(false)
    trash()!.dispatchEvent(dragEvent('drop'))
    await flushPromises()
    expect(wrapper!.emitted('remove')).toBeUndefined()
  })

  it('끄는 팀이 없으면(트리 밖에서 끌어 온 것) 받지 않는다', async () => {
    await setup()
    const over = dragEvent('dragover')
    trash()!.dispatchEvent(over)
    expect(over.dataTransfer.dropEffect).toBe('none')
    trash()!.dispatchEvent(dragEvent('drop'))
    await flushPromises()
    expect(wrapper!.emitted('remove')).toBeUndefined()
  })

  it('🔴 끌기가 끝난(dragend) 뒤의 drop 은 무시한다 — 끄는 팀은 네이티브 dragend 에서도 비운다(A6)', async () => {
    await setup()
    await startDrag('판교지점')
    document
      .querySelector('.team-tree__body')!
      .dispatchEvent(new Event('dragend', { bubbles: true }))
    trash()!.dispatchEvent(dragEvent('drop'))
    await flushPromises()
    expect(wrapper!.emitted('remove')).toBeUndefined()
  })

  it('dragleave 면 강조를 끈다', async () => {
    await setup()
    await startDrag('판교지점')
    trash()!.dispatchEvent(dragEvent('dragover'))
    await nextTick()
    trash()!.dispatchEvent(dragEvent('dragleave'))
    await nextTick()
    expect(trash()!.classList.contains('team-trash--over')).toBe(false)
  })

  it('지울 수 있는 팀이 하나도 없으면 휴지통이 없다', async () => {
    await setup({ canAct: (_node: AdminTeamNode, action: string) => action !== 'remove' })
    expect(trash()).toBeUndefined()
  })

  it('포커스를 받지 않는다 — 키보드 사용자는 ⋮ 삭제', async () => {
    await setup()
    expect(trash()!.hasAttribute('tabindex')).toBe(false)
    expect(trash()!.querySelectorAll('button, [tabindex]')).toHaveLength(0)
  })
})
```

- [ ] **Step 2: 실패를 본다**

Run: `pnpm --filter @ssworks/admin-ui exec vitest run src/components/team/team-tree.render.test.ts -t 휴지통`
Expected: FAIL — 휴지통이 없다(`trash()` 가 undefined).

- [ ] **Step 3: `TeamTrash.vue` 를 만든다**

```vue
<script setup lang="ts">
  import { ref } from 'vue'
  import { VIcon } from 'vuetify/components'

  // 팀 휴지통 — `TeamTree` 편집 모드의 아래 막대(내부 컴포넌트 — 공개하지 않는다).
  //
  // 정본: ssworks-axion-admin packages/frontend/src/components/team/TeamDropbox.vue(문구 · 빨간 점선 · 끌어 올리면 강조 ·
  //       못 지우는 팀은 금지 효과)
  // 바꾼 점:
  //  - 끄는 팀을 he-tree 전역 `dragContext` 로 읽지 않는다 — 부모가 끄기 시작에서 잡은 번호로 판정(`accepts`)하고, 놓으면
  //    `drop` 만 낸다. 무엇을 지울지는 부모가 안다(축 UX 스펙 A6 · 3d D14).
  //  - 페이지에 따로 놓는 컴포넌트가 아니다 — `TeamTree` 가 그린다(스펙 §2-1 ⑤).
  //  - 포커스를 받지 않는다(글자는 화면 낭독기에 그대로) — 키보드 사용자는 ⋮ 삭제(스펙 §4-2-1 #5).

  const props = defineProps<{
    label: string
    /** 지금 끄는 팀을 받을까 — 메서드 꼴(bivariant). dragover · drop 에서 매번 묻는다 */
    accepts(): boolean
  }>()

  const emit = defineEmits<{ drop: [] }>()

  const over = ref(false)

  function onDragOver(event: DragEvent): void {
    // 🔴 preventDefault 를 해야 drop 이 온다 — 못 받는 팀은 dropEffect 로 금지 커서를 보인다
    event.preventDefault()
    const ok = props.accepts()
    if (event.dataTransfer != null) event.dataTransfer.dropEffect = ok ? 'move' : 'none'
    over.value = ok
  }

  function onDragLeave(): void {
    over.value = false
  }

  function onDrop(event: DragEvent): void {
    event.preventDefault()
    over.value = false
    // 🔴 drop 에서 다시 본다 — dragover 뒤에 잠겼거나 끌기가 끝났을 수 있다
    if (props.accepts()) emit('drop')
  }
</script>

<template>
  <div
    class="team-trash"
    :class="{ 'team-trash--over': over }"
    @dragleave="onDragLeave"
    @dragover="onDragOver"
    @drop="onDrop"
  >
    <VIcon color="error" icon="mdi-delete" />
    <span>{{ label }}</span>
  </div>
</template>

<style scoped>
  .team-trash {
    display: flex;
    gap: 8px;
    align-items: center;
    justify-content: center;
    min-height: 56px;
    padding: 8px 12px;
    font-size: 0.875rem;
    color: rgb(var(--v-theme-error));
    border: 2px dashed rgb(var(--v-theme-error));
    border-radius: 4px;
    transition: background-color 0.15s;
  }

  .team-trash--over {
    background: rgba(var(--v-theme-error), 0.2);
  }

  /* 아이콘 · 글자 위를 지날 때 dragleave 가 튀어 강조가 깜박이지 않게 */
  .team-trash > * {
    pointer-events: none;
  }

  @media (prefers-reduced-motion: reduce) {
    .team-trash {
      transition: none;
    }
  }
</style>
```

- [ ] **Step 4: `TeamTree.vue` 에 붙인다**

`import TeamNameInput from './TeamNameInput.vue'` 아래에:

```ts
import TeamTrash from './TeamTrash.vue'
```

`const rootDroppable = …` 아래(드래그 절 안)에:

```ts
/** 지울 수 있는 팀이 하나라도 있는가 — 없으면 휴지통을 그리지 않는다 */
const anyRemovable = computed(() =>
  [...nodeByNo.value.values()].some((node) => allowed(node, 'remove')),
)
const showTrash = computed(() => props.editing && props.draggable && anyRemovable.value)

const draggedNode = (): AdminTeamNode | null =>
  dragging == null ? null : (nodeByNo.value.get(dragging.teamNo) ?? null)

/** 🔴 휴지통 판정 — 끄는 팀이 있고 · 편집 모드 · 잠기지 않음 · 삭제 허용. dragover · drop 이 매번 묻는다 */
function trashAccepts(): boolean {
  const node = draggedNode()
  return node != null && props.editing && !locked.value && allowed(node, 'remove')
}

/** 트리 밖 드롭이라 he-tree 는 `change` 를 내지 않는다 — 끄는 팀을 여기서 비우고 ⋮ 삭제와 같은 길로 */
function onTrashDrop(): void {
  const node = draggedNode()
  dragging = null
  if (node != null) onRemove(node)
}
```

템플릿 `#bottom` 의 `<VBtn v-else … @click="emit('set-editing', false)">` 를 감싸 휴지통을 그 위에 둔다 — `#bottom` 전체를 이렇게 바꾼다:

```vue
<template v-if="canWrite" #bottom>
  <div class="team-tree__bottom">
    <VBtn
      v-if="!editing"
      block
      prepend-icon="mdi-pencil"
      variant="tonal"
      @click="emit('set-editing', true)"
    >
      {{ text.editStart }}
    </VBtn>
    <template v-else>
      <TeamTrash v-if="showTrash" :accepts="trashAccepts" :label="text.trash" @drop="onTrashDrop" />
      <VBtn block color="primary" prepend-icon="mdi-check" @click="emit('set-editing', false)">
        {{ text.editEnd }}
      </VBtn>
    </template>
  </div>
</template>
```

- [ ] **Step 5: 통과를 본다**

Run: `pnpm --filter @ssworks/admin-ui exec vitest run src/components/team src/composables/useTeamTree.render.test.ts`
Expected: PASS(휴지통 아홉 · 나머지 그대로).

Run: `pnpm --filter @ssworks/admin-ui typecheck && pnpm exec eslint packages/admin-ui/src/components/team`
Expected: exit 0.

- [ ] **Step 6: 커밋**

```bash
git add packages/admin-ui/src/components/team/TeamTrash.vue packages/admin-ui/src/components/team/TeamTree.vue packages/admin-ui/src/components/team/team-tree.render.test.ts
git commit -m "feat(admin-ui): TeamTree 휴지통 — 편집 모드 아래 막대 · 끌어 놓으면 remove

- 끄는 팀은 트리 안 상태(before-drag-start 번호)로 판정 — he-tree 전역 dragContext 를 쓰지 않는다(A6)
- 못 지우는 팀 · 잠김 · 끄는 팀 없음이면 dropEffect none · 강조 없음 · drop 무시
- 끄는 팀은 네이티브 dragend 에서도 비운다(트리 밖 드롭은 change 가 없다)
- 지울 수 있는 팀이 없으면 그리지 않는다. 포커스를 받지 않는다(키보드는 ⋮ 삭제)

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 6: `TeamUserList` — 치는 대로 검색 · 스위치 기본 켜짐 · 기본 행 · `pick` (모델: `sonnet`)

스펙 §4-5 #1~#4 · A12. 좁은 화면(#5)은 Task 7.

**Files:**

- Modify: `packages/admin-ui/src/components/team/team-user-list.ts`
- Modify: `packages/admin-ui/src/components/team/TeamUserList.vue`(전부 바꿈)
- Test: `packages/admin-ui/src/components/team/team-user-list.render.test.ts`

- [ ] **Step 1: 실패하는 시험을 쓴다** — `team-user-list.render.test.ts` 를 고친다.

머리(import · 정본 주석)를 이렇게 바꾼다:

```ts
// @vitest-environment happy-dom
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h, type Component } from 'vue'
import { VTextField } from 'vuetify/components'
import { ApiError } from '../../api/error.js'
import {
  buttonByText,
  installIntersectionObserver,
  installVisualViewport,
  vuetify,
} from '../../test/setup.js'
import TeamUserList from './TeamUserList.vue'
import {
  DEFAULT_TEAM_USER_LIST_MESSAGES,
  type TeamUserPage,
  type TeamUserQuery,
  type TeamUserRow,
} from './team-user-list.js'

// 정본: hangang-home apps/admin/src/components/org/team-user-list.render.test.ts(팀 없으면 조회 안 함 · 하위 팀 포함 ·
//       팀 바뀌면 선택 해제 · 실패 문구 · reload · 응답 경합)에 쪽 나눔(3d ⑧)을 더했다.
//       + 축 UX 스펙 §7-1 — 치는 대로 검색(A12) · 하위 포함 기본 켜짐 · 기본 행(부제 · 역할) · pick.
```

`describe('TeamUserList — 조회 조건', …)` 블록 **전체**를 아래 두 블록으로 바꾼다(제출 검색 시험 셋은 없어진다 — A12):

```ts
describe('TeamUserList — 조회 조건', () => {
  it('팀이 없으면 조회하지 않고 안내하며, 하위 팀 포함이 잠긴다', async () => {
    const load = vi.fn()
    await setup({ teamNo: null, load })
    expect(load).not.toHaveBeenCalled()
    expect(text()).toContain('팀을 고르면 인원이 보입니다.')
    expect(document.querySelector<HTMLInputElement>('input[name="recursive"]')!.disabled).toBe(true)
  })

  it('팀을 받으면 첫 쪽을 조회한다 — 하위 팀 포함이 기본 켜짐, 위에는 총계만', async () => {
    const load = vi.fn(async () => page([member(1, '김민준', '팀장'), member(2, '이서연')], 2))
    await setup({ load })
    expect(lastQuery(load)).toStrictEqual({
      teamNo: 2n,
      recursive: true,
      page: 1,
      itemsPerPage: 100,
    })
    expect(document.querySelector<HTMLInputElement>('input[name="recursive"]')!.checked).toBe(true)
    expect(rowNames()).toEqual(['김민준', '이서연'])
    expect(text()).toContain('user1')
    expect(text()).toContain('총 2명')
  })

  it('pageSize 를 itemsPerPage 로 보낸다', async () => {
    const load = vi.fn(async () => page([], 0))
    await setup({ load, pageSize: 20 })
    expect(lastQuery(load).itemsPerPage).toBe(20)
  })

  it('하위 팀 포함을 끄면 recursive: false 로 첫 쪽부터 다시', async () => {
    const load = vi.fn(async () => page([], 0))
    await setup({ load })
    await wrapper!.find('input[name="recursive"]').setValue(false)
    await flushPromises()
    expect(lastQuery(load)).toMatchObject({ recursive: false, page: 1 })
  })

  it('검색 단추 · form 이 없다 — searchButton 문구도 없다', async () => {
    await setup({ load: vi.fn(async () => page([], 0)) })
    expect(document.querySelector('.team-user-list form')).toBeNull()
    expect(buttonByText('검색')).toBeUndefined()
    expect(DEFAULT_TEAM_USER_LIST_MESSAGES).not.toHaveProperty('searchButton')
  })
})

describe('TeamUserList — 치는 대로 검색(A12)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  })

  afterEach(() => {
    // 가짜 타이머가 살아 있을 때 내린다 — 언마운트가 걷는 타이머가 가짜 타이머다
    wrapper?.unmount()
    wrapper = null
    vi.useRealTimers()
  })

  const type = (value: string) => wrapper!.find('input[name="userId"]').setValue(value)
  const wait = async (ms: number) => {
    vi.advanceTimersByTime(ms)
    await flushPromises()
  }
  function pressEnter(isComposing = false) {
    document
      .querySelector('input[name="userId"]')!
      .dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Enter',
          bubbles: true,
          cancelable: true,
          isComposing,
        }),
      )
  }

  it('치고 300ms 멈추면 첫 쪽부터 다시 — 그 전엔 부르지 않는다', async () => {
    const load = vi.fn(async () => page([], 0))
    await setup({ load })
    await type('kim')
    await wait(299)
    expect(load).toHaveBeenCalledTimes(1)
    await wait(1)
    expect(load).toHaveBeenCalledTimes(2)
    expect(lastQuery(load)).toMatchObject({ keyword: 'kim', page: 1 })
  })

  it('더 치면 지연을 다시 잰다', async () => {
    const load = vi.fn(async () => page([], 0))
    await setup({ load })
    await type('k')
    await wait(200)
    await type('ki')
    await wait(200)
    expect(load).toHaveBeenCalledTimes(1)
    await wait(100)
    expect(load).toHaveBeenCalledTimes(2)
    expect(lastQuery(load).keyword).toBe('ki')
  })

  it('Enter 는 바로 — 한글 조합 중 Enter 는 무시한다', async () => {
    const load = vi.fn(async () => page([], 0))
    await setup({ load })
    await type('김')
    pressEnter(true)
    await flushPromises()
    expect(load).toHaveBeenCalledTimes(1)
    pressEnter()
    await flushPromises()
    expect(load).toHaveBeenCalledTimes(2)
    expect(lastQuery(load).keyword).toBe('김')
    await wait(300)
    expect(load).toHaveBeenCalledTimes(2)
  })

  it('✕ 로 비우면 바로 — keyword 를 싣지 않는다', async () => {
    const load = vi.fn(async () => page([], 0))
    await setup({ load })
    await type('kim')
    await wait(300)
    expect(load).toHaveBeenCalledTimes(2)
    // clearable 의 ✕ 는 null 을 낸다
    wrapper!.findComponent(VTextField).vm.$emit('update:modelValue', null)
    await flushPromises()
    expect(load).toHaveBeenCalledTimes(3)
    expect(lastQuery(load)).not.toHaveProperty('keyword')
  })

  it('앞뒤 공백만 다르면 다시 부르지 않는다', async () => {
    const load = vi.fn(async () => page([], 0))
    await setup({ load })
    await type('kim')
    await wait(300)
    await type(' kim ')
    await wait(300)
    pressEnter()
    await flushPromises()
    expect(load).toHaveBeenCalledTimes(2)
  })

  it('🔴 팀이 바뀌면 남은 지연을 걷고 보이는 글자로 — 하위 팀 포함도 남는다', async () => {
    const load = vi.fn(async () => page([], 0))
    await setup({ load })
    await type('kim')
    await wrapper!.setProps({ teamNo: 3n })
    await flushPromises()
    expect(lastQuery(load)).toStrictEqual({
      teamNo: 3n,
      recursive: true,
      keyword: 'kim',
      page: 1,
      itemsPerPage: 100,
    })
    await wait(300)
    expect(load).toHaveBeenCalledTimes(2)
  })

  it('하위 팀 포함을 바꿔도 같다', async () => {
    const load = vi.fn(async () => page([], 0))
    await setup({ load })
    await type('lee')
    await wrapper!.find('input[name="recursive"]').setValue(false)
    await flushPromises()
    expect(lastQuery(load)).toMatchObject({ recursive: false, keyword: 'lee' })
    await wait(300)
    expect(load).toHaveBeenCalledTimes(2)
  })

  it('팀이 없으면 쳐도 부르지 않고, 팀을 고르면 그 글자로', async () => {
    const load = vi.fn(async () => page([], 0))
    await setup({ teamNo: null, load })
    await type('kim')
    await wait(300)
    expect(load).not.toHaveBeenCalled()
    await wrapper!.setProps({ teamNo: 2n })
    await flushPromises()
    expect(lastQuery(load)).toMatchObject({ teamNo: 2n, keyword: 'kim' })
  })

  it('🔴 검색 전에 보낸 늦은 응답은 버린다', async () => {
    const first = deferred<TeamUserPage<Member>>()
    const load = vi.fn((q: TeamUserQuery) =>
      q.keyword == null ? first.promise : Promise.resolve(page([member(1, '김민준')], 1)),
    )
    await setup({ load })
    await type('kim')
    await wait(300)
    expect(rowNames()).toEqual(['김민준'])
    first.resolve(page([member(2, '이서연')], 1))
    await flushPromises()
    expect(rowNames()).toEqual(['김민준'])
  })

  it('언마운트하면 남은 지연을 걷는다', async () => {
    const load = vi.fn(async () => page([], 0))
    await setup({ load })
    await type('kim')
    wrapper!.unmount()
    wrapper = null
    await wait(300)
    expect(load).toHaveBeenCalledTimes(1)
  })
})
```

`describe('TeamUserList — 고르기 · 슬롯', …)` 블록 **끝**(`#item 슬롯으로 행 모양을 바꾼다` 뒤)에 더한다:

```ts
const subtitles = () =>
  [...document.querySelectorAll('.v-list-item-subtitle')].map((e) => (e.textContent ?? '').trim())
const roles = () =>
  [...document.querySelectorAll('.team-user-list__role')].map((e) => (e.textContent ?? '').trim())

it('기본 행 — 이름 · 부제 「아이디 · 팀 이름」(하위 팀 포함일 때) · 오른쪽 역할', async () => {
  const load = vi.fn(async () =>
    page([{ ...member(1, '김민준', '팀장'), teamName: '강남지점' }, member(2, '이서연')], 2),
  )
  await setup({ load })
  expect(rowNames()).toEqual(['김민준', '이서연'])
  expect(subtitles()).toEqual(['user1 · 강남지점', 'user2'])
  expect(roles()).toEqual(['팀장', '사원'])
})

it('하위 팀 포함을 끄면 부제는 아이디만', async () => {
  const load = vi.fn(async () =>
    page([{ ...member(1, '김민준', '팀장'), teamName: '강남지점' }], 1),
  )
  await setup({ load })
  await wrapper!.find('input[name="recursive"]').setValue(false)
  await flushPromises()
  expect(subtitles()).toEqual(['user1'])
})

it('roleName 이 없으면 역할 칸이 없다', async () => {
  const load = vi.fn(async () => ({
    items: [{ userNo: 3n, userId: 'user3', userName: '박지훈' }],
    total: 1,
  }))
  await setup({ load })
  expect(subtitles()).toEqual(['user3'])
  expect(roles()).toEqual([])
})

it('🔴 #item 슬롯은 행 안쪽 전체(역할 포함)를 덮는다 — 역할이 두 번 보이지 않게', async () => {
  const load = vi.fn(async () => page([member(1, '김민준', '팀장')], 1))
  await setup(
    { load },
    { item: ({ item }: { item: Member }) => h('span', { class: 'custom' }, item.userName) },
  )
  expect(roles()).toEqual([])
  expect(subtitles()).toEqual([])
})

it('pick — 누를 때마다(같은 사람을 다시 눌러도)', async () => {
  const load = vi.fn(async () => page([member(1, '김민준'), member(2, '이서연')], 2))
  await setup({ load })
  const row = () =>
    [...document.querySelectorAll<HTMLElement>('.v-list-item')].find((e) =>
      (e.textContent ?? '').includes('이서연'),
    )!
  row().click()
  await flushPromises()
  row().click()
  await flushPromises()
  expect(wrapper!.emitted('pick')).toEqual([[2n], [2n]])
})
```

나머지 블록(`쪽 나눔` · `실패 · 경합 · reload`)은 그대로 둔다.

- [ ] **Step 2: 실패를 본다**

Run: `pnpm --filter @ssworks/admin-ui exec vitest run src/components/team/team-user-list.render.test.ts`
Expected: FAIL — 첫 요청이 `recursive: false`, 300ms 검색 · 기본 행 · `pick` 이 없다.

- [ ] **Step 3: 타입 · 문구를 바꾼다** — `team-user-list.ts` 를 통째로:

```ts
// TeamUserList 의 타입 · 기본 문구.
// 3i — 기본 문구를 공개 · 얼림(E1 · E3). 축 UX(2026-12-09) — 검색 단추를 없애고(searchButton) 기본 행 필드를 더했다.

/** 킷이 아는 최소 행 — 프로젝트 필드(직책 · 상태 …)는 `#item` 슬롯에서 쓴다 */
export interface TeamUserRow {
  userNo: bigint
  userId: string
  userName: string
  /** 하위 팀 포함일 때 기본 행 부제에(「아이디 · 팀 이름」) */
  teamName?: string | null
  /** 기본 행 오른쪽 작은 글자 */
  roleName?: string | null
}

export interface TeamUserQuery {
  teamNo: bigint
  recursive: boolean
  /** 칸에 보이는 글자(앞뒤 공백 제거) — 멈추거나 Enter · ✕ 에 옮긴다(축 UX 스펙 A12). 비었으면 싣지 않는다 */
  keyword?: string
  page: number
  itemsPerPage: number
}

export interface TeamUserPage<R> {
  items: readonly R[]
  total: number | bigint
}

export interface TeamUserListMessages {
  searchLabel: string
  recursiveLabel: string
  noTeam: string
  empty: string
  emptyFiltered: string
  total: (total: number) => string
  loadMore: (rest: number) => string
  loadMoreFailed: string
  forbidden: string
  loadFailed: string
  retry: string
}

/** 기본 문구 — 공개(3i E1). 🔴 얼린다(E3) — 앱이 펼쳐 일부만 덮는다 */
export const DEFAULT_TEAM_USER_LIST_MESSAGES: Readonly<TeamUserListMessages> =
  Object.freeze<TeamUserListMessages>({
    // 🔴 "ID 검색" 이다 — hangang 서버 스키마에 이름 검색이 없고 넘겨도 조용히 무시된다. 이름 검색을 지원하는 서버만
    //    `messages.searchLabel` 을 바꾼다(hangang 이 남긴 경고).
    searchLabel: 'ID 검색',
    recursiveLabel: '하위 팀 포함',
    noTeam: '팀을 고르면 인원이 보입니다.',
    empty: '인원이 없습니다.',
    emptyFiltered: '맞는 인원이 없습니다.',
    total: (total) => `총 ${total}명`,
    loadMore: (rest) => `더 불러오기(${rest}명 남음)`,
    loadMoreFailed: '더 불러오지 못했습니다.',
    forbidden: '이 팀의 인원을 볼 권한이 없습니다. 권한을 가진 관리자에게 요청하세요.',
    loadFailed: '인원을 불러오지 못했습니다.',
    retry: '다시 시도',
  })
```

- [ ] **Step 4: 컴포넌트를 바꾼다** — `TeamUserList.vue` 를 통째로:

```vue
<script setup lang="ts" generic="R extends TeamUserRow">
  import { computed, nextTick, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
  import {
    VAlert,
    VBtn,
    VList,
    VListItem,
    VListItemSubtitle,
    VListItemTitle,
    VProgressLinear,
    VSwitch,
    VTextField,
  } from 'vuetify/components'
  import { ApiError } from '../../api/error.js'
  import { ADMIN_LIST_MAX_PAGE_SIZE } from '../table/data-table.js'
  import PanelLayout from '../ui/PanelLayout.vue'
  import {
    DEFAULT_TEAM_USER_LIST_MESSAGES,
    type TeamUserListMessages,
    type TeamUserPage,
    type TeamUserQuery,
    type TeamUserRow,
  } from './team-user-list.js'

  // 팀 화면 2열 — 트리에서 고른 팀의 인원 목록. 읽기 전용 선택기다(편집 진입점은 3열 하나 — hangang).
  //
  // 정본: ssworks-axion-admin packages/frontend/src/components/team/TeamMemberList.vue(검색 칸 아래 스위치 · 기본 켜짐 ·
  //       돋보기 · ✕ · 부제 「아이디 · 팀 이름」 · 오른쪽 역할 · pick — 2026-12-09 사용자 결정: 팀 UX 정본은 axion)
  //       + hangang-home apps/admin/src/components/org/TeamUserList.vue(조회 어댑터 경계 · 응답 경합 · 팀 없으면 조회 안 함)
  // 바꾼 점:
  //  - API 직접 호출을 `load(query)` 어댑터로, 고정 행 모양을 `#item` 슬롯으로, "사용자 추가" 버튼을 `#bottom` 슬롯으로(3d ⑧ L1).
  //  - axion 은 받은 100명을 화면에서 걸렀다 — 서버 검색으로 바꿨다(쪽 나눔과 맞게). 칸에 **보이는** 글자로 300ms 멈추면 ·
  //    Enter · ✕ 에 첫 쪽부터 다시 부른다(축 UX 스펙 A12). 검색 단추 · form 은 없다.
  //  - 100명 절단 안내 대신 쪽 나눔 — 목록 끝의 "더 불러오기" 버튼이 화면에 들어오면 저절로 눌린다(3d D16).
  //
  // 🔴 응답 경합 — 첫 쪽 · 다음 쪽 · reload · 검색이 같은 순번을 탄다. 팀을 빨리 바꾸면 먼저 보낸 느린 응답이 나중 팀의
  //    목록을 덮거나 끝에 붙는다(hangang).
  // 🔴 `recursive` 는 `teamNo` 와 짝이다 — 단독이면 서버가 둘 다 안 건다. 그래서 팀이 없으면 조회하지 않는다(hangang).

  const props = withDefaults(
    defineProps<{
      teamNo: bigint | null
      /** 메서드 꼴(bivariant) */
      load(query: TeamUserQuery): Promise<TeamUserPage<R>>
      pageSize?: number
      messages?: Partial<TeamUserListMessages>
    }>(),
    { pageSize: ADMIN_LIST_MAX_PAGE_SIZE, messages: () => ({}) },
  )

  const selected = defineModel<bigint | null>({ default: null })

  const emit = defineEmits<{
    /** 사람을 누를 때마다(같은 사람을 다시 눌러도) — 좁은 화면 칸 넘기기용 */
    pick: [userNo: bigint]
  }>()

  defineSlots<{
    /** 🔴 행 안쪽 전체(기본 행의 역할 포함)를 덮는다 */
    item?(props: { item: R; selected: boolean }): unknown
    bottom?(): unknown
  }>()

  const text = computed<TeamUserListMessages>(() => ({
    ...DEFAULT_TEAM_USER_LIST_MESSAGES,
    ...props.messages,
  }))

  /** 멈춘 뒤 부르기까지 — axion 에는 없다(화면 거르기). 서버 검색이라 한 글자마다 부르지 않게 */
  const SEARCH_DELAY_MS = 300

  /** 칸에 보이는 글자. clearable 의 ✕ 는 null 을 낸다 */
  const keywordInput = ref<string | null>('')
  /** 🔴 지금 목록을 부른 검색어 — 칸의 글자는 멈추거나 Enter · ✕ 에 여기로 옮긴다(A12) */
  const applied = ref('')
  /** 하위 팀 포함 — 기본 켜짐(axion · 축 UX 스펙 U1) */
  const recursive = ref(true)
  const items = shallowRef<R[]>([])
  const total = ref(0)
  const page = ref(0)
  const done = ref(true)
  const loading = ref(false)
  const loadingMore = ref(false)
  const failure = ref<'forbidden' | 'failed' | null>(null)
  /** 다음 쪽 실패 — 다시 시도를 누를 때까지 자동 불러오기를 멈춘다(실패 → 다시 보임 → 또 실패의 반복을 막는다) */
  const moreFailed = ref(false)
  let seq = 0
  let searchTimer: ReturnType<typeof setTimeout> | null = null

  function query(nextPage: number, teamNo: bigint): TeamUserQuery {
    const result: TeamUserQuery = {
      teamNo,
      recursive: recursive.value,
      page: nextPage,
      itemsPerPage: props.pageSize,
    }
    if (applied.value !== '') result.keyword = applied.value
    return result
  }

  /** 🔴 목록 위에 직접 보이므로 처리됨으로 표시한다 — 전역 토스트와 두 번 알리지 않는다(3a 규약) */
  function classify(error: unknown): 'forbidden' | 'failed' {
    if (error instanceof ApiError) {
      error.handled = true
      if (error.status === 403) return 'forbidden'
    }
    return 'failed'
  }

  /** 쪽 사이에 명단이 바뀌어 같은 사람이 다시 오면 버린다 */
  function append(current: readonly R[], incoming: readonly R[]): R[] {
    const seen = new Set(current.map((row) => row.userNo))
    const fresh = incoming.filter((row) => {
      if (seen.has(row.userNo)) return false
      seen.add(row.userNo)
      return true
    })
    return [...current, ...fresh]
  }

  function settle(result: TeamUserPage<R>, nextItems: R[], nextPage: number): void {
    items.value = nextItems
    total.value = Number(result.total)
    page.value = nextPage
    // 서버 total 이 틀려도 끝없이 부르지 않게 — 덜 찬 쪽이 오면 끝이다
    done.value = nextItems.length >= total.value || result.items.length < props.pageSize
  }

  async function loadFirst(): Promise<void> {
    const teamNo = props.teamNo
    const mine = ++seq
    loadingMore.value = false
    moreFailed.value = false
    failure.value = null
    if (teamNo == null) {
      items.value = []
      total.value = 0
      page.value = 0
      done.value = true
      loading.value = false
      return
    }
    loading.value = true
    try {
      const result = await props.load(query(1, teamNo))
      if (mine !== seq) return
      settle(result, append([], result.items), 1)
      // 관찰은 교차가 바뀔 때만 알린다 — 다시 불러온 뒤 끝 버튼이 그대로 보이면 이어서 부르도록
      void nextTick(rearm)
    } catch (error) {
      if (mine !== seq) return
      items.value = []
      total.value = 0
      page.value = 0
      done.value = true
      failure.value = classify(error)
    } finally {
      if (mine === seq) loading.value = false
    }
  }

  async function loadMore(): Promise<void> {
    const teamNo = props.teamNo
    if (teamNo == null || done.value || loading.value || loadingMore.value || moreFailed.value)
      return
    const mine = seq
    loadingMore.value = true
    try {
      const result = await props.load(query(page.value + 1, teamNo))
      if (mine !== seq) return
      settle(result, append(items.value, result.items), page.value + 1)
      rearm()
    } catch (error) {
      if (mine !== seq) return
      moreFailed.value = true
      classify(error)
    } finally {
      if (mine === seq) loadingMore.value = false
    }
  }

  function retryMore(): void {
    moreFailed.value = false
    void loadMore()
  }

  // ── 검색(A12) ─────────────────────────────────────────────────────

  const visibleKeyword = (): string => (keywordInput.value ?? '').trim()

  function clearSearchTimer(): void {
    if (searchTimer != null) clearTimeout(searchTimer)
    searchTimer = null
  }

  /** 보이는 글자로 바로 — 같은 글자면 다시 부르지 않는다 */
  function searchNow(): void {
    clearSearchTimer()
    const next = visibleKeyword()
    if (next === applied.value) return
    applied.value = next
    if (props.teamNo != null) void loadFirst()
  }

  function onKeywordInput(value: string | null): void {
    keywordInput.value = value
    clearSearchTimer()
    // ✕ · 다 지움은 바로, 치는 중이면 멈출 때까지. 한글 조합 중에도 입력마다 지연을 다시 건다 — 따로 막지 않는다
    if (visibleKeyword() === '') searchNow()
    else searchTimer = setTimeout(searchNow, SEARCH_DELAY_MS)
  }

  function onEnter(event: KeyboardEvent): void {
    // 한글 조합을 끝내는 Enter — 조합 중 입력이 이미 지연을 걸었다
    if (event.isComposing) return
    searchNow()
  }

  /** 팀 · 하위 포함이 바뀔 때 — 남은 지연을 걷고 보이는 글자로(부르기는 그 watch 가 한다) */
  function syncKeyword(): void {
    clearSearchTimer()
    applied.value = visibleKeyword()
  }

  function select(row: R): void {
    selected.value = row.userNo
    emit('pick', row.userNo)
  }

  /** 기본 행 부제 — 하위 팀 포함이면 어느 팀 사람인지 함께 */
  const subtitleOf = (row: R): string =>
    recursive.value && row.teamName ? `${row.userId} · ${row.teamName}` : row.userId

  watch(
    () => props.teamNo,
    (next, previous) => {
      // 팀이 실제로 바뀌면 고른 사람을 걷는다 — 다른 팀 사람을 3열에 남기지 않는다(첫 마운트는 제외 — hangang)
      const changed = previous !== undefined && next !== previous
      if (changed && selected.value != null) selected.value = null
      // 앞 팀의 행을 남기면 새 목록이 오기 전에 다른 팀 사람을 고를 수 있다
      if (changed) {
        items.value = []
        total.value = 0
        page.value = 0
      }
      syncKeyword()
      void loadFirst()
    },
    { immediate: true },
  )

  watch(recursive, () => {
    syncKeyword()
    void loadFirst()
  })

  // ── 스크롤하면 더 ─────────────────────────────────────────────────

  const sentinel = ref<HTMLElement | null>(null)
  let observer: IntersectionObserver | null = null

  /** 붙인 뒤에도 끝이 화면 안이면 이어서 부르도록 다시 관찰한다 — 관찰은 교차가 "바뀔 때" 만 알린다 */
  function rearm(): void {
    const el = sentinel.value
    if (observer == null || el == null) return
    observer.unobserve(el)
    observer.observe(el)
  }

  watch(
    sentinel,
    (el) => {
      observer?.disconnect()
      observer = null
      if (el == null || typeof IntersectionObserver === 'undefined') return
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) void loadMore()
        },
        { root: el.closest('.panel-layout__content-inner'), rootMargin: '0px 0px 120px 0px' },
      )
      observer.observe(el)
    },
    { flush: 'post' },
  )

  onBeforeUnmount(() => {
    clearSearchTimer()
    observer?.disconnect()
    observer = null
  })

  defineExpose({ reload: loadFirst })
</script>

<template>
  <PanelLayout class="team-user-list" scrollable>
    <template #top>
      <div class="team-user-list__top">
        <VTextField
          autocomplete="off"
          clearable
          density="compact"
          hide-details
          :label="text.searchLabel"
          :model-value="keywordInput"
          name="userId"
          prepend-inner-icon="mdi-magnify"
          variant="outlined"
          @keydown.enter="onEnter"
          @update:model-value="onKeywordInput"
        />
        <VSwitch
          v-model="recursive"
          color="primary"
          density="compact"
          :disabled="teamNo == null"
          hide-details
          :label="text.recursiveLabel"
          name="recursive"
        />
        <VAlert v-if="failure === 'forbidden'" density="compact" type="error" variant="tonal">
          {{ text.forbidden }}
        </VAlert>
        <VAlert v-else-if="failure === 'failed'" density="compact" type="error" variant="tonal">
          {{ text.loadFailed }}
          <template #append>
            <VBtn size="small" variant="text" @click="loadFirst">{{ text.retry }}</VBtn>
          </template>
        </VAlert>
        <p v-else-if="teamNo != null && total > 0" class="team-user-list__total">
          {{ text.total(total) }}
        </p>
      </div>
      <VProgressLinear v-if="loading" color="primary" indeterminate />
    </template>

    <p v-if="teamNo == null" class="team-user-list__empty">{{ text.noTeam }}</p>
    <p v-else-if="items.length === 0 && !loading && failure == null" class="team-user-list__empty">
      {{ applied === '' ? text.empty : text.emptyFiltered }}
    </p>
    <template v-else-if="items.length > 0">
      <VList class="team-user-list__list" density="compact">
        <VListItem
          v-for="row in items"
          :key="String(row.userNo)"
          :active="row.userNo === selected"
          color="primary"
          @click="select(row)"
        >
          <slot name="item" :item="row" :selected="row.userNo === selected">
            <!-- 🔴 역할은 #append 가 아니라 여기(슬롯 대체 내용) — #item 을 주면 역할까지 덮여 두 번 보이지 않는다 -->
            <div class="team-user-list__row">
              <div class="team-user-list__who">
                <VListItemTitle>{{ row.userName }}</VListItemTitle>
                <VListItemSubtitle>{{ subtitleOf(row) }}</VListItemSubtitle>
              </div>
              <span v-if="row.roleName" class="team-user-list__role">{{ row.roleName }}</span>
            </div>
          </slot>
        </VListItem>
      </VList>
      <div v-if="!done && failure == null" ref="sentinel" class="team-user-list__more">
        <VAlert v-if="moreFailed" density="compact" type="error" variant="tonal">
          {{ text.loadMoreFailed }}
          <template #append>
            <VBtn size="small" variant="text" @click="retryMore">{{ text.retry }}</VBtn>
          </template>
        </VAlert>
        <VBtn
          v-else
          block
          :disabled="loadingMore"
          :loading="loadingMore"
          variant="tonal"
          @click="loadMore"
        >
          {{ text.loadMore(Math.max(0, total - items.length)) }}
        </VBtn>
      </div>
    </template>

    <template #bottom>
      <slot name="bottom" />
    </template>
  </PanelLayout>
</template>

<style scoped>
  .team-user-list__top {
    display: grid;
    gap: 4px;
    padding: 12px 12px 8px;
  }

  .team-user-list__total {
    margin: 0;
    font-size: 0.8125rem;
    font-variant-numeric: tabular-nums;
    color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  }

  .team-user-list__empty {
    padding: 32px 16px;
    margin: 0;
    font-size: 0.875rem;
    color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
    text-align: center;
  }

  /*
   * 🔴 스크롤은 목록 칸(PanelLayout 안쪽 — 관찰 기준) 한 곳에서. VList 는 Vuetify 기본 overflow: auto 라, 세로 flex 인
   *    목록 칸 안에서 줄어들면 스스로 스크롤 상자가 되고 아래 "더 불러오기" 가 처음부터 보인다 — 스크롤하기 전에 다음
   *    쪽을 끝까지 다 부른다(3d 스펙 §11 R14, 브라우저 확인 T14: 높이 471px 에 내용 6256px).
   */
  .team-user-list__list {
    flex: none;
    overflow: visible;
  }

  /* 기본 행 — axion TeamMemberList: 이름 · 부제 왼쪽, 역할 오른쪽 작은 글자 */
  .team-user-list__row {
    display: flex;
    gap: 8px;
    align-items: center;
  }

  .team-user-list__who {
    flex: 1;
    min-width: 0;
  }

  .team-user-list__role {
    flex: none;
    font-size: 0.75rem;
    color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  }

  .team-user-list__more {
    padding: 8px 12px 16px;
  }
</style>
```

- [ ] **Step 5: 통과를 본다**

Run: `pnpm --filter @ssworks/admin-ui exec vitest run src/components/team/team-user-list.render.test.ts`
Expected: PASS.

> `pressEnter(true)` 가 걸러지지 않으면(happy-dom `KeyboardEvent` 가 `isComposing` 을 받지 않으면) 시험의 이벤트에 `Object.defineProperty(event, 'isComposing', { value: true })` 를 더한다 — 구현을 바꾸지 않는다.

Run: `git grep -n searchButton -- packages`
Expected: `CHANGELOG.md` 의 옛 기록 말고는 없다(남은 소스 · README 가 있으면 지운다 — README 의 새 설명은 Task 8).

Run: `pnpm --filter @ssworks/admin-ui typecheck && pnpm exec eslint packages/admin-ui/src/components/team`
Expected: exit 0.

- [ ] **Step 6: 커밋**

```bash
git add packages/admin-ui/src/components/team/team-user-list.ts packages/admin-ui/src/components/team/TeamUserList.vue packages/admin-ui/src/components/team/team-user-list.render.test.ts
git commit -m "feat(admin-ui): TeamUserList 치는 대로 검색 · 하위 팀 포함 기본 켜짐 · 기본 행 · pick

- 검색 단추 · form 을 없앴다(messages.searchButton 없앰). 보이는 글자로 300ms 멈추면 · Enter · ✕ 에 첫 쪽부터(A12)
- 같은 글자면 다시 부르지 않고, 팀 · 하위 포함이 바뀌면 남은 지연을 걷고 보이는 글자로. 언마운트에 타이머 정리
- 하위 팀 포함은 VSwitch, 기본 켜짐(axion)
- 기본 행: 부제 「아이디 · 팀 이름」(하위 포함일 때) · 오른쪽 역할 — TeamUserRow.teamName · roleName(선택)
- pick 이벤트 — 누를 때마다

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 7: 좁은 화면 — `useCompact` · `useCompactPane` · `CompactBackBar` · 레이아웃 `compact` (모델: `sonnet`)

스펙 §4-6 · §4-2-1 #9 · §4-5 #5 · A13 · A14. 판정은 페이지 한 곳(`useCompact`) → `ColumnLayout` `compact` prop → provide → `ColumnPane` · `PanelLayout` · `TeamTree` · `TeamUserList` 가 inject. provide 가 없으면 넓은 화면(false) — 기존 사용처는 바뀌지 않는다.

**Files:**

- Create: `packages/admin-ui/src/components/ui/column-layout.ts`(provide 키 — 내보내지 않는다)
- Create: `packages/admin-ui/src/components/ui/CompactBackBar.vue`
- Create: `packages/admin-ui/src/composables/useCompact.ts` · `useCompact.test.ts`
- Create: `packages/admin-ui/src/composables/useCompactPane.ts` · `useCompactPane.test.ts`
- Modify: `packages/admin-ui/src/components/ui/{ColumnLayout,ColumnPane,PanelLayout}.vue` · `layout.render.test.ts`
- Modify: `packages/admin-ui/src/components/team/TeamTree.vue` · `team-tree.render.test.ts`
- Modify: `packages/admin-ui/src/components/team/TeamUserList.vue` · `team-user-list.render.test.ts`
- Modify: `packages/admin-ui/src/test/setup.ts`(가짜 관찰자가 `root` 를 기록)
- Modify: `packages/admin-ui/src/index.ts`

- [ ] **Step 1: `useCompactPane` 시험을 쓴다** — `src/composables/useCompactPane.test.ts`:

```ts
// @vitest-environment happy-dom
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'
import {
  parentPane,
  resolvePane,
  useCompactPane,
  type CompactPaneController,
} from './useCompactPane.js'

// 정본: ssworks-axion-admin packages/frontend/src/composables/useCompactPane.spec.ts(resolvePane · parentPane · 직전 기록) +
//       open · back 을 실제 라우터(메모리 history)로 잰다.

const STEPS = ['tree', 'members', 'user'] as const
type Step = (typeof STEPS)[number]
const only =
  (...ok: Step[]) =>
  (step: Step) =>
    ok.includes(step)

describe('resolvePane', () => {
  it('없는 값 · 배열 · undefined · 첫 칸은 첫 칸', () => {
    expect(resolvePane(STEPS, 'nope', only('members', 'user'))).toBe('tree')
    expect(resolvePane(STEPS, ['user'], only('members', 'user'))).toBe('tree')
    expect(resolvePane(STEPS, undefined, only('members', 'user'))).toBe('tree')
    expect(resolvePane(STEPS, 'tree', only())).toBe('tree')
  })

  it('닿을 수 없는 칸은 가장 가까운 앞 칸', () => {
    expect(resolvePane(STEPS, 'user', only('members'))).toBe('members')
    expect(resolvePane(STEPS, 'user', only())).toBe('tree')
    expect(resolvePane(STEPS, 'user', only('members', 'user'))).toBe('user')
  })
})

describe('parentPane', () => {
  it('앞 칸 — 첫 칸이면 null', () => {
    expect(parentPane(STEPS, 'user')).toBe('members')
    expect(parentPane(STEPS, 'members')).toBe('tree')
    expect(parentPane(STEPS, 'tree')).toBeNull()
  })
})

let wrapper: VueWrapper | null = null

afterEach(() => {
  wrapper?.unmount()
  wrapper = null
  vi.restoreAllMocks()
})

async function setup(
  initial: string,
  options: { compact?: boolean; reachable?: (step: Step) => boolean; queryKey?: string } = {},
) {
  const compact = ref(options.compact ?? true)
  let pane!: CompactPaneController<Step>
  const Page = defineComponent({
    setup() {
      pane = useCompactPane({
        steps: STEPS,
        reachable: options.reachable ?? (() => true),
        compact,
        ...(options.queryKey == null ? {} : { queryKey: options.queryKey }),
      })
      return () => h('div', pane.pane.value)
    },
  })
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/teams', component: Page }],
  })
  await router.push(initial)
  await router.isReady()
  wrapper = mount(defineComponent({ render: () => h(RouterView) }), {
    global: { plugins: [router] },
  })
  await flushPromises()
  return { pane, router, compact }
}

/** 메모리 history 의 state 는 평범한 객체다 — 브라우저 history 가 기록하는 「직전 주소」 를 심는다 */
const setHistoryBack = (router: { options: { history: { state: object } } }, back: string | null) =>
  Object.assign(router.options.history.state, { back })

describe('useCompactPane', () => {
  it('좁은 화면이 아니면 모든 칸이 보이고 open 은 아무것도 하지 않는다', async () => {
    const { pane, router } = await setup('/teams', { compact: false })
    const push = vi.spyOn(router, 'push')
    expect(STEPS.every((step) => pane.isVisible(step))).toBe(true)
    await pane.open('members')
    expect(push).not.toHaveBeenCalled()
  })

  it('좁은 화면 — 쿼리의 칸 하나만 보인다', async () => {
    const { pane } = await setup('/teams?pane=members')
    expect(pane.pane.value).toBe('members')
    expect(STEPS.filter((step) => pane.isVisible(step))).toEqual(['members'])
  })

  it('닿을 수 없는 칸이 쿼리에 있으면 앞 칸이 보인다', async () => {
    const { pane } = await setup('/teams?pane=user', { reachable: only('members') })
    expect(pane.pane.value).toBe('members')
  })

  it('open — 칸을 쿼리에 싣고 push(다른 쿼리는 그대로), 첫 칸이면 키를 지운다', async () => {
    const { pane, router } = await setup('/teams?team=5')
    await pane.open('members')
    expect(router.currentRoute.value.fullPath).toBe('/teams?team=5&pane=members')
    expect(pane.pane.value).toBe('members')
    await pane.open('tree')
    expect(router.currentRoute.value.fullPath).toBe('/teams?team=5')
  })

  it('지금 칸을 다시 open 하면 기록을 쌓지 않는다', async () => {
    const { pane, router } = await setup('/teams?pane=members')
    const push = vi.spyOn(router, 'push')
    await pane.open('members')
    expect(push).not.toHaveBeenCalled()
  })

  it('queryKey 를 바꿀 수 있다', async () => {
    const { pane, router } = await setup('/teams', { queryKey: 'col' })
    await pane.open('user')
    expect(router.currentRoute.value.fullPath).toBe('/teams?col=user')
  })

  it('🔴 back — 직전 기록이 부모 칸이면 router.back()', async () => {
    const { pane, router } = await setup('/teams?pane=user')
    setHistoryBack(router, '/teams?pane=members')
    const back = vi.spyOn(router, 'back').mockImplementation(() => {})
    const replace = vi.spyOn(router, 'replace')
    await pane.back()
    expect(back).toHaveBeenCalledTimes(1)
    expect(replace).not.toHaveBeenCalled()
  })

  it('🔴 back — 직전 기록이 다른 곳(링크로 바로 들어옴)이면 replace — 앱 밖으로 나가지 않게', async () => {
    const { pane, router } = await setup('/teams?pane=user')
    setHistoryBack(router, '/dashboard')
    const back = vi.spyOn(router, 'back')
    await pane.back()
    expect(back).not.toHaveBeenCalled()
    expect(router.currentRoute.value.fullPath).toBe('/teams?pane=members')
  })

  it('back — 둘째 칸에서는 첫 칸(키 없음)으로, 첫 칸이면 아무것도 하지 않는다', async () => {
    const { pane, router } = await setup('/teams?pane=members')
    setHistoryBack(router, null)
    await pane.back()
    expect(router.currentRoute.value.fullPath).toBe('/teams')
    const replace = vi.spyOn(router, 'replace')
    await pane.back()
    expect(replace).not.toHaveBeenCalled()
  })
})
```

- [ ] **Step 2: `useCompact` 시험을 쓴다** — `src/composables/useCompact.test.ts`:

```ts
// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, type ComputedRef } from 'vue'
import { createAdminVuetify, type AdminVuetifyOptions } from '../vuetify/createAdminVuetify.js'
import { useCompact, type CompactBreakpoint } from './useCompact.js'

// 🔴 Vuetify 는 인스턴스를 만들 때 창 폭을 읽는다 — 폭을 먼저 정하고 새 인스턴스를 만든다(shell.render.test 와 같다).

const originalWidth = window.innerWidth

afterEach(() => {
  window.innerWidth = originalWidth
})

function measure(width: number, below?: CompactBreakpoint, options: AdminVuetifyOptions = {}) {
  window.innerWidth = width
  let compact!: ComputedRef<boolean>
  mount(
    defineComponent({
      setup() {
        compact = below == null ? useCompact() : useCompact(below)
        return () => h('div')
      },
    }),
    { global: { plugins: [createAdminVuetify(options)] } },
  )
  return compact
}

describe('useCompact', () => {
  it.each([
    [839, undefined, true],
    [840, undefined, false],
    [599, 'sm', true],
    [600, 'sm', false],
    [1144, 'lg', true],
    [1145, 'lg', false],
  ] as const)('창 폭 %i · below %s → %s(Vuetify 기본 문턱)', (width, below, expected) => {
    expect(measure(width, below).value).toBe(expected)
  })

  it('소비자의 breakpoint 설정을 따른다', () => {
    expect(measure(1200, 'lg', { display: { thresholds: { lg: 1300 } } }).value).toBe(true)
  })

  it('창 폭이 바뀌면 따라간다', () => {
    const compact = measure(1200, 'lg')
    expect(compact.value).toBe(false)
    window.innerWidth = 1000
    window.dispatchEvent(new Event('resize'))
    expect(compact.value).toBe(true)
  })
})
```

> 마지막 시험이 `resize` 로 바뀌지 않으면(Vuetify 가 리스너를 마운트 뒤에 다는 경우) 플러그인 인스턴스를 변수로 받아 `vuetify.display.update()` 를 부른다 — 재는 뜻(창 폭을 따라간다)은 같다.

- [ ] **Step 3: 레이아웃 시험을 더한다** — `src/components/ui/layout.render.test.ts`.

import 를 이렇게 바꾼다:

```ts
// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { h } from 'vue'
import { buttonByText, vuetify } from '../../test/setup.js'
import CardLayout from './CardLayout.vue'
import ColumnLayout from './ColumnLayout.vue'
import ColumnPane from './ColumnPane.vue'
import CompactBackBar from './CompactBackBar.vue'
import PanelLayout from './PanelLayout.vue'
```

파일 끝에 붙인다:

```ts
describe('좁은 화면(compact)', () => {
  /** ColumnLayout > ColumnPane(폭 240) > PanelLayout(scrollable) — 실제 팀 화면 꼴 */
  const mountColumns = (compact: boolean) =>
    mount(ColumnLayout, {
      global,
      props: { compact, divider: true },
      slots: {
        default: () =>
          h(ColumnPane, { width: '240px', scrollable: true }, () =>
            h(PanelLayout, { scrollable: true }),
          ),
      },
    })

  it('ColumnLayout — 기본 꺼짐, 켜면 수식 클래스', () => {
    expect(mountColumns(false).get('.column-layout').classes()).not.toContain(
      'column-layout--compact',
    )
    expect(mountColumns(true).get('.column-layout').classes()).toContain('column-layout--compact')
  })

  it('🔴 켜면 안의 ColumnPane · PanelLayout 이 정적 흐름 클래스를 받고 ColumnPane 은 폭을 버린다(A13 · A14)', () => {
    const w = mountColumns(true)
    expect(w.get('.column-pane').classes()).toContain('column-pane--compact')
    expect(w.get('.column-pane').attributes('style') ?? '').not.toContain('flex-basis')
    expect(w.get('.panel-layout').classes()).toContain('panel-layout--compact')
  })

  it('꺼져 있으면 지금 모양 그대로 — ColumnPane 폭 · 클래스 없음', () => {
    const w = mountColumns(false)
    expect(w.get('.column-pane').classes()).not.toContain('column-pane--compact')
    expect(w.get('.column-pane').attributes('style')).toContain('flex-basis: 240px')
    expect(w.get('.panel-layout').classes()).not.toContain('panel-layout--compact')
  })

  it('prop 을 바꾸면 안쪽도 따라간다(provide 는 반응형)', async () => {
    const w = mountColumns(false)
    await w.setProps({ compact: true })
    expect(w.get('.column-pane').classes()).toContain('column-pane--compact')
    expect(w.get('.panel-layout').classes()).toContain('panel-layout--compact')
  })

  it('ColumnLayout 밖에서 쓰면 넓은 화면이다 — 기존 사용처는 바뀌지 않는다', () => {
    expect(mount(PanelLayout, { global }).get('.panel-layout').classes()).not.toContain(
      'panel-layout--compact',
    )
    expect(mount(ColumnPane, { global }).get('.column-pane').classes()).not.toContain(
      'column-pane--compact',
    )
  })
})

describe('CompactBackBar', () => {
  it('label 단추 — 누르면 back', async () => {
    const w = mount(CompactBackBar, {
      global,
      props: { label: '팀 목록' },
      attachTo: document.body,
    })
    const button = buttonByText('팀 목록')!
    expect(button.querySelector('.mdi-arrow-left')).not.toBeNull()
    button.click()
    expect(w.emitted('back')).toHaveLength(1)
    w.unmount()
  })
})
```

- [ ] **Step 4: 실패를 본다**

Run: `pnpm --filter @ssworks/admin-ui exec vitest run src/composables/useCompact.test.ts src/composables/useCompactPane.test.ts src/components/ui/layout.render.test.ts`
Expected: FAIL — 모듈 · `CompactBackBar` 가 없고 `compact` 클래스가 없다.

- [ ] **Step 5: provide 키를 만든다** — `src/components/ui/column-layout.ts`:

```ts
import { computed, inject, type ComputedRef, type InjectionKey } from 'vue'

// 좁은 화면 판정을 `ColumnLayout` 에서 안쪽으로 내려 주는 키 — 판정은 페이지 한 곳이다(축 UX 스펙 A13).
//
// 정본: ssworks-axion-admin packages/frontend/src/composables/useCompact.ts(`COMPACT_KEY` · `useInheritedCompact`)
// 바꾼 점: provide 가 없으면 스스로 재지 않고 넓은 화면(false)이다 — `ColumnLayout` 밖의 기존 사용처는 바뀌지 않는다.
//          공개하지 않는다(소비자는 `ColumnLayout` 의 `compact` prop 만 쓴다).

export const COLUMN_LAYOUT_COMPACT: InjectionKey<ComputedRef<boolean>> = Symbol(
  'admin-ui:column-layout-compact',
)

/** 🔴 setup 안에서 부른다 */
export function injectCompact(): ComputedRef<boolean> {
  return inject(COLUMN_LAYOUT_COMPACT, null) ?? computed(() => false)
}
```

- [ ] **Step 6: 레이아웃 셋을 고친다**

`ColumnLayout.vue` 를 통째로:

```vue
<script setup lang="ts">
  import { computed, provide } from 'vue'
  import { COLUMN_LAYOUT_COMPACT } from './column-layout.js'

  // 정본: hangang-home apps/admin/src/components/ui/ColumnLayout.vue + crm-v5 의 `divider` prop
  //       + ssworks-axion-admin packages/frontend/src/components/ui/column-layout/ColumnLayout.vue(좁은 화면 세로 쌓기)
  //
  // hangang 은 사용처 0건을 근거로 `divider` 를 뺐지만 패키지는 옵션으로 둔다 — 기본값이
  // false 라 안 쓰면 아무 영향이 없고, 필요한 프로젝트가 다섯 줄을 다시 들여오는 일이 없어진다.
  //
  // `compact` — axion 은 이 컴포넌트와 페이지가 각자 창 폭을 쟀다. 여기서는 페이지가 `useCompact()` 로 센 값을 받아
  // 안쪽(`ColumnPane` · `PanelLayout` · 팀 화면)에 provide 한다 — 판정은 한 곳(축 UX 스펙 A13).
  //
  // 🔴 `PanelLayout` 과 같은 전제다 — 부모가 definite height 를 줘야 한다(좁은 화면은 높이 auto 라 예외).
  const props = withDefaults(
    defineProps<{
      gap?: string
      /** 이웃한 `ColumnPane` 사이에 세로 구분선을 긋는다. */
      divider?: boolean
      /** 좁은 화면 — 세로로 쌓고 높이를 내용에 맡긴다. 안쪽에 provide 한다 */
      compact?: boolean
    }>(),
    { gap: '0', divider: false, compact: false },
  )

  provide(
    COLUMN_LAYOUT_COMPACT,
    computed(() => props.compact),
  )
</script>

<template>
  <div
    class="column-layout"
    :class="{ 'column-layout--divider': divider, 'column-layout--compact': compact }"
    :style="{ gap }"
  >
    <slot />
  </div>
</template>

<style scoped>
  .column-layout {
    display: flex;
    flex-direction: row;
    height: 100%;
    width: 100%;
  }

  .column-layout--divider :deep(.column-pane + .column-pane) {
    border-left: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  }

  /* 좁은 화면 — 세로로 쌓고 페이지 흐름에 맡긴다(gap 은 세로 간격이 된다). 세로선은 지운다(axion) */
  .column-layout--compact {
    flex-direction: column;
    height: auto;
  }

  .column-layout--compact.column-layout--divider :deep(.column-pane + .column-pane) {
    border-left: 0;
  }
</style>
```

`ColumnPane.vue` — `<script setup>` 의 import 아래에 더하고 템플릿 · CSS 를 바꾼다:

```ts
import { VCard } from 'vuetify/components'
import { injectCompact } from './column-layout.js'

const props = withDefaults(
  defineProps<{
    width?: string
    scrollable?: boolean
  }>(),
  { width: undefined, scrollable: false },
)

/** 좁은 화면이면 `width` 를 버리고 높이를 내용에 맡긴다(축 UX 스펙 A14 — axion) */
const compact = injectCompact()
```

```vue
  <VCard
    class="column-pane"
    :class="{
      'column-pane--scrollable': props.scrollable,
      'column-pane--compact': compact,
    }"
    :style="compact ? undefined : props.width ? { flex: `0 0 ${props.width}` } : { flex: 1 }"
    variant="outlined"
  >
```

`<style scoped>` 끝에 더한다:

```css
/* 좁은 화면 — 높이를 내용에 맡기고 안쪽 스크롤 상자를 정적 흐름으로 되돌린다(axion) */
.column-pane--compact {
  height: auto;
}

.column-pane--compact .column-pane__content,
.column-pane--compact .column-pane__inner {
  height: auto;
}

.column-pane--compact.column-pane--scrollable .column-pane__inner {
  position: static;
  overflow-y: visible;
}
```

머리 주석의 정본 줄 아래에 한 줄 더한다: `//       + ssworks-axion-admin packages/frontend/src/components/ui/column-layout/ColumnPane.vue(좁은 화면)`.

`PanelLayout.vue` — 같은 식으로:

```ts
import { injectCompact } from './column-layout.js'

withDefaults(
  defineProps<{
    scrollable?: boolean
  }>(),
  { scrollable: false },
)

/** 좁은 화면이면 스크롤 상자를 정적 흐름으로(축 UX 스펙 A14 — axion) */
const compact = injectCompact()
```

```vue
  <div
    class="panel-layout"
    :class="{ 'panel-layout--scrollable': scrollable, 'panel-layout--compact': compact }"
  >
```

`<style scoped>` 끝에:

```css
/*
   * 좁은 화면 — 높이를 내용에 맡기고 스크롤 상자를 정적 흐름으로 되돌린다(axion). 🔴 그러면 `content-inner` 가 더는
   * 스크롤 상자가 아니다 — 그것을 관찰 기준으로 쓰는 쪽(`TeamUserList`)은 뷰포트로 바꾼다(축 UX 스펙 A14).
   */
.panel-layout--compact {
  height: auto;
}

.panel-layout--compact.panel-layout--scrollable .panel-layout__content-inner {
  position: static;
  height: auto;
  overflow-y: visible;
}
```

머리 주석에 `//       + ssworks-axion-admin packages/frontend/src/components/ui/PanelLayout.vue(좁은 화면)` 한 줄.

- [ ] **Step 7: `CompactBackBar.vue` 를 만든다**

```vue
<script setup lang="ts">
  import { VBtn } from 'vuetify/components'

  // 좁은 화면에서 앞 칸으로 — 칸 위(`ColumnPane` `#top`)에 둔다. 무엇을 할지는 부르는 쪽(`useCompactPane().back`).
  //
  // 정본: ssworks-axion-admin packages/frontend/src/components/ui/CompactBackBar.vue
  // 바꾼 점: Vuetify 명시 import · scoped CSS(유틸 클래스 대신).

  defineProps<{ label: string }>()

  const emit = defineEmits<{ back: [] }>()
</script>

<template>
  <div class="compact-back-bar">
    <VBtn prepend-icon="mdi-arrow-left" variant="text" @click="emit('back')">{{ label }}</VBtn>
  </div>
</template>

<style scoped>
  .compact-back-bar {
    display: flex;
    align-items: center;
    padding: 4px;
  }
</style>
```

- [ ] **Step 8: `useCompact.ts` · `useCompactPane.ts` 를 만든다**

`src/composables/useCompact.ts`:

```ts
import { computed, type ComputedRef } from 'vue'
import { useDisplay } from 'vuetify'

// 좁은 화면 판정 — 페이지가 한 번 세서 `ColumnLayout` 의 `compact` 로 넘긴다(축 UX 스펙 A13).
//
// 정본: ssworks-axion-admin packages/frontend/src/composables/useCompact.ts
// 바꾼 점: 고정 문턱값(sm 600 · md 840 · lg 1145) 대신 Vuetify `useDisplay().thresholds` — 소비자의 breakpoint 설정을
//          따른다. `useInheritedCompact`(provide 가 없으면 스스로 재기)는 버렸다 — 판정은 페이지 한 곳.

export type CompactBreakpoint = 'sm' | 'md' | 'lg' | 'xl' | 'xxl'

/** 창 폭이 `below` 문턱보다 좁은가(기본 `'md'`). 🔴 setup 안에서 부른다 — Vuetify 를 주입받는다 */
export function useCompact(below: CompactBreakpoint = 'md'): ComputedRef<boolean> {
  const { width, thresholds } = useDisplay()
  return computed(() => width.value < thresholds.value[below])
}
```

`src/composables/useCompactPane.ts`:

```ts
import { computed, type ComputedRef, type Ref } from 'vue'
import { useRoute, useRouter, type LocationQueryRaw } from 'vue-router'

// 좁은 화면에서 여러 칸 화면(팀 → 인원 → 사용자)을 한 칸씩 보인다 — 보이는 칸은 쿼리(`?pane=`)에 싣는다. 그래서
// 브라우저 뒤로 가기 · 새로 고침 · 링크가 칸을 지킨다.
//
// 정본: ssworks-axion-admin packages/frontend/src/composables/useCompactPane.ts(resolvePane · parentPane · 직전 기록이
//       부모 칸이면 history back)
// 바꾼 점:
//  - 직전 기록을 `window.history.state` 대신 `router.options.history.state` 로 읽는다 — 웹 history 면 같은 값이고, 메모리
//    history(시험)에서도 같은 길로 돈다.
//  - 쿼리 키를 옵션으로(`queryKey`, 기본 'pane').
//
// 🔴 `back` 은 직전 기록이 부모 칸일 때만 `router.back()` 이다 — 링크로 바로 들어온 사람에게 back 을 하면 앱 밖으로 나간다.

export interface CompactPaneOptions<T extends string> {
  /** 칸 순서 — 첫 칸이 기본(쿼리 키 없음) */
  steps: readonly T[]
  /** 그 칸으로 갈 수 있는가 — 고른 팀이 없는데 ?pane=members 면 앞 칸으로 */
  reachable: (step: T) => boolean
  compact: Readonly<Ref<boolean>>
  /** 기본 'pane' */
  queryKey?: string
}

export interface CompactPaneController<T extends string> {
  /** 지금 보이는 칸(좁은 화면이 아닐 때도 센다) */
  pane: ComputedRef<T>
  /** 좁은 화면이 아니면 늘 참 */
  isVisible: (step: T) => boolean
  /** 좁은 화면일 때만 — 그 칸을 쿼리에 싣고 push */
  open: (step: T) => Promise<void>
  /** 앞 칸으로 — 직전 기록이 그 칸이면 history back, 아니면 replace */
  back: () => Promise<void>
}

/** 쿼리 값 → 보일 칸. 문자열이 아니거나 없는 칸이면 첫 칸, 닿을 수 없는 칸이면 가장 가까운 앞 칸 */
export function resolvePane<T extends string>(
  steps: readonly T[],
  requested: unknown,
  reachable: (step: T) => boolean,
): T {
  const first = steps[0]!
  if (typeof requested !== 'string') return first
  for (let i = steps.indexOf(requested as T); i > 0; i--) {
    const step = steps[i]!
    if (reachable(step)) return step
  }
  return first
}

export function parentPane<T extends string>(steps: readonly T[], current: T): T | null {
  const index = steps.indexOf(current)
  return index > 0 ? steps[index - 1]! : null
}

export function useCompactPane<T extends string>(
  options: CompactPaneOptions<T>,
): CompactPaneController<T> {
  const { steps, reachable, compact } = options
  const key = options.queryKey ?? 'pane'
  const route = useRoute()
  const router = useRouter()

  const pane = computed<T>(() => resolvePane(steps, route.query[key], reachable))

  const isVisible = (step: T): boolean => !compact.value || pane.value === step

  function locationFor(step: T): { query: LocationQueryRaw } {
    const query: LocationQueryRaw = { ...route.query }
    if (step === steps[0]) delete query[key]
    else query[key] = step
    return { query }
  }

  async function open(step: T): Promise<void> {
    if (!compact.value || pane.value === step) return
    await router.push(locationFor(step))
  }

  async function back(): Promise<void> {
    const parent = parentPane(steps, pane.value)
    if (parent == null) return
    const target = locationFor(parent)
    if (router.options.history.state.back === router.resolve(target).fullPath) {
      router.back()
      return
    }
    await router.replace(target)
  }

  return { pane, isVisible, open, back }
}
```

- [ ] **Step 9: 통과를 본다**

Run: `pnpm --filter @ssworks/admin-ui exec vitest run src/composables/useCompact.test.ts src/composables/useCompactPane.test.ts src/components/ui/layout.render.test.ts`
Expected: PASS.

- [ ] **Step 10: 팀 화면 시험을 더한다**

`src/test/setup.ts` 의 가짜 관찰자가 옵션을 기록하고 `roots()` 를 돌려주게 바꾼다 — `installIntersectionObserver` 의 반환 타입 · 생성자 · 반환 객체:

```ts
export function installIntersectionObserver(): {
  reveal(): void
  restore(): void
  /** 살아 있는 관찰자의 `root` 옵션 — 관찰 기준이 스크롤 상자인가 뷰포트(null)인가 */
  roots(): (Element | Document | null)[]
} {
  const observers = new Set<FakeIntersectionObserver>()

  class FakeIntersectionObserver {
    readonly targets = new Set<Element>()
    readonly callback: IntersectionObserverCallback
    readonly options: IntersectionObserverInit | undefined

    constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
      this.callback = callback
      this.options = options
      observers.add(this)
    }
```

반환 객체에 `roots()` 를 더한다(`reveal` · `restore` 는 그대로):

```ts
    roots() {
      return [...observers].map((observer) => observer.options?.root ?? null)
    },
```

`team-user-list.render.test.ts` — import 에 `computed, ref` 를 더하고(`import { computed, h, ref, type Component } from 'vue'`), `import { COLUMN_LAYOUT_COMPACT } from '../ui/column-layout.js'` 를 더한다. `쪽 나눔` describe 끝에:

```ts
it('넓은 화면 — 관찰 기준은 목록 칸(스크롤 상자)', async () => {
  await setup({ load: vi.fn(async () => page(many(1, 2), 5)), pageSize: 2 })
  expect(io.roots()).toEqual([document.querySelector('.panel-layout__content-inner')])
})

it('🔴 좁은 화면 — 목록 칸이 스크롤 상자가 아니므로 관찰 기준을 뷰포트(null)로(A14)', async () => {
  const compact = ref(false)
  wrapper = mount(TeamUserList as unknown as Component, {
    attachTo: document.body,
    props: { teamNo: 2n, load: vi.fn(async () => page(many(1, 2), 5)), pageSize: 2 },
    global: {
      plugins: [vuetify],
      provide: { [COLUMN_LAYOUT_COMPACT as symbol]: computed(() => compact.value) },
    },
  })
  await flushPromises()
  expect(io.roots()).toEqual([document.querySelector('.panel-layout__content-inner')])
  compact.value = true
  await flushPromises()
  expect(io.roots()).toEqual([null])
})
```

`team-tree.render.test.ts` — import 에 `computed` 를 더하고(`import { computed, h, nextTick, type Component } from 'vue'`), `import { COLUMN_LAYOUT_COMPACT } from '../ui/column-layout.js'` 를 더한다. `TeamTree — 휴지통` describe 끝에:

```ts
it('좁은 화면이면 휴지통이 없다 — 끌기 자리가 없다(§4-2-1 #9)', async () => {
  wrapper = mount(TeamTree as Component, {
    attachTo: document.body,
    props: { nodes: TREE(), canWrite: true, editing: true },
    global: {
      plugins: [vuetify],
      provide: { [COLUMN_LAYOUT_COMPACT as symbol]: computed(() => true) },
    },
  })
  await flushPromises()
  expect(trash()).toBeUndefined()
  expect(buttonByText('편집 완료')).toBeDefined()
})
```

Run: `pnpm --filter @ssworks/admin-ui exec vitest run src/components/team`
Expected: FAIL — 좁은 화면 시험 셋(관찰 기준 · 휴지통).

- [ ] **Step 11: 팀 화면에 붙인다**

`TeamTree.vue` — import 에 `import { injectCompact } from '../ui/column-layout.js'` 를 더하고, `showTrash` 를 바꾼다:

```ts
/** 좁은 화면 — 휴지통을 그리지 않는다(§4-2-1 #9) */
const compact = injectCompact()
const showTrash = computed(
  () => props.editing && props.draggable && !compact.value && anyRemovable.value,
)
```

`TeamUserList.vue` — import 에 `import { injectCompact } from '../ui/column-layout.js'` 를 더하고, 「스크롤하면 더」 절의 관찰 `watch` 를 바꾼다:

```ts
/** 좁은 화면이면 목록 칸이 스크롤 상자가 아니다 — 관찰 기준을 뷰포트로(축 UX 스펙 A14) */
const compact = injectCompact()

watch(
  [sentinel, compact],
  ([el, isCompact]) => {
    observer?.disconnect()
    observer = null
    if (el == null || typeof IntersectionObserver === 'undefined') return
    observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void loadMore()
      },
      {
        // 🔴 좁은 화면에서 `content-inner` 를 기준으로 두면 늘 「보임」 이라 스크롤하기 전에 다 부른다(3d R14 와 같은 사고)
        root: isCompact ? null : el.closest('.panel-layout__content-inner'),
        rootMargin: '0px 0px 120px 0px',
      },
    )
    observer.observe(el)
  },
  { flush: 'post' },
)
```

Run: `pnpm --filter @ssworks/admin-ui exec vitest run src/components/team src/components/ui src/composables`
Expected: PASS.

- [ ] **Step 12: 내보낸다** — `src/index.ts`.

레이아웃 블록(`export { default as ColumnPane } …` 아래)에:

```ts
export { default as CompactBackBar } from './components/ui/CompactBackBar.vue'
export { useCompact, type CompactBreakpoint } from './composables/useCompact.js'
export {
  useCompactPane,
  type CompactPaneOptions,
  type CompactPaneController,
} from './composables/useCompactPane.js'
```

Run: `pnpm --filter @ssworks/admin-ui typecheck && pnpm exec eslint packages/admin-ui/src && pnpm --filter @ssworks/admin-ui test`
Expected: exit 0, 전체 통과.

- [ ] **Step 13: 커밋**

```bash
git add packages/admin-ui/src/components/ui packages/admin-ui/src/composables/useCompact.ts packages/admin-ui/src/composables/useCompact.test.ts packages/admin-ui/src/composables/useCompactPane.ts packages/admin-ui/src/composables/useCompactPane.test.ts packages/admin-ui/src/components/team packages/admin-ui/src/test/setup.ts packages/admin-ui/src/index.ts
git commit -m "feat(admin-ui): 좁은 화면 — useCompact · useCompactPane · CompactBackBar · ColumnLayout compact

- useCompact(below) — Vuetify useDisplay 문턱값으로 창 폭 판정(소비자 breakpoint 설정을 따른다)
- useCompactPane — ?pane= 쿼리로 한 칸씩, 닿을 수 없는 칸은 앞 칸, 직전 기록이 부모 칸이면 history back
- ColumnLayout compact prop → provide → ColumnPane · PanelLayout 이 세로 쌓기 · 정적 흐름(A13 · A14)
- 좁은 화면이면 TeamTree 휴지통을 숨기고 TeamUserList 관찰 기준을 뷰포트로

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 8: 문서 · 릴리스 — README · changeset minor · peer 하한 · 3d 정정 · 진행 기록 (모델: `sonnet`)

스펙 §7-3 · §9 · §10. 코드는 바꾸지 않는다. 컨트롤러는 디스패치 프롬프트에 **Task 1~7 에서 플랜과 달라진 점**(리뷰 · 구현 중 정정)을 붙여 준다 — 스펙 §10 에 적는다.

**Files:**

- Modify: `packages/admin-ui/README.md`(레이아웃 표 · 조직 표 네 줄 · 「조직」 절)
- Create: `.changeset/admin-ui-teams-axion-ux.md`
- Modify: `packages/admin-ui/package.json`(peer 하한) · `.changeset/README.md`(하한 표 · 문단)
- Modify: `docs/superpowers/specs/2026-10-07-admin-ui-teams-design.md`(⛔ 정정 표시)
- Modify: `docs/superpowers/specs/2026-12-09-admin-ui-teams-axion-ux-design.md`(§10)
- Modify: `CLAUDE.md` · `docs/HANDOFF.md` · `docs/01-phase0.md`

- [ ] **Step 1: README 레이아웃 표** — `packages/admin-ui/README.md` 「레이아웃 프리미티브」 표의 `ColumnLayout` · `ColumnPane` 행을 바꾸고 한 행 · 한 문단을 더한다:

```markdown
| `ColumnLayout` | 가로 flex. `gap`, `divider`, `compact`(좁은 화면 — 세로로 쌓고 높이 auto, 안쪽 `ColumnPane` · `PanelLayout` 에 내려 준다) |
| `ColumnPane` | `ColumnLayout` 의 열. 자신이 VCard. `width`(없으면 `flex: 1` · 좁은 화면이면 무시), `scrollable` |
| `CompactBackBar` | 좁은 화면의 「앞 칸으로」 막대. `label` · `@back` |

좁은 화면은 `useCompact(below?)`(Vuetify `useDisplay()` 문턱값으로 「`below` 보다 좁은가」 — 기본 `'md'`, 타입 `CompactBreakpoint`)로 한 번 재서 `ColumnLayout` 의 `compact` 로 넘기고, 칸 전환은 `useCompactPane({ steps, reachable, compact, queryKey? })`(`?pane=` 쿼리 — `CompactPaneOptions` · `CompactPaneController`)로 한다. 아래 「조직」 의 「좁은 화면」.
```

- [ ] **Step 2: README 조직 표 네 줄** — 「셸 · 내비게이션 · 인프라」 표의 `TeamTree` · `TeamMoveDialog` · `useTeamTree` · `TeamUserList` 행 넷을 바꾼다(첫 칸의 export 이름 목록은 그대로 두고 `TeamMoveDialog` 행에만 `DEFAULT_TEAM_MOVE_DIALOG_MESSAGES` · `TeamMoveDialogMessages` 를 더한다):

```markdown
| `TeamTree` · `TeamAction` · `TeamEdit` · `TeamEditTarget` · `TeamCommitSource` · `TeamMoveSource` · `TeamTreeMessages` · `DEFAULT_TEAM_TREE_MESSAGES` | 팀 트리(he-tree). 평소엔 고르기(`pick`) · 부모 포함 검색, 아래 막대의 [팀 편집] 으로 들어가는 편집 모드에서 ⋮ 메뉴(이름 변경 · 하위 팀 추가 · 위로 · 아래로 · 다른 팀 아래로 이동… · 삭제) · 끌어 옮기기 · 휴지통 · 노드 안 입력칸. `draggable`(기본 true — 편집 모드에서 끌기 허용) · `showOrderButtons`(기본 false — 편집 모드의 ↑↓). `useTeamTree().tree` 를 `v-bind`. 아래 "조직" |
| `TeamMoveDialog` · `TeamMoveDialogMessages` · `DEFAULT_TEAM_MOVE_DIALOG_MESSAGES` | 「다른 팀 아래로 이동…」 창 — 상위 팀(지금 상위 팀 포함) + 위치(맨 앞 · 「{형제} 다음」). `@confirm(placement)`. `useTeamTree().moveDialog` 를 `v-bind` |
| `useTeamTree` · `UseTeamTreeOptions` · `TeamTreeController` · `TeamTreeBindings` · `TeamMoveDialogBindings` · `TeamMessages` · `TeamDialogText` · `TeamDoneEvent` · `TeamDoneAction` · `DEFAULT_TEAM_MESSAGES` | 팀 트리 headless — 조회 경합 · 편집 모드(`editing`) · 쓰기 넷(만들기 · 이름 · 삭제 · 이동) · 끌기 확인과 원위치 · 입력칸 오류는 그 자리에 |
| `TeamUserList` · `TeamUserRow` · `TeamUserQuery` · `TeamUserPage` · `TeamUserListMessages` · `DEFAULT_TEAM_USER_LIST_MESSAGES` | 팀 화면 2열 인원 목록 — `load` 어댑터 · 치는 대로 ID 검색 · 하위 팀 포함(기본 켜짐) · 기본 행(아이디 · 팀 이름 · 역할) · 스크롤하면 다음 쪽 · `pick` |
```

- [ ] **Step 3: README 「조직」 절** — `## 조직` 부터 `### hangang 형 서버(루트 하나 · 순서 값)` **바로 앞**까지를 통째로 바꾼다(hangang 절은 그대로):

````markdown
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
      <template #bottom><VBtn block :disabled="teams.selected.value == null" @click="startAdd">사용자 추가</VBtn></template>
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
- **2열** — 치는 대로 서버 검색이다(300ms 멈추면, Enter · ✕ 는 바로). `TeamUserQuery.keyword` 는 칸에 보이는 글자(앞뒤 공백 제거)다. 하위 팀 포함 스위치는 기본 켜짐. 기본 행은 이름 · 부제(하위 팀 포함이면 「아이디 · 팀 이름」) · 오른쪽 역할이다 — `#item` 슬롯을 주면 행 안쪽 전체(역할 포함)를 덮는다. 사람을 누를 때마다 `pick`.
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

- 판정은 페이지 한 곳(`useCompact`)이다 — `ColumnLayout` 이 안쪽(`ColumnPane` · `PanelLayout` · `TeamTree` · `TeamUserList`)에 내려 준다. 좁은 화면에서는 높이가 내용에 맡겨지고 페이지가 스크롤한다(2열은 페이지 스크롤로 다음 쪽을 부른다).
- 닿을 수 없는 칸(고른 팀 없이 `?pane=members`)이면 앞 칸이 보인다. 뒤로 막대는 직전 기록이 앞 칸이면 history back, 아니면(링크로 바로 들어옴) 바꿔 끼운다 — 앱 밖으로 나가지 않는다.
- `pick` 은 같은 팀 · 사람을 다시 눌러도 온다 — 앞 칸으로 돌아왔다가 같은 것을 다시 눌러도 칸이 넘어간다.
````

- [ ] **Step 4: changeset** — `.changeset/admin-ui-teams-axion-ux.md`:

```markdown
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
   - admin-shared `TeamMoveTarget` 에 `siblings` 가 더해졌다 — `TeamMoveTarget` 을 손으로 만드는 코드(시험 등)는 채운다.
3. 바뀐 기본 동작 — 화면에서 확인한다.
   - 평소 트리는 고르기만 한다. ⋮ 메뉴 · 끌기 · 휴지통은 트리 아래 [팀 편집] 으로 들어가는 편집 모드에서만이다(`useTeamTree().editing` — `v-bind="teams.tree.value"` 에 실린다). 편집 모드에서는 검색이 꺼지고 행을 눌러도 고르지 않는다.
   - `TeamTree` 의 `draggable` 기본이 `true` 이고 뜻이 「편집 모드에서 끌기 허용」 이다 — `<TeamTree … draggable />` 는 둬도 되고 지워도 된다.
   - `showOrderButtons` 기본이 `false` 이고 켜도 편집 모드에서만 보인다. 키보드 사용자의 기본 길은 ⋮ 의 위로 · 아래로 · 다른 팀 아래로 이동…이다.
   - 끌기는 같은 상위 팀 안이라도 「팀 이동」 확인을 받는다. 위로 · 아래로(⋮ · ↑↓)는 확인 없이 바로 저장한다.
   - 「옮기기」 가 「다른 팀 아래로 이동…」 창이 됐다 — 상위 팀과 위치를 고른다(지금 상위 팀도 후보).
   - 휴지통(편집 모드 아래 막대)에 끌어 놓으면 ⋮ 삭제와 같은 「팀 삭제」 확인이 뜬다.
   - 2열은 하위 팀 포함이 기본 켜짐(스위치)이고, 검색 단추 없이 치는 대로 찾으며, 기본 행에 부제 「아이디 · 팀 이름」 과 오른쪽 역할이 보인다.
   - 메뉴(「이름 변경」 · 「다른 팀 아래로 이동…」 …)와 확인 창(제목 「팀 이동」 · 「팀 삭제」, 「…하위 팀과 소속 인원이 함께 이동합니다.」) 문구가 바뀌었다 — 덮으려면 `messages`.

**새 API**

- admin-shared: `moveTargets(…, { includeCurrentParent })` · `TeamMoveTarget.siblings` · `beforeTeamNoAfter(siblings, afterTeamNo)` · 타입 `TeamSibling`.
- admin-ui `TeamTree`: prop `editing` · 이벤트 `set-editing` · `pick` · 문구 키 `moveUp` · `moveDown` · `editStart` · `editEnd` · `trash`.
- `useTeamTree`: `editing`(Ref) · 바인딩 `editing` · `onSetEditing` · `TeamMoveDialogBindings.current`.
- `TeamMoveDialog`: prop `current` · `messages` · `TeamMoveDialogMessages` · `DEFAULT_TEAM_MOVE_DIALOG_MESSAGES`.
- `TeamUserList`: 이벤트 `pick` · `TeamUserRow.teamName` · `roleName`(선택).
- 좁은 화면: `useCompact(below)` · `CompactBreakpoint` · `useCompactPane` · `CompactPaneOptions` · `CompactPaneController` · `CompactBackBar` · `ColumnLayout` prop `compact`.
```

- [ ] **Step 5: peer 하한** — `packages/admin-ui/package.json` 의 `peerDependencies` 에서 `"@ssworks/admin-shared": "workspace:>=0.15.0 <1.0.0"` 을 `"workspace:>=0.16.0 <1.0.0"` 으로(`devDependencies` 의 `workspace:*` 는 그대로 — 락파일은 바뀌지 않는다). `.changeset/README.md` 「0.x 동안의 peer 범위」 표의 admin-ui 행을 `workspace:>=0.16.0 <1.0.0` · `>=0.16.0 <1.0.0` 으로, 그 아래 문단의 「IP 확장 범위부터 두 패키지 모두 `>=0.15.0` 이다 — …」 문장 뒤에 한 문장을 더한다:

```markdown
팀 관리 UX(PR #3l)부터 admin-ui 는 `>=0.16.0` 이다 — 이동 창이 `beforeTeamNoAfter` 와 `moveTargets` 의 `includeCurrentParent` · `siblings` 를 런타임에 쓴다(admin-server 는 `>=0.15.0` 그대로).
```

- [ ] **Step 6: 3d 스펙 ⛔ 정정** — `docs/superpowers/specs/2026-10-07-admin-ui-teams-design.md`:

  - 결정 표 ① · ② · ③ · ⑥ · ⑧ 행(각각 `| ① 트리 바탕`, `| ② 상위 팀 변경`, `| ③ 드래그 이동 확정`, `| ⑥ 삭제 수단`, `| ⑧ 2열 사용자 목록` 으로 시작)의 둘째 칸 맨 앞에 `⛔ 정정 → 2026-12-09 축 UX 스펙 §9. ` 를 넣는다(⑧ 은 `⛔ 정정(검색 · 하위 포함) → 2026-12-09 축 UX 스펙 §9. `).
  - `showOrderButtons` 행(`| \`showOrderButtons\``, 「기본 `true`(§11 R13)」)의 설명 끝에 ` ⛔ 정정 → 축 UX 스펙: 기본 \`false\`, 편집 모드에서만` 을 붙인다.
  - §11 `- **R12 — 드래그 자리 표시` 줄 맨 앞(`- ` 뒤)에 `⛔ 정정(② 옅은 행 미리보기 뺌 → 2026-12-09 축 UX 스펙 §9) ` 을, `- **R13 — \`showOrderButtons\``줄 맨 앞에`⛔ 정정(기본 \`false\` → 2026-12-09 축 UX 스펙 §9) ` 을 넣는다.

  스펙 파일 이름은 `2026-12-09-admin-ui-teams-axion-ux-design.md` — 「축 UX 스펙」 첫 언급에 그 이름을 괄호로 한 번 적는다.

- [ ] **Step 7: 새 스펙 §10** — `docs/superpowers/specs/2026-12-09-admin-ui-teams-axion-ux-design.md` 의 `## 10. 구현 중 정정` 아래 「(구현하며 바뀐 줄을 여기에 적는다.)」 를 컨트롤러가 넘긴 목록으로 바꾼다. 한 줄에 하나, 「무엇이 → 무엇으로 · 왜(Task N · 리뷰)」 꼴. 넘긴 목록이 비었으면 「없음(Task 1~7) — 브라우저 확인의 정정은 Task 9 가 더한다.」.

- [ ] **Step 8: 진행 기록**

  `CLAUDE.md`:

  - 진행표의 `| Phase 4 — 첫 신규 프로젝트(ringside) 실전 검증 → 1.0 |` 행 **바로 위**에 행을 더한다:

    ```markdown
    | Phase 1 후속 PR #3l — 팀 관리 UX axion 정본(편집 모드 · ⋮ 메뉴 · 휴지통 · 끌기 확인 · 이동 창 위치 · 2열 치는 대로 검색 · 좁은 화면 `useCompact` · `useCompactPane` · peer 하한 0.16.0) | 완료 | 스펙 `docs/superpowers/specs/2026-12-09-admin-ui-teams-axion-ux-design.md` · 플랜 `docs/superpowers/plans/2026-12-09-admin-ui-teams-axion-ux.md` · 검증 `docs/verification/2026-12-09-admin-ui-teams-axion-ux.md` |
    ```

  - 「### `@ssworks/admin-ui`」 규약 목록의 `IP 화면 폼의 \`scopeType\` …` 줄 **바로 위**에 한 줄을 더한다:

    ```markdown
    - 팀 화면 쓰기는 편집 모드에서만이다 — `TeamTree` 핸들러와 `useTeamTree` 바인딩 핸들러가 둘 다 `editing` 을 다시 본다(두 겹). 끌기는 실제로 옮겨졌으면 같은 상위 안이라도 확인하고, 제자리 드롭은 아무것도 내지 않는다(he-tree `change` + 자리 비교 — `after-drop` 을 쓰지 않는다). 휴지통은 끄는 팀을 트리 안 상태로 안다(he-tree 전역 `dragContext` 금지). 좁은 화면 판정은 페이지 한 곳(`useCompact`) → `ColumnLayout` `compact` → inject(`components/ui/column-layout.ts`) — 안쪽이 스스로 재지 않는다. 🔴 좁은 화면의 `PanelLayout` 은 스크롤 상자가 아니다 — 그 안쪽을 IntersectionObserver 기준으로 쓰는 쪽은 `root: null` 로 바꾼다.
    ```

  `docs/HANDOFF.md`:

  - 첫 줄 `# HANDOFF — 2026-11-22` → `# HANDOFF — 2026-12-09`.
  - `| \`@ssworks/admin-ui\` |`행의 상태 칸 끝(행의 마지막` |`앞)에` **PR #3l**(팀 관리 UX axion 정본 — 2026-12-09, 브랜치 \`feat/admin-ui-teams-axion-ux\`): 편집 모드 · ⋮ 메뉴 · 휴지통 · 끌기 확인 · 이동 창 위치 · 2열 치는 대로 검색 · 좁은 화면, peer 하한 0.16.0.` 을 붙인다.
  - `| 다음 플랜               |` 행의 상태 칸 맨 앞에 `**팀 관리 UX axion 정본(PR #3l)**: 구현 · 브라우저 확인 완료(2026-12-09, 브랜치 \`feat/admin-ui-teams-axion-ux\`) — push · PR · Version Packages · \`pnpm stage approve\` 는 사람. 0.16.0(minor). 공개 뒤 atlas-launcher-admin 이 올린다(스펙 §8). 이전: ` 을 넣는다.

  `docs/01-phase0.md` §8 — `다음: Phase 4 — ringside 로 …` 줄 **바로 위**에 한 단락(+ 빈 줄)을 더한다:

  ```markdown
  팀 관리 UX PR #3l(2026-12-09) 완료 — 소비자(atlas-launcher-admin) 요청으로 팀 화면 UX 정본을 ssworks-axion-admin 으로 바꿨다(3d 의 ① R1 · ② P2 · ③ M1 · ⑥ X1 · ⑧ L1 검색 · 하위 포함을 뒤집음). admin-shared `moveTargets` `includeCurrentParent` · `siblings` · `beforeTeamNoAfter`, admin-ui `TeamTree` 편집 모드(아래 막대 · ⋮ axion 항목 · 휴지통 · `VListItem` 행) · `useTeamTree` `editing` · 끌기는 모두 확인 · `TeamMoveDialog` 상위 팀 + 위치 · `TeamUserList` 치는 대로 검색 · 스위치 기본 켜짐 · 기본 행 · `pick`, 좁은 화면 `useCompact` · `useCompactPane` · `CompactBackBar` · `ColumnLayout` `compact`. 서버 · 이동 계약은 그대로. 스펙 `docs/superpowers/specs/2026-12-09-admin-ui-teams-axion-ux-design.md` · 플랜 `docs/superpowers/plans/2026-12-09-admin-ui-teams-axion-ux.md` · 검증 `docs/verification/2026-12-09-admin-ui-teams-axion-ux.md`.
  ```

- [ ] **Step 9: 검사**

Run: `pnpm format && pnpm check`
Expected: 초록(lint → typecheck → test → build → check:dts).

Run: `pnpm changeset status --verbose`
Expected: minor — fixed 라 admin-shared · admin-server · admin-ui 모두 0.16.0, major 없음.

Run: `git grep -n "searchButton\|show-order-buttons=\"false\"\|옮기기 대화상자" -- packages/admin-ui/README.md`
Expected: 없음.

- [ ] **Step 10: 커밋**

```bash
git add packages/admin-ui/README.md packages/admin-ui/package.json .changeset/admin-ui-teams-axion-ux.md .changeset/README.md docs/superpowers/specs CLAUDE.md docs/HANDOFF.md docs/01-phase0.md
git commit -m "docs: 팀 관리 UX axion 정본 — README 조직 · 좁은 화면 · changeset minor · peer 하한 0.16.0 · 3d 정정 · 진행 기록

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 9: 실제 Chrome 확인 — 스모크 앱 (컨트롤러가 직접)

스펙 §7-2. happy-dom 은 끌기 · 휴지통 · 모양 · 레이아웃을 못 잰다. **서브에이전트에 맡기지 않는다** — Claude in Chrome 도구는 컨트롤러 세션에 있다. 고칠 것이 나오면 킷을 고치고(시험이 있으면 시험부터) 다시 빌드 · pack · 설치한다.

**Files:**

- Create(저장소 밖): `$LOCALAPPDATA/Temp/admin-kit-teams-smoke/`(끝나면 지운다)
- Create: `docs/verification/2026-12-09-admin-ui-teams-axion-ux.md`
- Modify(정정이 나오면): `packages/admin-ui/src/components/team/*` · 스펙 §10

- [ ] **Step 1: tarball** — `pnpm --filter @ssworks/admin-shared build && pnpm --filter @ssworks/admin-ui build`, 그다음 `pnpm --filter @ssworks/admin-shared pack --pack-destination <스모크 폴더>` · `pnpm --filter @ssworks/admin-ui pack --pack-destination <스모크 폴더>`(판 번호는 아직 0.15.0 — changeset 이 0.16.0 으로 올리는 것은 Version Packages PR 때).

- [ ] **Step 2: 앱** — `/smoke` 와 같은 꼴(`.claude/commands/smoke.md`):

  - `package.json`: `"packageManager": "pnpm@12.8.1"`, `"type": "module"`, 의존 = tarball 둘(`file:`) + admin-ui `package.json` 의 `peerDependencies` 전부(같은 범위) + `@mdi/font`, 개발 의존 = `vite` · `@vitejs/plugin-vue` · `vite-plugin-vuetify` · `vue-tsc` · `typescript`. 빌드 스크립트 허용은 앞 스모크와 같게(`allowBuilds`).
  - `vite.config.ts`: `vue()` · `vuetify({ autoImport: true })` · README 「Vuetify 프리셋」 의 `vuetifyLayerOrder()`. 포트 5181.
  - `src/main.ts`: `vuetify/styles` · `@mdi/font/css/materialdesignicons.css` · `@ssworks/admin-ui/style.css` import, `createApp(App).use(createAdminVuetify()).use(createPinia()).use(router).use(toast)` — `router` 는 `createWebHistory()` 에 `/` → `/teams` redirect · `/teams` → `TeamsPage.vue`(브라우저 뒤로 가기를 실제로 잰다).
  - `src/toast.ts`: `export const toast = createToast()`. `App.vue`: `<VApp><VMain><RouterView /></VMain><AdminToast /></VApp>`.
  - `src/fake-org.ts` — 메모리 어댑터(지연 150ms):

    ```ts
    import {
      ApiError,
      type TeamUserPage,
      type TeamUserQuery,
      type TeamUserRow,
    } from '@ssworks/admin-ui'
    import type {
      AdminTeamCreate,
      AdminTeamMove,
      AdminTeamNode,
      AdminTeamRename,
    } from '@ssworks/admin-shared'

    interface Row {
      teamNo: bigint
      teamName: string
      parentTeamNo: bigint | null
      order: number
    }
    interface Member extends TeamUserRow {
      teamNo: bigint
    }

    const delay = () => new Promise((resolve) => setTimeout(resolve, 150))
    let nextNo = 100n
    const rows: Row[] = [
      { teamNo: 1n, teamName: '한강투자그룹', parentTeamNo: null, order: 0 },
      { teamNo: 2n, teamName: '영업본부', parentTeamNo: 1n, order: 0 },
      { teamNo: 3n, teamName: '관리본부', parentTeamNo: 1n, order: 1 },
      { teamNo: 4n, teamName: '강남지점', parentTeamNo: 2n, order: 0 },
      { teamNo: 5n, teamName: '판교지점', parentTeamNo: 2n, order: 1 },
      { teamNo: 6n, teamName: '분당지점', parentTeamNo: 2n, order: 2 },
      { teamNo: 7n, teamName: '인사팀', parentTeamNo: 3n, order: 0 },
      { teamNo: 8n, teamName: '총무팀', parentTeamNo: 3n, order: 1 },
      { teamNo: 9n, teamName: '빈팀', parentTeamNo: 3n, order: 2 },
    ]
    const ROLES = ['팀장', '사원', '대리', '과장']
    const members: Member[] = Array.from({ length: 150 }, (_, i) => ({
      userNo: BigInt(i + 1),
      userId: `user${String(i + 1).padStart(3, '0')}`,
      userName: `사람${i + 1}`,
      teamNo: [4n, 5n, 6n, 7n, 8n][i % 5]!,
      roleName: ROLES[i % 4]!,
    }))
    /** 2열 요청 기록 — 스크롤 전 요청이 첫 쪽 하나인지(3d R14 · A14) 콘솔에서 본다 */
    export const memberCalls: TeamUserQuery[] = []
    ;(window as unknown as { memberCalls: TeamUserQuery[] }).memberCalls = memberCalls

    const childrenOf = (parent: bigint | null) =>
      rows.filter((r) => r.parentTeamNo === parent).sort((a, b) => a.order - b.order)
    const toNode = (r: Row): AdminTeamNode => ({
      teamNo: r.teamNo,
      teamName: r.teamName,
      displayOrder: r.order,
      children: childrenOf(r.teamNo).map(toNode),
    })
    const subtree = (teamNo: bigint): bigint[] => [
      teamNo,
      ...childrenOf(teamNo).flatMap((c) => subtree(c.teamNo)),
    ]
    const renumber = (parent: bigint | null) => childrenOf(parent).forEach((r, i) => (r.order = i))

    export const org = {
      async load() {
        await delay()
        return childrenOf(null).map(toNode)
      },
      async create(body: AdminTeamCreate) {
        await delay()
        const teamNo = nextNo++
        rows.push({
          teamNo,
          teamName: body.teamName,
          parentTeamNo: body.parentTeamNo,
          order: childrenOf(body.parentTeamNo).length,
        })
        return { teamNo }
      },
      async rename(teamNo: bigint, body: AdminTeamRename) {
        await delay()
        rows.find((r) => r.teamNo === teamNo)!.teamName = body.teamName
      },
      async remove(teamNo: bigint) {
        await delay()
        const all = subtree(teamNo)
        if (members.some((m) => all.includes(m.teamNo))) {
          throw new ApiError('소속 인원이 있는 팀은 삭제할 수 없습니다.', {
            status: 409,
            code: 'ERR_TEAM_HAS_MEMBERS',
            raw: null,
          })
        }
        const parent = rows.find((r) => r.teamNo === teamNo)!.parentTeamNo
        for (const no of all)
          rows.splice(
            rows.findIndex((r) => r.teamNo === no),
            1,
          )
        renumber(parent)
      },
      async move({ teamNo, parentTeamNo, beforeTeamNo }: AdminTeamMove) {
        await delay()
        const row = rows.find((r) => r.teamNo === teamNo)!
        const from = row.parentTeamNo
        const siblings = childrenOf(parentTeamNo).filter((r) => r !== row)
        const at =
          beforeTeamNo == null
            ? siblings.length
            : siblings.findIndex((r) => r.teamNo === beforeTeamNo)
        row.parentTeamNo = parentTeamNo
        siblings.splice(at, 0, row)
        siblings.forEach((r, i) => (r.order = i))
        renumber(from)
      },
      async members(q: TeamUserQuery): Promise<TeamUserPage<TeamUserRow>> {
        memberCalls.push(q)
        await delay()
        const teams = q.recursive ? subtree(q.teamNo) : [q.teamNo]
        const hit = members.filter(
          (m) => teams.includes(m.teamNo) && (q.keyword == null || m.userId.includes(q.keyword)),
        )
        const start = (q.page - 1) * q.itemsPerPage
        return {
          items: hit
            .slice(start, start + q.itemsPerPage)
            .map((m) => ({
              ...m,
              teamName: rows.find((r) => r.teamNo === m.teamNo)?.teamName ?? null,
            })),
          total: hit.length,
        }
      },
    }
    ```

  - `src/TeamsPage.vue` — README 「조직」 의 새 조립 예 + 「좁은 화면」 예 그대로(`useCompact('lg')`, `useTeamTree({ ...org 어댑터, topLevel: true, canAct: 루트(1n)는 remove · move 거부, onDone: (e) => toast.success(e.message) })`, [최상위 팀 추가] 는 `teams.editing.value` 일 때만, 3열은 고른 사람 이름 한 줄). 넓은 화면이면 `ColumnLayout` 을 `height: calc(100vh - 96px)` 상자 안에 둔다(좁은 화면이면 높이 auto).

- [ ] **Step 3: 설치 · 검사** — 스모크 폴더에서 `pnpm install` → `pnpm exec vue-tsc --noEmit` → `pnpm exec vite build`(셋 다 통과) → `pnpm exec vite --force --port 5181`(백그라운드). 🔴 같은 이름 tarball 을 다시 깔 때는 `pnpm-lock.yaml` 을 지우고 설치하고 `vite --force` 로 띄운다(메모리 「스모크 tarball 재설치」).

- [ ] **Step 4: Chrome 여덟 항목**(스펙 §7-2) — 새 탭에서 `http://localhost:5181/teams`. 항목마다 기대 · 실제를 기록한다. DOM · 계산된 스타일은 `javascript_tool` 로 잰다(접근 이름 · 클래스 · `getComputedStyle` · `memberCalls.length`).

  1. 평소 — ⋮ · 끌기 없음(`[draggable="true"]` 0), 행 클릭이 고르기 · 2열 바뀜, 고른 행 강조.
  2. [팀 편집] — 검색 비워지고 꺼짐, ⋮ 보임, 행 클릭이 고르지 않고 강조 사라짐, 아래 막대에 휴지통 + [편집 완료].
  3. 같은 상위 안 끌기(분당 → 강남 앞) → 「팀 이동」 확인 → [취소] 면 원위치 · 요청 없음, 다시 끌어 [이동] 이면 저장 · 순서 바뀜. 다른 상위로 끌기도 같다. 제자리 드롭은 창 없음.
  4. 휴지통 — 끌어 올리면 빨간 바탕 강조, 루트(`canAct` 거부)는 금지 커서(`dropEffect none`), 「빈팀」 을 놓으면 「팀 삭제」 확인 → 삭제, 인원 있는 팀은 확인 뒤 서버 문구 토스트 · 트리 그대로.
  5. ⋮ — 항목 · 아이콘 · 순서, 첫째의 위로 · 막내의 아래로 꺼짐, 위로 뒤 포커스가 그 팀 ⋮(`document.activeElement` 접근 이름), 「다른 팀 아래로 이동…」 창의 상위 팀(지금 상위 포함 · 들여쓴 이름) · 위치(맨 앞 · 「{형제} 다음」, 자기 없음) · 지금 자리면 [이동] 꺼짐 · 고른 자리로 저장.
  6. 모양 — chevron 단추, 들여쓰기 28px, 트리 선이 펼침 단추 가운데에 닿는가, 자리 표시 40px · primary 점선. 🔴 트리 선이 어긋나면 `TeamTree.vue` 의 `:tree-line-offset` · `.team-tree__gap` 폭을 맞추고 시험(`he-tree 들여쓰기 28 · 트리 선`)과 스펙 §10 에 적는다.
  7. 2열 — 스위치 기본 켜짐, 치는 대로 검색(300ms — `memberCalls` 의 keyword), Enter · ✕, 부제 「user001 · 강남지점」 · 역할, 루트를 고르면 총 150명 · 스크롤 전 `memberCalls` 는 첫 쪽 하나 · 스크롤하면 둘째 쪽.
  8. 좁은 화면(`resize_window` 로 1000px 폭) — 한 칸씩, 팀을 누르면 2열(`?pane=members`), 뒤로 막대 · 브라우저 뒤로 가기, 휴지통 없음(편집 모드), 2열이 페이지 스크롤로 다음 쪽(스크롤 전 첫 쪽 하나 — A14). `?pane=user` 로 바로 들어가면 앞 칸.

  콘솔 오류 · 경고(`read_console_messages`)를 항목마다 본다.

- [ ] **Step 5: 정정** — 고칠 것이 나오면: 시험을 먼저 더하고(잴 수 있으면) 킷을 고친 뒤 `pnpm --filter @ssworks/admin-ui exec vitest run src/components/team src/composables src/components/ui` → 재빌드 · 재pack · 재설치 · 다시 확인. 커밋은 `fix(admin-ui): …(브라우저 확인)` 로 하나씩, 스펙 §10 에 줄을 더한다.

- [ ] **Step 6: 기록** — `docs/verification/2026-12-09-admin-ui-teams-axion-ux.md`(앞 검증 문서 `2026-11-01-admin-ui-wysiwyg-editor.md` 의 꼴):

  - §1 저장소 — 브랜치 · 끝 커밋 · `pnpm check` 결과(테스트 수) · `changeset status`.
  - §2 스모크 — tarball 판 · 설치한 peer 판 · `vue-tsc` · `vite build` 결과.
  - §3 실브라우저 — 여덟 항목 표(항목 · 기대 · 실제) · 콘솔.
  - §4 정정 — 고친 것과 커밋.
  - §5 남긴 일 — 확인하지 못한 것(이유와 함께).

  스모크 폴더를 지운다. 커밋:

```bash
git add docs/verification/2026-12-09-admin-ui-teams-axion-ux.md docs/superpowers/specs/2026-12-09-admin-ui-teams-axion-ux-design.md
git commit -m "docs: 팀 관리 UX 실브라우저 확인 기록(스모크 · Chrome 여덟 항목)

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 10: 최종 whole-branch 리뷰 · atlas 보고 (모델: `opus`)

- [ ] **Step 1: 리뷰** — `superpowers:code-reviewer`(model `opus`)에 `git diff main...HEAD` 범위를 맡긴다. 프롬프트에 스펙 경로 · 플랜 경로 · 검증 기록 경로와 「스펙 §2 결정(A1~A14) · §4 공개 API · §5 지키는 것(D1~D16 · K1) 대비 빠짐 · 결함, 킷 규약(CLAUDE.md admin-ui 절) 위반, changeset · README 가 실제 API 와 맞는가」 를 적는다. 리뷰어는 저장소를 고치지 않는다.

- [ ] **Step 2: 반영** — 치명 · 중요는 고친다(시험부터, `sonnet` 서브에이전트 또는 직접). 사소는 고치거나 하지 않는 이유를 검증 기록 §6(최종 리뷰)에 적는다. `pnpm check` 초록을 다시 본다. 커밋 `fix(admin-ui): 최종 리뷰 반영 — …`.

- [ ] **Step 3: atlas 보고**(스펙 §8 · 지시 §6) — 사용자에게 돌려줄 글을 만든다(atlas 세션에 넘길 수 있게 자기완결로):

  1. 새 판 번호 — 0.16.0(세 패키지 · minor). push · Version Packages · `pnpm stage approve` 뒤에 쓸 수 있다.
  2. 바뀐 공개 API 표 — changeset 의 「깨지는 것」 · 「바뀐 기본 동작」 · 「새 API」 그대로.
  3. README 의 새 조립 예 — 「조직」 절(편집 모드 · 좁은 화면) 그대로.
  4. 브라우저 확인 결과와 남긴 일 — 검증 기록 §3 · §5 요약.
  5. atlas 쪽 할 일(참고 — 킷은 하지 않는다): `pages/teams.vue` 조립(루트를 하나 둘지, [최상위 팀 추가] 는 `teams.editing` 일 때만 권장) · `draggable` 은 지워도 됨 · 좁은 화면 조립(README 「좁은 화면」) · 3열 `UserEditForm` 을 axion `components/team/UserInfoCard.vue` 처럼 · 0.16.0 으로 올린 뒤 `TeamUserList` 의 `messages.searchButton` 이 있으면 지우기.

- [ ] **Step 4: 마무리** — `superpowers:finishing-a-development-branch` 는 부르지 않는다(push · PR 은 사람). 로컬 브랜치 `feat/admin-ui-teams-axion-ux` 의 커밋 목록과 `pnpm check` 결과, 위 보고를 사용자에게 준다.
