<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { PARTS, type CrewKind } from '../data'
import { useBuild } from '../composables/useBuild'
import { useUiPrefs } from '../stores/uiPrefs'
import SlotCard from '../components/SlotCard.vue'
import ArmorPicker from '../components/ArmorPicker.vue'
import SkillSummary from '../components/SkillSummary.vue'
import BuildStats from '../components/BuildStats.vue'
import CrewCard from '../components/CrewCard.vue'
import CrewPicker from '../components/CrewPicker.vue'
import ToggleSwitch from '../components/ToggleSwitch.vue'
import VisageCard from '../components/VisageCard.vue'
import VisagePicker from '../components/VisagePicker.vue'

/** 配裝頁（首頁） */
const { clearAll, pickerOpen, syncHash } = useBuild()
const { compactSlots } = storeToRefs(useUiPrefs())
/** 冒險者／隨從選擇視窗：打開時是哪一種 */
const crewOpen = ref<CrewKind | null>(null)
/** 繪影選擇視窗：打開時從哪一格開始選 */
const visageOpen = ref<number | null>(null)

// 從別的頁面回來時網址沒有配裝代碼，補回去才能直接複製分享
onMounted(syncHash)
</script>

<template>
  <main class="layout">
    <!-- 已裝備／技能數放最上面，讓下面的裝備和技能連在一起 -->
    <BuildStats class="top-stats" />
    <section class="slots" :class="{ compact: compactSlots }" aria-label="裝備欄位">
      <div class="slots-bar">
        <h2>裝備</h2>
        <ToggleSwitch v-model="compactSlots">簡易排版</ToggleSwitch>
        <button type="button" class="ghost clear-btn" aria-label="清除全部裝備" @click="clearAll">清除</button>
      </div>
      <!-- 最上面左右兩格：冒險者、隨從 -->
      <div class="crew-row">
        <CrewCard kind="adventurer" :compact="compactSlots" @open="crewOpen = 'adventurer'" />
        <CrewCard kind="buddy" :compact="compactSlots" @open="crewOpen = 'buddy'" />
      </div>
      <SlotCard v-for="p in PARTS" :key="p.id" :part="p.id" :label="p.label" :compact="compactSlots" />
      <VisageCard :compact="compactSlots" @open="visageOpen = $event" />
    </section>
    <SkillSummary :compact="compactSlots" />
  </main>

  <ArmorPicker v-if="pickerOpen" />
  <CrewPicker v-if="crewOpen" :kind="crewOpen" @close="crewOpen = null" />
  <VisagePicker v-if="visageOpen !== null" :index="visageOpen" @close="visageOpen = null" />
</template>

<style scoped>
.layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 16px;
  padding: 16px;
  max-width: 1080px;
  margin: 0 auto;
  align-items: start;
}
.top-stats {
  grid-column: 1 / -1;
}
.slots {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.slots.compact {
  gap: 6px;
}
.crew-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: inherit;
}
.slots-bar {
  display: flex;
  align-items: center;
  gap: 12px;
}
.clear-btn {
  height: 28px;
  padding: 0 10px;
  font-size: 13px;
  line-height: 1;
}
.slots-bar h2 {
  margin: 0 auto 0 0;
  font-size: 13px;
  color: var(--muted);
  font-weight: 600;
}
@media (max-width: 760px) {
  .layout {
    grid-template-columns: minmax(0, 1fr);
    padding: 12px;
    gap: 14px;
  }
}
</style>
