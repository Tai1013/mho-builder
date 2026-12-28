import type { Visage, VisageSet } from '../types'

/** 配裝的繪影欄位：第 1 格是核心欄位，核心效果只在這格發動 */
export const VISAGE_SLOTS = 5
/** 佔用合計上限 */
export const VISAGE_MAX_COST = 12
/** 核心欄位（第 1 格）的繪影，套裝件數算兩件，是遊戲設計 */
const CORE_PIECES = 2
export type VisageSlots = (string | null)[]
type VisageLookup = Pick<ReadonlyMap<string, Visage>, 'get'>

export const emptyVisages = (): VisageSlots => Array.from({ length: VISAGE_SLOTS }, () => null)

export function visageCost(ids: VisageSlots, map: VisageLookup): number {
  return ids.reduce((sum, id) => sum + ((id && map.get(id)?.cost) || 0), 0)
}

/** 換掉第 index 格時，這格最多能放多少佔用 */
export function visageBudget(ids: VisageSlots, index: number, map: VisageLookup): number {
  return VISAGE_MAX_COST - visageCost(ids.map((id, i) => (i === index ? null : id)), map)
}

/** 欄位 → 代碼：id 用逗號隔開，空格留空，後面的空格省略；都沒裝是空字串 */
export function formatVisages(ids: VisageSlots): string {
  return ids.map((id) => id ?? '').join(',').replace(/,+$/, '')
}

/** 代碼 → 欄位：資料裡沒有的、會超過佔用上限的都當作沒裝 */
export function parseVisages(text: string, map: VisageLookup): VisageSlots {
  const out = emptyVisages()
  text.split(',').slice(0, VISAGE_SLOTS).forEach((id, i) => {
    const visage = map.get(id)
    if (visage && visage.cost <= visageBudget(out, i, map)) out[i] = id
  })
  return out
}

/** 核心效果標明「限S0賽季生效」的古龍（鋼龍、滅盡龍、光稜龍），S0 結束（2026/12/24）後失效；其他 S0 繪影照常 */
export const coreExpired = (visage: Visage) => !!visage.core?.effect.includes('限S0賽季生效')

export interface VisageSetStatus {
  set: VisageSet
  /** 觸發到幾件套（2 或 4），不是實際裝了幾件：湊到 3 件仍是 2 件套 */
  tier: number
  /** 已發動的效果 */
  effects: VisageSet['effects']
}

/** 有發動效果的套裝，觸發件數多的在前；核心欄位算兩件，同一張繪影重複裝只算一次 */
export function activeVisageSets(ids: VisageSlots, map: VisageLookup, sets: Pick<ReadonlyMap<string, VisageSet>, 'get'>): VisageSetStatus[] {
  const counts = new Map<string, number>()
  ids.forEach((id, i) => {
    // 重複的以前面那格為準，所以核心欄位的兩件不會被一般欄位蓋掉
    const setId = id && ids.indexOf(id) === i ? map.get(id)?.setId : undefined
    if (setId) counts.set(setId, (counts.get(setId) ?? 0) + (i === 0 ? CORE_PIECES : 1))
  })
  return [...counts]
    .map(([id, count]) => {
      const set = sets.get(id)!
      const effects = set.effects.filter((e) => e.pieces <= count)
      return { set, tier: Math.max(0, ...effects.map((e) => e.pieces)), effects }
    })
    .filter((s) => s.effects.length)
    .sort((a, b) => b.tier - a.tier)
}

export type VisageBonusType = '傷害' | '物理' | '全屬性' | '火' | '水' | '雷' | '冰' | '龍' | '奧義' | '奧義蓄能' | '會心'
export type VisageBonus = [type: VisageBonusType, percent: number]

/** 套裝效果換算成合計用的百分比（條件都成立、疊加到最高層）；key 是「套裝 id:件數」。改套裝資料時要一起改 */
const SET_BONUSES: Record<string, VisageBonus[]> = {
  'ink-of-dragon:2': [['龍', 5]],
  'ink-of-dragon:4': [['龍', 24]],
  'ink-of-resonance:2': [['會心', 5]],
  'ink-of-resonance:4': [['奧義', 32]],
  'ink-of-might:2': [['物理', 5]],
  'ink-of-might:4': [['物理', 12]],
  'ink-of-flames:2': [['火', 5]],
  'ink-of-flames:4': [['火', 24]],
  'ink-of-grace:2': [['奧義蓄能', 5]],
  'ink-of-grace:4': [['傷害', 6.5]],
  'ink-of-protection:2': [['奧義蓄能', 5]],
  'ink-of-protection:4': [['傷害', 6]],
  'ink-of-water:2': [['水', 5]],
  'ink-of-water:4': [['水', 24]], // 6% × 4 層
  'ink-of-frost:2': [['冰', 5]],
  'ink-of-frost:4': [['冰', 24]],
  'ink-of-thunder:2': [['雷', 5]],
  'ink-of-thunder:4': [['雷', 25]], // 5% × 5 層
  'ink-of-combat:2': [['會心', 5]],
  'ink-of-combat:4': [['傷害', 6.5]],
  'ink-of-guidance:2': [['奧義蓄能', 5]],
  'ink-of-guidance:4': [['傷害', 6.6]], // 2.2% × 3 層
  'storm-sovereign:2': [['冰', 5]],
  'storm-sovereign:4': [['全屬性', 20], ['冰', 10]],
  'unyielding-destroyer:2': [['龍', 5]],
  'unyielding-destroyer:4': [['全屬性', 20], ['龍', 10]], // 龍 30%、其他屬性 20%
  // 鋼龍之嵐威標明「限S0賽季生效」，S0 已結束，不計入
}

/** 已發動的套裝效果 → 合計用的加成 */
export function visageSetBonuses(statuses: VisageSetStatus[]): VisageBonus[] {
  return statuses.flatMap((s) => s.effects.flatMap((e) => SET_BONUSES[`${s.set.id}:${e.pieces}`] ?? []))
}
