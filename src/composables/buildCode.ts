import {
  ADVENTURER_ELEMENTS,
  ADVENTURER_TYPES,
  PART_IDS,
  PROTAGONIST_ID,
  PROTAGONIST_WEAPONS,
  adventurerMap,
  buddyMap,
  fitsTarget,
  pieceMap,
  stageFor,
} from '../data'
import { visageMap } from '../data/visages'
import type { PartId } from '../types'
import { type VisageSlots, formatVisages, parseVisages } from './visageBuild'

/**
 * 配裝代碼（網站內部用的格式：瀏覽器儲存、配裝紀錄、比對目前配裝）。
 * 例：r=9&a=pyro&b=kojiro&head=great-jagras.9&legs=kulu-ya-ku.7（a 冒險者、b 隨從，沒選就不寫）
 * 繪影是 v=核心,第2格,…（繪影 id，見 visageBuild.ts），沒裝就不寫。
 * 給人看的網址和分享代碼會再轉成較短的亂碼格式（見 shareCode.ts）。
 */

export interface SlotState {
  pieceId: string | null
  rarity: number | null
}

export type BuildSlots = Record<PartId, SlotState>

/** 冒險者、隨從的 id；沒選是 null */
export interface BuildCrew {
  adventurer: string | null
  buddy: string | null
  adventurerWeapon?: string | null
  adventurerType?: string | null
  adventurerElement?: string | null
}

/** 防具以外的配裝內容 */
export interface BuildExtras extends BuildCrew {
  visages: VisageSlots
}

const LEGACY_PROTAGONIST_WEAPONS: Record<string, string> = {
  'fated-adventurer-great-sword': '大劍',
  'fated-adventurer-long-sword': '太刀',
  'fated-adventurer-dual-blades': '雙劍',
  'fated-adventurer-lance': '長槍',
  'fated-adventurer-hammer': '大錘',
  'fated-adventurer-charge-blade': '充能斧',
  'fated-adventurer-heavy-bowgun': '重弩槍',
  'fated-adventurer-bow': '弓',
}

export function emptySlots(): BuildSlots {
  return Object.fromEntries(PART_IDS.map((p) => [p, { pieceId: null, rarity: null }])) as BuildSlots
}

export function encodeBuild(slots: BuildSlots, targetRarity: number | 'max', crew?: Partial<BuildExtras>): string {
  const params = new URLSearchParams()
  if (targetRarity !== 'max') params.set('r', String(targetRarity))
  if (crew?.adventurer && adventurerMap.has(crew.adventurer)) {
    params.set('a', crew.adventurer)
    if (crew.adventurer === PROTAGONIST_ID) {
      const weapon = crew.adventurerWeapon ?? '全武器'
      const type = crew.adventurerType ?? '全類型'
      const element = crew.adventurerElement ?? '全屬性'
      params.set('aw', PROTAGONIST_WEAPONS.includes(weapon as (typeof PROTAGONIST_WEAPONS)[number]) ? weapon : '全武器')
      params.set('at', ADVENTURER_TYPES.includes(type as (typeof ADVENTURER_TYPES)[number]) ? type : '全類型')
      params.set('ae', ADVENTURER_ELEMENTS.includes(element as (typeof ADVENTURER_ELEMENTS)[number]) ? element : '全屬性')
    }
  }
  if (crew?.buddy && buddyMap.has(crew.buddy)) params.set('b', crew.buddy)
  for (const part of PART_IDS) {
    const s = slots[part]
    const piece = s.pieceId ? pieceMap.get(s.pieceId) : undefined
    if (piece) params.set(part, `${piece.series}.${s.rarity ?? ''}`)
  }
  const visages = formatVisages(crew?.visages ?? [])
  if (visages) params.set('v', visages)
  return params.toString()
}

export function decodeBuild(code: string): { slots: BuildSlots; targetRarity: number | 'max' } & BuildExtras {
  const params = new URLSearchParams(code)
  const t = params.get('r')
  const target: number | 'max' = t && /^\d+$/.test(t) ? Number(t) : 'max'
  const slots = emptySlots()
  for (const part of PART_IDS) {
    const [seriesId, rarity] = (params.get(part) ?? '').split('.')
    const piece = seriesId ? pieceMap.get(`${seriesId}/${part}`) : undefined
    // 技能等級還不確定（只有「?」的階）、或超過目標稀有度上限的部件不能配裝
    if (!piece || !fitsTarget(piece, target)) continue
    const wanted = rarity && /^\d+$/.test(rarity) ? Number(rarity) : 'max'
    slots[part].pieceId = piece.id
    // 部位的稀有度也不能超過上限
    slots[part].rarity = stageFor(piece, target === 'max' ? wanted : wanted === 'max' ? target : Math.min(wanted, target)).rarity
  }
  // 資料裡沒有的冒險者／隨從（例如打錯）就當作沒選
  const rawAdventurer = params.get('a')
  const legacyWeapon = rawAdventurer ? LEGACY_PROTAGONIST_WEAPONS[rawAdventurer] : undefined
  const normalizedAdventurer = legacyWeapon ? PROTAGONIST_ID : rawAdventurer
  const validAdventurer = normalizedAdventurer && adventurerMap.has(normalizedAdventurer) ? normalizedAdventurer : null
  const b = params.get('b')
  const requestedWeapon = params.get('aw') ?? legacyWeapon
  const requestedType = params.get('at')
  const requestedElement = params.get('ae')
  const isProtagonist = validAdventurer === PROTAGONIST_ID
  const adventurerWeapon = isProtagonist && PROTAGONIST_WEAPONS.includes(requestedWeapon as (typeof PROTAGONIST_WEAPONS)[number])
    ? requestedWeapon
    : isProtagonist ? '全武器' : null
  const adventurerType = isProtagonist && ADVENTURER_TYPES.includes(requestedType as (typeof ADVENTURER_TYPES)[number])
    ? requestedType
    : isProtagonist ? '全類型' : null
  const adventurerElement = isProtagonist && ADVENTURER_ELEMENTS.includes(requestedElement as (typeof ADVENTURER_ELEMENTS)[number])
    ? requestedElement
    : isProtagonist ? '全屬性' : null
  return {
    slots,
    targetRarity: target,
    adventurer: validAdventurer,
    buddy: b && buddyMap.has(b) ? b : null,
    adventurerWeapon,
    adventurerType,
    adventurerElement,
    visages: parseVisages(params.get('v') ?? '', visageMap),
  }
}

/** 代碼裡有沒有任何配裝資料（部位或目標稀有度） */
export function hasBuildData(code: string): boolean {
  const params = new URLSearchParams(code)
  return params.has('r') || params.has('a') || params.has('b') || params.has('aw') || params.has('at') || params.has('ae') || params.has('v') || PART_IDS.some((p) => params.has(p))
}

/** 舊格式（head=...&r=10）一定有「=」；分享代碼只有英數和 - _ */
export function isPlainCode(text: string): boolean {
  return text.includes('=')
}
