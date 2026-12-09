<script setup lang="ts">
  import { VBtn } from 'vuetify/components'

  // 좁은 화면에서 앞 칸으로 — 칸 위(`ColumnPane` `#top`)에 둔다. 무엇을 할지는 부르는 쪽(`useCompactPane().back`).
  //
  // 정본: ssworks-axion-admin packages/frontend/src/components/ui/CompactBackBar.vue
  // 바꾼 점: Vuetify 명시 import · scoped CSS(유틸 클래스 대신).

  defineProps<{ label: string }>()

  const emit = defineEmits<{ back: [] }>()
</script>

<template>
  <div class="compact-back-bar">
    <VBtn prepend-icon="mdi-arrow-left" variant="text" @click="emit('back')">{{ label }}</VBtn>
  </div>
</template>

<style scoped>
  .compact-back-bar {
    display: flex;
    align-items: center;
    padding: 4px;
  }
</style>
