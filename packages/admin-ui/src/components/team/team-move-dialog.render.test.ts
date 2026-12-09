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
