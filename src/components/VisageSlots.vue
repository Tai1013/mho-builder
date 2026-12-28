<script setup lang="ts">
import { visageMap } from '../data/visages'
import { type VisageSlots, coreExpired } from '../composables/visageBuild'
import { publicAssetUrl } from '../utils/publicAssetUrl'

/** 一排五格繪影，第一格是核心欄位；配裝卡片和選擇視窗共用 */
const props = defineProps<{ visages: VisageSlots; /** 選擇視窗正在選的那格 */ current?: number; /** 小圖排版不寫「核心」，失效改用框線顏色表示 */ hideCoreLabel?: boolean }>()
const emit = defineEmits<{ pick: [index: number] }>()

const get = (id: string | null) => (id ? visageMap.get(id) : undefined)
const slotName = (i: number) => (i ? `第 ${i + 1} 格繪影` : '核心繪影')
function label(id: string | null, i: number) {
  const v = get(id)
  if (!v) return `選擇${slotName(i)}`
  if (i === props.current) return `移除${slotName(i)}：${v.name.replace('繪影・', '')}`
  return `更換${slotName(i)}：${v.name.replace('繪影・', '')}，佔用 ${v.cost}${!i && coreExpired(v) ? '，核心效果已失效' : ''}`
}
const expired = (id: string | null) => {
  const v = get(id)
  return !!v && coreExpired(v)
}
</script>

<template>
  <div class="row">
    <button
      v-for="(id, i) in props.visages"
      :key="i"
      type="button"
      class="cell"
      :class="{ core: i === 0, current: i === current, expired: i === 0 && expired(id) }"
      :aria-label="label(id, i)"
      :aria-current="i === current || undefined"
      @click="emit('pick', i)"
    >
      <span class="icon" :class="{ empty: !id }">
        <template v-if="get(id)">
          <img :src="publicAssetUrl(get(id)!.image)" alt="" />
          <span class="cost">{{ get(id)!.cost }}</span>
          <span v-if="i === current" class="remove" aria-hidden="true">×</span>
        </template>
        <template v-else>＋</template>
      </span>
      <span v-if="i === 0 && !hideCoreLabel" class="core-label" :class="{ warn: expired(id) }">{{ expired(id) ? '核心失效' : '核心' }}</span>
    </button>
  </div>
</template>

<style scoped>
.row {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 6px;
  max-width: 380px;
}
.cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  min-width: 0;
  padding: 0;
  border: 0;
  border-radius: 9px;
  background: none;
  font: inherit;
  cursor: pointer;
}
.icon {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: min(52px, 100%);
  aspect-ratio: 1;
  border: 1px solid var(--border);
  border-radius: 9px;
  background: var(--chip);
  color: var(--accent);
  font-size: 18px;
  overflow: hidden;
}
.icon.empty {
  border-style: dashed;
  background: none;
}
.icon img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.core .icon {
  border: 2px solid var(--accent);
}
.core .icon.empty {
  border-style: dashed;
}
.core.expired .icon {
  border-color: var(--warn);
}
.current .icon {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
.cost {
  position: absolute;
  right: 0;
  bottom: 0;
  padding: 0 5px;
  border-radius: 6px 0 0 0;
  background: rgba(0, 0, 0, 0.72);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  line-height: 16px;
}
.remove {
  position: absolute;
  top: 0;
  right: 0;
  width: 14px;
  border-radius: 0 0 0 6px;
  background: var(--danger);
  color: #fff;
  font-size: 12px;
  font-weight: 700;
  line-height: 14px;
  text-align: center;
}
.core-label {
  color: var(--accent);
  font-size: 11px;
  font-weight: 700;
  line-height: 1.3;
  white-space: nowrap;
}
.core-label.warn {
  color: var(--warn);
}
@media (hover: hover) {
  .cell:hover .icon {
    border-color: var(--accent-border);
  }
}
</style>
