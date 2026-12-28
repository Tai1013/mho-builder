/**
 * 改寫目前這筆歷史紀錄的網址，不換頁。
 * 保留 history.state（選擇視窗用它支援手機返回鍵），並同步 vue-router 記在裡面的網址，
 * 否則換頁時 router 會把這筆紀錄改回舊網址。
 */
export function replaceUrl(url: string) {
  const state = history.state as { current?: unknown } | null
  if (typeof state?.current !== 'string') {
    history.replaceState(state, '', url)
    return
  }
  // router 記的網址不含 base（GitHub Pages 的 /<repo>/）
  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  const current = url.startsWith(base) ? url.slice(base.length) : url
  history.replaceState({ ...state, current }, '', url)
}
