<script setup lang="ts">
import type { VisageSet } from '../types'
import InfoDialog from './InfoDialog.vue'

/** 繪影套裝的說明視窗 */
defineProps<{ set: VisageSet }>()
defineEmits<{ close: [] }>()
</script>

<template>
  <InfoDialog :title="set.name" :image="set.image" @close="$emit('close')">
    <ul class="effects">
      <li v-for="e in set.effects" :key="e.pieces">
        <b>{{ e.pieces }} 件</b>
        <span>{{ e.effect }}</span>
      </li>
    </ul>
  </InfoDialog>
</template>

<style scoped>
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
