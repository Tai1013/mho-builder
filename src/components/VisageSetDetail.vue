<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useModalHistory } from '../composables/useModalHistory'
import type { VisageSet } from '../types'
import { publicAssetUrl } from '../utils/publicAssetUrl'

/** 繪影套裝的說明視窗，樣式同技能說明（SkillDetail）；內容只有幾行，手機上也用置中小視窗 */
defineProps<{ set: VisageSet }>()
const emit = defineEmits<{ close: [] }>()
const close = () => emit('close')
useModalHistory(close)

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
      <div
        ref="dialogEl"
        class="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="visage-set-title"
        tabindex="-1"
      >
        <header class="head">
          <img :src="publicAssetUrl(set.image)" alt="" width="28" height="28" />
          <h2 id="visage-set-title">{{ set.name }}</h2>
          <button type="button" class="close-btn" aria-label="關閉" @click="close">×</button>
        </header>
        <ul class="effects">
          <li v-for="e in set.effects" :key="e.pieces">
            <b>{{ e.pieces }} 件</b>
            <span>{{ e.effect }}</span>
          </li>
        </ul>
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
.effects {
  list-style: none;
  margin: 14px 16px 18px;
  padding: 0;
  border: 1px solid var(--border);
  border-radius: 10px;
}
.effects li {
  display: flex;
  gap: 10px;
  padding: 9px 10px;
  font-size: 14px;
}
.effects li + li {
  border-top: 1px solid var(--border);
}
.effects b {
  flex-shrink: 0;
  width: 36px;
  color: var(--accent);
}
</style>
