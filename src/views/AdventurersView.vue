<script setup lang="ts">
import { computed, ref } from 'vue'
import { passiveGroups } from '../data/adventurerPassives'
import { publicAssetUrl } from '../utils/publicAssetUrl'
import InfoDialog from '../components/InfoDialog.vue'
import SeasonBadge from '../components/SeasonBadge.vue'
import SelectChip from '../components/SelectChip.vue'
import VisageSetDetail from '../components/VisageSetDetail.vue'
import type { VisageSet } from '../types'

/** 角色圖鑑（懶人包）：一張卡片回答要堆什麼、裝什麼繪影、帶哪個隨從、當隊友給什麼；依核心被動吃哪種數值分區 */
const tag = ref('全部')
const TAGS = ['全部', ...passiveGroups.map((g) => g.tag)]

/** 點套裝：開說明視窗 */
const detailSet = ref<VisageSet | null>(null)
/** 點「?」：開推薦理由視窗 */
const adviceOf = ref<(typeof passiveGroups)[number]['adventurers'][number] | null>(null)

/** 核心被動的階數（從 0 開始），預設最高 */
const MAX_RANK = 3
const rank = ref(MAX_RANK)
const rankOptions = ['Ⅰ', 'Ⅱ', 'Ⅲ', '最高'].map((label, i) => ({ value: i, label: i === MAX_RANK ? label : `被動${label}` })).reverse()
const groups = computed(() =>
  passiveGroups
    .filter((g) => tag.value === '全部' || g.tag === tag.value)
    .map((g) => ({ ...g, adventurers: g.adventurers.map((a) => ({ ...a, ...a.ranks[rank.value] })) })),
)
</script>

<template>
  <main class="adventurers">
    <div class="filters">
      <div class="kinds" role="group" aria-label="建議詞條">
        <button v-for="t in TAGS" :key="t" type="button" :class="{ on: tag === t }" :aria-pressed="tag === t" @click="tag = t">
          {{ t }}
        </button>
      </div>
      <SelectChip class="rank" :value="rank" :options="rankOptions" label="核心被動階數" @change="rank = Number($event)" />
    </div>
    <p class="hint">數值都是面板總數值，要用該角色專精屬性的武器才有效。點繪影可看套裝效果，點「?」看推薦理由；「隊友技能」是不當主控時自動觸發的，可以看誰跟誰搭。</p>

    <section v-for="g in groups" :key="g.tag" :aria-label="`建議${g.tag}`">
      <h2>建議走{{ g.tag }}<span class="count">{{ g.adventurers.length }} 位</span></h2>
      <ul class="grid">
        <li v-for="a in g.adventurers" :key="a.id" class="card">
          <div class="head">
            <img :src="publicAssetUrl(a.image)" alt="" width="44" height="44" loading="lazy" decoding="async" />
            <div class="title">
              <h3>{{ a.name }}</h3>
              <div class="tags">
                <span class="tag">{{ a.weapon }}</span>
                <span class="tag">{{ a.element === '全屬性' ? a.element : `${a.element}屬性` }}</span>
                <span class="tag">{{ a.type }}</span>
              </div>
            </div>
            <div v-if="a.buddy" class="buddy" role="group" :aria-label="`隨從：${a.buddy.name}`">
              <img :src="publicAssetUrl(a.buddy.image)" alt="" width="30" height="30" loading="lazy" decoding="async" />
              <span>{{ a.buddy.name }}</span>
            </div>
          </div>
          <p class="target">{{ a.tag === '屬性' ? '屬性專精' : a.stat }} <b>{{ a.target }}%</b> 上限</p>
          <dl v-if="a.sets.length" class="picks">
            <dt>繪影</dt>
            <dd class="sets">
              <button v-for="s in a.sets" :key="s.set.id" type="button" class="pick" aria-haspopup="dialog" @click="detailSet = s.set">
                <img :src="publicAssetUrl(s.set.image)" alt="" width="18" height="18" loading="lazy" />{{ s.set.name }}
                <SeasonBadge v-if="s.season !== 'S0'" :season="s.season" />
              </button>
              <button type="button" class="why" :aria-label="`為什麼推薦${a.name}這些繪影`" aria-haspopup="dialog" @click="adviceOf = a">?</button>
            </dd>
          </dl>
          <div v-if="a.teamSkills.length" class="team">
            <h4>隊友技能</h4>
            <p v-for="t in a.teamSkills" :key="t.trigger"><b>{{ t.trigger }}</b>{{ t.effect }}</p>
          </div>
          <details>
            <summary>被動說明</summary>
            <p>{{ a.passive }}</p>
            <p v-if="rank === MAX_RANK" class="extra">{{ a.extra }}</p>
            <p v-if="rank === MAX_RANK"><b>核心屬性</b>{{ a.core }}</p>
          </details>
        </li>
      </ul>
    </section>
  </main>

  <VisageSetDetail v-if="detailSet" :set="detailSet" @close="detailSet = null" />
  <InfoDialog v-if="adviceOf" :title="`${adviceOf.name}的推薦繪影`" :image="adviceOf.image" @close="adviceOf = null">
    <ul class="advice">
      <li v-for="s in adviceOf.sets" :key="s.set.id">
        <b><img :src="publicAssetUrl(s.set.image)" alt="" width="20" height="20" />{{ s.set.name }}</b>
        <p>{{ s.why }}</p>
      </li>
    </ul>
    <p class="advice-note">依套裝效果和角色技能分析，沒有實測傷害。</p>
  </InfoDialog>
