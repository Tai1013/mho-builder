import { createApp } from 'vue'
import { createPinia } from 'pinia'
import './style.css'
import App from './App.vue'
import { router } from './router'
import { registerServiceWorker } from './composables/appUpdate'

const app = createApp(App).use(createPinia()).use(router)
// 等 router 認出目前是哪一頁再顯示，直接開繪影圖鑑時才不會先閃一下配裝頁的標題列
router.isReady().finally(() => app.mount('#app'))
registerServiceWorker()
