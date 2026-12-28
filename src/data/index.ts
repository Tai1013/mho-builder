import skillsJson from './skills.json'
import gamekeeSkillsJson from './skills-gamekee.json'
import setSkillsJson from './set-skills.json'
import armorJson from './armor.json'
import gamekeeArmorJson from './armor-gamekee.json'
import gamekeeArmorUpgradesJson from './armor-gamekee-upgrades.json'
import monstersJson from './monsters.json'
import gamekeeMonstersJson from './monsters-gamekee.json'
import metaJson from './meta.json'
import adventurersJson from './adventurers.json'
import gamekeeAdventurersJson from './adventurers-gamekee.json'
import buddiesJson from './buddies.json'
import gamekeeBuddiesJson from './buddies-gamekee.json'
import type { Adventurer, ArmorPiece, ArmorSeries, Buddy, Monster, PartId, SetSkill, Skill, Stage } from '../types'

export const PARTS: { id: PartId; label: string }[] = [
  { id: 'head', label: '頭部' },
  { id: 'chest', label: '胸部' },
  { id: 'arms', label: '腕部' },
  { id: 'waist', label: '腰部' },
  { id: 'legs', label: '腿部' },
]
export const PART_IDS = PARTS.map((p) => p.id)

/** 資料來源與更新時間（正式建置由 CI 依資料檔最後變更提交帶入；本機使用 meta.json） */
export const DATA_SOURCES: { name: string; url: string }[] = metaJson.sources
/** 例：2026/11/10 16:27:42 */
const dataUpdatedAt = import.meta.env.VITE_DATA_UPDATED_AT || metaJson.updatedAt
export const DATA_UPDATED_AT = dataUpdatedAt.slice(0, 19).replace('T', ' ').replace(/-/g, '/')

const baseSkills = skillsJson as unknown as Skill[]
const gamekeeSkills = gamekeeSkillsJson as unknown as Skill[]
const gamekeeSkillUpdates = new Map(gamekeeSkills.map((skill) => [skill.id, skill]))
const baseSkillIds = new Set(baseSkills.map((skill) => skill.id))
export const skills = [
  ...baseSkills.map((skill) => {
    const update = gamekeeSkillUpdates.get(skill.id)
    return update
      ? { ...skill, sources: [...new Set([...skill.sources, ...update.sources])], seasons: update.seasons }
      : skill
  }),
  ...gamekeeSkills.filter((skill) => !baseSkillIds.has(skill.id)),
]
export const setSkills = setSkillsJson as unknown as SetSkill[]
const armorUpgrades = new Map(
  (gamekeeArmorUpgradesJson as unknown as { pieceId: string; stages: Stage[] }[]).map((entry) => [entry.pieceId, entry.stages]),
)
const upgradedSeries = (armorJson as unknown as ArmorSeries[]).map((series) => {
  const pieces = { ...series.pieces }
  for (const part of PART_IDS) {
    const piece = pieces[part]
    const additions = piece ? armorUpgrades.get(piece.id) : undefined
    if (!piece || !additions?.length) continue
    const stages = [...piece.stages, ...additions]
    pieces[part] = {
      ...piece,
      rarityMax: Math.max(piece.rarityMax, ...additions.map((stage) => stage.rarity)),
      skills: stages[stages.length - 1].skills,
      stages,
    }
  }
  return {
    ...series,
    rarityMax: Math.max(series.rarityMax, ...Object.values(pieces).map((piece) => piece?.rarityMax ?? series.rarityMax)),
    pieces,
  }
})
export const seriesList = [...upgradedSeries, ...(gamekeeArmorJson as unknown as ArmorSeries[])]

export const skillMap = new Map(skills.map((s) => [s.id, s]))
export const setSkillMap = new Map(setSkills.map((s) => [s.id, s]))
export const seriesMap = new Map(seriesList.map((s) => [s.id, s]))

export const pieceMap = new Map<string, ArmorPiece>()
export const piecesByPart = Object.fromEntries(PART_IDS.map((p) => [p, [] as ArmorPiece[]])) as Record<
  PartId,
  ArmorPiece[]
>
for (const series of seriesList) {
  for (const id of PART_IDS) {
    const piece = series.pieces[id]
    if (!piece) continue
    pieceMap.set(piece.id, piece)
    piecesByPart[id].push(piece)
  }
}

/** 可在防具上出現的技能（給篩選用） */
export const armorSkills = skills.filter((s) => s.sources.includes('armor'))

/**
 * 這一階的技能等級都確定。來源網站沒寫等級的技能是 null（畫面顯示「?」），
 * 有「?」的階不能拿來配裝，只能在選防具清單裡看。
 */
