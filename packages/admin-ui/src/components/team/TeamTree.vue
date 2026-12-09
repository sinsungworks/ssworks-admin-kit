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
  import { injectCompact } from '../ui/column-layout.js'
  import PanelLayout from '../ui/PanelLayout.vue'
  import TeamNameInput from './TeamNameInput.vue'
  import TeamTrash from './TeamTrash.vue'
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

  /**
   * 위로 · 아래로 직후 — 재조회가 오면 포커스를 그 팀의 단추로 돌려준다(K1 · R8). 🔴 트리를 다시 누르거나 키를 치면
   * 잊는다(`onPress` · `onKeydownCapture`) — 재조회가 실패해 남은 약속이 한참 뒤 다른 재조회에서 포커스를 끌어가지 않게(최종 리뷰)
   */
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
  /**
   * 🔴 he-tree 는 `before-drag-start` 를 누를 때(mousedown) 낸다 — 끌지 않고 누르기만 해도 `dragging` 이 남는다. 휴지통은
   * 네이티브 `dragstart` 가 실제로 온 끌기만 받는다(안 그러면 바깥 파일 · 글자를 휴지통에 놓을 때 눌렀던 팀이 지워진다).
   */
  let dragStarted = false

  function onBeforeDragStart(stat: HeStat): void {
    dragStarted = false
    if (isDraft(stat.data)) {
      dragging = null
      return
    }
    const teamNo = stat.data.team.teamNo
    const from = findTeamPlacement(toNodes(items.value), teamNo)
    dragging = from == null ? null : { teamNo, ...from }
  }

  /** 🔴 트리 밖(휴지통 · 바깥)에 놓으면 he-tree 는 `change` 를 내지 않는다 — 끄는 팀을 여기서 비운다 */
  function onDragEnd(): void {
    dragging = null
    dragStarted = false
  }

  function onNativeDragStart(): void {
    dragStarted = true
  }

  /**
   * 🔴 누르기마다 지난 끄기를 잊는다 — 조상 캡처라 he-tree 의 mousedown 보다 먼저 돈다. 끌 수 없는 행 · 빈 곳을 눌렀을 때
   *    `before-drag-start` 가 안 와도 앞서 누른 행이 남지 않는다. 지난 포커스 약속(`pendingFocus`)도 잊는다.
   */
  function onPress(): void {
    dragging = null
    dragStarted = false
    pendingFocus = null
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

  /** 휴지통에 놓을 수 있는 팀(끌 수 있고 지울 수 있는)이 하나라도 있는가 — 없으면 휴지통을 그리지 않는다(최종 리뷰) */
  const anyTrashable = computed(() =>
    [...nodeByNo.value.values()].some((node) => allowed(node, 'move') && allowed(node, 'remove')),
  )
  /** 좁은 화면 — 휴지통을 그리지 않는다(§4-2-1 #9) */
  const compact = injectCompact()
  const showTrash = computed(
    () => props.editing && props.draggable && !compact.value && anyTrashable.value,
  )

  const draggedNode = (): AdminTeamNode | null =>
    !dragStarted || dragging == null ? null : (nodeByNo.value.get(dragging.teamNo) ?? null)

  /** 🔴 휴지통 판정 — 끄는 팀이 있고 · 편집 모드 · 잠기지 않음 · 삭제 허용. dragover · drop 이 매번 묻는다 */
  function trashAccepts(): boolean {
    const node = draggedNode()
    return node != null && props.editing && !locked.value && allowed(node, 'remove')
  }

  /** 트리 밖 드롭이라 he-tree 는 `change` 를 내지 않는다 — 끄는 팀을 여기서 비우고 ⋮ 삭제와 같은 길로 */
  function onTrashDrop(): void {
    const node = draggedNode()
    dragging = null
    dragStarted = false
    if (node != null) onRemove(node)
  }

  function onChange(): void {
    const from = dragging
    dragging = null
    dragStarted = false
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
    pendingFocus = null
    if (!dragOn.value) return
    if (!event.altKey || !event.key.startsWith('Arrow')) return
    if ((event.target as HTMLElement | null)?.closest('input') != null) return
    event.preventDefault()
    event.stopPropagation()
  }
</script>

<template>
  <PanelLayout class="team-tree" :class="{ 'team-tree--viewing': !editing }" scrollable>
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
      @dragstart="onNativeDragStart"
      @pointerdown.capture="onPress"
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
                    <!-- 키는 아이콘 — 킷이 정해 겹치지 않는다(문구는 `messages` 로 같아질 수 있다 · 최종 리뷰) -->
                    <VListItem
                      v-for="entry in menuOf(item.team)"
                      :key="entry.icon"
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
        <template v-else>
          <TeamTrash
            v-if="showTrash"
            :accepts="trashAccepts"
            :label="text.trash"
            @drop="onTrashDrop"
          />
          <VBtn block color="primary" prepend-icon="mdi-check" @click="emit('set-editing', false)">
            {{ text.editEnd }}
          </VBtn>
        </template>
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
  }

  /* 편집 모드에서는 눌러도 고르지 않는다(A2) — 손 모양은 보기 모드에서만 */
  .team-tree--viewing .team-tree__name {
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
