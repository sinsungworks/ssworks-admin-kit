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
