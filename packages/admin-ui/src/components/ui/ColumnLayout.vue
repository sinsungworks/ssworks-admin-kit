<script setup lang="ts">
  import { computed, provide } from 'vue'
  import { COLUMN_LAYOUT_COMPACT } from './column-layout.js'

  // 정본: hangang-home apps/admin/src/components/ui/ColumnLayout.vue + crm-v5 의 `divider` prop
  //       + ssworks-axion-admin packages/frontend/src/components/ui/column-layout/ColumnLayout.vue(좁은 화면 세로 쌓기)
  //
  // hangang 은 사용처 0건을 근거로 `divider` 를 뺐지만 패키지는 옵션으로 둔다 — 기본값이
  // false 라 안 쓰면 아무 영향이 없고, 필요한 프로젝트가 다섯 줄을 다시 들여오는 일이 없어진다.
  //
  // `compact` — axion 은 이 컴포넌트와 페이지가 각자 창 폭을 쟀다. 여기서는 페이지가 `useCompact()` 로 센 값을 받아
  // 안쪽(`ColumnPane` · `PanelLayout` · 팀 화면)에 provide 한다 — 판정은 한 곳(축 UX 스펙 A13).
  //
  // 🔴 `PanelLayout` 과 같은 전제다 — 부모가 definite height 를 줘야 한다(좁은 화면은 높이 auto 라 예외).
  const props = withDefaults(
    defineProps<{
      gap?: string
      /** 이웃한 `ColumnPane` 사이에 세로 구분선을 긋는다. */
      divider?: boolean
      /** 좁은 화면 — 세로로 쌓고 높이를 내용에 맡긴다. 안쪽에 provide 한다 */
      compact?: boolean
    }>(),
    { gap: '0', divider: false, compact: false },
  )

  provide(
    COLUMN_LAYOUT_COMPACT,
    computed(() => props.compact),
  )
</script>

<template>
  <div
    class="column-layout"
    :class="{ 'column-layout--divider': divider, 'column-layout--compact': compact }"
    :style="{ gap }"
  >
    <slot />
  </div>
</template>

<style scoped>
  .column-layout {
    display: flex;
    flex-direction: row;
    height: 100%;
    width: 100%;
  }

  .column-layout--divider :deep(.column-pane + .column-pane) {
    border-left: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  }

  /* 좁은 화면 — 세로로 쌓고 페이지 흐름에 맡긴다(gap 은 세로 간격이 된다). 세로선은 지운다(axion) */
  .column-layout--compact {
    flex-direction: column;
    height: auto;
  }

  .column-layout--compact.column-layout--divider :deep(.column-pane + .column-pane) {
    border-left: 0;
  }
</style>
