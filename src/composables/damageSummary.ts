import type { AggregatedSkill } from './useBuild'
import type { VisageBonus } from './visageBuild'

type Element = '火' | '水' | '雷' | '冰' | '龍'
interface ElementBonus { attack: number; damage: number; radiantDamage: number }

// 只將已確認為冒險者傷害加成的技能相加，避免把受傷、部位或隨從傷害誤算進去。
const damageSkills = new Set([
  'flawless', 'fearless', 'charge-up', 'offensive-defense', 'bow-skill-boost',
  'relentless-pursuit', 'counter-boost', 'unshaken-resolve', 'combo-enhancement',
  'bento-lover', 'airborne', 'charge-enhancement', 'hunting-instinct', 'flash-draw',
  'spirit-bind-blade', 'demonic-strength', 'piercing-strike', 'charged-power-shot',
  'immovable-stance', 'stamina-conversion', 'capacity-boost', 'wrecker', 'pierce',
  'intimidation', 'ammo-enhancement', 'morph-boost', 'radiant-frenzy', 'radiant-power-surge', 'desperation',
  'gamekee-2151',
  'set:背水之陣',
  'gamekee-168', 'gamekee-169', 'gamekee-170', 'gamekee-171', 'gamekee-172',
  'gamekee-173', 'gamekee-174', 'gamekee-175', 'gamekee-176', 'gamekee-177',
  'gamekee-178', 'gamekee-179', 'gamekee-180', 'gamekee-203', 'gamekee-204',
])
const elements: Element[] = ['火', '水', '雷', '冰', '龍']

// 疊加型技能：依描述中的最大疊加層數，將每層效果乘至最高。
const stackedDamageSkills = new Map<string, number>([
  ['gamekee-2149', 3], ['gamekee-170', 4], ['gamekee-171', 2],
  ['gamekee-175', 2], ['gamekee-178', 2], ['gamekee-183', 3], ['gamekee-184', 3],
])

/** visageBonuses：已發動的繪影套裝加成，對一般種和融光種都一樣 */
export function calculateDamageSummary(skills: Pick<AggregatedSkill, 'key' | 'effect'>[], visageBonuses: VisageBonus[] = []) {
  let attack = 0
  let damage = 0
  let radiantDamage = 0
  let elementalDamage = 0
  let affinity = 0
  let followUp = 0
  let allElements = 0
  let physical = 0
  let ultimate = 0
  let ultimateCharge = 0
  const bonuses = new Map<Element, ElementBonus>()

  for (const { key, effect } of skills) {
    if (!effect) continue
    const element = elements.find((e) => effect.includes(`${e}屬性傷害+`))
    if (element && key.endsWith('-damage-up')) {
      const bonus = bonuses.get(element) ?? { attack: 0, damage: 0, radiantDamage: 0 }
      const normal = Number(effect.match(/屬性傷害\+(\d+)%/)?.[1] ?? 0)
      bonus.attack += Number(effect.match(/屬性攻擊力\+(\d+)/)?.[1] ?? 0)
      bonus.damage += normal
      bonus.radiantDamage += Number(effect.match(/融光種魔物時變為(\d+)%/)?.[1] ?? normal)
      bonuses.set(element, bonus)
    } else if (['gamekee-181', 'gamekee-182', 'gamekee-183', 'gamekee-184', 'gamekee-185'].includes(key) && !stackedDamageSkills.has(key)) {
      const surgeElement = elements.find((item) => effect.includes(`${item}屬性傷害`))
      if (surgeElement) {
        const bonus = bonuses.get(surgeElement) ?? { attack: 0, damage: 0, radiantDamage: 0 }
        const amount = Number(effect.match(/(?:屬性傷害)(?:\+|提升)(\d+)%/)?.[1] ?? 0)
        bonus.damage += amount
        bonus.radiantDamage += amount
        bonuses.set(surgeElement, bonus)
      }
    } else if (key === 'radiant-sense') {
      radiantDamage += Number(effect.match(/傷害\+(\d+)%/)?.[1] ?? 0)
    } else if (damageSkills.has(key) && !stackedDamageSkills.has(key)) {
      attack += Number(effect.match(/屬性攻擊力(?:\+|提升)(\d+)/)?.[1] ?? 0)
      const amount = Number(effect.match(/傷害(?:\+|提升)(\d+)%/)?.[1] ?? 0)
      damage += amount
      radiantDamage += amount
    } else if (key === 'critical-element') {
      elementalDamage += Number(effect.match(/屬性傷害提高(\d+)%/)?.[1] ?? 0)
    } else if (key === 'weakspot-follow-up') {
      followUp += Number(effect.match(/追加相當於(\d+)%/)?.[1] ?? 0)
    }
    if (['insight', 'unleashed', 'battle-spirit', 'weakspot-exploit'].includes(key)) {
      affinity += Number(effect.match(/會心率(?:\+|提升)(\d+)%/)?.[1] ?? 0)
    }

    const maxStacks = stackedDamageSkills.get(key) ?? Number(effect.match(/最多疊加(\d+)層/)?.[1] ?? 0)
    if (maxStacks > 0) {
      const perLayer = Number(
        effect.match(/每層[^。]*?(?:提升|傷害提升|傷害\+)(\d+(?:\.\d+)?)%/)?.[1]
        ?? effect.match(/(?:傷害|屬性傷害)(?:\+|提升)(\d+(?:\.\d+)?)%/)?.[1]
        ?? 0,
      )
      const stackedAmount = perLayer * maxStacks
      if (stackedAmount > 0) {
        const element = elements.find((item) => effect.includes(`${item}屬性傷害`))
        if (element) {
          const bonus = bonuses.get(element) ?? { attack: 0, damage: 0, radiantDamage: 0 }
          bonus.damage += stackedAmount
          bonus.radiantDamage += stackedAmount
          bonuses.set(element, bonus)
        } else {
          damage += stackedAmount
          radiantDamage += stackedAmount
        }
        continue
      }
    }
  }

  for (const [type, percent] of visageBonuses) {
    if (type === '傷害') {
      damage += percent
      radiantDamage += percent
    } else if (type === '會心') affinity += percent
    else if (type === '全屬性') allElements += percent
    else if (type === '物理') physical += percent
    else if (type === '奧義') ultimate += percent
    else if (type === '奧義蓄能') ultimateCharge += percent
    else {
      const bonus = bonuses.get(type) ?? { attack: 0, damage: 0, radiantDamage: 0 }
      bonus.damage += percent
      bonus.radiantDamage += percent
      bonuses.set(type, bonus)
    }
  }

  return {
    attack, damage, radiantDamage, elementalDamage, affinity, followUp, allElements, physical, ultimate, ultimateCharge,
    // 全屬性傷害也是屬性傷害，直接算進每個屬性；allElements 另外給沒列出的屬性用
    elements: elements.flatMap((element) => {
      const bonus = bonuses.get(element)
      return bonus ? [{ element, attack: attack + bonus.attack, damage: damage + bonus.damage + allElements, radiantDamage: radiantDamage + bonus.radiantDamage + allElements }] : []
    }),
    hasValues: Boolean(attack || damage || radiantDamage || elementalDamage || affinity || followUp || allElements || physical || ultimate || ultimateCharge || bonuses.size),
  }
}