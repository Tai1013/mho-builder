import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import {
  VISAGE_MAX_COST, activeVisageSets, coreExpired, emptyVisages, formatVisages, parseVisages, visageBudget, visageCost, visageSetBonuses,
} from '../src/composables/visageBuild.ts'

const data = JSON.parse(await readFile(new URL('../src/data/visages.json', import.meta.url), 'utf8'))
const map = new Map(data.visages.map((v) => [v.id, v]))
const sets = new Map(data.sets.map((s) => [s.id, s]))
const pick = (setId, cost) => data.visages.filter((v) => v.setId === setId && v.cost === cost).map((v) => v.id)

test('欄位和代碼可以互轉，空的核心格位置不變', () => {
  const [a, b] = pick('unyielding-destroyer', 1)
  for (const ids of [emptyVisages(), [null, a, null, b, null], [a, a, null, null, b]]) {
    assert.deepEqual(parseVisages(formatVisages(ids), map), ids)
  }
  assert.equal(formatVisages(emptyVisages()), '')
})

test('資料沒有的、超過佔用上限的、多出來的格子都不會裝上', () => {
  const [four] = pick('unyielding-destroyer', 4)
  const [one] = pick('unyielding-destroyer', 1)
  const ids = parseVisages([four, 'nope/nope', four, four, one, one].join(','), map)
  assert.deepEqual(ids, [four, null, four, four, null])
  assert.equal(visageCost(ids, map), VISAGE_MAX_COST)
  assert.equal(visageBudget(ids, 0, map), 4)
  assert.equal(visageBudget(ids, 1, map), 0)
})

test('套裝依件數發動，核心格算兩件，重複的繪影不算', () => {
  const [a, b, c] = pick('unyielding-destroyer', 1)
  const [x, y] = pick('storm-sovereign', 1)
  const status = (ids) => activeVisageSets(ids, map, sets).map((s) => [s.set.id, s.tier, s.effects.length])
  // 只裝核心格就是 2 件，一般格一隻只算 1 件
  assert.deepEqual(status([a]), [['unyielding-destroyer', 2, 1]])
  assert.deepEqual(status([null, a]), [])
  assert.deepEqual(status([null, a, b, x]), [['unyielding-destroyer', 2, 1]])
  // 湊到 3 件仍是 2 件套，核心加兩格才是 4 件套
  assert.deepEqual(status([a, b, x]), [['unyielding-destroyer', 2, 1]])
  assert.deepEqual(status([a, b, c, x, y]), [['unyielding-destroyer', 4, 2], ['storm-sovereign', 2, 1]])
  // 重複的只算一次，跟核心格重複時仍是核心的兩件
  assert.deepEqual(status([null, a, a]), [])
  assert.deepEqual(status([a, a, a, a, a]), [['unyielding-destroyer', 2, 1]])
  assert.deepEqual(status([a, b, b, a]), [['unyielding-destroyer', 2, 1]])
})

test('只有 S0 限定的三隻古龍核心效果失效', () => {
  const expired = data.visages.filter(coreExpired).map((v) => v.monsterId)
  assert.deepEqual(expired.sort(), ['kushala-daora', 'nergigante', 'ruger-aidal'])
})

test('每個還有效的套裝效果都有合計加成，數字跟效果文字一致', () => {
  for (const set of data.sets) {
    for (const effect of set.effects) {
      const bonuses = visageSetBonuses([{ set, tier: effect.pieces, effects: [effect] }])
      const label = `${set.name} ${effect.pieces} 件`
      if (effect.effect.includes('限S0賽季生效')) {
        assert.deepEqual(bonuses, [], label)
        continue
      }
      assert.ok(bonuses.length, label)
      const stacks = Number(effect.effect.match(/最多疊加(\d+)層/)?.[1] ?? 1)
      const [type, percent] = bonuses[0]
      const perLayer = Math.round((percent / stacks) * 10) / 10
      assert.ok(effect.effect.includes(`+${perLayer}%`), `${label} ${type} ${perLayer}`)
    }
  }
})
