<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useBuild } from '../composables/useBuild'
import { useModalHistory } from '../composables/useModalHistory'
import { VISAGE_MAX_COST, coreExpired, visageBudget, visageCost } from '../composables/visageBuild'
import { visageMap, visageSetMap, visageTags, visages as allVisages } from '../data/visages'
import { useUiPrefs } from '../stores/uiPrefs'
import { publicAssetUrl } from '../utils/publicAssetUrl'
import CompactInput from './CompactInput.vue'
import SelectChip from './SelectChip.vue'
import ToggleSwitch from './ToggleSwitch.vue'
import VisageRow from './VisageRow.vue'
import VisageSetSelect from './VisageSetSelect.vue'

/** 選繪影：五格固定在上面，選完自動跳到下一個空格；沒有空格或佔用用完就關閉 */
const props = defineProps<{ index: number }>()
const emit = defineEmits<{ close: [] }>()
const { visages, setVisage } = useBuild()
const { showVisageEffects } = storeToRefs(useUiPrefs())
const close = () => emit('close')
const { isTop } = useModalHistory(close)

const index = ref(props.index)
const isCore = computed(() => index.value === 0)
const selectedId = computed(() => visages.value[index.value])
const total = computed(() => visageCost(visages.value, visageMap))
const budget = computed(() => visageBudget(visages.value, index.value, visageMap))

/** 種類和佔用放同一個下拉（小怪都是佔用 1），手機上才放得下 */
const type = ref('')
const setIds = ref<string[]>([])
const query = ref('')
const typeOptions = [
  { value: '', label: '全部種類' },
  { value: 'large', label: '魔物' },
  { value: 'small', label: '小怪' },
  { value: '4', label: '佔用 4' },
  { value: '3', label: '佔用 3' },
]

const entries = allVisages.map((v) => {
  const set = visageSetMap.get(v.setId)!
  const name = v.name.replace('繪影・', '')
  const tags = visageTags(v)
  return { v, name, set, tags, image: publicAssetUrl(v.image), setImage: publicAssetUrl(set.image), expired: coreExpired(v), text: `${name}\n${set.name}\n${v.core?.effect ?? ''}\n${tags.join('\n')}` }
})

const items = computed(() => {
  const words = query.value.trim().split(/\s+/).filter(Boolean)
  const equippedSets = new Set(visages.value.flatMap((id, i) => (id && i !== index.value ? [visageMap.get(id)!.setId] : [])))
  const equipped = new Set(visages.value.filter((_, i) => i !== index.value))
  // 放得下的、（核心格）核心效果有用的、能增加已裝備套裝件數的（重複的不算）、新賽季的，依序排前面；其餘照資料順序
  const rank = (e: (typeof entries)[number]) => [
    e.v.cost > budget.value,
    isCore.value && (!e.v.core || e.expired),
    isCore.value && !e.v.core,
    !equippedSets.has(e.v.setId) || equipped.has(e.v.id),
    e.v.season === 'S0',
  ].reduce((sum, bad) => sum * 2 + Number(bad), 0)
  return entries
    .filter((e) =>
      (!type.value || e.v.kind === type.value || e.v.cost === Number(type.value))
      && (!setIds.value.length || setIds.value.includes(e.v.setId))
      && words.every((word) => e.text.includes(word)))
    .map((e) => ({ ...e, over: e.v.cost > budget.value, rank: rank(e) }))
    .sort((a, b) => a.rank - b.rank)
})

/** 點別格是切換過去，再點一次目前這格是移除 */
function pickSlot(i: number) {
  if (i === index.value) setVisage(i, null)
  else index.value = i
}

function choose(id: string) {
  if (selectedId.value === id) {
    setVisage(index.value, null)
    return
  }
  setVisage(index.value, id)
  // 從目前這格往後找空格，找不到再從頭找
  const order = visages.value.map((_, i) => (index.value + i) % visages.value.length)
  const next = order.find((i) => !visages.value[i])
  if (next === undefined || total.value >= VISAGE_MAX_COST) close()
  else index.value = next
}

const listEl = ref<HTMLElement | null>(null)
watch([index, type, setIds, query], () => nextTick(() => listEl.value?.scrollTo({ top: 0 })))

