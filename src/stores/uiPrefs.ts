import { ref, watch } from 'vue'
import { defineStore } from 'pinia'

// 這個 key 和 theme 欄位，index.html 開頭的小腳本也會讀（頁面一載入就套用主題，避免先閃一下）
const KEY = 'mho-ui-prefs'

/** 自動＝跟著手機／電腦的深淺色設定 */
export type Theme = 'auto' | 'light' | 'dark'
const THEMES: Theme[] = ['auto', 'light', 'dark']

type SavedPrefs = { compactSlots?: boolean; theme?: Theme; showSkillDescriptions?: boolean; showVisageEffects?: boolean }

function load(): SavedPrefs {
  try {
    return (JSON.parse(localStorage.getItem(KEY) ?? '{}') as SavedPrefs) ?? {}
  } catch {
    return {}
  }
}

/** 手機狀態列（index.html 的 theme-color）用的顏色，和 style.css 頂端列的 --surface 一樣 */
const BAR_COLOR = { light: '#ffffff', dark: '#1c1b20' } as const

/** 套用到 html 的 data-theme（自動時拿掉，交給 CSS 的 prefers-color-scheme） */
function applyTheme(theme: Theme) {
  const el = document.documentElement
  if (theme === 'auto') el.removeAttribute('data-theme')
  else el.setAttribute('data-theme', theme)
  // index.html 有淺色、深色各一個 theme-color；自動時各自用回原本的顏色，手動指定時兩個都改成指定的主題
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => {
    const own = m.media.includes('dark') ? BAR_COLOR.dark : BAR_COLOR.light
    m.content = theme === 'auto' ? own : BAR_COLOR[theme]
  })
}

/**
 * 介面偏好（存在瀏覽器裡，重新整理後保留）。
 * compactSlots：簡易排版。配裝欄位只顯示魔物圖、稀有度、技能；套裝技能只顯示名稱、加成、件數、是否發動；技能合計只顯示技能、格子、等級。
 * theme：主題，右上角的按鈕在 自動 → 淺色 → 深色 之間輪流切換。
 * showSkillDescriptions：防具篩選面板是否顯示技能說明。
 * showVisageEffects：選繪影時是否顯示核心效果說明，預設開啟。
 */
export const useUiPrefs = defineStore('uiPrefs', () => {
  const saved = load()
  const compactSlots = ref(saved.compactSlots === true)
  const theme = ref<Theme>(THEMES.includes(saved.theme as Theme) ? (saved.theme as Theme) : 'auto')
  const showSkillDescriptions = ref(saved.showSkillDescriptions === true)
  const showVisageEffects = ref(saved.showVisageEffects !== false)

  function cycleTheme() {
    theme.value = THEMES[(THEMES.indexOf(theme.value) + 1) % THEMES.length]
  }

  watch(theme, applyTheme, { immediate: true })
  watch([compactSlots, theme, showSkillDescriptions, showVisageEffects], () => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ compactSlots: compactSlots.value, theme: theme.value, showSkillDescriptions: showSkillDescriptions.value, showVisageEffects: showVisageEffects.value } satisfies SavedPrefs))
    } catch {
      // 無痕模式等情況存不了也沒關係，只是下次會回到預設
    }
  })

  return { compactSlots, theme, showSkillDescriptions, showVisageEffects, cycleTheme }
})
