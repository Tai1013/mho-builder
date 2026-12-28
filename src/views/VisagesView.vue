<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { type VisageGroup, visageGroups, visageSetMap, visageSets, visageTags } from '../data/visages'
import type { VisageSet } from '../types'
import { publicAssetUrl } from '../utils/publicAssetUrl'
import CompactInput from '../components/CompactInput.vue'
import SeasonBadge from '../components/SeasonBadge.vue'
import SelectChip from '../components/SelectChip.vue'
import VisageSetDetail from '../components/VisageSetDetail.vue'
import VisageSetSelect from '../components/VisageSetSelect.vue'

/** 繪影圖鑑：分魔物、小怪兩區；自帶詞條只標種類，不列數值 */
type Kind = 'large' | 'small'
const SECTIONS: { kind: Kind; label: string }[] = [
  { kind: 'large', label: '魔物' },
  { kind: 'small', label: '小怪' },
]
const KINDS = [{ value: 'all', label: '全部' }, ...SECTIONS.map((s) => ({ value: s.kind, label: s.label }))]

const kind = ref('all')
const cost = ref('')
const setIds = ref<string[]>([])
const query = ref('')
const selectedSets = computed(() => setIds.value.map((id) => visageSetMap.get(id)!))
/** 點卡片上的套裝：開說明視窗 */
const detailSet = ref<VisageSet | null>(null)

const cards = visageGroups.map((group: VisageGroup) => {
  const [first] = group.visages
  const name = first.name.replace('繪影・', '')
  const sets = group.visages.map((v) => visageSetMap.get(v.setId)!)
  const tags = visageTags(first)
  return {
    key: group.key,
    kind: first.kind,
    name,
    cost: first.cost,
    season: first.season,
    image: publicAssetUrl(first.image),
    core: first.core?.effect,
    sets,
    tags,
    text: [name, first.core?.effect, ...sets.map((s) => s.name), ...tags].join('\n'),
  }
})

const COSTS = [...new Set(cards.map((c) => c.cost))].sort((a, b) => b - a)
const costOptions = [{ value: '', label: '全部佔用' }, ...COSTS.map((c) => ({ value: c, label: `佔用 ${c}` }))]
const hasMatch = () =>
  cards.some((c) => (kind.value === 'all' || c.kind === kind.value) && (!cost.value || c.cost === Number(cost.value)))
/** 種類和佔用互相衝突時（例如小怪＋佔用 4），以剛選的為準，另一個回到全部 */
function setKind(value: string) {
  kind.value = value
  if (!hasMatch()) cost.value = ''
}
function setCost(value: string) {
  cost.value = value
  if (!hasMatch()) kind.value = 'all'
}

const sections = computed(() => {
  const words = query.value.trim().split(/\s+/).filter(Boolean)
  return SECTIONS.filter((s) => kind.value === 'all' || kind.value === s.kind)
    .map((s) => ({
      ...s,
      cards: cards.filter(
        (c) =>
          c.kind === s.kind &&
          (!cost.value || c.cost === Number(cost.value)) &&
          (!setIds.value.length || c.sets.some((set) => setIds.value.includes(set.id))) &&
          words.every((word) => c.text.includes(word)),
      ),
    }))
    .filter((s) => s.cards.length)
})

// 篩選列固定在上面，捲到一半也能改條件；結果換了就回到最上面從頭看
watch([kind, cost, setIds, query], () => window.scrollTo({ top: 0 }))
</script>