const sheetEl = ref<HTMLElement | null>(null)
function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && isTop()) close()
}
onMounted(() => {
  document.addEventListener('keydown', onKeydown)
  nextTick(() => sheetEl.value?.focus({ preventScroll: true }))
})
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Teleport to="body">
    <div class="backdrop" @click.self="close">
      <div ref="sheetEl" class="sheet" role="dialog" aria-modal="true" aria-labelledby="visage-title" tabindex="-1">
        <header class="sheet-head">
          <div class="title-row">
            <h2 id="visage-title">選擇繪影</h2>
            <span class="total" aria-live="polite"><span class="total-label">佔用 </span><b>{{ total }}/{{ VISAGE_MAX_COST }}</b></span>
            <ToggleSwitch v-model="showVisageEffects" class="effects-switch">說明</ToggleSwitch>
            <button type="button" class="close-btn" aria-label="關閉" @click="close">×</button>
          </div>
          <VisageRow :visages="visages" :current="index" @pick="pickSlot" />
          <div class="filters">
            <SelectChip class="type-select" :value="type" :options="typeOptions" label="種類" @change="type = $event" />
            <VisageSetSelect v-model="setIds" />
            <CompactInput v-model="query" class="search" label="搜尋繪影" placeholder="搜尋" />
          </div>
        </header>
        <div ref="listEl" class="list">
          <div class="grid" :class="{ wide: showVisageEffects }">
            <button
              v-for="e in items"
              :key="e.v.id"
              type="button"
              class="item"
              :class="{ on: e.v.id === selectedId }"
              :disabled="e.over"
              :aria-pressed="e.v.id === selectedId"
              @click="choose(e.v.id)"
            >
              <span class="icon">
                <img :src="e.image" alt="" loading="lazy" decoding="async" />
                <span class="cost">{{ e.v.cost }}</span>
              </span>
              <span class="text">
                <span class="name">{{ e.name }}</span>
                <span class="sub">
                  <span v-if="e.over">佔用不足</span>
                  <span v-else class="set"><img :src="e.setImage" alt="" width="14" height="14" loading="lazy" />{{ e.set.name }}</span>
                  <span class="tags"><span v-for="t in e.tags" :key="t" class="tag">{{ t }}</span></span>
                </span>
                <span v-if="showVisageEffects && (e.v.core || isCore)" class="core">
                  <b v-if="e.expired">已失效：</b>{{ e.v.core?.effect ?? '沒有核心效果' }}
                </span>
              </span>
            </button>
          </div>
          <p v-if="!items.length" class="empty">沒有符合的繪影</p>
        </div>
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
.sheet {
  width: min(760px, 100%);
  height: min(88vh, 920px);
  background: var(--bg);
  border-radius: 14px;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  outline: none;
}
/* 手機：全螢幕 */
@media (max-width: 720px) {
  .backdrop {
    padding: 0;
  }
  .sheet {
    width: 100%;
    height: 100%;
    border-radius: 0;
  }
}
.sheet-head {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 10px 12px;
  padding-top: max(10px, env(safe-area-inset-top));
  background: var(--surface);
  border-bottom: 1px solid var(--border);
}
.title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
}
/* 很窄的手機：只留數字，標題列才放得下 */
@media (max-width: 350px) {
  .total-label {
    display: none;
  }
}
.title-row h2 {
  margin: 0;
  font-size: 18px;
  color: var(--text-strong);
}
.total {
  margin-right: auto;
  color: var(--muted);
  font-size: 13px;
}
.total b {
  color: var(--accent);
  font-variant-numeric: tabular-nums;
}
/* 比主頁的開關好按：整個高度都能點 */
.effects-switch {
  /* 文字在左、開關在右 */
  flex-direction: row-reverse;
  min-height: 36px;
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
.filters {
  display: flex;
  gap: 6px;
}
.type-select {
  height: 32px;
  padding: 0 10px;
  border-radius: 8px;
  font-weight: 400;
}
.search {
  flex: 1;
}
.list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 8px 12px max(24px, env(safe-area-inset-bottom));
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 6px;
}
.grid.wide {
  grid-template-columns: repeat(auto-fill, minmax(min(280px, 100%), 1fr));
}
.item {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  padding: 7px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--surface);
  color: var(--text);
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.item:disabled {
  opacity: 0.45;
  cursor: default;
}
.item.on {
  border-color: var(--accent);
  background: var(--accent-bg);
  box-shadow: 0 0 0 1px var(--accent);
}
.icon {
  position: relative;
  flex: 0 0 40px;
  height: 40px;
  border-radius: 8px;
  background: var(--chip);
  overflow: hidden;
}
.icon img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.cost {
  position: absolute;
  right: 0;
  bottom: 0;
  padding: 0 4px;
  border-radius: 5px 0 0 0;
  background: rgba(0, 0, 0, 0.72);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  line-height: 15px;
}
.text {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}
.name {
  color: var(--text-strong);
  font-size: 13px;
  font-weight: 700;
  line-height: 1.3;
}
.sub {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px 6px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.35;
}
.set {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}
/* 自帶詞條：放不下時整組換到下一行 */
.tags {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 3px;
}
.tag {
  padding: 0 5px;
  border-radius: 999px;
  background: var(--chip);
  color: var(--text);
  font-size: 10px;
  line-height: 16px;
  white-space: nowrap;
}
.core {
  font-size: 12px;
  line-height: 1.4;
}
.core b {
  color: var(--warn);
}
.empty {
  margin: 24px 0;
  color: var(--muted);
  font-size: 13px;
  text-align: center;
}
@media (hover: hover) {
  .close-btn:hover {
    color: var(--accent);
  }
  .item:not(:disabled, .on):hover {
    background: var(--hover);
  }
}
</style>
