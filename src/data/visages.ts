import visagesJson from './visages.json'
import type { Visage, VisageData, VisageTag } from '../types'

const data = visagesJson as unknown as VisageData

export const VISAGE_SOURCES = [data.source]
export const visages = data.visages
export const visageSets = data.sets
export const visageMap = new Map(visages.map((v) => [v.id, v]))
export const visageSetMap = new Map(visageSets.map((s) => [s.id, s]))
/** 主屬性、副屬性的完整數值（圖鑑不顯示，給配裝用） */
export const visageMainStats = data.mainStats
export const visageSubStats = data.subStats

const TAG_ORDER: VisageTag[] = ['奧義', '會心', '屬性']
/** 自帶詞條會出現哪幾種 */
export function visageTags(visage: Visage): VisageTag[] {
  const tags = visageMainStats[visage.mainStats].options.map((option) => option.tag)
  return TAG_ORDER.filter((tag) => tags.includes(tag))
}

export interface VisageGroup {
  key: string
  /** 同一隻魔物、核心效果相同，只差在套裝 */
  visages: Visage[]
}
/** 圖鑑用：同一隻魔物的不同套裝合併成一張卡片 */
export const visageGroups: VisageGroup[] = []
{
  const groups = new Map<string, VisageGroup>()
  for (const visage of visages) {
    const key = `${visage.monsterId}/${visage.core?.id ?? ''}`
    let group = groups.get(key)
    if (!group) {
      group = { key, visages: [] }
      groups.set(key, group)
      visageGroups.push(group)
    }
    group.visages.push(visage)
  }
}
