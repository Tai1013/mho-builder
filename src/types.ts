export type PartId = 'head' | 'chest' | 'arms' | 'waist' | 'legs'

export interface SkillLevel {
  level: number
  effect: string
}

export interface Skill {
  id: string
  name: string
  nameEn: string | null
  description: string | null
  maxLevel: number
  sources: ('armor' | 'weapon' | 'set')[]
  levels: SkillLevel[]
  /** GameKee seasonal equipment skills (e.g. S1). */
  seasons?: string[]
}

export interface SetSkillGrant {
  /** null 表示來源網站沒有這個技能的頁面（例如「泥耐性」） */
  skillId: string | null
  skillName: string
  level: number | null
}

export interface SetSkill {
  id: string
  name: string
  requiredPieces: number
  bonusLabel: string
  bonusEffect: string | null
  grants: SetSkillGrant[]
  series: string[]
}

export interface StageSkill {
  skillId: string
  name: string
  /** null 表示來源網站沒有標示等級 */
  level: number | null
  /** 這一件裝備上的技能所屬賽季；與全域技能資料的 seasons 分開，避免其他裝備誤標。 */
  seasons?: string[]
}

export interface Stage {
  rarity: number
  name: string
  skills: StageSkill[]
}

export interface ArmorPiece {
  id: string
  name: string
  nameEn: string | null
  part: PartId
  partLabel: string
  series: string
  rarityMin: number
  rarityMax: number
  /** 最高稀有度時的技能 */
  skills: StageSkill[]
  setSkill: string | null
  stages: Stage[]
}

export interface Monster {
  id: string
  name: string
  nameEn: string | null
  image: string
  /** 繪影圖示：只有 image 是錯圖的魔物才有（例如融光種大凶豺龍），其他是 null */
  visage: string | null
  size: '大型' | '小型'
}

export interface ArmorSeries {
  id: string
  name: string
  /** 來源網站標示的魔物；鎖甲、巨蜂等非魔物系列為 null */
  monster: { id: string; name: string } | null
  /** 從製作素材名稱推得的魔物 id（例如巨蜂套裝 → vespoid） */
  materialMonsters: string[]
  setSkill: string | null
  rarityMin: number
  rarityMax: number
  pieces: Partial<Record<PartId, ArmorPiece>>
}

/** 冒險者（配裝頁最上面左邊那格；只記錄選了誰，不影響技能） */
export interface Adventurer {
  id: string
  /** 主角冒險者每種武器各一個，名稱都是「主角冒險者」，用武器區分 */
  name: string
  image: string
  /** 武器種類，例如 大劍 */
  weapon: string
  /** 屬性：火／水／雷／冰／龍／全屬性 */
  element: string
  /** 類型：進擊／控場／輔助／全類型 */
  type: string
}

/** 角色圖鑑的推薦繪影與隊友技能（人工整理） */
export interface AdventurerGuide {
  /** 推薦的繪影套裝，建議的在前（依套裝效果和角色技能分析，規則見 README）；why 是推薦理由 */
  sets: { id: string; why: string }[]
  /** 當隊友（非主控）時自動觸發的技能；主角依類型有三種 */
  teamSkills: { trigger: string; effect: string }[]
}

/** 銘刻養成的核心被動 */
export interface AdventurerPassive {
  id: string
  /** 核心被動看哪種數值，選繪影時建議走同一種詞條 */
  tag: VisageTag
  /** 核心被動看的數值，例如 龍屬性傷害 */
  stat: string
  /** Ⅰ～Ⅳ 階；target 是效果吃到上限需要的數值（%） */
  ranks: { target: number; passive: string }[]
  /** 第Ⅳ階追加的效果 */
  extra: string
  /** 核心屬性（滿階），例如 龍屬性傷害+22.5% */
  core: string
}

/** 隨從（配裝頁最上面右邊那格；只記錄選了誰，不影響技能） */
export interface Buddy {
  id: string
  name: string
  image: string
  /** 稀有度：SSR／SR／R；供隨從清單排序 */
  rarity?: 'SSR' | 'SR' | 'R'
  /** 類型：進擊／控場／輔助 */
  type: string
}

/** 繪影套裝：裝備同套裝的繪影達到件數就發動 */
export interface VisageSet {
  id: string
  name: string
  image: string
  effects: { pieces: number; effect: string }[]
}

/** 主屬性標籤（圖鑑只顯示會出現哪幾種，不顯示數值） */
export type VisageTag = '奧義' | '會心' | '屬性'

export interface VisageMainStat {
  stat: string
  tag: VisageTag
  unit: '%' | ''
  /** [品階][等級 - 1]，品階由低到高 */
  tiers: number[][]
}

export interface VisageSubStat {
  stat: string
  unit: '%' | ''
  /** [品階] = 該品階可能出現的數值，品階由低到高 */
  tiers: number[][]
}

/** 繪影（金色）。同一隻魔物有不同套裝時是不同的繪影 */
export interface Visage {
  /** 魔物 id/套裝 id，例如 great-jagras/ink-of-dragon */
  id: string
  name: string
  monsterId: string
  /** large 魔物、small 小怪（佔用 1，沒有核心效果） */
  kind: 'large' | 'small'
  cost: number
  /** 加入遊戲的賽季 */
  season: string
  setId: string
  core: { id: number; effect: string } | null
  /** visages.json 的 mainStats 的 key */
  mainStats: string
  image: string
  sourceId: string
}

export interface VisageData {
  source: { name: string; url: string }
  maxLevel: number
  sets: VisageSet[]
  mainStats: Record<string, { slots: number; options: VisageMainStat[] }>
  subStats: { unlockLevels: number[]; options: VisageSubStat[] }
  visages: Visage[]
}
