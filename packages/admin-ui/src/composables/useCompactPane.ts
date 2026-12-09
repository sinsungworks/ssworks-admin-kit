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

  /** 쿼리가 가리키는 칸 — 키가 없으면 첫 칸. 보이는 칸(`pane`)과 다를 수 있다(닿을 수 없는 칸이면 앞 칸이 보인다) */
  const requested = (): unknown => route.query[key] ?? steps[0]

  /**
   * 🔴 보이는 칸이 아니라 쿼리와 견준다 — 링크로 닿을 수 없는 칸(?pane=user)에 들어와 앞 칸이 보이는 중에 팀을 고르면
   *    보이는 칸이 이미 members 라 견주기가 같다고 나와 쿼리가 user 로 남았다(실브라우저 확인 — 축 UX 스펙 §10). 그 기록은
   *    보이던 칸과 어긋나 있으므로 쌓지 않고 바꿔 끼운다.
   */
  async function open(step: T): Promise<void> {
    if (!compact.value) return
    const now = requested()
    if (now === step) return
    const stale = now !== pane.value
    await (stale ? router.replace(locationFor(step)) : router.push(locationFor(step)))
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
