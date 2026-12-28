import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

const read = async (file) => JSON.parse(await readFile(new URL(`../src/data/${file}`, import.meta.url), 'utf8'))
const { passives } = await read('adventurer-passives.json')
const adventurers = await read('adventurers-gamekee.json')

test('每位冒險者都有一筆核心被動', () => {
  assert.deepEqual(passives.map((p) => p.id).sort(), adventurers.map((a) => a.id).sort())
})

test('建議詞條和核心被動、核心屬性看的是同一種數值，屬性也和角色相符', () => {
  const elements = new Map(adventurers.map((a) => [a.id, a.element]))
  for (const { id, tag, stat, ranks, core } of passives) {
    const expected = { 屬性: `${elements.get(id)}屬性傷害`, 會心: '會心率', 奧義: '蓄能效率' }[tag]
    for (const { passive } of ranks) assert.ok(passive.startsWith(`每擁有1%${expected}`), id)
    assert.ok(stat.endsWith(expected), id)
    assert.ok(core.startsWith(`${stat}+`), id)
  }
})

test('文字已轉成專案用語', () => {
  for (const p of passives) assert.doesNotMatch(JSON.stringify(p.ranks.map((r) => r.passive)) + p.extra, /[{}<>]|激活|充能|怪物|目眩|冒險家|回覆|超過1500/, p.id)
})

test('建議推到的數值：上限除以每 1% 的效果，四階不遞減', () => {
  const targets = Object.fromEntries(passives.map((p) => [p.id, p.ranks.map((r) => r.target)]))
  assert.deepEqual(targets.pyro, [45, 75, 112.5, 112.5])
  assert.deepEqual(targets.midori, [36, 60, 90, 90])
  // 除不盡時進位，才真的吃滿
  assert.deepEqual(targets.ryunosuke, [20, 33.4, 50, 50])
  // 兩種效果的上限不同時，取需要較多的（體力 30、傷害 50）
  assert.deepEqual(targets.madelyn, [20, 33.5, 50, 50])
  assert.deepEqual(targets.arkaya, [48, 80, 120, 120])
  for (const [id, list] of Object.entries(targets)) {
    assert.equal(list.length, 4, id)
    assert.ok(list.every((t, i) => t > 0 && (!i || t >= list[i - 1])), id)
  }
})

test('推薦的套裝都對得到、效果沒有過期，2 件效果不會加到別的屬性', async () => {
  const guides = await read('adventurer-guides.json')
  const sets = new Map((await read('visages.json')).sets.map((s) => [s.id, s]))
  assert.deepEqual(Object.keys(guides).sort(), adventurers.map((a) => a.id).sort())
  for (const { id, element } of adventurers) {
    const list = guides[id].sets.map((s) => s.id)
    assert.ok(guides[id].sets.every((s) => s.why), id)
    assert.ok(list.length >= 2 && new Set(list).size === list.length, id)
    for (const setId of list) {
      const effects = sets.get(setId)?.effects
      assert.ok(effects, `${id} ${setId}`)
      assert.ok(effects.every((e) => !e.effect.includes('限S0賽季')), `${id} ${setId}`)
      const need = effects[0].effect.match(/^([火水雷冰龍])屬性傷害/)?.[1]
      assert.ok(!need || element === '全屬性' || need === element, `${id} ${setId}`)
    }
  }
})

test('隊友技能的觸發條件跟角色類型相符', async () => {
  const guides = await read('adventurer-guides.json')
  const triggers = { 進擊: '壓制魔物時', 控場: '主控應對成功時', 輔助: '主控爆發技命中時' }
  for (const { id, type } of adventurers) {
    const expected = type === '全類型' ? Object.values(triggers) : [triggers[type]]
    assert.deepEqual(guides[id].teamSkills.map((t) => t.trigger), expected, id)
    assert.ok(guides[id].teamSkills.every((t) => t.effect), id)
  }
})
