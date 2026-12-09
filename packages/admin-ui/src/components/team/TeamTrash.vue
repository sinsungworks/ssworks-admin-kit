<script setup lang="ts">
  import { ref } from 'vue'
  import { VIcon } from 'vuetify/components'

  // 팀 휴지통 — `TeamTree` 편집 모드의 아래 막대(내부 컴포넌트 — 공개하지 않는다).
  //
  // 정본: ssworks-axion-admin packages/frontend/src/components/team/TeamDropbox.vue(문구 · 빨간 점선 · 끌어 올리면 강조 ·
  //       못 지우는 팀은 금지 효과)
  // 바꾼 점:
  //  - 끄는 팀을 he-tree 전역 `dragContext` 로 읽지 않는다 — 부모가 끄기 시작에서 잡은 번호로 판정(`accepts`)하고, 놓으면
  //    `drop` 만 낸다. 무엇을 지울지는 부모가 안다(축 UX 스펙 A6 · 3d D14).
  //  - 페이지에 따로 놓는 컴포넌트가 아니다 — `TeamTree` 가 그린다(스펙 §2-1 ⑤).
  //  - 포커스를 받지 않는다(글자는 화면 낭독기에 그대로) — 키보드 사용자는 ⋮ 삭제(스펙 §4-2-1 #5).

  const props = defineProps<{
    label: string
    /** 지금 끄는 팀을 받을까 — 메서드 꼴(bivariant). dragover · drop 에서 매번 묻는다 */
    accepts(): boolean
  }>()

  const emit = defineEmits<{ drop: [] }>()

  const over = ref(false)

  /**
   * dragenter · dragover 둘 다. 🔴 dragenter 도 취소한다 — Chrome 은 취소된 dragenter 로 놓을 곳을 정한다. dragover 만
   * 취소하면 빨리 끌어 들어와 바로 놓을 때(다음 dragover 전) drop 이 오지 않는다(실브라우저 확인 — 축 UX 스펙 §10).
   */
  function onDragOver(event: DragEvent): void {
    // 🔴 preventDefault 를 해야 drop 이 온다 — 못 받는 팀은 dropEffect 로 금지 커서를 보인다.
    //    받을 때만 부르면 바깥 파일을 놓을 때 브라우저가 파일을 열어 SPA 를 떠난다 — 늘 부르고 onDrop 이 다시 판정한다
    event.preventDefault()
    const ok = props.accepts()
    if (event.dataTransfer != null) event.dataTransfer.dropEffect = ok ? 'move' : 'none'
    over.value = ok
  }

  function onDragLeave(): void {
    over.value = false
  }

  function onDrop(event: DragEvent): void {
    event.preventDefault()
    over.value = false
    // 🔴 drop 에서 다시 본다 — dragover 뒤에 잠겼거나 끌기가 끝났을 수 있다
    if (props.accepts()) emit('drop')
  }
</script>

<template>
  <div
    class="team-trash"
    :class="{ 'team-trash--over': over }"
    @dragenter="onDragOver"
    @dragleave="onDragLeave"
    @dragover="onDragOver"
    @drop="onDrop"
  >
    <VIcon color="error" icon="mdi-delete" />
    <span>{{ label }}</span>
  </div>
</template>

<style scoped>
  .team-trash {
    display: flex;
    gap: 8px;
    align-items: center;
    justify-content: center;
    min-height: 56px;
    padding: 8px 12px;
    font-size: 0.875rem;
    color: rgb(var(--v-theme-error));
    border: 2px dashed rgb(var(--v-theme-error));
    border-radius: 4px;
    transition: background-color 0.15s;
  }

  .team-trash--over {
    background: rgba(var(--v-theme-error), 0.2);
  }

  /* 아이콘 · 글자 위를 지날 때 dragleave 가 튀어 강조가 깜박이지 않게 */
  .team-trash > * {
    pointer-events: none;
  }

  @media (prefers-reduced-motion: reduce) {
    .team-trash {
      transition: none;
    }
  }
</style>
