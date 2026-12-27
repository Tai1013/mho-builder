import fs from 'node:fs'
import path from 'node:path'
import OpenCC from 'opencc-js'

const root = path.resolve(import.meta.dirname, '..')
const apply = process.argv.includes('--apply')
const outputDir = apply ? path.join(root, 'src', 'data') : path.join('/tmp', 'mho-gamekee-generated')
const baseUrl = 'https://www.gamekee.com'
const armorCatalog = 'catalog_ca5cc01243f14219aa846f9988a6c834'
const monsterCatalog = 'catalog_dd59f0e4885948a6a9ab357075ba5e69'
const toTraditional = OpenCC.Converter({ from: 'cn', to: 'tw' })

const seriesConfig = {
  50: { id: 'dodogama', monsterId: 'dodogama', monsterName: '岩賊龍' },
  51: { id: 'lavasioth', monsterId: 'lavasioth', monsterName: '熔岩龍' },
  52: { id: 'zinogre', monsterId: 'zinogre', monsterName: '雷狼龍' },
  53: { id: 'uragaan', monsterId: 'uragaan', monsterName: '爆錘龍' },
  54: { id: 'azure-rathalos', monsterId: 'azure-rathalos', monsterName: '蒼火龍' },
  55: { id: 'deviljho', monsterId: 'deviljho', monsterName: '恐暴龍' },
  56: { id: 'radiant-dodogama', monsterId: 'radiant-dodogama', monsterName: '融光種岩賊龍', seriesName: '融光種岩賊龍套裝' },
  57: { id: 'radiant-lavasioth', monsterId: 'radiant-lavasioth', monsterName: '融光種熔岩龍', seriesName: '融光種熔岩龍套裝' },
  58: { id: 'radiant-azure-rathalos', monsterId: 'radiant-azure-rathalos', monsterName: '融光種蒼火龍', seriesName: '融光種蒼火龍套裝' },
  59: { id: 'umbral-ruger-aidal', monsterId: 'umbral-ruger-aidal', monsterName: '天光盡伏・光稜龍', seriesName: '天光盡伏・光稜龍套裝' },
}
const seriesNameAliases = {
  '大賊龍套裝': '大凶豺龍套裝',
  '大痺賊龍套裝': '大凶顎龍套裝',
  '融光種大賊龍套裝': '融光種大凶豺龍套裝',
  '融光種大痺賊龍套裝': '融光種大凶顎龍套裝',
  '骨錘龍套裝': '骨鎚龍套裝',
  '融光種骨錘龍套裝': '融光種骨鎚龍套裝',
}
const partInfo = {
  '1': ['head', '頭部'],
  '2': ['chest', '胸部'],
  '3': ['arms', '腕部'],
  '4': ['waist', '腰部'],
  '5': ['legs', '腿部'],
}
const skillAliases = {
  '爆破抗性': 'blast-resistance',
  '昏厥抗性': 'stun-resistance',
  '防禦力下降抗性': 'iron-skin',
  '逆境': 'adversity',
  '健體': 'health-boost',
  '節省術': 'thrifty-meal',
  '破壞大師': 'breaker',
  '防禦技巧': 'guard-technique',
  '洞察': 'insight',
  '庇佑': 'blessing',
  '剝取師': 'carve-master',
  '咆哮抗性': 'roar-resistance',
  '風壓抗性': 'windproof',
  '捕獲專家': 'capturing-expert',
  '毒抗性': 'poison-resistance',
  '麻痺抗性': 'paralysis-resistance',
  '睡眠抗性': 'sleep-resistance',
  '裂傷抗性': 'bleeding-resistance',
  '震動抗性': 'tremor-resistance',
  '隨從強化': 'buddy-boost',
  '採蜜能手': 'honey-harvester',
  '要害攻擊': 'weakspot-exploit',
  '彈道掌握': 'ballistics',
  '弓的招式強化': 'bow-skill-boost',
  '標本師': 'specimen-expert',
  '採集高手': 'gathering-master',
  '威勢': 'deterrence',
  '進食術': 'quick-bite',
  '蓄勢待發': 'charge-up',
  '體力回覆': 'health-recovery',
  '剛勢': 'immovable-stance',
  '高壓防禦': 'grace-under-pressure',
}
const monsterIdsByName = {
  爆錘龍: 'uragaan',
  蒼火龍: 'azure-rathalos',
  恐暴龍: 'deviljho',
  炎王龍: 'teostra',
  融光種岩賊龍: 'radiant-dodogama',
  融光種熔岩龍: 'radiant-lavasioth',
  融光種蒼火龍: 'radiant-azure-rathalos',
  '天光盡伏・光稜龍': 'umbral-ruger-aidal',
}
const monsterNameAliases = {
  大賊龍: '大凶豺龍',
  大痺賊龍: '大凶顎龍',
  骨錘龍: '骨鎚龍',
  融光種大賊龍: '融光種大凶豺龍',
  融光種大痺賊龍: '融光種大凶顎龍',
  融光種骨錘龍: '融光種骨鎚龍',
}

