/**
 * 從 GameKee 繪影圖鑑（https://www.gamekee.com/mho/database/j32g5b）產生 src/data/visages.json。
 * 預設輸出到系統暫存目錄預覽；加 --apply 才寫入 src/data/ 並下載圖示到 public/images/gamekee-visages/。
 * 文字以 GameWith.ai 繁中用語優先（見 docs/data-update.md），GameKee 轉繁體作候補。
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import OpenCC from 'opencc-js'

const root = path.resolve(import.meta.dirname, '..')
const apply = process.argv.includes('--apply')
const outputDir = apply ? path.join(root, 'src/data') : path.join(os.tmpdir(), 'mho-gamekee-generated')
const sourceUrl = 'https://www.gamekee.com/mho/database/j32g5b'
const api = 'https://www.gamekee.com/api/games/mho/catalogs/gold-charms/generic/items'
const toTraditional = OpenCC.Converter({ from: 'cn', to: 'tw' })

/** GameKee 用語 → 專案／GameWith.ai 用語（依序取代） */
const terms = [
  ['·', '・'], ['兇', '凶'], ['回覆', '回復'], ['冒險家', '冒險者'], ['怪物', '魔物'], ['充能', '蓄能'], ['目眩', '暈眩'], ['巖賊龍', '岩賊龍'],
  ['肉質較好的部位', '弱點部位'], ['擋位', '檔位'], ['挡位', '檔位'], ['防御', '防禦'],
  ['風壓抗性', '風壓耐性'], ['麻痺抗性', '麻痺耐性'], ['睡眠抗性', '睡眠耐性'], ['裂傷抗性', '裂傷耐性'], ['高熱抗性', '高熱耐性'],
]
/** GameKee 與 GameWith.ai 敘述不同、無法靠用語取代的核心效果（key 是核心效果 id） */
const coreOverrides = {
  4001: '快吃術+3，食用肉類和道具的速度大幅提升。',
  4014: '使用物理屬性和異常屬性武器時，自身物理傷害+3.5%。',
  4037: '使用冰屬性武器時，自身冰屬性傷害+15%。（限S0賽季生效）',
  4038: '屬性傷害+10%，對魔物已破壞的部位提升至18%。（限S0賽季生效）',
  4039: '使用火屬性武器時，自身火屬性傷害+15%。（限S0賽季生效）',
}
/** 同上，套裝效果（key 是「套裝 id/件數」） */
const setEffectOverrides = {
  'ink-of-grace/4': '冒險者給予隊友增益時，全隊傷害+6.5%，持續60秒。',
  'ink-of-protection/4': '冒險者和隨從給予隊友回復或護盾時效果提升20%，全隊傷害+6%，持續45秒。',
  'ink-of-thunder/4': '對魔物造成傷害時，自身雷屬性傷害+5%，持續12秒，最多疊加5層。',
}
const monsterAliases = {
  賊龍: '凶豺龍', 痺賊龍: '凶顎龍', 甲殼草食龍: '背甲龍', 大賊龍: '大凶豺龍', 大痺賊龍: '大凶顎龍', 骨錘龍: '骨鎚龍',
}
/** 魔物資料裡沒有的小怪 */
const extraMonsterIds = { 殼隱族投手: 'pitcher-atecoli' }
const setIds = {
  影繪之灼焰: 'ink-of-flames', 影繪之武技: 'ink-of-combat', 影繪之引導: 'ink-of-guidance', 影繪之守護: 'ink-of-protection',
  影繪之破龍: 'ink-of-dragon', 影繪之水御: 'ink-of-water', 影繪之猛力: 'ink-of-might', 影繪之恩賜: 'ink-of-grace',
  影繪之冰霜: 'ink-of-frost', 影繪之湧雷: 'ink-of-thunder', 影繪之共鳴: 'ink-of-resonance', 鋼龍之嵐威: 'kushala-daoras-tempest',
  風暴之主宰: 'storm-sovereign', 不屈毀滅者: 'unyielding-destroyer',
}
/** 主屬性 → 圖鑑標籤 */
const mainTags = { 奧義蓄能效率: '奧義', 屬性傷害: '屬性', 會心率: '會心' }

