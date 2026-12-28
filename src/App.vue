<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import { DATA_SOURCES, DATA_UPDATED_AT, RARITIES } from './data'
import { VISAGE_SOURCES } from './data/visages'
import { ADVENTURER_SOURCES } from './data/adventurerPassives'
import { useBuild } from './composables/useBuild'
import { useUiPrefs } from './stores/uiPrefs'
import { useSavedBuilds } from './stores/savedBuilds'
import { replaceUrl } from './utils/replaceUrl'
import SelectChip from './components/SelectChip.vue'
import SavedBuilds from './components/SavedBuilds.vue'

const route = useRoute()
/** 圖鑑裡的各頁，標題列用來切換 */
const CODEX = [
  { name: 'adventurers', label: '角色', sources: ADVENTURER_SOURCES },
  { name: 'visages', label: '繪影', sources: VISAGE_SOURCES },
]
const codex = computed(() => CODEX.find((page) => page.name === route.name))
const sources = computed(() => codex.value?.sources ?? DATA_SOURCES)
const { targetRarity, setTargetRarity } = useBuild()
const uiPrefs = useUiPrefs()
const { theme } = storeToRefs(uiPrefs)
const THEME_LABEL = { auto: '自動', light: '淺色', dark: '深色' } as const
const { builds } = storeToRefs(useSavedBuilds())
const listOpen = ref(false)
const showDataUpdated = ref(false)
let dataUpdatedTimer: number | undefined
const DATA_UPDATE_STORAGE_KEY = 'mho-last-seen-data-update'
const UPDATE_QUERY_KEY = '__mho_updated'

const targetOptions = [
  { value: 'max', label: '最高' },
  ...RARITIES.map((r) => ({ value: r, label: `R${r}` })),
]
function onTarget(v: string) {
  setTargetRarity(v === 'max' ? 'max' : Number(v))
}

onMounted(() => {
  const url = new URL(window.location.href)
  const wasServiceWorkerUpdate = url.searchParams.get(UPDATE_QUERY_KEY) === '1'
  if (wasServiceWorkerUpdate) {
    url.searchParams.delete(UPDATE_QUERY_KEY)
    replaceUrl(`${url.pathname}${url.search}${url.hash}`)
  }

  let previousUpdate: string | null = null
  try {
    previousUpdate = window.localStorage.getItem(DATA_UPDATE_STORAGE_KEY)
    window.localStorage.setItem(DATA_UPDATE_STORAGE_KEY, DATA_UPDATED_AT)
  } catch {
    // 儲存空間不可用時，仍可透過 Service Worker 的更新標記提示一次。
  }

  if ((previousUpdate && previousUpdate !== DATA_UPDATED_AT) || (wasServiceWorkerUpdate && !previousUpdate)) {
    showDataUpdated.value = true
    dataUpdatedTimer = window.setTimeout(() => {
      showDataUpdated.value = false
    }, 3000)
  }
})

onBeforeUnmount(() => {
  if (dataUpdatedTimer !== undefined) window.clearTimeout(dataUpdatedTimer)
})
</script>

