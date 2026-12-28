import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

const data = JSON.parse(await readFile(new URL('../src/data/visages.json', import.meta.url), 'utf8'))
const sets = new Map(data.sets.map((set) => [set.id, set]))
const tagsOf = (visage) => data.mainStats[visage.mainStats].options.map((option) => option.tag).sort()

test('繪影 id 不重複，套裝、主屬性、圖示都對得到', () => {
  assert.equal(new Set(data.visages.map((v) => v.id)).size, data.visages.length)
  for (const v of data.visages) {
    assert.ok(sets.has(v.setId), v.id)
    assert.ok(data.mainStats[v.mainStats], v.id)
  }
  for (const { id, image } of [...data.visages, ...data.sets]) {
    assert.ok(existsSync(new URL(`../public${image}`, import.meta.url)), `${id} 缺少圖示`)
  }
})

test('自帶詞條：佔用 3 奧義屬性、佔用 4 奧義會心、小怪三種都有', () => {
  const expected = { 1: ['奧義', '會心', '屬性'], 3: ['奧義', '屬性'], 4: ['奧義', '會心'] }
  for (const v of data.visages) assert.deepEqual(tagsOf(v), [...expected[v.cost]].sort(), v.id)
})

test('魔物都有核心效果，小怪都是佔用 1 且沒有核心效果', () => {
  for (const v of data.visages) {
    assert.equal(v.kind === 'small', v.cost === 1, v.id)
    assert.equal(v.core === null, v.kind === 'small', v.id)
  }
})

test('主屬性每個品階都有 1 到滿級的遞增數值', () => {
  for (const { options } of Object.values(data.mainStats)) {
    for (const tier of options.flatMap((option) => option.tiers)) {
      assert.equal(tier.length, data.maxLevel)
      assert.ok(tier.every((value, i) => i === 0 || value > tier[i - 1]))
    }
  }
})
