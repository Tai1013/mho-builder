<script setup lang="ts">
import { computed, ref } from 'vue'
import { type VisageSlots, activeVisageSets } from '../composables/visageBuild'
import { visageMap, visageSetMap } from '../data/visages'
import type { VisageSet } from '../types'
import { publicAssetUrl } from '../utils/publicAssetUrl'
import VisageSetDetail from './VisageSetDetail.vue'

/** 已發動的繪影套裝：圖示、名稱、觸發到幾件套，點了看說明；都沒發動就不顯示 */
const props = defineProps<{ visages: VisageSlots; /** 只顯示、不能點（配裝卡片整張都是打開選擇視窗） */ plain?: boolean }>()
const sets = computed(() => activeVisageSets(props.visages, visageMap, visageSetMap))
const detailSet = ref<VisageSet | null>(null)
</script>

<template>
  <div v-if="sets.length" class="chips">
    <component
      :is="plain ? 'span' : 'button'"
      v-for="s in sets"
      :key="s.set.id"
      class="chip"
      v-bind="plain ? {} : { type: 'button', 'aria-haspopup': 'dialog', onClick: () => (detailSet = s.set) }"
    >
      <img :src="publicAssetUrl(s.set.image)" alt="" width="16" height="16" />{{ s.set.name }}<b>{{ s.tier }} 件</b>
    </component>
    <VisageSetDetail v-if="detailSet" :set="detailSet" @close="detailSet = null" />
  </div>
</template>

<style scoped>
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: 26px;
  padding: 0 6px;
  border: 0;
  border-radius: 6px;
  background: var(--chip);
  font-size: 12px;
  white-space: nowrap;
  cursor: pointer;
}
@media (max-width: 350px) {
  .chip {
    gap: 3px;
    padding: 0 4px;
    font-size: 11px;
  }
}
.chip b {
  color: var(--good);
}
</style>