const translate = (text) => terms.reduce((out, [from, to]) => out.replaceAll(from, to), toTraditional(String(text ?? '').trim()))

async function get(url) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, { headers: { Referer: 'https://www.gamekee.com/' } })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return response
    } catch (error) {
      if (attempt === 3) throw new Error(`GameKee 讀取失敗：${url}（${error.message}）`)
    }
  }
}
async function mapLimit(list, worker, limit = 6) {
  const out = []
  let next = 0
  await Promise.all(Array.from({ length: limit }, async () => {
    while (next < list.length) {
      const i = next++
      out[i] = await worker(list[i])
    }
  }))
  return out
}
/** GameKee 的 { key, value, children } 節點 → 一般物件／陣列 */
function plain(node) {
  const children = node.children ?? []
  if (!children.length) return node.value ?? node.number ?? node.boolean ?? null
  if (children.every((child) => /^\d+$/.test(child.key))) return children.map(plain)
  return Object.fromEntries(children.map((child) => [child.key, plain(child)]))
}
function sectionData(detail, id) {
  const item = detail.sections.find((section) => section.id === id)?.items.find((entry) => entry.key === 'data')
  return item ? plain(item) : null
}
/** 「傷害+1.01% / 1.35% / 1.69%」→ { stat, unit, values } */
function parseEffect(text) {
  const match = translate(text).match(/^(.+?)\+([\d.]+%?(?:\s*\/\s*[\d.]+%?)*)$/)
  if (!match) throw new Error(`看不懂的屬性：${text}`)
  return { stat: match[1], unit: match[2].includes('%') ? '%' : '', values: match[2].split('/').map((v) => Number.parseFloat(v)) }
}

const readData = (file) => JSON.parse(fs.readFileSync(path.join(root, 'src/data', file), 'utf8'))
const monsters = new Map([...readData('monsters.json'), ...readData('monsters-gamekee.json')].map((m) => [m.name, m]))

const items = (await (await get(api)).json()).items
const details = await mapLimit(items, async (item) => (await get(`${api}?id=${item.id}&view=detail`)).json())

const sets = new Map()
const mainStats = {}
let subStats = null
const images = new Map()
const visages = []