</template>

<style scoped>
.adventurers {
  --pad: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  max-width: 1080px;
  margin: 0 auto;
  padding: var(--pad);
}
.filters {
  position: sticky;
  z-index: 4;
  top: var(--topbar-h);
  display: flex;
  align-items: center;
  justify-content: space-between;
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
.rank {
  height: 32px;
  padding: 0 10px;
  border-radius: 8px;
  font-weight: 400;
}
.filters button {
  height: 32px;
  padding: 0 12px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--surface);
  font-size: 13px;
  line-height: 1;
  cursor: pointer;
}
.filters button.on {
  border-color: var(--accent);
  background: var(--accent);
  color: var(--on-accent);
}
@media (hover: hover) {
  .filters button:not(.on):hover {
    border-color: var(--accent-border);
  }
}
.hint {
  margin: 0;
  color: var(--muted);
  font-size: 12px;
}
h2 {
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
  grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr));
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  padding: 10px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--surface);
  font-size: 13px;
}
.head {
  display: flex;
  align-items: center;
  gap: 10px;
}
.head img {
  flex-shrink: 0;
  border-radius: 8px;
  background: var(--chip);
  object-fit: cover;
}
.title {
  min-width: 0;
}
/* 對應的隨從：放右上角，總高和左邊頭像一樣 */
.buddy {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex-shrink: 0;
  gap: 2px;
  margin-left: auto;
  color: var(--muted);
  font-size: 11px;
  line-height: 12px;
  white-space: nowrap;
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
  gap: 4px;
}
.tag {
  padding: 0 7px;
  border-radius: 999px;
  background: var(--chip);
  font-size: 11px;
  line-height: 20px;
  white-space: nowrap;
}
.card p {
  margin: 0;
}
.card .target {
  padding: 5px 10px;
  border-radius: 8px;
  background: var(--good-bg);
  color: var(--good);
}
.target b {
  font-size: 16px;
}
.picks {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 4px 10px;
  margin: 2px 0 0;
}
/* 標題和每一列同高（26px），文字才會跟圖示對齊 */
.picks dt {
  color: var(--muted);
  font-size: 12px;
  line-height: 26px;
}
.picks dd {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 10px;
  min-width: 0;
  margin: 0;
}
.picks .sets {
  gap: 4px;
}
.pick {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: 26px;
  white-space: nowrap;
}
.pick img {
  border-radius: 6px;
}
button.pick {
  padding: 0 6px;
  border: 0;
  border-radius: 6px;
  background: var(--chip);
  font-size: 12px;
  cursor: pointer;
}
.why {
  width: 26px;
  height: 26px;
  padding: 0;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: none;
  color: var(--muted);
  font-size: 13px;
  line-height: 1;
  cursor: pointer;
}
@media (hover: hover) {
  .why:hover {
    border-color: var(--accent-border);
    color: var(--accent);
  }
}
.advice {
  margin: 14px 16px 0;
  padding: 0;
  border: 1px solid var(--border);
  border-radius: 10px;
  list-style: none;
}
.advice li {
  padding: 10px;
  font-size: 14px;
}
.advice li + li {
  border-top: 1px solid var(--border);
}
.advice b {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--text-strong);
}
.advice p {
  margin: 4px 0 0;
}
.advice-note {
  margin: 8px 16px 16px;
  color: var(--muted);
  font-size: 12px;
}
.team {
  padding-top: 6px;
  border-top: 1px solid var(--border);
}
h4 {
  margin: 0 0 2px;
  color: var(--muted);
  font-size: 12px;
  font-weight: 400;
}
.team p + p {
  margin-top: 4px;
}
/* 同一列卡片等高時，被動說明對齊在底部 */
details {
  margin-top: auto;
}
summary {
  padding: 4px 0;
  color: var(--muted);
  font-size: 12px;
  cursor: pointer;
}
details p + p {
  margin-top: 4px;
}
details b,
.team b {
  margin-right: 6px;
  color: var(--text-strong);
}
.card .extra {
  color: var(--muted);
  font-size: 12px;
}
@media (max-width: 760px) {
  .adventurers {
    --pad: 12px;
  }
}
</style>
