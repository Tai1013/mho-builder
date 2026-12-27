<script setup lang="ts">
import { computed } from 'vue'
import { publicAssetUrl } from '../utils/publicAssetUrl'

const props = defineProps<{ season: string }>()
const icon = computed(() => publicAssetUrl(`/images/equipment-seasons/${props.season.toLowerCase()}.svg`))
</script>

<template>
  <span class="season-badge" :title="`${season} 賽季技能`">
    <img :src="icon" :alt="season" />
    {{ season }}
  </span>
</template>

<style scoped>
.season-badge {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  margin-left: 0;
  min-height: 20px;
  box-sizing: border-box;
  padding: 1px 5px 1px 2px;
  border-radius: 999px;
  background: var(--accent-bg);
  color: var(--accent);
  font-size: 10px;
  line-height: 18px;
  vertical-align: middle;
}
.season-badge img {
  width: 15px;
  height: 15px;
  object-fit: contain;
}
</style>