for (const [index, item] of items.entries()) {
  const config = sectionData(details[index], 'charm-configuration')
  const { goldCharm } = item

  const monsterText = translate(item.name).replace(/^繪影・/, '')
  const baseName = monsterText.replace(/^融光種/, '')
  const name = (monsterText === baseName ? '' : '融光種') + (monsterAliases[baseName] ?? baseName)
  const monsterId = monsters.get(name)?.id ?? extraMonsterIds[name]
  if (!monsterId) throw new Error(`找不到魔物：${item.name} → ${name}`)

  const setName = translate(goldCharm.set.name)
  const setId = setIds[setName]
  if (!setId) throw new Error(`未知的繪影套裝：${setName}，請補上 setIds`)
  if (!sets.has(setId)) {
    images.set(`set-${setId}`, goldCharm.set.icon)
    sets.set(setId, {
      id: setId,
      name: setName,
      image: `/images/gamekee-visages/set-${setId}.png`,
      effects: goldCharm.set.effects.map((text) => {
        const [, pieces, effect] = translate(text).match(/^(\d+)件套：(.+)$/)
        return { pieces: Number(pieces), effect: setEffectOverrides[`${setId}/${pieces}`] ?? effect }
      }),
    })
  }

  // 兩格主屬性可出現的項目相同；同一組數值只存一份，繪影用 mainStats 的 key 引用
  const [slot, ...otherSlots] = config.inherent_slots
  if (otherSlots.some((other) => JSON.stringify(other.levels) !== JSON.stringify(slot.levels))) {
    throw new Error(`主屬性欄位內容不同，需要調整資料格式：${item.name}`)
  }
  const options = new Map()
  for (const level of slot.levels) {
    level.options.forEach((option, optionIndex) => {
      const { stat, unit, values } = parseEffect(option.effect)
      if (!options.has(stat)) options.set(stat, { stat, tag: mainTags[stat], unit, tiers: new Map() })
      const { tiers } = options.get(stat)
      if (!tiers.has(optionIndex)) tiers.set(optionIndex, [])
      tiers.get(optionIndex).push(values[0])
    })
  }
  const main = {
    slots: config.inherent_slots.length,
    options: [...options.values()].map((option) => ({ ...option, tiers: [...option.tiers.values()] })),
  }
  if (main.options.some((option) => !option.tag)) throw new Error(`未知的主屬性：${item.name}`)
  const fixed = main.options.every((option) => option.tiers.length === 1)
  const mainKey = `cost-${config.cost}${fixed ? '-fixed' : ''}`
  mainStats[mainKey] ??= main
  if (JSON.stringify(mainStats[mainKey]) !== JSON.stringify(main)) throw new Error(`同佔用的主屬性不一致：${item.name}`)

  const pool = config.random_pools[0]
  const sub = new Map()
  for (const option of pool.options) {
    const { stat, unit, values } = parseEffect(option.effect)
    if (!sub.has(stat)) sub.set(stat, { stat, unit, tiers: [] })
    sub.get(stat).tiers.push(values)
  }
  const currentSub = { unlockLevels: pool.levels, options: [...sub.values()] }
  subStats ??= currentSub
  if (config.random_pools.length !== 1 || JSON.stringify(subStats) !== JSON.stringify(currentSub)) {
    throw new Error(`副屬性池不一致：${item.name}`)
  }

  if ((config.core_effects ?? []).length > 1) throw new Error(`核心效果超過一個：${item.name}`)
  const core = config.core_effects?.[0]
  images.set(monsterId, item.iconUrl)
  visages.push({
    id: `${monsterId}/${setId}`,
    name: `繪影・${name}`,
    monsterId,
    // 佔用 1 都是小型魔物，沒有核心效果
    kind: config.cost === 1 ? 'small' : 'large',
    cost: config.cost,
    season: sectionData(details[index], 's1-preload')?.['赛季'] ?? 'S0',
    setId,
    core: core ? { id: core.id, effect: coreOverrides[core.id] ?? translate(core.effect) } : null,
    mainStats: mainKey,
    image: `/images/gamekee-visages/${monsterId}.png`,
    sourceId: item.sourceId,
  })
}
if (new Set(visages.map((visage) => visage.id)).size !== visages.length) throw new Error('繪影 id 重複')

// 魔物在前、小怪在後，其餘維持來源的遊戲內編號順序
visages.sort((a, b) => Number(a.kind === 'small') - Number(b.kind === 'small'))

if (apply) {
  const imageDir = path.join(root, 'public/images/gamekee-visages')
  fs.mkdirSync(imageDir, { recursive: true })
  await mapLimit([...images], async ([name, url]) => {
    const file = path.join(imageDir, `${name}.png`)
    if (fs.existsSync(file)) return
    const response = await get(url)
    if (!response.headers.get('content-type')?.startsWith('image/')) throw new Error(`不是圖片：${url}`)
    fs.writeFileSync(file, Buffer.from(await response.arrayBuffer()))
  })
}

// 一筆一行：檔案不會太長，更新時的差異也看得懂
const rows = (list) => `[\n${list.map((entry) => `    ${JSON.stringify(entry)}`).join(',\n')}\n  ]`
const json = `{
  "source": ${JSON.stringify({ name: 'gamekee.com', url: sourceUrl })},
  "maxLevel": ${Math.max(...details.map((detail) => sectionData(detail, 'charm-configuration').max_level))},
  "sets": ${rows([...sets.values()])},
  "mainStats": ${JSON.stringify(mainStats)},
  "subStats": ${JSON.stringify(subStats)},
  "visages": ${rows(visages)}
}
`
JSON.parse(json)
fs.mkdirSync(outputDir, { recursive: true })
fs.writeFileSync(path.join(outputDir, 'visages.json'), json)
console.log(`繪影 ${visages.length} 件、套裝 ${sets.size} 組、圖示 ${images.size} 張 → ${path.join(outputDir, 'visages.json')}${apply ? '' : '（預覽）'}`)
