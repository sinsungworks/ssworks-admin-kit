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
  import { injectCompact } from '../ui/column-layout.js'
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
    markHandled(error)
    return error instanceof ApiError && error.status === 403 ? 'forbidden' : 'failed'
  }

  /**
   * 🔴 버려진 요청(팀 · 검색어 · 스위치가 그 사이 바뀜)의 실패도 처리됨으로 표시한다 — 치는 대로 검색하면 버려지는 요청이
   * 흔하고, 그 실패는 사용자가 이미 떠난 검색이라 전역 토스트가 뜨면 안 된다. 상태는 건드리지 않는다.
   */
  function markHandled(error: unknown): void {
    if (error instanceof ApiError) error.handled = true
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
      if (mine !== seq) {
        markHandled(error)
        return
      }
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
      if (mine !== seq) {
        markHandled(error)
        return
      }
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
    // 한글 조합을 끝내는 Enter — 조합 중 입력이 이미 지연을 걸었다.
    // 🔴 Safari 는 조합을 끝내는 keydown 의 `isComposing` 이 이미 false 다 — 그때 keyCode 가 229 다
    if (event.isComposing || event.keyCode === 229) return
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
          class="team-user-list__switch"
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
          class="team-user-list__item"
          color="primary"
          rounded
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

    <!-- 아래 막대 — 트리(`.team-tree__bottom`)와 같은 상자를 킷이 그린다. 쓰는 쪽은 단추만 넣는다 · 슬롯이 없으면 빈 여백도 없다 -->
    <template v-if="$slots.bottom" #bottom>
      <div class="team-user-list__bottom">
        <slot name="bottom" />
      </div>
    </template>
  </PanelLayout>
</template>

<style scoped>
  .team-user-list__top {
    display: grid;
    gap: 4px;
    padding: 12px 12px 8px;
  }

  /*
   * compact 스위치는 입력 칸(28px)보다 막대(36px)가 넓어 양옆으로 4px 나온다 — 막대 왼쪽을 검색 칸 테두리에 맞춘다
   * (브라우저 확인: 막대가 검색 칸보다 4px 바깥에 있었다)
   */
  .team-user-list__switch {
    margin-inline-start: 4px;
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
    /* 트리 본문(`.team-tree__body`)과 같은 기하 — 고른 행 바탕은 칸 안쪽 8px · 둥글게(rounded) */
    padding: 4px 8px;
  }

  /* 행 안쪽 4px — 이름 · 역할이 검색 칸 테두리(칸 안쪽 12px)에 맞는다(Vuetify 기본 16px 이면 4px 안쪽으로 밀렸다) */
  .team-user-list__item {
    padding-inline: 4px;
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

  .team-user-list__bottom {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 8px;
  }
</style>
