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