const traditional = (text) => toTraditional(String(text ?? ''))
  .replaceAll('巖賊龍', '岩賊龍')
  .replaceAll('骨制', '骨製')
  .replaceAll('·', '・')

async function getJson(url) {
  const response = await fetch(url, { headers: { 'Accept-Language': 'zh-TW' } })
  if (!response.ok) throw new Error(`GameKee request failed (${response.status}): ${url}`)
  return response.json()
}

function findDeep(nodes, key) {
  for (const node of nodes ?? []) {
    if (node.key === key) return node
    const found = findDeep(node.children, key)
    if (found) return found
  }
  return undefined
}

const existingSkills = JSON.parse(fs.readFileSync(path.join(root, 'src/data/skills.json'), 'utf8'))
const skillByName = new Map(existingSkills.map((skill) => [skill.name, skill]))
const skillById = new Map(existingSkills.map((skill) => [skill.id, skill]))
const existingArmor = JSON.parse(fs.readFileSync(path.join(root, 'src/data/armor.json'), 'utf8'))
const existingSeriesByName = new Map(existingArmor.map((series) => [series.name, series.id]))
const existingMonsters = JSON.parse(fs.readFileSync(path.join(root, 'src/data/monsters.json'), 'utf8'))
const existingMonsterIds = new Set(existingMonsters.map((monster) => monster.id))
const armorList = (await getJson(`${baseUrl}/api/games/mho/catalogs/${armorCatalog}/generic/items`)).items
const seriesOut = []
const skillExtras = new Map()
const armorUpgrades = []
const unmatchedSeries = []

for (const entry of armorList) {
  const config = seriesConfig[Number(entry.id)]
  const normalizedName = traditional(entry.name).replace(/[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ]+$/, '')
  const existingId = existingSeriesByName.get(seriesNameAliases[normalizedName] ?? normalizedName)
  if (!config && !existingId) {
    unmatchedSeries.push(entry.name)
    continue
  }
  const seriesId = config?.id ?? existingId
  const detail = await getJson(`${baseUrl}/api/games/mho/catalogs/${armorCatalog}/generic/items?id=${entry.id}&view=detail`)
  const detailById = new Map((detail.armorPartDetails ?? []).map((piece) => [String(piece.id), piece]))
  const pieces = {}

  for (const member of detail.armorMembers ?? []) {
    const partData = partInfo[String(member.id).slice(-1)]
    const detailPiece = detailById.get(String(member.id))
    if (!partData || !detailPiece) continue
    const [part, partLabel] = partData
    const stats = detailPiece.sections.find((section) => section.id === 'verified-rarity-stats')?.items ?? []
    const stages = []

    for (const rarity of [14, 15, 16, 17]) {
      const stat = stats.find((item) => item.key === `rarity-${rarity}`)
      if (!stat) continue
      const defense = findDeep(stat.children, 'DefenceArmorBasis')?.number ?? null
      const rawSkills = detailPiece.sections.find((section) => section.id === `equipment-skills-${rarity}`)?.items ?? []
      const stageSkills = []

      for (const rawSkill of rawSkills) {
        const match = rawSkill.name?.match(/^(.+?)\s*[·・]\s*等级\s*(\d+)$/)
        if (!match) continue
        const sourceName = traditional(match[1].trim())
        const level = Number(match[2])
        const numericId = String(rawSkill.id)
        const skillBase = numericId.length > 1 ? numericId.slice(0, -1) : numericId
        const existing = skillByName.get(sourceName) ?? skillById.get(skillAliases[sourceName])
        let skillId = existing?.id
        const name = existing?.name ?? sourceName

        if (!skillId) {
          skillId = `gamekee-${skillBase}`
          if (config || rarity > 14) {
            let skill = skillExtras.get(skillId)
            if (!skill) {
              skill = { id: skillId, name, nameEn: null, description: null, maxLevel: 0, sources: ['armor'], levels: [] }
              skillExtras.set(skillId, skill)
            }
            skill.maxLevel = Math.max(skill.maxLevel, level)
            const effect = traditional(String(rawSkill.description ?? '').replace(/<Term[^>]*>(.*?)<\/>/g, '$1').replace(/<[^>]+>/g, ''))
            if (effect) {
              if (!skill.description) skill.description = effect
              if (!skill.levels.some((item) => item.level === level)) skill.levels.push({ level, effect })
            }
          }
        }

        stageSkills.push({ skillId, name, level })
      }

      stages.push({ rarity, name: traditional(member.name), defense, skills: stageSkills })
    }

    if (stages.length) {
      const latest = stages.at(-1)
      pieces[part] = {
        id: `${seriesId}/${part}`,
        name: traditional(member.name).replace(/^融光(?=岩|熔|蒼)/, '融光種'),
        nameEn: null,
        part,
        partLabel,
        series: seriesId,
        rarityMin: 14,
        rarityMax: 17,
        maxDefense: latest.defense,
        skills: latest.skills,
        setSkill: null,
        image: member.icon ?? entry.iconUrl,
        stages,
      }
      if (!config) {
        const basePiece = existingArmor.find((series) => series.id === existingId)?.pieces[part]
        const newStages = pieces[part].stages.filter((stage) => stage.rarity > (basePiece?.rarityMax ?? 14))
        if (newStages.length) armorUpgrades.push({ pieceId: pieces[part].id, stages: newStages })
      }
    }
  }

  if (config) {
    const seriesName = config.seriesName ?? traditional(entry.name)
    seriesOut.push({
      id: config.id,
      name: seriesName,
      monster: { id: config.monsterId, name: config.monsterName },
      materialMonsters: [],
      setSkill: null,
      rarityMin: 14,
      rarityMax: 17,
      pieces,
    })
  }
}