export function isStageKnown(st: Stage): boolean {
  return st.skills.every((k) => k.level != null)
}
/** 五件套完整性：五個部位都要有資料，且每件最高階的技能等級都已確認。 */
export function hasCompleteSeriesSkills(series: ArmorSeries | undefined): boolean {
  if (!series) return false
  return PART_IDS.every((part) => {
    const piece = series.pieces[part]
    const stages = piece?.stages
    const latest = stages?.[stages.length - 1]
    return !!latest && latest.skills.length > 0 && isStageKnown(latest)
  })
}
const selectableCache = new Map<string, Stage[]>()
/** 可以拿來配裝的階（技能等級都確定） */
export function selectableStages(piece: ArmorPiece): Stage[] {
  let list = selectableCache.get(piece.id)
  if (!list) {
    list = hasCompleteSeriesSkills(seriesMap.get(piece.series)) ? piece.stages.filter(isStageKnown) : []
    selectableCache.set(piece.id, list)
  }
  return list
}
/** 至少有一階可以配裝 */
export function isPieceSelectable(piece: ArmorPiece): boolean {
  return selectableStages(piece).length > 0
}
/**
 * 右上角的目標稀有度是上限：部件要能在上限以內配裝（最低階不超過上限）。
 * 目標是「最高」時沒有上限。
 */
export function fitsTarget(piece: ArmorPiece, target: number | 'max'): boolean {
  const known = selectableStages(piece)
  return known.length > 0 && (target === 'max' || known[0].rarity <= target)
}
/** 在目標稀有度以內、可以配裝的階（裝備欄的稀有度選單用） */
export function stagesWithin(piece: ArmorPiece, target: number | 'max'): Stage[] {
  const known = selectableStages(piece)
  return target === 'max' ? known : known.filter((st) => st.rarity <= target)
}

const availableRarities = Array.from(
  new Set(seriesList.flatMap((s) => Object.values(s.pieces).flatMap((p) => selectableStages(p!).map((st) => st.rarity)))),
).sort((a, b) => a - b)
/** 目標上限依遊戲目前 R17 設定顯示；若資料來源尚未列出高階防具，仍只會取已有的最高階。 */
export const RARITIES = Array.from(
  { length: Math.max(17, availableRarities[availableRarities.length - 1] ?? 0) },
  (_, i) => i + 1,
)

/**
 * 取得某稀有度的技能；沒有剛好的稀有度時取「不超過目標的最高稀有度」，再不行就取最低階。
 * 只從可以配裝的階裡選；整件都不能配裝時（只用來在清單顯示）才用全部的階。
 */
export function stageFor(piece: ArmorPiece, rarity: number | 'max'): Stage {
  const known = selectableStages(piece)
  const stages = known.length ? known : piece.stages
  if (rarity === 'max') return stages[stages.length - 1]
  let best: Stage | undefined
  for (const st of stages) if (st.rarity <= rarity) best = st
  return best ?? stages[0]
}

const baseMonsters = monstersJson as unknown as Monster[]
const gamekeeMonsters = gamekeeMonstersJson as unknown as Monster[]
const gamekeeMonsterMap = new Map(gamekeeMonsters.map((monster) => [monster.id, monster]))
const baseMonsterIds = new Set(baseMonsters.map((monster) => monster.id))
export const monsters = [
  ...baseMonsters.map((monster) => {
    const gamekee = gamekeeMonsterMap.get(monster.id)
    return gamekee ? { ...monster, image: gamekee.image } : monster
  }),
  ...gamekeeMonsters.filter((monster) => !baseMonsterIds.has(monster.id)),
]
export const monsterMap = new Map(monsters.map((m) => [m.id, m]))

/** 冒險者、隨從（順序：主角冒險者 → SSR → SR → R） */
export const PROTAGONIST_ID = 'fated-adventurer'
export const PROTAGONIST_WEAPONS = ['全武器', '大劍', '太刀', '雙劍', '長槍', '大錘', '充能斧', '重弩槍', '弓'] as const
export const ADVENTURER_ELEMENTS = ['全屬性', '火', '水', '雷', '冰', '龍'] as const
export const ADVENTURER_TYPES = ['全類型', '進擊', '控場', '輔助'] as const

const baseAdventurers = adventurersJson as unknown as Adventurer[]
const gamekeeAdventurers = gamekeeAdventurersJson as unknown as Adventurer[]
const adventurerUpdates = new Map(gamekeeAdventurers.map((adventurer) => [adventurer.id, adventurer]))
const baseAdventurerIds = new Set(baseAdventurers.map((adventurer) => adventurer.id))
export const adventurers = [
  ...baseAdventurers.map((adventurer) => ({
    ...adventurer,
    ...adventurerUpdates.get(adventurer.id),
    name: adventurer.name,
  })),
  ...gamekeeAdventurers.filter((adventurer) => !baseAdventurerIds.has(adventurer.id)),
]
export const adventurerMap = new Map(adventurers.map((a) => [a.id, a]))
const baseBuddies = buddiesJson as unknown as Buddy[]
const gamekeeBuddies = gamekeeBuddiesJson as unknown as Buddy[]
const buddyUpdates = new Map(gamekeeBuddies.map((buddy) => [buddy.id, buddy]))
const baseBuddyIds = new Set(baseBuddies.map((buddy) => buddy.id))
export const buddies = [
  ...baseBuddies.map((buddy) => ({
    ...buddy,
    ...buddyUpdates.get(buddy.id),
    name: buddy.name,
  })),
  ...gamekeeBuddies.filter((buddy) => !baseBuddyIds.has(buddy.id)),
].sort((a, b) => {
  const rarityRank = { SSR: 0, SR: 1, R: 2 }
  return (rarityRank[a.rarity ?? 'R'] - rarityRank[b.rarity ?? 'R'])
})
export const buddyMap = new Map(buddies.map((b) => [b.id, b]))

