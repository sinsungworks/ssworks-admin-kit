// @vitest-environment happy-dom
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { computed, h, nextTick, type Component } from 'vue'
import { VBtn } from 'vuetify/components'
import { Draggable } from '@he-tree/vue'
import type { AdminTeamNode } from '@ssworks/admin-shared'
import { buttonByText, installVisualViewport, vuetify } from '../../test/setup.js'
import { COLUMN_LAYOUT_COMPACT } from '../ui/column-layout.js'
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

describe('TeamTree — 보기 모드 클래스', () => {
  it('team-tree--viewing 은 편집 모드가 아닐 때만 붙는다', async () => {
    await setup({ editing: false })
    expect(document.querySelector('.team-tree')!.classList.contains('team-tree--viewing')).toBe(
      true,
    )
    await wrapper!.setProps({ editing: true })
    expect(document.querySelector('.team-tree')!.classList.contains('team-tree--viewing')).toBe(
      false,
    )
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

  it.each([
    ['누르면', (el: HTMLElement) => el.dispatchEvent(new Event('pointerdown', { bubbles: true }))],
    [
      '키를 치면',
      (el: HTMLElement) =>
        el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true })),
    ],
  ])(
    '🔴 위로 뒤 재조회가 오지 않은 채(실패) 트리를 다시 %s 그 포커스 약속을 잊는다 — 나중 재조회가 포커스를 끌어가지 않는다(최종 리뷰)',
    async (_how, act) => {
      await setup()
      await openMenu('판교지점')
      menuItem('위로 이동')!.click()
      await flushPromises()
      // 재조회가 실패해 nodes 가 그대로다 — 사람이 다른 팀으로 넘어간다
      const other = button('「분당지점」 메뉴')!
      act(other)
      other.focus()
      // 한참 뒤 다른 쓰기의 재조회
      await wrapper!.setProps({ nodes: MOVED() })
      await flushPromises()
      expect(document.activeElement?.getAttribute('aria-label')).toBe('「분당지점」 메뉴')
    },
  )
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

describe('TeamTree — 노드 안 입력칸', () => {
  it('이름 바꾸기 — 그 행 이름 자리에 입력칸이 열리고 포커스', async () => {
    await setup({ edit: renaming() })
    expect(input()!.value).toBe('판교지점')
    expect(document.activeElement).toBe(input())
    expect(names()).not.toContain('판교지점')
  })

  it('하위 팀 추가 — 접혀 있던 상위 팀을 펼치고 맨 끝에 초안 행', async () => {
    await setup()
    button('「영업본부」 접기')!.click()
    await flushPromises()
    await wrapper!.setProps({ edit: creating(2n) })
    await flushPromises()
    const items = [...document.querySelectorAll<HTMLElement>('[role="treeitem"]')]
    const draft = items.findIndex((e) => e.querySelector('input[name="teamName"]') != null)
    expect(items[draft - 1]!.textContent).toContain('분당지점')
    expect(items[draft]!.getAttribute('aria-level')).toBe('3')
    expect(document.activeElement).toBe(input())
  })

  it('입력은 edit-input 으로 올린다', async () => {
    await setup({ edit: renaming() })
    await wrapper!.find('input[name="teamName"]').setValue('판교')
    expect(wrapper!.emitted('edit-input')?.at(-1)).toEqual(['판교'])
  })

  it('Enter · ✓ · 바깥 누르기는 저장 — 출처와 함께', async () => {
    vi.spyOn(document, 'hasFocus').mockReturnValue(true)
    await setup({ edit: renaming() })
    key(input()!, { key: 'Enter' })
    button('저장')!.click()
    input()!.dispatchEvent(new FocusEvent('blur'))
    expect(wrapper!.emitted('edit-commit')).toEqual([['enter'], ['button'], ['blur']])
  })

  it('🔴 ✕ 는 누르는 순간 포커스를 빼앗지 않고, 취소만 낸다(D5)', async () => {
    await setup({ edit: renaming() })
    const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
    button('취소')!.dispatchEvent(down)
    expect(down.defaultPrevented).toBe(true)
    button('취소')!.click()
    expect(wrapper!.emitted('edit-cancel')).toHaveLength(1)
    expect(wrapper!.emitted('edit-commit')).toBeUndefined()
  })

  it('🔴 Esc 로 취소한 뒤의 포커스 빠짐은 저장이 아니다(D5)', async () => {
    vi.spyOn(document, 'hasFocus').mockReturnValue(true)
    await setup({ edit: renaming() })
    key(input()!, { key: 'Escape' })
    input()!.dispatchEvent(new FocusEvent('blur'))
    expect(wrapper!.emitted('edit-cancel')).toHaveLength(1)
    expect(wrapper!.emitted('edit-commit')).toBeUndefined()
  })

  it('🔴 창 전환으로 포커스를 잃으면 저장하지 않는다(D5)', async () => {
    vi.spyOn(document, 'hasFocus').mockReturnValue(false)
    await setup({ edit: renaming() })
    input()!.dispatchEvent(new FocusEvent('blur'))
    expect(wrapper!.emitted('edit-commit')).toBeUndefined()
  })

  it('🔴 한글 조합 중 Enter 는 저장이 아니다', async () => {
    await setup({ edit: renaming() })
    key(input()!, { key: 'Enter', isComposing: true })
    expect(wrapper!.emitted('edit-commit')).toBeUndefined()
  })

  it('저장 중이면 읽기 전용 · ✓ ✕ 비활성 · 바깥 누르기도 저장 안 함', async () => {
    vi.spyOn(document, 'hasFocus').mockReturnValue(true)
    await setup({ edit: renaming({ pending: true }) })
    expect(input()!.readOnly).toBe(true)
    expect(button('저장')!.disabled).toBe(true)
    expect(button('취소')!.disabled).toBe(true)
    input()!.dispatchEvent(new FocusEvent('blur'))
    expect(wrapper!.emitted('edit-commit')).toBeUndefined()
  })

  it('🔴 재조회로 형제가 끼어들어도 입력칸은 그대로 — 글자 · 오류 · 포커스가 남고 저장이 새로 나가지 않는다', async () => {
    vi.spyOn(document, 'hasFocus').mockReturnValue(true)
    await setup({ edit: renaming({ name: '판교2', error: '이미 같은 이름의 팀이 있습니다.' }) })
    const old = input()!
    // 판교지점 앞에 형제가 생겨도 행이 팀을 따라가므로 입력칸은 제자리에서 고쳐진다
    const shifted = TREE()
    shifted[0]!.children[1]!.children.push(n(8, '가산지점', 3))
    await wrapper!.setProps({ nodes: shifted })
    await flushPromises()
    expect(input()).toBe(old)
    expect(wrapper!.emitted('edit-commit')).toBeUndefined()
    expect(input()!.value).toBe('판교2')
    expect(document.querySelector('[role="alert"]')?.textContent).toBe(
      '이미 같은 이름의 팀이 있습니다.',
    )
    expect(document.activeElement).toBe(input())
  })

  it('🔴 저장 중에는 Esc · Enter 를 받지 않는다 — 실패 뒤 바깥 누르기는 다시 저장한다', async () => {
    vi.spyOn(document, 'hasFocus').mockReturnValue(true)
    await setup({ edit: renaming({ pending: true }) })
    key(input()!, { key: 'Escape' })
    key(input()!, { key: 'Enter' })
    expect(wrapper!.emitted('edit-cancel')).toBeUndefined()
    expect(wrapper!.emitted('edit-commit')).toBeUndefined()
    await wrapper!.setProps({
      edit: renaming({ pending: false, error: '이미 같은 이름의 팀이 있습니다.' }),
    })
    input()!.dispatchEvent(new FocusEvent('blur'))
    expect(wrapper!.emitted('edit-commit')).toEqual([['blur']])
  })

  it('✓ · ✕ 는 Tab 순서에 없고, 입력칸 묶음 안을 눌러도 포커스가 입력칸에 남으며 키는 트리로 가지 않는다', async () => {
    await setup({ edit: renaming() })
    expect(button('저장')!.getAttribute('tabindex')).toBe('-1')
    expect(button('취소')!.getAttribute('tabindex')).toBe('-1')
    const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
    document.querySelector('.team-name-input__count')!.dispatchEvent(down)
    expect(down.defaultPrevented).toBe(true)
    const onInput = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
    input()!.dispatchEvent(onInput)
    expect(onInput.defaultPrevented).toBe(false)
    const space = key(button('저장')!, { key: ' ' })
    expect(space.defaultPrevented).toBe(false)
    expect(wrapper!.emitted('update:modelValue')).toBeUndefined()
  })

  it('🔴 입력칸의 Space 는 트리로 올라가지 않는다 — he-tree 가 가로채면 공백이 안 먹는다(D6)', async () => {
    await setup({ edit: renaming() })
    const event = key(input()!, { key: ' ' })
    expect(event.defaultPrevented).toBe(false)
    expect(wrapper!.emitted('update:modelValue')).toBeUndefined()
  })

  it('입력칸이 열려 있으면 다른 쓰기 버튼이 잠긴다', async () => {
    await setup({ edit: renaming(), showOrderButtons: true })
    expect(button('「강남지점」 아래로')!.disabled).toBe(true)
    expect(button('「강남지점」 메뉴')!.disabled).toBe(true)
  })

  it('입력칸이 열려 있으면 검색이 잠긴다 — 걸러진 화면이 열린 입력칸을 가리지 않게', async () => {
    await setup({ editing: false, edit: renaming() })
    expect(document.querySelector<HTMLInputElement>('input[name="teamSearch"]')!.disabled).toBe(
      true,
    )
  })

  it('🔴 하위 팀 추가는 접힌 조상까지 모두 펼친다 — 초안 행이 접힌 가지에 숨지 않는다', async () => {
    await setup()
    button('「한강투자그룹」 접기')!.click()
    await flushPromises()
    await wrapper!.setProps({ edit: creating(2n) })
    await flushPromises()
    expect(input()).not.toBeNull()
  })
})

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

describe('TeamTree — 휴지통', () => {
  const LABEL = '여기로 드래그하여 팀 삭제'

  /** happy-dom 에는 DragEvent · DataTransfer 가 없다 — 판정이 쓰는 `dataTransfer.dropEffect` 만 심는다 */
  function dragEvent(type: string): Event & { dataTransfer: { dropEffect: string } } {
    const event = new Event(type, { bubbles: true, cancelable: true })
    Object.defineProperty(event, 'dataTransfer', { value: { dropEffect: 'none' } })
    return event as Event & { dataTransfer: { dropEffect: string } }
  }

  /** he-tree 가 끄기를 시작할 때 내는 이벤트 그대로 — 실제 끄기는 happy-dom 이 못 한다 */
  async function pressOnly(team: string) {
    const tree = wrapper!.findComponent(Draggable)
    const vm = tree.vm as unknown as HeTreeVm
    tree.vm.$emit(
      'before-drag-start',
      vm.statsFlat.find((s) => s.data.team?.teamName === team)!,
    )
    await flushPromises()
  }

  const onBody = (type: string) =>
    document.querySelector('.team-tree__body')!.dispatchEvent(new Event(type, { bubbles: true }))

  /** 눌러서 끌기 시작 — he-tree 의 before-drag-start 뒤에 네이티브 dragstart 가 실제로 온다 */
  async function startDrag(team: string) {
    await pressOnly(team)
    onBody('dragstart')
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

  it('🔴 누르기만 하고 끌지 않았으면(dragstart 없음) 받지 않는다', async () => {
    await setup()
    await pressOnly('판교지점')
    const over = dragEvent('dragover')
    trash()!.dispatchEvent(over)
    await nextTick()
    expect(over.dataTransfer.dropEffect).toBe('none')
    expect(trash()!.classList.contains('team-trash--over')).toBe(false)
    trash()!.dispatchEvent(dragEvent('drop'))
    await flushPromises()
    expect(wrapper!.emitted('remove')).toBeUndefined()
  })

  it('🔴 눌렀던 행은 다른 곳을 누르면 잊는다 — 뒤의 바깥 끌기(글자 · 파일)는 받지 않는다', async () => {
    await setup()
    await pressOnly('판교지점')
    onBody('pointerdown')
    onBody('dragstart')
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

  it('🔴 dragenter 도 받는다 — 들어오자마자 놓아도 drop 이 오게(Chrome 은 취소된 dragenter 로 놓을 곳을 정한다)', async () => {
    await setup()
    await startDrag('판교지점')
    const enter = dragEvent('dragenter')
    trash()!.dispatchEvent(enter)
    await nextTick()
    expect(enter.defaultPrevented).toBe(true)
    expect(enter.dataTransfer.dropEffect).toBe('move')
    expect(trash()!.classList.contains('team-trash--over')).toBe(true)
  })

  it('못 지우는 팀이 들어오면 dragenter 도 금지 효과', async () => {
    await setup({
      canAct: (node: AdminTeamNode, action: string) => !(node.teamNo === 5n && action === 'remove'),
    })
    await startDrag('판교지점')
    const enter = dragEvent('dragenter')
    trash()!.dispatchEvent(enter)
    await nextTick()
    expect(enter.dataTransfer.dropEffect).toBe('none')
    expect(trash()!.classList.contains('team-trash--over')).toBe(false)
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

  it('끌 수 있으면서 지울 수 있는 팀이 없으면 휴지통이 없다 — 지울 팀은 끌어 올 수 없고, 끌 팀은 지울 수 없다(최종 리뷰)', async () => {
    // 지울 수 있는 팀(판교)은 옮길 수 없고, 나머지는 옮길 수 있지만 지울 수 없다
    await setup({
      canAct: (node: AdminTeamNode, action: string) =>
        node.teamNo === 5n ? action !== 'move' : action !== 'remove',
    })
    expect(trash()).toBeUndefined()
  })

  it('포커스를 받지 않는다 — 키보드 사용자는 ⋮ 삭제', async () => {
    await setup()
    expect(trash()!.hasAttribute('tabindex')).toBe(false)
    expect(trash()!.querySelectorAll('button, [tabindex]')).toHaveLength(0)
  })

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
})