for (const skill of skillExtras.values()) skill.levels.sort((a, b) => a.level - b.level)
const monsterItems = (await getJson(`${baseUrl}/api/games/mho/catalogs/${monsterCatalog}/generic/items`)).items
const existingMonsterByName = new Map(existingMonsters.map((monster) => [monster.name, monster]))
const gamekeeMonsters = []
const unmatchedMonsters = []
for (const item of monsterItems) {
  const sourceName = traditional(item.name)
  const name = monsterNameAliases[sourceName] ?? sourceName
  const existing = existingMonsterByName.get(name)
  if (existing) {
    gamekeeMonsters.push({ ...existing, image: item.iconUrl ?? item.image })
    continue
  }
  const id = monsterIdsByName[sourceName]
  if (!id) {
    unmatchedMonsters.push(sourceName)
    continue
  }
  gamekeeMonsters.push({ id, name, nameEn: null, image: item.iconUrl ?? item.image, visage: null, size: '大型' })
}

if (apply) {
  const imageDir = path.join(root, 'public/images/gamekee-monsters')
  fs.mkdirSync(imageDir, { recursive: true })
  let nextImage = 0
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (nextImage < gamekeeMonsters.length) {
      const monster = gamekeeMonsters[nextImage++]
      const filename = `${monster.id}.png`
      const filePath = path.join(imageDir, filename)
      if (!fs.existsSync(filePath) || fs.statSync(filePath).size < 1000) {
        const response = await fetch(monster.image, { headers: { Referer: 'https://www.gamekee.com/' } })
        if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) {
          throw new Error(`GameKee monster image download failed: ${monster.name} (${response.status})`)
        }
        fs.writeFileSync(filePath, Buffer.from(await response.arrayBuffer()))
      }
      monster.image = `/images/gamekee-monsters/${filename}`
    }
  }))
}

fs.mkdirSync(outputDir, { recursive: true })
fs.writeFileSync(path.join(outputDir, 'armor-gamekee.json'), JSON.stringify(seriesOut))
fs.writeFileSync(path.join(outputDir, 'armor-gamekee-upgrades.json'), JSON.stringify(armorUpgrades))
fs.writeFileSync(path.join(outputDir, 'skills-gamekee.json'), JSON.stringify([...skillExtras.values()]))
fs.writeFileSync(path.join(outputDir, 'monsters-gamekee.json'), JSON.stringify(gamekeeMonsters))
console.log(`Generated ${seriesOut.length} new series, ${armorUpgrades.length} rarity upgrades, ${seriesOut.reduce((count, series) => count + Object.keys(series.pieces).length, 0)} new pieces, ${skillExtras.size} added skills, ${gamekeeMonsters.length} GameKee monster images, ${unmatchedSeries.length} unmatched armor series, ${unmatchedMonsters.length} unmatched monsters in ${outputDir}${apply ? ' (applied)' : ' (preview)'}`)
if (unmatchedSeries.length) console.log('Unmatched series:', unmatchedSeries.join('、'))
if (unmatchedMonsters.length) console.log('Unmatched monsters:', unmatchedMonsters.join('、'))