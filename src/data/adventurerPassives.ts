import guidesJson from './adventurer-guides.json'
import passivesJson from './adventurer-passives.json'
import type { AdventurerGuide, AdventurerPassive, Buddy, VisageTag } from '../types'
import { ADVENTURER_BUDDY_IDS, adventurerMap, buddyMap } from './index'
import { visageSetMap, visages } from './visages'

const data = passivesJson as { sources: { name: string; url: string }[]; passives: AdventurerPassive[] }
const guides = guidesJson as Record<string, AdventurerGuide>
const buddyIds: Record<string, string> = ADVENTURER_BUDDY_IDS

export const ADVENTURER_SOURCES = data.sources

/** 套裝是哪個賽季新增的：同套裝的繪影都是該賽季才算 */
const setSeason = (id: string) => {
  const seasons = new Set(visages.filter((v) => v.setId === id).map((v) => v.season))
  return seasons.size === 1 ? [...seasons][0] : 'S0'
}

/** 角色圖鑑的一張卡片；沒有資料的推薦是空陣列／undefined，畫面上不顯示 */
function toCard(passive: AdventurerPassive) {
  const guide = guides[passive.id]
  const buddy: Buddy | undefined = buddyMap.get(buddyIds[passive.id])
  return {
    ...passive,
    ...adventurerMap.get(passive.id)!,
    sets: (guide?.sets ?? []).map(({ id, why }) => ({ set: visageSetMap.get(id)!, season: setSeason(id), why })),
    teamSkills: guide?.teamSkills ?? [],
    buddy,
  }
}

/** 角色圖鑑用：依核心被動建議的繪影詞條分區 */
const TAGS: VisageTag[] = ['屬性', '會心', '奧義']
export const passiveGroups = TAGS.map((tag) => ({
  tag,
  adventurers: data.passives.filter((p) => p.tag === tag).map(toCard),
}))
