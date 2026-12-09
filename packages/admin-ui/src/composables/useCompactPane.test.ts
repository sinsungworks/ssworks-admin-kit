// @vitest-environment happy-dom
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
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

  it('🔴 닿을 수 없는 칸으로 들어와 앞 칸이 보이는 중이면 open 은 쿼리를 그 칸으로 바꿔 끼운다(실브라우저 확인)', async () => {
    const team = ref(false)
    // 링크로 ?pane=user 에 바로 들어옴 — 고른 팀 · 사람이 없어 첫 칸이 보인다
    const { pane, router } = await setup('/teams?pane=user', {
      reachable: (step) => step === 'members' && team.value,
    })
    expect(pane.pane.value).toBe('tree')
    const push = vi.spyOn(router, 'push')
    // 팀을 고르면 보이는 칸은 members(쿼리 user 는 아직 닿을 수 없어 앞 칸) — 쿼리는 아직 user
    team.value = true
    await nextTick()
    expect(pane.pane.value).toBe('members')
    await pane.open('members')
    expect(router.currentRoute.value.fullPath).toBe('/teams?pane=members')
    // 보이던 칸과 어긋난 기록을 쌓지 않는다 — 뒤로 가기가 같은 칸에 한 번 더 머물지 않게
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
