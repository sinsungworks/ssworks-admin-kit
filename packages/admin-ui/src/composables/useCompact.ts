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
