import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import ts from 'typescript'

const source = await readFile(new URL('../src/composables/damageSummary.ts', import.meta.url), 'utf8')
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText
const { calculateDamageSummary } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`)
const skills = JSON.parse(await readFile(new URL('../src/data/skills.json', import.meta.url), 'utf8'))
const gamekeeSkills = JSON.parse(await readFile(new URL('../src/data/skills-gamekee.json', import.meta.url), 'utf8'))
const setSkills = JSON.parse(await readFile(new URL('../src/data/set-skills.json', import.meta.url), 'utf8'))
function skill(key, level) {
  const entry = [...skills, ...gamekeeSkills].find((s) => s.id === key)
  assert.ok(entry, `找不到技能 ${key}`)
  const effect = entry.levels.find((s) => s.level === level)?.effect
  assert.ok(effect, `找不到 ${key} Lv${level}`)
  return { key, effect }
}

test('拔刀與堅定按照實際生效等級直接加總', () => {
  const result = calculateDamageSummary([skill('flash-draw', 7), skill('unshaken-resolve', 3), skill('critical-element', 3)])
  assert.equal(result.attack, 50)
  assert.equal(result.damage, 43)
  assert.equal(result.radiantDamage, 43)
  assert.equal(result.elementalDamage, 15)
})

test('融光加成取代原屬性加成，融光感應僅計入融光種，各屬性不混算', () => {
  const result = calculateDamageSummary([
    skill('flash-draw', 7), skill('fire-damage-up', 7), skill('water-damage-up', 1), skill('radiant-sense', 1),
  ])
  assert.deepEqual(result.elements, [
    { element: '火', attack: 100, damage: 59, radiantDamage: 105 },
    { element: '水', attack: 50, damage: 34, radiantDamage: 43 },
  ])
  assert.equal(result.damage, 31)
  assert.equal(result.radiantDamage, 35)
})

test('會心、追擊分開顯示，不把不屈、防禦、部位或隨從傷害算成傷害加成', () => {
  const result = calculateDamageSummary([
    skill('insight', 7), skill('unleashed', 5), skill('weakspot-follow-up', 5), skill('adversity', 1),
    skill('breaker', 3), skill('buddy-boost', 1), skill('blessing', 3),
  ])
  assert.equal(result.affinity, 31)
  assert.equal(result.followUp, 25)
  assert.equal(result.damage, 0)
})

test('僅計入融光活性的正面效果及技能等級已合計的套裝加成', () => {
  const result = calculateDamageSummary([skill('radiant-frenzy', 1), skill('hunting-instinct', 3)])
  assert.equal(result.damage, 22)
  assert.equal(result.radiantDamage, 22)
})

test('融光種黑角龍的背水之陣套裝效果計入傷害合計', () => {
  const set = setSkills.find((entry) => entry.id === 'black-diablos-desperation')
  assert.ok(set)
  const grant = set.grants.find((entry) => entry.skillName === '背水之陣')
  assert.ok(grant)
  const key = grant.skillId ?? `set:${grant.skillName}`
  const result = calculateDamageSummary([{ key, effect: set.bonusEffect }])
  assert.equal(result.damage, 23)
  assert.equal(result.radiantDamage, 23)
})

test('沒有可辨識的輸出效果時不顯示加總', () => {
  assert.equal(calculateDamageSummary([{ key: 'unknown', effect: '受到傷害時，傷害+99%。' }]).hasValues, false)
  assert.equal(calculateDamageSummary([{ key: 'flash-draw', effect: null }]).hasValues, false)
  assert.equal(calculateDamageSummary([skill('adversity', 1)]).hasValues, false)
})

test('GameKee S1 防具的優雅技能納入傷害估算', () => {
  const result = calculateDamageSummary([{ key: 'gamekee-2151', effect: '技能發動時，傷害提升7%，持續60秒。' }])
  assert.equal(result.damage, 7)
  assert.equal(result.radiantDamage, 7)
})

test('新龍雷狼龍的系列套裝技能可由 setSkill 關聯並發動', async () => {
  const armor = JSON.parse(await readFile(new URL('../src/data/armor-gamekee.json', import.meta.url), 'utf8'))
  const setSkills = JSON.parse(await readFile(new URL('../src/data/set-skills.json', import.meta.url), 'utf8'))
  const zinogre = armor.find((series) => series.id === 'zinogre')
  assert.ok(zinogre)
  assert.equal(zinogre.setSkill, 'zinogre-deterrence')
  const setSkill = setSkills.find((entry) => entry.id === zinogre.setSkill)
  assert.ok(setSkill)
  assert.equal(setSkill.requiredPieces, 2)
  assert.deepEqual(setSkill.series, ['zinogre'])
})

test('疊加型技能按最高層數計入傷害加成', () => {
  const thunder = calculateDamageSummary([skill('gamekee-184', 1)])
  assert.equal(thunder.elements.find((entry) => entry.element === '雷')?.damage, 6)
  assert.equal(thunder.elements.find((entry) => entry.element === '雷')?.radiantDamage, 6)

  const focus = calculateDamageSummary([skill('gamekee-170', 1)])
  assert.equal(focus.damage, 8)
  assert.equal(focus.radiantDamage, 8)
})

test('蒼火套裝的 S1 傷害技能納入合計', () => {
  const result = calculateDamageSummary([
    skill('gamekee-173', 4),
    skill('gamekee-169', 4),
  ])
  assert.equal(result.damage, 54)
  assert.equal(result.attack, 20)
})

test('融光怪力傷害百分比納入合計', () => {
  const result = calculateDamageSummary([skill('radiant-power-surge', 3)])
  assert.equal(result.damage, 9)
  assert.equal(result.radiantDamage, 9)
})

test('繪影套裝加成計入合計，全屬性算進各屬性', () => {
  const result = calculateDamageSummary(
    [skill('dragon-damage-up', 1), skill('flash-draw', 7), skill('insight', 7)],
    [['龍', 5], ['全屬性', 20], ['龍', 10], ['傷害', 6.5], ['會心', 5], ['物理', 17], ['奧義', 32], ['奧義蓄能', 5]],
  )
  const base = calculateDamageSummary([skill('dragon-damage-up', 1), skill('flash-draw', 7), skill('insight', 7)])
  assert.equal(result.damage, base.damage + 6.5)
  assert.equal(result.radiantDamage, base.radiantDamage + 6.5)
  assert.equal(result.affinity, base.affinity + 5)
  assert.deepEqual(result.elements.map((e) => [e.element, e.damage]), [['龍', base.elements[0].damage + 41.5]])
  assert.deepEqual([result.allElements, result.physical, result.ultimate, result.ultimateCharge], [20, 17, 32, 5])
  assert.equal(calculateDamageSummary([], [['奧義蓄能', 5]]).hasValues, true)
})