/** GameWith 明確標示的冒險者代表隨從；未列出的角色不自動變更目前隨從。 */
export const ADVENTURER_BUDDY_IDS = {
  pyro: 'daisho',
  freya: 'aryo',
  midori: 'kojiro',
  keres: 'devu',
  arkaya: 'nailu',
  rhodes: 'ro',
  yumia: 'thornwind',
  haze: 'pheasant',
  pepper: 'hoppy',
  luka: 'pipa',
  stylia: 'elwin',
  'ouyang-varen': 'fortie',
  // SR：依 GameWith 隨從頁的「○○的搭檔」成就
  luxheart: 'falee-hendsom',
  ryunosuke: 'blademaster',
  raya: 'barim',
  madelyn: 'ravinge',
  // 未實裝，GameWith 尚無隨從頁面，由使用者提供
  vitrana: 'esco',
} as const satisfies Record<string, string>

export type CrewKind = 'adventurer' | 'buddy'
export const CREW_LABEL: Record<CrewKind, string> = { adventurer: '冒險者', buddy: '隨從' }
/**
 * 名稱下面的小字：冒險者是「武器種類・屬性」＋「類型」（例：大劍・龍屬性、進擊），隨從只有類型。
 * 選擇視窗格子小，一個元素一行；裝備格和配裝紀錄用「・」接成一行。
 */
export function crewMeta(c: Adventurer | Buddy): string[] {
  if (!('weapon' in c)) return [c.type]
  const element = c.element.endsWith('屬性') ? c.element : `${c.element}屬性`
  return [`${c.weapon}・${element}`, c.type]
}

/** 系列對應的魔物：優先用來源標示的魔物，沒有的話用素材推得的魔物 */
export function seriesMonsterIds(series: ArmorSeries | undefined): string[] {
  if (!series) return []
  return series.monster ? [series.monster.id] : series.materialMonsters
}

export function seriesMonster(series: ArmorSeries | undefined): Monster | undefined {
  const id = seriesMonsterIds(series)[0]
  return id ? monsterMap.get(id) : undefined
}

export function monsterLabel(series: ArmorSeries | undefined): string {
  if (!series) return ''
  if (series.monster) return series.monster.name
  const names = series.materialMonsters.map((id) => monsterMap.get(id)?.name ?? id)
  return names.length ? `${names.join('、')}素材` : '無魔物素材'
}

/** 魔物篩選的選項：有防具可對應的魔物，大型在前 */
export const NO_MONSTER = '__none'
const monsterOrder = new Map(monsters.map((m, i) => [m.id, i]))
const baseMonsterId = (id: string) => (id.startsWith('radiant-') ? id.slice('radiant-'.length) : id)
export const monsterOptions = monsters
  .map((m, order) => ({
    monster: m,
    order,
    seriesCount: seriesList.filter((s) => seriesMonsterIds(s).includes(m.id)).length,
  }))
  .filter((o) => o.seriesCount > 0)
  .sort((a, b) => {
    const sizeOrder = Number(a.monster.size !== '大型') - Number(b.monster.size !== '大型')
    if (sizeOrder) return sizeOrder
    const aId = baseMonsterId(a.monster.id)
    const bId = baseMonsterId(b.monster.id)
    const aOrder = monsterOrder.get(aId) ?? a.order
    const bOrder = monsterOrder.get(bId) ?? b.order
    return aOrder - bOrder || Number(a.monster.id.startsWith('radiant-')) - Number(b.monster.id.startsWith('radiant-')) || a.order - b.order
  })
export const noMonsterSeriesCount = seriesList.filter((s) => !seriesMonsterIds(s).length).length

/** 系列在魔物下拉選單的位置（大型 → 小型），無魔物素材的系列排最後 */
const monsterRank = new Map(monsterOptions.map((o, i) => [o.monster.id, i]))
export function seriesRank(series: ArmorSeries | undefined): number {
  const id = seriesMonsterIds(series)[0]
  const rank = id ? monsterRank.get(id) : undefined
  return rank ?? monsterOptions.length
}
// 選防具清單的預設排序跟魔物下拉選單一樣；同一隻魔物的多個系列維持來源網站的順序（sort 是穩定排序）
for (const part of PART_IDS) {
  piecesByPart[part].sort((a, b) => seriesRank(seriesMap.get(a.series)) - seriesRank(seriesMap.get(b.series)))
}

export function seriesMatchesMonster(series: ArmorSeries | undefined, filter: string): boolean {
  if (!filter) return true
  const ids = seriesMonsterIds(series)
  return filter === NO_MONSTER ? ids.length === 0 : ids.includes(filter)
}
