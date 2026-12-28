import { onBeforeUnmount, onMounted } from 'vue'
import { useBuild } from './useBuild'

/** 開著的視窗，最後一個在最上層（選繪影時可以再疊一層套裝說明） */
const stack: symbol[] = []
/** 上層視窗用 × 關閉時會自己退一筆歷史紀錄，那次 popstate 不能把下層也關掉 */
let ignoreNextPop = false

/**
 * 全螢幕視窗（選防具、配裝紀錄）共用：
 * 開啟時多推一筆歷史紀錄，手機按返回鍵是關閉最上層視窗而不是離開頁面；開著的時候鎖住背景捲動。
 * 回傳 isTop：現在是不是最上層（兩層視窗時，Esc 只關最上層）。
 */
export function useModalHistory(close: () => void) {
  const { suppressHashRead } = useBuild()
  const id = Symbol()
  const isTop = () => stack[stack.length - 1] === id
  let closedByHistory = false

  function onPopState(event: PopStateEvent) {
    if (!isTop()) return
    // 只處理一次：上層關閉後，同一個事件不能再輪到下層
    event.stopImmediatePropagation()
    suppressHashRead()
    if (ignoreNextPop) {
      ignoreNextPop = false
      return
    }
    closedByHistory = true
    close()
  }

  onMounted(() => {
    stack.push(id)
    history.pushState({ ...(history.state ?? {}), mhoModal: true }, '')
    window.addEventListener('popstate', onPopState)
    document.documentElement.classList.add('modal-open')
  })
  onBeforeUnmount(() => {
    window.removeEventListener('popstate', onPopState)
    stack.splice(stack.indexOf(id), 1)
    if (!stack.length) document.documentElement.classList.remove('modal-open')
    // 用 × 或選完關閉時，把剛剛推的那筆歷史紀錄退掉
    if (!closedByHistory && history.state?.mhoModal) {
      suppressHashRead()
      ignoreNextPop = stack.length > 0
      history.back()
    }
  })
  return { isTop }
}
