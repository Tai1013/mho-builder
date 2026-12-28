import { computed, reactive, ref, watch } from 'vue'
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
  setSkillMap,
  seriesMap,
  skillMap,
  stageFor,
} from '../data'
import { visageMap } from '../data/visages'
import type { ArmorPiece, PartId, SetSkill, Skill, Stage } from '../types'
import { type BuildSlots, decodeBuild, emptySlots, encodeBuild, hasBuildData, isPlainCode } from './buildCode'
import { fromShareCode, toShareCode } from './shareCode'
import { VISAGE_SLOTS, emptyVisages, visageBudget } from './visageBuild'
import { replaceUrl } from '../utils/replaceUrl'

export { decodeBuild, encodeBuild } from './buildCode'
export type { BuildCrew, BuildExtras, BuildSlots, SlotState } from './buildCode'

export interface EquippedSlot {
  part: PartId
  piece: ArmorPiece
  stage: Stage
}

export interface SkillSource {
  label: string
  level: number
  /** 來源資料沒有標等級，暫以 Lv1 計算 */
  uncertain?: boolean
  fromSet?: boolean
}

export interface AggregatedSkill {
  key: string
  skill: Skill | null
  seasons?: string[]
  name: string
  /** 未封頂的合計等級 */
  raw: number
  /** 實際生效等級（以最高 Lv 封頂） */
  level: number
  maxLevel: number | null
  effect: string | null
  sources: SkillSource[]
  uncertain: boolean
  /** S1/S2/S3 裝備來源提供的技能等級合計。 */
  seasonLevel?: number
  /** 一般裝備／套裝來源提供的技能等級，不含 S1 追加。 */
  normalLevel?: number
}

export interface SetStatus {
  set: SetSkill
  count: number
  active: boolean
}

// ---------- 計算（給目前配裝和配裝紀錄共用） ----------
export function computeEquipped(slots: BuildSlots): EquippedSlot[] {
  const out: EquippedSlot[] = []
  for (const part of PART_IDS) {
    const s = slots[part]
    const piece = s.pieceId ? pieceMap.get(s.pieceId) : undefined
    if (piece) out.push({ part, piece, stage: stageFor(piece, s.rarity ?? 'max') })
  }
  return out
}

export function computeSetStatuses(equipped: EquippedSlot[]): SetStatus[] {
  const counts = new Map<string, number>()
  for (const e of equipped) {
    const setSkillId = seriesMap.get(e.piece.series)?.setSkill
    if (setSkillId) counts.set(setSkillId, (counts.get(setSkillId) ?? 0) + 1)
  }
  return [...counts.entries()]
    .map(([id, count]) => {
      const set = setSkillMap.get(id)!
      return { set, count, active: count >= set.requiredPieces }
    })
    .sort((a, b) => Number(b.active) - Number(a.active) || b.count - a.count)
}

