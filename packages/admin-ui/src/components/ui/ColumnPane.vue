<script setup lang="ts">
  // 정본: hangang-home apps/admin/src/components/ui/ColumnPane.vue
  //       (← kim5257-crm-v5 .../ui/column-layout/ColumnPane.vue)
  //       + ssworks-axion-admin packages/frontend/src/components/ui/column-layout/ColumnPane.vue(좁은 화면)
  //
  // 🔴 **이 컴포넌트 자신이 `VCard` 다.** 이 안에 `CardLayout` 이나 `DataTablePanel` 을
  //    **루트로** 넣으면 테두리가 이중선이 된다. 내용 구획용 카드를 본문 안에 두는 것은 괜찮다.
  //
  // 🔴 **`width` 를 안 주면 `flex: 1`** 이다. 세 열 화면의 폭 산술이 그 사실에 선다.
  import { VCard } from 'vuetify/components'
  import { injectCompact } from './column-layout.js'

  const props = withDefaults(
    defineProps<{
      width?: string
      scrollable?: boolean
    }>(),
    { width: undefined, scrollable: false },
  )

  /** 좁은 화면이면 `width` 를 버리고 높이를 내용에 맡긴다(축 UX 스펙 A14 — axion) */
  const compact = injectCompact()
</script>

<template>
  <VCard
    class="column-pane"
    :class="{
      'column-pane--scrollable': props.scrollable,
      'column-pane--compact': compact,
    }"
    :style="compact ? undefined : props.width ? { flex: `0 0 ${props.width}` } : { flex: 1 }"
    variant="outlined"
  >
    <div class="column-pane__top">
      <slot name="top" />
    </div>
    <div class="column-pane__content">
      <div class="column-pane__inner">
        <slot />
      </div>
    </div>
    <div class="column-pane__bottom">
      <slot name="bottom" />
    </div>
  </VCard>
</template>

<style scoped>
  .column-pane.v-card--variant-outlined {
    border-color: rgba(var(--v-border-color), var(--v-border-opacity));
    border-width: thin;
  }

  .column-pane {
    position: relative;
    display: flex;
    flex-direction: column;
    height: 100%;
    width: 100%;
  }

  .column-pane__top {
    flex-shrink: 0;
  }

  .column-pane__content {
    position: relative;
    height: 100%;
  }

  .column-pane__bottom {
    flex-shrink: 0;
  }

  .column-pane__inner {
    height: 100%;
  }

  .column-pane--scrollable .column-pane__inner {
    position: absolute;
    width: 100%;
    overflow-y: auto;
  }

  /* 좁은 화면 — 높이를 내용에 맡기고 안쪽 스크롤 상자를 정적 흐름으로 되돌린다(axion) */
  .column-pane--compact {
    height: auto;
  }

  .column-pane--compact .column-pane__content,
  .column-pane--compact .column-pane__inner {
    height: auto;
  }

  .column-pane--compact.column-pane--scrollable .column-pane__inner {
    position: static;
    overflow-y: visible;
  }
</style>
