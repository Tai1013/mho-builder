<script setup lang="ts">
import type { VisageSlots as Slots } from '../composables/visageBuild'
import VisageSetChips from './VisageSetChips.vue'
import VisageSlots from './VisageSlots.vue'

/** 五格縮小靠左，已發動的套裝直排靠右，上下置中；配裝頁簡易排版和選擇視窗共用 */
defineProps<{
  visages: Slots
  /** 選擇視窗正在選的那格 */
  current?: number
  /** 套裝標籤只顯示、不能點 */
  plainSets?: boolean
}>()
const emit = defineEmits<{ pick: [index: number] }>()
</script>

<template>
  <div class="side">
    <VisageSlots class="slots" hide-core-label :visages="visages" :current="current" @pick="emit('pick', $event)" />
    <VisageSetChips class="chips" :plain="plainSets" :visages="visages" />
  </div>
</template>

<style scoped>
.side {
  display: flex;
  align-items: center;
  gap: 8px;
  /* 兩組套裝的高度，套裝出現或消失時版面不會跳動 */
  min-height: 56px;
}
/* 寬度固定比例，有沒有套裝都一樣大 */
.slots {
  flex: 0 0 57%;
  max-width: 260px;
  gap: 4px;
}
/* 圖示小，佔用數字也縮小，才不會蓋住圖案；選取框靠近一點，才不會碰到隔壁 */
.slots :deep(.cost) {
  padding: 0 3px;
  font-size: 10px;
  line-height: 13px;
}
.slots :deep(.current .icon) {
  outline-offset: 1px;
}
.chips {
  flex: 1;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  min-width: 0;
}
</style>
