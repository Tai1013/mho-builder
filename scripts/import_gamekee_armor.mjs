import fs from 'node:fs'
import path from 'node:path'
import OpenCC from 'opencc-js'

const root = path.resolve(import.meta.dirname, '..')
const apply = process.argv.includes('--apply')
const skillsOnly = process.argv.includes('--skills-only')
const outputDir = apply ? path.join(root, 'src', 'data') : path.join('/tmp', 'mho-gamekee-generated')
const baseUrl = 'https://www.gamekee.com'
const armorCatalog = 'catalog_ca5cc01243f14219aa846f9988a6c834'
const monsterCatalog = 'catalog_dd59f0e4885948a6a9ab357075ba5e69'
const adventurerCatalog = 'catalog_547b21a972c8459c9e1f6954d4c90540'
const buddyCatalog = 'catalog_c67eb82812c14822923d401479efa88c'
const equipmentSkillCatalog = 'catalog_e732f31c60fc449fb9312e26da149e97'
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
const setSkillGrantAliases = {
  節省術: 'thrifty-meal', 復蘇: 'recovery-booster', 復甦: 'recovery-booster', 威勢: 'deterrence', 防護: 'defense-up',
  攀爬達人: 'master-climber', 進食術: 'quick-bite', 壓制補給: 'gamekee-2118',
  活用環境: 'improviser', 完美: 'flawless',
}
const setSkillNameAliases = {
  節省術: '節約術'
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
const adventurerIdsBySourceId = {
  '101001': 'pyro', '101002': 'luxheart', '101003': 'freya', '102002': 'midori',
  '102004': 'ryunosuke', '104001': 'keres', '104002': 'raya', '104004': 'haze',
  '105001': 'rhodes', '107001': 'ouyang-varen', '107002': 'arkaya', '107004': 'vitrana',
  '110001': 'yumia', '113001': 'pepper', '114002': 'madelyn', '114003': 'luka', '114004': 'stylia',
}
const buddyIdsBySourceId = {
  '320001': 'icarus', '320002': 'lido', '320003': 'aku', '320004': 'aloo', '320005': 'shadow',
  '320006': 'wolfe', '320007': 'viper', '320008': 'pupo', '320009': 'boomie', '320011': 'zira',
  '320012': 'alon', '320013': 'horn', '320023': 'fortie', '320027': 'falee-hendsom',
  '320028': 'barim', '320033': 'ravinge', '320037': 'kojiro', '320038': 'pipa', '320039': 'hoppy',
  '320040': 'devu', '320041': 'daisho', '320042': 'nailu', '320043': 'aryo', '320044': 'ro',
  '320045': 'thornwind', '320046': 'esco', '320053': 'blademaster', '320054': 'pheasant',
  '320055': 'elwin', '320080': 'banako', '320081': 'nako', '320082': 'ario', '320087': 'tidal-claw',
  '320088': 'sand-velvet', '320089': 'reefcore', '320090': 'sand-echo', '320091': 'tidal-sound',
  '320092': 'golden-bell', '320116': 'ron', '320117': 'mac', '320126': 'bladey', '320127': 'mith',
}
const roleLabels = { 進擊型: '進擊', 崩壞型: '控場', 支援型: '輔助' }
const weaponAliases = { 盾斧: '充能斧', 重弩炮: '重弩槍', 重弩砲: '重弩槍' }
const heroIds = [
  'fated-adventurer',
]
const adventurerNameOverrides = {
  '104002': '菈雅',
  '107001': '法里歐',
  '107004': '薇特拉娜',
  '110001': '尤米婭',
  '114004': '絲特莉雅',
}
const buddyNameOverrides = {
  '320004': '阿祿',
  '320007': '九重葛',
  '320023': '托奇',
  '320038': '劈啪',
  '320043': '捷塔',
  '320045': '棘風',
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
function detailField(node, key) {
  return node?.children?.find((child) => child.key === key)
}
function detailValue(node, key) {
  const field = detailField(node, key)
  return field?.value ?? field?.number ?? null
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
const seasonalPieceSkills = []
const existingSetSkills = JSON.parse(fs.readFileSync(path.join(root, 'src/data/set-skills.json'), 'utf8'))
const setSkillExtras = new Map(existingSetSkills.map((setSkill) => [setSkill.id, setSkill]))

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

  // GameKee 的五部位稀有度彙總才包含各裝備的 S1–S3 追加技能；單看 equipment-skills-RXX 會漏掉。
  const progression = detail.sections?.find((section) => section.id === 'armor-set-progression-data')
  const progressionStages = progression?.items?.find((item) => item.key === 'stages')
  for (const progressionStage of progressionStages?.children ?? []) {
    const rarity = Number(detailValue(progressionStage, 'rarity'))
    if (![15, 16, 17].includes(rarity)) continue
    const seasonSets = detailField(progressionStage, 'season_skill_sets')
    for (const seasonSet of seasonSets?.children ?? []) {
      const season = seasonSet.key
      if (!['S1', 'S2', 'S3'].includes(season)) continue
      const seasonParts = detailField(seasonSet, 'parts')
      for (const seasonPart of seasonParts?.children ?? []) {
        const sourcePieceId = String(detailValue(seasonPart, 'id') ?? '')
        const partData = partInfo[sourcePieceId.slice(-1)]
        const piece = partData ? pieces[partData[0]] : undefined
        const stage = piece?.stages.find((entry) => entry.rarity === rarity)
        if (!stage) continue
        const seasonSkills = detailField(seasonPart, 'skills')
        for (const seasonalSkill of seasonSkills?.children ?? []) {
          const skillSeasons = detailField(seasonalSkill, 'seasons')?.children?.map((value) => String(value.value)) ?? []
          if (!skillSeasons.includes(season)) continue
          const rawName = String(detailValue(seasonalSkill, 'name') ?? '')
          const match = rawName.match(/^(.+?)\s*[·・]\s*等级\s*(\d+)$/)
          if (!match) continue
          seasonalPieceSkills.push({
            stage,
            season,
            name: traditional(match[1].trim()),
            level: Number(match[2]),
            sourceSkillId: String(detailValue(seasonalSkill, 'id') ?? ''),
            effect: traditional(String(detailValue(seasonalSkill, 'description') ?? '')
              .replace(/<Term[^>]*>(.*?)<\/>/g, '$1')
              .replace(/<[^>]+>/g, '')),
          })
        }
      }
    }
  }

  if (config) {
    const setEffectEntries = []
    for (const progressionStage of progressionStages?.children ?? []) {
      for (const field of progressionStage.children ?? []) {
        if (field.key !== 'set_effects') continue
        for (const effect of field.children ?? []) {
          const nameNode = detailField(effect, 'name')
          const piecesNode = detailField(effect, 'pieces')
          const descriptionNode = detailField(effect, 'description')
          const sourceName = traditional(String(nameNode?.value ?? '').replace(/\+\d+$/, '').trim())
          const skillName = setSkillNameAliases[sourceName] ?? sourceName
          const requiredPieces = Number(piecesNode?.number ?? 2)
          const bonusEffect = traditional(String(descriptionNode?.value ?? '')
            .replace(/<Term[^>]*>(.*?)<\/>/g, '$1')
            .replace(/<[^>]+>/g, ''))
          if (!sourceName) continue
          const setId = `${config.id}-${setSkillGrantAliases[sourceName] ?? 'set-effect'}`
          const setName = `${config.monsterName}之${skillName}`
          const setSkill = {
            id: setId,
            name: setName,
            requiredPieces,
            bonusLabel: `${skillName}+1`,
            bonusEffect,
            grants: [{
              skillId: setSkillGrantAliases[sourceName] ?? null,
              skillName,
              level: 1,
            }],
            series: [config.id],
          }
          setEffectEntries.push(setId)
          setSkillExtras.set(setId, setSkill)
        }
      }
    }
    const seriesName = config.seriesName ?? traditional(entry.name)
    seriesOut.push({
      id: config.id,
      name: seriesName,
      monster: { id: config.monsterId, name: config.monsterName },
      materialMonsters: [],
      setSkill: setEffectEntries[0] ?? null,
      rarityMin: 14,
      rarityMax: 17,
      pieces,
    })
  }
}

// 新賽季裝備技能可能尚未出現在目前防具部件的技能列；直接從 GameKee 裝備技能圖鑑收錄 S1–S3 防具技能。
const equipmentSkillItems = (await getJson(`${baseUrl}/api/games/mho/catalogs/${equipmentSkillCatalog}/generic/items`)).items
for (const item of equipmentSkillItems.filter((entry) =>
  (entry.sources ?? []).includes('armor') && (entry.seasons ?? []).some((season) => ['S1', 'S2', 'S3'].includes(season)),
)) {
  const sourceName = traditional(item.name)
  const existing = skillByName.get(sourceName) ?? skillById.get(skillAliases[sourceName])
  const detail = await getJson(`${baseUrl}/api/games/mho/catalogs/${equipmentSkillCatalog}/generic/items?id=${item.id}&view=detail`)
  const skillId = existing?.id ?? `gamekee-${item.sourceId ?? detail.sourceId ?? item.id}`
  const catalogLevels = (detail.levels ?? []).map((level) => ({
    level: Number(level.level),
    effect: traditional(level.description ?? ''),
  })).filter((level) => level.level > 0 && level.effect)
  const levels = existing?.levels.length ? existing.levels : catalogLevels
  if (!levels.length) {
    console.warn(`WARN seasonal armor skill has no levels: ${sourceName}`)
    continue
  }

  const previous = skillExtras.get(skillId)
  skillExtras.set(skillId, {
    ...previous,
    ...(existing ?? {}),
    id: skillId,
    name: existing?.name ?? sourceName,
    nameEn: existing?.nameEn ?? null,
    description: existing?.description ?? traditional(detail.description ?? item.description ?? ''),
    maxLevel: existing?.maxLevel ?? Number(detail.max_level ?? item.maxLevel ?? Math.max(...levels.map((level) => level.level))),
    sources: [...new Set([...(existing?.sources ?? previous?.sources ?? []), 'armor'])],
    levels,
    seasons: [...new Set([...(existing?.seasons ?? previous?.seasons ?? []), ...(detail.seasons ?? item.seasons ?? [])])],
  })
}

// 把套裝彙總中 S1–S3 的部位技能加回對應裝備階段；與一般技能列重複的項目不重複計算。
for (const assignment of seasonalPieceSkills) {
  const sameSkill = assignment.stage.skills.find((skill) => skill.name === assignment.name && skill.level === assignment.level)
  if (sameSkill) {
    sameSkill.seasons = [...new Set([...(sameSkill.seasons ?? []), assignment.season])]
    continue
  }
  const baseSkill = skillByName.get(assignment.name) ?? skillById.get(skillAliases[assignment.name])
  const extraSkill = [...skillExtras.values()].find((skill) => skill.name === assignment.name)
  const existing = baseSkill ?? extraSkill
  const rawSkillBase = assignment.sourceSkillId.length > 1
    ? assignment.sourceSkillId.slice(0, -1)
    : assignment.sourceSkillId
  const skillId = existing?.id ?? `gamekee-${rawSkillBase || assignment.name}`

  // 只有圖鑑專屬的新技能需要補入全域資料；共用技能的賽季標記只屬於這一件裝備。
  if (!existing) {
    skillExtras.set(skillId, {
      id: skillId,
      name: assignment.name,
      nameEn: null,
      description: assignment.effect || null,
      maxLevel: assignment.level,
      sources: ['armor'],
      levels: assignment.effect ? [{ level: assignment.level, effect: assignment.effect }] : [],
    })
  }
  assignment.stage.skills.push({
    skillId,
    name: baseSkill?.name ?? existing?.name ?? assignment.name,
    level: assignment.level,
    seasons: [assignment.season],
  })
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

const adventurerItems = (await getJson(`${baseUrl}/api/games/mho/catalogs/${adventurerCatalog}/generic/items`)).items
const existingAdventurers = JSON.parse(fs.readFileSync(path.join(root, 'src/data/adventurers.json'), 'utf8'))
const adventurerUpdates = []
const hero = adventurerItems.find((item) => item.sourceId === '1')
if (hero) {
  adventurerUpdates.push({
    id: heroIds[0],
    name: '主角冒險者',
    image: hero.iconUrl ?? hero.image,
    weapon: '全武器',
    element: '全屬性',
    type: '全類型',
  })
}
const unmatchedAdventurers = []
for (const item of adventurerItems.filter((entry) => entry.sourceId !== '1')) {
  const id = adventurerIdsBySourceId[item.sourceId]
  if (!id) {
    unmatchedAdventurers.push(item.name)
    continue
  }
  const weaponName = traditional(item.element)
  const specialty = traditional(item.specialization?.name)
  const role = roleLabels[traditional(item.role)]
  const existing = existingAdventurers.find((adventurer) => adventurer.id === id)
  adventurerUpdates.push({
    id,
    // 優先保留 GameWith.ai 的繁中名稱，GameKee 簡中名稱僅作缺漏候補。
    name: existing?.name ?? adventurerNameOverrides[item.sourceId] ?? traditional(item.name),
    image: item.iconUrl ?? item.image,
    weapon: weaponAliases[weaponName] ?? weaponName,
    element: specialty === '全屬性' ? specialty : specialty.replace(/屬性$/, ''),
    type: role ?? existing?.type ?? '輔助',
  })
}

const buddyItems = (await getJson(`${baseUrl}/api/games/mho/catalogs/${buddyCatalog}/generic/items`)).items
const buddyUpdates = []
const unmatchedBuddies = []
for (const item of buddyItems) {
  const id = buddyIdsBySourceId[item.sourceId]
  if (!id) {
    unmatchedBuddies.push(item.name)
    continue
  }
  const role = roleLabels[traditional(item.role)]
  const existing = JSON.parse(fs.readFileSync(path.join(root, 'src/data/buddies.json'), 'utf8')).find((buddy) => buddy.id === id)
  buddyUpdates.push({
    id,
    // 優先保留 GameWith.ai 的繁中名稱，GameKee 簡中名稱僅作缺漏候補。
    name: existing?.name ?? buddyNameOverrides[item.sourceId] ?? traditional(item.name),
    image: item.iconUrl ?? item.image,
    rarity: item.type,
    type: role ?? '輔助',
  })
}

async function localizeImages(records, folder) {
  if (!apply || skillsOnly) return
  const imageDir = path.join(root, 'public/images', folder)
  fs.mkdirSync(imageDir, { recursive: true })
  let nextImage = 0
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (nextImage < records.length) {
      const record = records[nextImage++]
      const filename = `${record.id}.png`
      const filePath = path.join(imageDir, filename)
      if (!fs.existsSync(filePath) || fs.statSync(filePath).size < 1000) {
        const response = await fetch(record.image, { headers: { Referer: 'https://www.gamekee.com/' } })
        if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) {
          throw new Error(`GameKee image download failed: ${record.name} (${response.status})`)
        }
        fs.writeFileSync(filePath, Buffer.from(await response.arrayBuffer()))
      }
      record.image = `/images/${folder}/${filename}`
    }
  }))
}