<template>
  <main class="visages">
    <div class="filters">
      <div class="kinds" role="group" aria-label="種類">
        <button
          v-for="k in KINDS"
          :key="k.value"
          type="button"
          :class="{ on: kind === k.value }"
          :aria-pressed="kind === k.value"
          @click="setKind(k.value)"
        >
          {{ k.label }}
        </button>
      </div>
      <SelectChip class="cost-select" :value="cost" :options="costOptions" label="佔用" @change="setCost" />
      <VisageSetSelect v-model="setIds" />
      <CompactInput v-model="query" class="search" label="搜尋繪影" placeholder="搜尋名稱或效果" />
    </div>

    <section v-if="selectedSets.length" class="set-panel set-list" aria-label="套裝效果">
      <div v-for="s in selectedSets" :key="s.id">
        <h2><img :src="publicAssetUrl(s.image)" alt="" width="22" height="22" />{{ s.name }}</h2>
        <p v-for="e in s.effects" :key="e.pieces"><b>{{ e.pieces }} 件</b>{{ e.effect }}</p>
      </div>
    </section>
    <details v-else class="set-panel">
      <summary>套裝效果一覽</summary>
      <div class="set-list">
        <div v-for="s in visageSets" :key="s.id">
          <h2><img :src="publicAssetUrl(s.image)" alt="" width="22" height="22" loading="lazy" />{{ s.name }}</h2>
          <p v-for="e in s.effects" :key="e.pieces"><b>{{ e.pieces }} 件</b>{{ e.effect }}</p>
        </div>
      </div>
    </details>

    <section v-for="s in sections" :key="s.kind" :aria-label="s.label">
      <h2 class="section-title">{{ s.label }}<span class="count">{{ s.cards.length }} 種</span></h2>
      <ul class="grid" :class="s.kind">
        <li v-for="c in s.cards" :key="c.key" class="card">
          <div class="head">
            <img class="icon" :src="c.image" alt="" width="44" height="44" loading="lazy" decoding="async" />
            <div class="title">
              <h3>{{ c.name }}</h3>
              <div class="tags">
                <span class="cost">佔用 {{ c.cost }}</span>
                <span v-for="t in c.tags" :key="t" class="tag">{{ t }}</span>
                <SeasonBadge v-if="c.season !== 'S0'" :season="c.season" :title="`${c.season} 賽季新增`" />
              </div>
            </div>
          </div>
          <div class="sets">
            <button
              v-for="set in c.sets"
              :key="set.id"
              type="button"
              :class="{ on: setIds.includes(set.id) }"
              aria-haspopup="dialog"
              @click="detailSet = set"
            >
              <img :src="publicAssetUrl(set.image)" alt="" width="18" height="18" loading="lazy" />{{ set.name }}
            </button>
          </div>
          <p v-if="c.core" class="core">{{ c.core }}</p>
        </li>
      </ul>
    </section>
    <p v-if="!sections.length" class="empty">沒有符合的繪影</p>
  </main>

  <VisageSetDetail v-if="detailSet" :set="detailSet" @close="detailSet = null" />
</template>

<style scoped>
.visages {
  display: flex;
  flex-direction: column;
  gap: 14px;
  max-width: 1080px;
  margin: 0 auto;
  padding: 16px;
}
.filters {
  --pad: 16px;
  position: sticky;
  z-index: 4;
  top: var(--topbar-h);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  /* 底色蓋滿左右留白，卡片捲過去時才不會從旁邊露出來 */
  margin: calc(var(--pad) * -1) calc(var(--pad) * -1) -8px;
  padding: var(--pad) var(--pad) 8px;
  background: var(--bg);
}
.kinds {
  display: flex;
  gap: 4px;
}
.kinds button {
  height: 32px;
  padding: 0 12px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--surface);
  font-size: 13px;
  line-height: 1;
  cursor: pointer;
}
.kinds button.on {
  border-color: var(--accent);
  background: var(--accent);
  color: var(--on-accent);
}
.cost-select {
  height: 32px;
  padding: 0 10px;
  border-radius: 8px;
  font-weight: 400;
}
.search {
  flex: 1 1 180px;
}
.set-panel {
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--surface);
  font-size: 13px;
}
.set-panel summary {
  cursor: pointer;
}
.set-panel h2 {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0 0 4px;
  font-size: 14px;
  color: var(--text-strong);
}
.set-panel p {
  margin: 2px 0 0;
}
.set-panel b {
  margin-right: 6px;
  color: var(--accent);
  white-space: nowrap;
}
.set-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(280px, 100%), 1fr));
  gap: 14px 20px;
}
.set-panel .set-list {
  margin-top: 10px;
}
.section-title {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin: 0 0 8px;
  font-size: 15px;
  color: var(--text-strong);
}
.count {
  color: var(--muted);
  font-size: 12px;
  font-weight: 400;
}
.grid {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.grid.large {
  grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr));
}
.grid.small {
  grid-template-columns: repeat(auto-fill, minmax(min(240px, 100%), 1fr));
}
.card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  padding: 10px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--surface);
}
.head {
  display: flex;
  align-items: center;
  gap: 10px;
}
.icon {
  flex-shrink: 0;
  border-radius: 8px;
  /* 圖示是畫在深色底上的線稿，淺色主題也用深色底才看得清楚 */
  background: #2a2930;
  object-fit: contain;
}
.title {
  min-width: 0;
}
h3 {
  margin: 0 0 3px;
  font-size: 14px;
  line-height: 1.35;
  color: var(--text-strong);
}
.tags {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}
.cost,
.tag {
  padding: 0 7px;
  border-radius: 999px;
  background: var(--chip);
  font-size: 11px;
  line-height: 20px;
  white-space: nowrap;
}
.cost {
  background: var(--good-bg);
  color: var(--good);
  font-weight: 700;
}
.core {
  margin: 0;
  font-size: 13px;
}
.sets {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.sets button {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px 3px 5px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: none;
  font-size: 12px;
  cursor: pointer;
}
.sets button.on {
  border-color: var(--accent);
  background: var(--accent-bg);
}
@media (hover: hover) {
  .kinds button:not(.on):hover,
  .sets button:hover {
    border-color: var(--accent-border);
  }
}
.empty {
  margin: 24px 0;
  color: var(--muted);
  text-align: center;
}
@media (max-width: 760px) {
  .visages {
    padding: 12px;
  }
  .filters {
    --pad: 12px;
  }
}
</style>
