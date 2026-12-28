/**
 * 從 GameKee 角色圖鑑的「銘刻養成」產生 src/data/adventurer-passives.json（核心被動、核心屬性）。
 * 預設輸出到系統暫存目錄預覽；加 --apply 才寫入 src/data/。
 * 文字以 GameWith.ai 繁中用語優先（見 docs/data-update.md），GameKee 轉繁體作候補。
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import OpenCC from 'opencc-js'

const root = path.resolve(import.meta.dirname, '..')
const apply = process.argv.includes('--apply')
const outputDir = apply ? path.join(root, 'src/data') : path.join(os.tmpdir(), 'mho-gamekee-generated')
const api = 'https://www.gamekee.com/api/games/mho/catalogs/catalog_547b21a972c8459c9e1f6954d4c90540/generic/items'
const toTraditional = OpenCC.Converter({ from: 'cn', to: 'tw' })

const adventurerIds = {
  1: 'fated-adventurer',
  101001: 'pyro', 101002: 'luxheart', 101003: 'freya', 102002: 'midori', 102004: 'ryunosuke', 104001: 'keres',
  104002: 'raya', 104004: 'haze', 105001: 'rhodes', 107001: 'ouyang-varen', 107002: 'arkaya', 107004: 'vitrana',
  110001: 'yumia', 113001: 'pepper', 114002: 'madelyn', 114003: 'luka', 114004: 'stylia',
}
/** GameKee 用語 → 專案／GameWith.ai 用語（依序取代） */
const terms = [
  ['主角{name}', '{name}'], ['激活', '啟動'], ['充能效率', '蓄能效率'],
  ['怪物', '魔物'], ['目眩', '暈眩'], ['回覆', '回復'],
  // 1500 是 GameKee 1.0.9 舊版客戶端的門檻；1.1.7.1 的角色和 GameWith.ai 都是 1000
  ['攻擊力超過1500', '攻擊力超過1000'],
]
/** 核心被動看哪一種數值 → 選繪影時建議的自帶詞條 */
const tags = [[/^每擁有1%(?:.屬性傷害提升)/, '屬性'], [/^每擁有1%會心率/, '會心'], [/^每擁有1%蓄能效率/, '奧義']]
/**
 * 核心被動吃到上限需要多少數值：上限 ÷ 每 1% 的效果，無條件進位到小數一位。
 * 一句有兩種效果時（例如護盾和會心率）上限依序對應，取需要較多的那個。
 */
function targetOf(passive) {
  const [gain, cap] = passive.split('，至多')
  const numbers = (text) => [...text.matchAll(/(\d+(?:\.\d+)?)(?=%|點|秒)/g)].map((m) => Number(m[1]))
  const per = numbers(gain.replace('每擁有1%', ''))
  const max = numbers(cap?.split('，')[0] ?? '')
  if (!per.length || per.length !== max.length) throw new Error(`算不出上限：${passive}`)
  return Math.max(...max.map((value, i) => Math.ceil(Number(((value / per[i]) * 10).toFixed(6))) / 10))
}
const coreNames = [[/^(.屬性)加成$/, '$1傷害'], [/^奧義蓄能效率$/, '奧義蓄能效率'], [/^會心率$/, '會心率']]

const names = new Map(
  ['adventurers-gamekee.json', 'adventurers.json'].flatMap((file) =>
    JSON.parse(fs.readFileSync(path.join(root, 'src/data', file), 'utf8')).map((a) => [a.id, a.name]),
  ),
)

async function getJson(url) {
  const response = await fetch(url, { headers: { Referer: 'https://www.gamekee.com/' }, signal: AbortSignal.timeout(30000) })
  if (!response.ok) throw new Error(`GameKee 讀取失敗（HTTP ${response.status}）：${url}`)
  return response.json()
}

const { items } = await getJson(api)
const passives = await Promise.all(
  items.map(async (item) => {
    const id = adventurerIds[item.sourceId]
    if (!id) throw new Error(`未知的角色：${item.name}（${item.sourceId}），請補上 adventurerIds`)
    const detail = await getJson(`${api}?id=${item.id}&view=detail`)
    const lines = detail.sections.find((section) => section.id === 'role-engraving-progression')?.lines ?? []
    const nodesOf = (name) => lines.find((line) => line.name === name)?.nodes ?? []
    const translate = (text) => {
      const plain = toTraditional(String(text ?? '').replace(/<[^>]*>/g, '').replaceAll(item.name, '{name}'))
      return terms.reduce((out, [from, to]) => out.replaceAll(from, to), plain).replaceAll('{name}', names.get(id)).trim()
    }

    // 共四階，前三階只差上限，第四階上限不變但多一行追加效果。
    // 每位都有的「當○○啟動○屬性專精時」「且當○○的」不重複存，頁面統一說明
    const texts = nodesOf('核心被动').map((node) => translate(node.description).split('\n'))
    const name = names.get(id)
    const ranks = texts.map(([text]) => {
      const passive = text.match(/^當.+?專精時，(.+)$/)?.[1].replace(new RegExp(`^${name}`), '')
      if (!passive) throw new Error(`看不懂的核心被動：${text}`)
      return { target: targetOf(passive), passive }
    })
    const second = texts.at(-1)?.[1]
    const extra = second?.startsWith(`且當${name}的`) ? second.slice(`且當${name}的`.length) : undefined
    const tag = tags.find(([pattern]) => pattern.test(ranks.at(-1)?.passive))?.[1]
    const [, stat, value] = translate(nodesOf('核心属性').at(-1)?.description).match(/^(.+?)\s*\+\s*([\d.]+%)$/) ?? []
    const coreName = coreNames.find(([pattern]) => pattern.test(stat))
    if (ranks.length !== 4 || !tag || !extra || !coreName) throw new Error(`看不懂的銘刻：${item.name} ${texts} ${stat}`)
    const statName = stat.replace(...coreName)
    return { id, tag, stat: statName, ranks, extra, core: `${statName}+${value}` }
  }),
)

const json = `{
  "sources": ${JSON.stringify([
    { name: 'gamekee.com', url: 'https://www.gamekee.com/mho/database' },
    { name: 'gamewith.ai', url: 'https://gamewith.ai/monster-hunter-outlanders/zh-hant/adventurers' },
  ])},
  "passives": [
${passives.map((entry) => `    ${JSON.stringify(entry)}`).join(',\n')}
  ]
}
`
fs.mkdirSync(outputDir, { recursive: true })
fs.writeFileSync(path.join(outputDir, 'adventurer-passives.json'), json)
console.log(`核心被動 ${passives.length} 位 → ${path.join(outputDir, 'adventurer-passives.json')}${apply ? '' : '（預覽）'}`)