export function computeSkills(equipped: EquippedSlot[], setStatuses: SetStatus[]): AggregatedSkill[] {
  const map = new Map<string, AggregatedSkill>()
  const setEffects = new Map<string, string>()
  const add = (key: string, name: string, src: SkillSource, seasons: string[] = []) => {
    let entry = map.get(key)
    if (!entry) {
      const skill = skillMap.get(key) ?? null
      entry = {
        key,
        skill,
        name: skill?.name ?? name,
        raw: 0,
        level: 0,
        maxLevel: skill?.maxLevel ?? null,
        effect: null,
        sources: [],
        uncertain: false,
        seasons: [],
        seasonLevel: 0,
        normalLevel: 0,
      }
      map.set(key, entry)
    }
    entry.raw += src.level
    entry.sources.push(src)
    if (src.uncertain) entry.uncertain = true
    if (seasons.length) {
      entry.seasons = [...new Set([...(entry.seasons ?? []), ...seasons])]
      entry.seasonLevel = (entry.seasonLevel ?? 0) + src.level
    } else {
      entry.normalLevel = (entry.normalLevel ?? 0) + src.level
    }
  }
  for (const e of equipped) {
    for (const sk of e.stage.skills) {
      add(sk.skillId, sk.name, {
        label: `${e.piece.partLabel}・${e.stage.name}`,
        level: sk.level ?? 1,
        uncertain: sk.level == null,
      }, sk.seasons ?? [])
    }
  }
  for (const st of setStatuses) {
    if (!st.active) continue
    for (const g of st.set.grants) {
      const key = g.skillId ?? `set:${g.skillName}`
      add(key, g.skillName, {
        label: `套裝：${st.set.name}`,
        level: g.level ?? 1,
        uncertain: g.level == null,
        fromSet: true,
      })
      if (!g.skillId && st.set.bonusEffect) setEffects.set(key, st.set.bonusEffect)
    }
  }
  for (const entry of map.values()) {
    entry.level = entry.maxLevel ? Math.min(entry.raw, entry.maxLevel) : entry.raw
    entry.effect = entry.skill?.levels.find((l) => l.level === entry.level)?.effect ?? setEffects.get(entry.key) ?? null
  }
  return [...map.values()].sort((a, b) => {
    const aS1Only = a.seasons?.includes('S1') && (a.normalLevel ?? 0) === 0
    const bS1Only = b.seasons?.includes('S1') && (b.normalLevel ?? 0) === 0
    return Number(bS1Only) - Number(aS1Only)
      || b.level - a.level
      || a.name.localeCompare(b.name, 'zh-Hant')
  })
}

/** 把一組配裝代碼算成清單要顯示的內容 */
export function summarizeBuild(code: string) {
  const { slots, adventurer, buddy, adventurerWeapon, adventurerType, adventurerElement, visages } = decodeBuild(code)
  const equipped = computeEquipped(slots)
  const setStatuses = computeSetStatuses(equipped)
  const selectedAdventurer = adventurer ? adventurerMap.get(adventurer) : undefined
  return {
    slots,
    adventurer:
      selectedAdventurer?.id === PROTAGONIST_ID
        ? {
            ...selectedAdventurer,
            weapon: adventurerWeapon ?? selectedAdventurer.weapon,
            element: adventurerElement ?? selectedAdventurer.element,
            type: adventurerType ?? selectedAdventurer.type,
          }
        : selectedAdventurer,
    buddy: buddy ? buddyMap.get(buddy) : undefined,
    visages,
    equipped,
    setStatuses,
    skills: computeSkills(equipped, setStatuses),
  }
}

// ---------- 目前配裝 ----------
const slots = reactive(emptySlots())
const targetRarity = ref<number | 'max'>('max')
/** 裝備最上面左右兩格：冒險者、隨從（只記錄選了誰，不影響技能） */
const adventurer = ref<string | null>(null)
const adventurerWeapon = ref<string>('全武器')
const adventurerType = ref<string>('全類型')
const adventurerElement = ref<string>('全屬性')
const buddy = ref<string | null>(null)
/** 繪影 id，第 1 格是核心欄位（只記錄裝了哪些；套裝效果由 SkillSummary 計入合計） */
const visages = ref(emptyVisages())
const activePart = ref<PartId>('head')
const pickerOpen = ref(false)

const currentCode = computed(() =>
  encodeBuild(slots, targetRarity.value, {
    adventurer: adventurer.value,
    buddy: buddy.value,
    adventurerWeapon: adventurerWeapon.value,
    adventurerType: adventurerType.value,
    adventurerElement: adventurerElement.value,
    visages: visages.value,
  }),
)

function applyCode(code: string) {
  const decoded = decodeBuild(code)
  targetRarity.value = decoded.targetRarity
  adventurer.value = decoded.adventurer
  adventurerWeapon.value = decoded.adventurerWeapon ?? '全武器'
  adventurerType.value = decoded.adventurerType ?? '全類型'
  adventurerElement.value = decoded.adventurerElement ?? '全屬性'
  buddy.value = decoded.buddy
  visages.value = decoded.visages
  for (const part of PART_IDS) Object.assign(slots[part], decoded.slots[part])
}