<template>
  <Transition name="data-update-toast">
    <div v-if="showDataUpdated" class="data-update-toast" role="status" aria-live="polite">
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path d="m5 12 4 4L19 6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
      <span>資料已更新</span>
    </div>
  </Transition>

  <header class="topbar">
    <h1>{{ codex ? 'MHO 圖鑑' : 'MHO 自由配裝' }}</h1>
    <div class="controls">
      <nav v-if="codex" class="codex" aria-label="圖鑑">
        <RouterLink v-for="page in CODEX" :key="page.name" :to="{ name: page.name }" replace>{{ page.label }}</RouterLink>
      </nav>
      <span v-else class="target">
        <span class="label-text" aria-hidden="true">稀有度</span>
        <SelectChip class="target-chip" :value="targetRarity" :options="targetOptions" label="目標稀有度" @change="onTarget" />
      </span>
      <RouterLink class="ghost" :to="{ name: codex ? 'build' : CODEX[0].name }">{{ codex ? '配裝' : '圖鑑' }}</RouterLink>
      <button v-if="!codex" type="button" class="ghost list-btn" @click="listOpen = true">
        紀錄<span v-if="builds.length" class="list-count">{{ builds.length }}</span>
      </button>
      <!-- 主題：點一下在 自動 → 淺色 → 深色 之間輪流切換 -->
      <button
        type="button"
        class="ghost theme-btn"
        :aria-label="`主題：${THEME_LABEL[theme]}（點一下切換）`"
        :title="`主題：${THEME_LABEL[theme]}`"
        @click="uiPrefs.cycleTheme()"
      >
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <!-- 自動：半黑半白的圓 -->
          <g v-if="theme === 'auto'">
            <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2" />
            <path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" />
          </g>
          <!-- 淺色：太陽 -->
          <g v-else-if="theme === 'light'" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
          </g>
          <!-- 深色：月亮 -->
          <path v-else d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
        </svg>
      </button>
    </div>
  </header>

  <RouterView />

  <footer class="foot">
    <p>
      資料來源：<template v-for="(s, i) in sources" :key="s.url"
        ><template v-if="i">、</template><a :href="s.url" target="_blank" rel="noopener">{{ s.name }}</a></template
      >《魔物獵人：旅人》
    </p>
    <p>資料更新：{{ DATA_UPDATED_AT }}</p>
    <p v-if="!codex">目前配裝會自動存在這台裝置，也會記錄在網址，可直接複製分享。</p>
    <p class="notice">本站為非官方的配裝工具，僅供個人配裝使用，不放廣告、不做任何營利。</p>
  </footer>

  <SavedBuilds v-if="listOpen" @close="listOpen = false" />
</template>

<style scoped>
.data-update-toast {
  position: fixed;
  z-index: 10000;
  top: max(16px, env(safe-area-inset-top));
  left: 50%;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 11px 18px;
  border: 1px solid var(--good-border);
  border-radius: 12px;
  background: var(--surface);
  color: var(--good);
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.16);
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
  transform: translateX(-50%);
}
.data-update-toast-enter-active,
.data-update-toast-leave-active {
  transition: opacity 0.2s ease;
}
.data-update-toast-enter-from,
.data-update-toast-leave-to {
  opacity: 0;
}
.topbar {
  display: flex;
  align-items: center;
  gap: 8px 12px;
  padding: 10px 16px;
  padding-top: max(10px, env(safe-area-inset-top));
  border-bottom: 1px solid var(--border);
  background: var(--surface);
  position: sticky;
  top: 0;
  z-index: 5;
}
h1 {
  margin: 0 auto 0 0;
  font-size: 17px;
  color: var(--text-strong);
  white-space: nowrap;
}
.controls {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}
.target {
  display: flex;
  align-items: center;
  gap: 6px;
}
/* 稀有度選單和右邊的按鈕同高、同字重 */
.target .target-chip,
.controls .ghost {
  height: 32px;
  padding: 0 10px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 400;
  line-height: 1;
}
.controls .ghost {
  display: inline-flex;
  align-items: center;
  white-space: nowrap;
}
.codex {
  display: flex;
  height: 32px;
  padding: 2px;
  border-radius: 8px;
  background: var(--chip);
}
.codex a {
  display: inline-flex;
  align-items: center;
  padding: 0 12px;
  border-radius: 6px;
  color: inherit;
  line-height: 1;
  text-decoration: none;
  white-space: nowrap;
}
.codex a[aria-current] {
  background: var(--accent);
  color: var(--on-accent);
}
.list-btn {
  gap: 5px;
}
.controls .theme-btn {
  width: 32px;
  padding: 0;
  justify-content: center;
  flex-shrink: 0;
}
.list-count {
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--accent);
  color: var(--on-accent);
  font-size: 11px;
  font-weight: 700;
  line-height: 18px;
  text-align: center;
}
@media (max-width: 420px) {
  .label-text {
    display: none;
  }
  /* 手機寬度：標題、間距、按鈕內距縮一點，主題按鈕才放得下 */
  .topbar {
    padding-left: 12px;
    padding-right: 12px;
    gap: 8px;
  }
  h1 {
    font-size: 16px;
  }
  .controls {
    gap: 6px;
  }
  .target .target-chip,
  .controls .ghost:not(.theme-btn) {
    padding: 0 8px;
  }
}
.foot {
  padding: 8px 16px 24px;
  padding-bottom: max(24px, env(safe-area-inset-bottom));
  font-size: 12px;
  color: var(--muted);
  text-align: center;
}
.foot p {
  margin: 0;
}
.foot p + p {
  margin-top: 2px;
}
.foot a {
  color: inherit;
}
.foot .notice {
  margin-top: 6px;
}
</style>
