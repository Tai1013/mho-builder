<script setup lang="ts">
import { computed } from 'vue'
import { useBuild } from '../composables/useBuild'
import { VISAGE_MAX_COST, activeVisageSets, coreExpired, visageCost } from '../composables/visageBuild'
import { visageMap, visageSetMap } from '../data/visages'
import { publicAssetUrl } from '../utils/publicAssetUrl'
import VisageRow from './VisageRow.vue'
import VisageSlots from './VisageSlots.vue'

/** 配裝頁的繪影：五格一張卡。簡易排版只列套裝件數，一般排版再加核心和套裝效果 */
defineProps<{ compact?: boolean }>()
const emit = defineEmits<{ open: [index: number] }>()
const { visages } = useBuild()

const cost = computed(() => visageCost(visages.value, visageMap))
const sets = computed(() => activeVisageSets(visages.value, visageMap, visageSetMap))
const core = computed(() => (visages.value[0] ? visageMap.get(visages.value[0]) : undefined))

/** 點卡片其他地方也能打開：還放得下就從第一個空格開始，不然從核心格；點圖示則是換那一格 */
function openCard(event: MouseEvent) {
  if ((event.target as Element).closest('button')) return
  const empty = visages.value.indexOf(null)
  emit('open', empty >= 0 && cost.value < VISAGE_MAX_COST ? empty : 0)
}
</script>

<template>
  <section class="visage" aria-label="繪影">
    <div class="bar">
      <h2>繪影</h2>
      <span>佔用 <b>{{ cost }}/{{ VISAGE_MAX_COST }}</b></span>
    </div>
    <div v-if="compact" class="card" @click="openCard">
      <VisageRow :visages="visages" plain-sets @pick="emit('open', $event)" />
    </div>
    <div v-else class="card" @click="openCard">
      <VisageSlots :visages="visages" @pick="emit('open', $event)" />
      <p v-if="core?.core" class="effect" :class="{ off: coreExpired(core) }">
        <b>核心</b>
        <span><em v-if="coreExpired(core)">核心效果已失效</em>{{ core.core.effect }}</span>
      </p>
      <div v-for="s in sets" :key="s.set.id" class="set">
        <div class="set-name">
          <img :src="publicAssetUrl(s.set.image)" alt="" width="18" height="18" />{{ s.set.name }}<b>{{ s.count }} 件</b>
        </div>
        <p v-for="e in s.effects" :key="e.pieces" class="effect">
          <b>{{ e.pieces }} 件</b><span>{{ e.effect }}</span>
        </p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.bar {
  display: flex;
  align-items: baseline;
  margin: 6px 0;
  color: var(--muted);
  font-size: 13px;
  font-weight: 600;
}
.bar h2 {
  margin: 0 auto 0 0;
  font-size: inherit;
  font-weight: inherit;
}
.bar b {
  color: var(--accent);
  font-variant-numeric: tabular-nums;
}
.card {
  padding: 10px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--surface);
  cursor: pointer;
}
@media (hover: hover) {
  .card:hover {
    border-color: var(--accent-border);
  }
}
.set-name b {
  color: var(--good);
}
.set {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--border);
}
.set-name {
  display: flex;
  align-items: center;
  gap: 5px;
  color: var(--text-strong);
  font-size: 13px;
  font-weight: 700;
}
.effect {
  display: flex;
  gap: 8px;
  margin: 4px 0 0;
  font-size: 13px;
}
.effect > b {
  flex: 0 0 32px;
  color: var(--accent);
}
.card > .effect {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--border);
}
.effect.off > b,
.effect.off > span {
  color: var(--muted);
}
.effect em {
  display: block;
  color: var(--warn);
  font-style: normal;
  font-weight: 700;
}
</style>