if (!skillsOnly) {
  await localizeImages(gamekeeMonsters, 'gamekee-monsters')
  await localizeImages(adventurerUpdates, 'gamekee-adventurers')
  await localizeImages(buddyUpdates, 'gamekee-buddies')
}

fs.mkdirSync(outputDir, { recursive: true })
fs.writeFileSync(path.join(outputDir, 'skills-gamekee.json'), JSON.stringify([...skillExtras.values()]))
if (!skillsOnly) {
  fs.writeFileSync(path.join(outputDir, 'armor-gamekee.json'), JSON.stringify(seriesOut))
  fs.writeFileSync(path.join(outputDir, 'armor-gamekee-upgrades.json'), JSON.stringify(armorUpgrades))
  fs.writeFileSync(path.join(outputDir, 'monsters-gamekee.json'), JSON.stringify(gamekeeMonsters))
  fs.writeFileSync(path.join(outputDir, 'adventurers-gamekee.json'), JSON.stringify(adventurerUpdates))
  fs.writeFileSync(path.join(outputDir, 'buddies-gamekee.json'), JSON.stringify(buddyUpdates))
  fs.writeFileSync(path.join(outputDir, 'set-skills.json'), JSON.stringify([...setSkillExtras.values()]))
}
console.log(`Generated ${seriesOut.length} new series, ${armorUpgrades.length} rarity upgrades, ${seriesOut.reduce((count, series) => count + Object.keys(series.pieces).length, 0)} new pieces, ${skillExtras.size} added skills${skillsOnly ? '' : `, ${gamekeeMonsters.length} monster icons, ${adventurerUpdates.length} adventurers, ${buddyUpdates.length} buddies`} in ${outputDir}${apply ? ' (applied)' : ' (preview)'}`)
if (unmatchedSeries.length) console.log('Unmatched series:', unmatchedSeries.join('、'))
if (unmatchedMonsters.length) console.log('Unmatched monsters:', unmatchedMonsters.join('、'))
if (unmatchedAdventurers.length) console.log('Unmatched adventurers:', unmatchedAdventurers.join('、'))
if (unmatchedBuddies.length) console.log('Unmatched buddies:', unmatchedBuddies.join('、'))