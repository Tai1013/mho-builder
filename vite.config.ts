import { createHash } from 'node:crypto'
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import vue from '@vitejs/plugin-vue'
import { defineConfig, type Plugin } from 'vite'

/** 首頁以外的頁面網址（src/router.ts） */
const PAGES = ['visages', 'adventurers']

/**
 * GitHub Pages 只會回傳實際存在的檔案：每一頁各放一份 index.html，直接開啟或重新整理該網址才不會 404。
 */
function pageEntries(): Plugin {
  let outDir = ''
  return {
    name: 'mho-page-entries',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    writeBundle() {
      for (const page of PAGES) {
        mkdirSync(join(outDir, page), { recursive: true })
        copyFileSync(join(outDir, 'index.html'), join(outDir, page, 'index.html'))
        copyFileSync(join(outDir, 'index.html'), join(outDir, `${page}.html`))
      }
    },
  }
}

/**
 * 建置完成後產生 dist/sw.js（離線用，樣板在 src/sw.js）：
 * 把 dist 裡所有檔案列進去讓手機先存好，版本號用檔案內容算，內容沒變 sw.js 就完全一樣，手機不會以為有新版本。
 */
function serviceWorker(): Plugin {
  let root = ''
  let outDir = ''
  return {
    name: 'mho-service-worker',
    apply: 'build',
    configResolved(config) {
      root = config.root
      outDir = resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      const files = readdirSync(outDir, { recursive: true, withFileTypes: true })
        .filter((e) => e.isFile() && !e.name.startsWith('.'))
        .map((e) => relative(outDir, join(e.parentPath, e.name)).split(sep).join('/'))
        // 各頁的 index.html 內容和首頁一樣，service worker 開任何頁面都回首頁那份，不用重複存
        .filter((f) => f !== 'sw.js' && !PAGES.some((page) => f === `${page}.html` || f === `${page}/index.html`))
        .sort()
      const template = readFileSync(join(root, 'src/sw.js'), 'utf8')
      const hash = createHash('sha256').update(template)
      for (const f of files) hash.update(f).update(readFileSync(join(outDir, f)))
      // index.html 用網址 ./ 存：打開網站時瀏覽器要的是 ./，不是 ./index.html
      const urls = files.map((f) => (f === 'index.html' ? './' : f))
      const sw = template
        .replace('__VERSION__', JSON.stringify(hash.digest('hex').slice(0, 12)))
        .replace('__FILES__', JSON.stringify(urls))
      writeFileSync(join(outDir, 'sw.js'), sw)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  // GitHub Pages 的專案網址是 /<repo 名稱>/，由部署流程用 BASE_PATH 傳入；本機開發維持 /
  base: process.env.BASE_PATH || '/',
  plugins: [vue(), pageEntries(), serviceWorker()],
  build: {
    // 防具資料（含素材）打包後約 650 KB，gzip 約 75 KB
    chunkSizeWarningLimit: 1000,
  },
})