// 目前配裝也存一份在瀏覽器：從書籤、主畫面捷徑或不帶 # 的網址開啟時，還能接著上次的配裝
const STORAGE_KEY = 'mho-current-build'
function loadStored(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? ''
  } catch {
    return ''
  }
}
function store(code: string) {
  try {
    localStorage.setItem(STORAGE_KEY, code)
  } catch {
    // 無痕模式等情況存不了，至少網址還有
  }
}

// ---------- URL hash 同步（方便分享配裝） ----------
// 網址 # 後面放分享代碼（跟配裝紀錄「匯出」同一種，只是沒有標題），比舊的 head=...&legs=... 短很多。
// 舊格式的網址（以前分享出去的連結）也還能開。分享代碼要壓縮／解壓縮，所以讀寫都是非同步的。
// 只有配裝頁（網站首頁）的網址帶配裝；在別的頁面（例如繪影圖鑑）不讀也不寫。
const BUILD_PATHS = [import.meta.env.BASE_URL, `${import.meta.env.BASE_URL}index.html`]
const onBuildPage = () => BUILD_PATHS.includes(location.pathname)
let hashReady = false
let readSeq = 0
let writeSeq = 0
async function codeFromHash(hash: string): Promise<string | null> {
  if (!hash) return ''
  if (isPlainCode(hash)) return hash
  const got = await fromShareCode(hash, { allowEmpty: true })
  return got ? got.code : null
}
/** 打開頁面或分享連結：右上角的稀有度一律從「最高」開始，各部位維持原本選的稀有度 */
function openCode(code: string) {
  applyCode(code)
  targetRarity.value = 'max'
}
async function readHash() {
  const seq = ++readSeq
  const code = await codeFromHash(location.hash.slice(1))
  if (seq !== readSeq || code == null) return // 有更新的網址要讀，或代碼看不懂 → 不動目前配裝
  openCode(code)
}
async function writeHash() {
  if (!hashReady) return
  const code = currentCode.value
  store(code)
  const seq = ++writeSeq
  const share = code ? await toShareCode('', code) : ''
  // 這段時間配裝又改了（交給最新那次寫），或已經換到別的頁面
  if (seq !== writeSeq || !onBuildPage()) return
  replaceUrl(location.pathname + location.search + (share ? `#${share}` : ''))
}

// 網址有配裝（例如別人分享的連結）就用網址的；沒有就接著用瀏覽器存的
async function initFromUrl() {
  const hash = onBuildPage() ? location.hash.slice(1) : ''
  const code = hash ? await codeFromHash(hash) : null
  openCode(code && hasBuildData(code) ? code : loadStored())
  hashReady = true
  writeHash()
}
initFromUrl()

// 返回鍵關閉選擇視窗時，瀏覽器會回到舊網址；這段期間不要從網址讀回配裝，改把目前配裝寫回網址
let ignoreHashUntil = 0
function suppressHashRead() {
  ignoreHashUntil = performance.now() + 600
}
window.addEventListener('hashchange', (event) => {
  if (!onBuildPage()) return
  // 從別的頁面按上一頁回來，網址可能是較舊的配裝，以目前配裝為準
  const changedPage = new URL(event.oldURL).pathname !== new URL(event.newURL).pathname
  if (changedPage || performance.now() < ignoreHashUntil) writeHash()
  else readHash()
})
watch([slots, targetRarity, adventurer, adventurerWeapon, adventurerType, adventurerElement, buddy, visages], writeHash, { deep: true })

