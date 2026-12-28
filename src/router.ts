import { createRouter, createWebHistory } from 'vue-router'
import BuildView from './views/BuildView.vue'
import VisagesView from './views/VisagesView.vue'
import AdventurersView from './views/AdventurersView.vue'

/**
 * 用一般網址而不是 # 網址：# 後面已經用來放配裝分享代碼。
 * 新增頁面時，vite.config.ts 的 PAGES 也要加，GitHub Pages 才能直接開啟或重新整理該網址。
 */
export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'build', component: BuildView },
    { path: '/visages', name: 'visages', component: VisagesView, meta: { title: 'MHO 繪影圖鑑' } },
    { path: '/adventurers', name: 'adventurers', component: AdventurersView, meta: { title: 'MHO 角色圖鑑' } },
    { path: '/:rest(.*)*', redirect: '/' },
  ],
  // 只有換頁才捲動；同一頁（配裝代碼改變、關閉選擇視窗）維持原位
  scrollBehavior(to, from, savedPosition) {
    if (to.path === from.path && from.matched.length) return false
    return savedPosition ?? { top: 0 }
  },
})

const DEFAULT_TITLE = document.title
router.afterEach((to) => {
  document.title = (to.meta.title as string | undefined) ?? DEFAULT_TITLE
})
