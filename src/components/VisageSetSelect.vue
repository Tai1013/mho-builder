<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { visageSetMap, visageSets } from '../data/visages'
import { publicAssetUrl } from '../utils/publicAssetUrl'

/** 套裝篩選。原生下拉選單的選項不能放圖示，所以自己做；空字串是全部套裝 */
const model = defineModel<string>({ required: true })

const open = ref(false)
/** 選單靠左展開會超出畫面右邊時，改成靠右對齊 */
const alignRight = ref(false)
const rootEl = ref<HTMLElement | null>(null)
const buttonEl = ref<HTMLButtonElement | null>(null)
const menuEl = ref<HTMLElement | null>(null)
const selected = computed(() => visageSetMap.get(model.value))
const options = [{ id: '', name: '全部套裝', image: '' }, ...visageSets]

const items = () => [...(rootEl.value?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])]

async function show() {
  alignRight.value = false
  open.value = true
  await nextTick()
  alignRight.value = (menuEl.value?.getBoundingClientRect().right ?? 0) > document.documentElement.clientWidth - 8
  const list = items()
  ;(list.find((el) => el.getAttribute('aria-selected') === 'true') ?? list[0])?.focus()
}
function close(refocus = true) {
  open.value = false
  if (refocus) buttonEl.value?.focus({ preventScroll: true })
}
function choose(id: string) {
  model.value = id
  close()
}
function onListKeydown(e: KeyboardEvent) {
  const list = items()
  const at = list.indexOf(document.activeElement as HTMLElement)
  const next = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: list.length - 1 }[e.key]
  if (next !== undefined) {
    e.preventDefault()
    list[Math.min(Math.max(next, 0), list.length - 1)]?.focus()
  } else if (e.key === 'Escape') close()
  else if (e.key === 'Tab') close(false)
}
function onPointerDown(e: PointerEvent) {
  if (open.value && !rootEl.value?.contains(e.target as Node)) close(false)
}
onMounted(() => document.addEventListener('pointerdown', onPointerDown))
onBeforeUnmount(() => document.removeEventListener('pointerdown', onPointerDown))
</script>

<template>
  <div ref="rootEl" class="set-select">
    <button
      ref="buttonEl"
      type="button"
      class="face"
      aria-haspopup="listbox"
      :aria-expanded="open"
      :aria-label="`套裝：${selected?.name ?? '全部套裝'}`"
      @click="open ? close() : show()"
    >
      <img v-if="selected" :src="publicAssetUrl(selected.image)" alt="" width="18" height="18" />
      {{ selected?.name ?? '全部套裝' }}<span class="caret" />
    </button>
    <div v-if="open" ref="menuEl" class="menu" :class="{ right: alignRight }" role="listbox" aria-label="套裝" @keydown="onListKeydown">
      <button
        v-for="o in options"
        :key="o.id"
        type="button"
        role="option"
        tabindex="-1"
        :aria-selected="o.id === model"
        @click="choose(o.id)"
      >
        <img v-if="o.image" :src="publicAssetUrl(o.image)" alt="" width="22" height="22" />
        <span v-else class="no-icon" />
        {{ o.name }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.set-select {
  position: relative;
}
.face {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 32px;
  padding: 0 10px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
  font-size: 13px;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
}
.caret {
  border-left: 4px solid transparent;
  border-right: 4px solid transparent;
  border-top: 5px solid var(--muted);
}
.menu {
  position: absolute;
  z-index: 4;
  top: calc(100% + 4px);
  left: 0;
  display: flex;
  flex-direction: column;
  width: max-content;
  min-width: 100%;
  max-height: min(420px, 60vh);
  padding: 4px;
  overflow-y: auto;
  overscroll-behavior: contain;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--surface);
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.18);
}
.menu.right {
  right: 0;
  left: auto;
}
.menu button {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 8px;
  min-height: 36px;
  padding: 0 14px 0 8px;
  border: 0;
  border-radius: 7px;
  background: none;
  font-size: 13px;
  text-align: left;
  white-space: nowrap;
  cursor: pointer;
}
.menu button:focus {
  background: var(--hover);
}
.menu button[aria-selected='true'] {
  background: var(--accent-bg);
  color: var(--accent);
  font-weight: 700;
}
.menu button:focus-visible {
  box-shadow: inset 0 0 0 1px var(--accent-border);
}
.no-icon {
  width: 22px;
}
@media (hover: hover) {
  .face:hover {
    border-color: var(--accent-border);
  }
  .menu button:not([aria-selected='true']):hover {
    background: var(--hover);
  }
}
</style>
