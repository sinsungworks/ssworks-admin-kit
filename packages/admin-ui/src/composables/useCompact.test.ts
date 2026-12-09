// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, type ComputedRef } from 'vue'
import { createAdminVuetify, type AdminVuetifyOptions } from '../vuetify/createAdminVuetify.js'
import { useCompact, type CompactBreakpoint } from './useCompact.js'

// 🔴 Vuetify 는 인스턴스를 만들 때 창 폭을 읽는다 — 폭을 먼저 정하고 새 인스턴스를 만든다(shell.render.test 와 같다).

const originalWidth = window.innerWidth

afterEach(() => {
  window.innerWidth = originalWidth
})

function measure(width: number, below?: CompactBreakpoint, options: AdminVuetifyOptions = {}) {
  return measureWith(width, below, options).compact
}

function measureWith(
  width: number,
  below: CompactBreakpoint | undefined,
  options: AdminVuetifyOptions,
) {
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
  return { compact }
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

  it('창 폭이 바뀌면 따라간다', async () => {
    const { compact } = measureWith(1200, 'lg', {})
    expect(compact.value).toBe(false)
    window.innerWidth = 1000
    window.dispatchEvent(new Event('resize'))
    await nextTick() // Vuetify 의 파생 상태는 다음 틱에 갱신된다
    expect(compact.value).toBe(true)
  })
})