// ---------- 動作 ----------
function equip(pieceId: string) {
  const piece = pieceMap.get(pieceId)
  // 技能等級不確定、或最低階就超過右上角的稀有度上限 → 不能裝
  if (!piece || !fitsTarget(piece, targetRarity.value)) return
  slots[piece.part].pieceId = piece.id
  slots[piece.part].rarity = stageFor(piece, targetRarity.value).rarity
}
function unequip(part: PartId) {
  slots[part].pieceId = null
  slots[part].rarity = null
}
/** 選冒險者／隨從；null 是不選 */
function setAdventurer(id: string | null) {
  const previous = adventurer.value
  adventurer.value = id && adventurerMap.has(id) ? id : null
  if (adventurer.value !== PROTAGONIST_ID || previous !== PROTAGONIST_ID) {
    adventurerWeapon.value = '全武器'
    adventurerType.value = '全類型'
    adventurerElement.value = '全屬性'
  }
}
function setAdventurerWeapon(weapon: string) {
  if (PROTAGONIST_WEAPONS.includes(weapon as (typeof PROTAGONIST_WEAPONS)[number])) adventurerWeapon.value = weapon
}
function setAdventurerType(type: string) {
  if (ADVENTURER_TYPES.includes(type as (typeof ADVENTURER_TYPES)[number])) adventurerType.value = type
}
function setAdventurerElement(element: string) {
  if (ADVENTURER_ELEMENTS.includes(element as (typeof ADVENTURER_ELEMENTS)[number])) adventurerElement.value = element
}
function setBuddy(id: string | null) {
  buddy.value = id && buddyMap.has(id) ? id : null
}
/** 裝上／換掉第 index 格的繪影，null 是拿掉；超過佔用上限的不能裝 */
function setVisage(index: number, id: string | null) {
  if (index < 0 || index >= VISAGE_SLOTS) return
  const visage = id ? visageMap.get(id) : undefined
  if (id && (!visage || visage.cost > visageBudget(visages.value, index, visageMap))) return
  visages.value[index] = id
}
function clearAll() {
  for (const part of PART_IDS) unequip(part)
  adventurer.value = null
  adventurerWeapon.value = '全武器'
  adventurerType.value = '全類型'
  adventurerElement.value = '全屬性'
  buddy.value = null
  visages.value = emptyVisages()
}
function setRarity(part: PartId, rarity: number) {
  if (targetRarity.value !== 'max' && rarity > targetRarity.value) return
  slots[part].rarity = rarity
}
function equipSeries(seriesId: string) {
  const series = seriesMap.get(seriesId)
  if (!series) return
  for (const part of PART_IDS) {
    const piece = series.pieces[part]
    if (piece && fitsTarget(piece, targetRarity.value)) {
      slots[part].pieceId = piece.id
      slots[part].rarity = stageFor(piece, targetRarity.value).rarity
    }
  }
}
function openPicker(part: PartId) {
  activePart.value = part
  pickerOpen.value = true
}
function closePicker() {
  pickerOpen.value = false
}
function setTargetRarity(r: number | 'max') {
  targetRarity.value = r
  for (const part of PART_IDS) {
    const piece = slots[part].pieceId ? pieceMap.get(slots[part].pieceId!) : undefined
    if (!piece) continue
    if (!fitsTarget(piece, r)) unequip(part)
    else slots[part].rarity = stageFor(piece, r).rarity
  }
}
function loadBuild(code: string) {
  applyCode(code)
}

const equipped = computed(() => computeEquipped(slots))
const setStatuses = computed(() => computeSetStatuses(equipped.value))
const aggregatedSkills = computed(() => computeSkills(equipped.value, setStatuses.value))

export function useBuild() {
  return {
    slots,
    targetRarity,
    adventurer,
    adventurerWeapon,
    adventurerType,
    adventurerElement,
    buddy,
    visages,
    setVisage,
    setAdventurer,
    setAdventurerWeapon,
    setAdventurerType,
    setAdventurerElement,
    setBuddy,
    activePart,
    pickerOpen,
    openPicker,
    closePicker,
    suppressHashRead,
    syncHash: writeHash,
    equipped,
    setStatuses,
    aggregatedSkills,
    currentCode,
    equip,
    unequip,
    clearAll,
    setRarity,
    equipSeries,
    setTargetRarity,
    loadBuild,
  }
}
