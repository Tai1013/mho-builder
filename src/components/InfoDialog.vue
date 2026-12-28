<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, useId } from 'vue'
import { useModalHistory } from '../composables/useModalHistory'
import { publicAssetUrl } from '../utils/publicAssetUrl'

/** 短說明視窗的外框，樣式同技能說明（SkillDetail）；內容只有幾行，手機上也用置中小視窗 */
defineProps<{ title: string; image: string }>()
const emit = defineEmits<{ close: [] }>()
const close = () => emit('close')
useModalHistory(close)

const titleId = useId()
const dialogEl = ref<HTMLElement | null>(null)
function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') close()
}
onMounted(() => {
  document.addEventListener('keydown', onKeydown)
  nextTick(() => dialogEl.value?.focus({ preventScroll: true }))
})
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Teleport to="body">
    <div class="backdrop" @click.self="close">
      <div ref="dialogEl" class="dialog" role="dialog" aria-modal="true" :aria-labelledby="titleId" tabindex="-1">
        <header class="head">
          <img :src="publicAssetUrl(image)" alt="" width="28" height="28" />
          <h2 :id="titleId">{{ title }}</h2>
          <button type="button" class="close-btn" aria-label="關閉" @click="close">×</button>
        </header>
        <slot />
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.backdrop {
  position: fixed;
  inset: 0;
  z-index: 100;
  background: rgba(12, 10, 16, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}
.dialog {
  width: min(560px, 100%);
  max-height: 88vh;
  overflow-y: auto;
  overscroll-behavior: contain;
  background: var(--surface);
  border-radius: 14px;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
  outline: none;
}
.head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 12px 10px 16px;
  border-bottom: 1px solid var(--border);
}
.head img {
  border-radius: 6px;
  object-fit: cover;
}
.head h2 {
  margin: 0 auto 0 0;
  font-size: 18px;
  color: var(--text-strong);
}
.close-btn {
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 999px;
  background: var(--chip);
  color: var(--text);
  font-size: 22px;
  line-height: 1;
  cursor: pointer;
  flex-shrink: 0;
}
@media (hover: hover) {
  .close-btn:hover {
    color: var(--accent);
  }
}
</style>
