# MHO 自由配裝

《魔物獵人：旅人（Monster Hunter Outlanders）》防具技能資料與簡易自由配裝網站（Vite + Vue 3 + TypeScript）。

網站：<https://tai1013.github.io/mho-builder/>

資料來源：<https://gamewith.ai/monster-hunter-outlanders/zh-hant/skills>、<https://gamewith.ai/monster-hunter-outlanders/zh-hant/armor>、<https://gamewith.ai/monster-hunter-outlanders/zh-hant/monsters>

## 開發

需要 Node 20.19+（專案 `.nvmrc` 指定 24.22.0）。

```bash
nvm use
npm install
npm run dev
```

## 部署

推送到 `main` 後，GitHub Actions（`.github/workflows/deploy.yml`）會自動建置並部署到 GitHub Pages。網址路徑由 repo 名稱決定（建置時以 `BASE_PATH=/<repo>/` 傳入），本機開發不受影響。也可以在 Actions 頁面手動執行 `workflow_dispatch` 重新部署。

## 資料檔（`src/data/`）

| 檔案 | 內容 |
| --- | --- |
| `armor.json` | 40 個防具系列，每個系列含 頭/胸/腕/腰/腿 5 件，共 200 件 |
| `skills.json` | 88 個技能，含各等級效果 |
| `set-skills.json` | 40 個套裝技能，含發動件數與加成的技能 |
| `monsters.json` | 57 隻魔物，含圖示網址、大小、種族、棲息地、屬性／異常弱點、肉質 |
| `visages.json` | 109 件金色繪影、14 組繪影套裝，以及主／副屬性數值 |
| `adventurer-passives.json` | 18 位角色的核心被動、核心屬性，以及建議的繪影詞條 |
| `adventurer-guides.json` | 18 位角色推薦的繪影套裝與隊友技能（人工整理） |
| `meta.json` | 部位 id 與中文名稱 |

### `armor.json`

```jsonc
[
  {
    "id": "rathalos",                 // 系列 id
    "name": "火龍套裝",
    "monster": { "id": "rathalos", "name": "火龍" },  // 對應 monsters.json；非魔物系列（鎖甲、巨蜂…）為 null
    "materialMonsters": ["rathalos"],  // 從製作素材名稱推得的魔物，例如巨蜂套裝 → ["vespoid"]
    "setSkill": "rathalos-weakness",   // 對應 set-skills.json 的 id
    "rarityMin": 6, "rarityMax": 9,
    "pieces": {
      "head": {
        "id": "rathalos/head",
        "name": "火龍頭盔", "nameEn": "Rathalos Helm",
        "part": "head", "partLabel": "頭部",
        "series": "rathalos",
        "rarityMin": 6, "rarityMax": 9, "maxDefense": 122,
        "skills": [ { "skillId": "fire-damage-up", "name": "火屬性傷害提升", "level": 1 } ], // 最高稀有度時的技能
        "setSkill": "rathalos-weakness",
        "image": "https://…",
        "stages": [                    // 各稀有度的性能（技能會隨稀有度解鎖／升級）
          {
            "rarity": 6, "name": "火龍頭盔Ⅱ", "defense": 75,
            "skills": [ { "skillId": "…", "name": "…", "level": 1 } ],
            "materials": { "type": "craft", "items": [ { "itemId": "…", "name": "…", "qty": 1 } ] }
          }
        ]
      },
      "chest": {}, "arms": {}, "waist": {}, "legs": {}
    }
  }
]
```

部位 id：`head` 頭部、`chest` 胸部、`arms` 腕部、`waist` 腰部、`legs` 腿部。

### `skills.json`

```jsonc
{
  "id": "weakspot-exploit", "name": "弱點特效", "nameEn": "Weakspot Exploit",
  "description": "攻擊魔物肉質較好的部位時，會心率提升。",
  "maxLevel": 3,
  "sources": ["armor", "set"],          // armor / weapon / set
  "armorCount": 11, "weaponCount": 0,
  "levels": [ { "level": 1, "effect": "攻擊弱點部位時，會心率+4%。" } ]
}
```

### `set-skills.json`

```jsonc
{
  "id": "rathalos-weakness", "name": "火龍的弱襲",
  "requiredPieces": 3,
  "bonusLabel": "弱點特效+1",
  "bonusEffect": "攻擊魔物肉質較好的部位時，會心率+4%。",
  "grants": [ { "skillId": "weakspot-exploit", "skillName": "弱點特效", "level": 1 } ],
  "series": ["rathalos"]
}
```

### `monsters.json`

```jsonc
{
  "id": "rathalos", "name": "火龍", "nameEn": "Rathalos",
  "image": "https://img.gamewith.jp/img/….png",   // 148×148 圖示
  "size": "大型", "species": "飛龍種",
  "habitats": ["沙嵐綠洲", "大沙海", "邊野", "沉積泥湖", "雲煙林地"],
  "weakness": [ { "element": "龍", "stars": 3 } ],
  "ailments": [ { "ailment": "睡眠", "stars": 2 } ],
  "hitzones": [ { "label": "頭部", "cut": 3, "blunt": 3, "ammo": 3 } ]
}
```

配裝頁的魔物篩選規則：系列有 `monster` 就用它，沒有的話用 `materialMonsters`（所以巨蜂／燕尾蝶／獨角仙套裝都歸在「巨蜂」底下），兩者都沒有的歸在「無魔物素材」。

### `adventurer-passives.json`

角色圖鑑（`/adventurers`）使用，來源是 GameKee 各角色頁的「銘刻養成」，文字對照 GameWith.ai。`ranks` 是Ⅰ～Ⅳ階，`target` 是吃到上限需要的數值（上限 ÷ 每 1% 的效果，匯入時算好）；`extra`（第Ⅳ階追加）和 `core`（核心屬性）是滿階數值。`tag` 由核心被動看哪種數值決定（屬性傷害 → 屬性、會心率 → 會心、蓄能效率 → 奧義）。每位都有的「當○○啟動○屬性專精時」不存，由頁面統一說明。角色名稱、武器、屬性、圖示取自冒險者資料。

```jsonc
{ "id": "pyro", "tag": "屬性", "stat": "龍屬性傷害",
  "ranks": [ { "target": 45, "passive": "每擁有1%龍屬性傷害提升，…至多提升9%。" } ],
  "extra": "龍屬性攻擊力超過1000點後，…", "core": "龍屬性傷害+22.5%" }
```

### `adventurer-guides.json`

角色圖鑑的推薦繪影與隊友技能，人工整理：

- `sets`：依套裝效果和角色技能自行分析，不採用其他網站的推薦配裝。第一個湊 4 件，後面的補 2 件或替換；`why` 是推薦理由，點卡片上的「?」會顯示，改推薦時要一起改：
  - 進擊型看自己的屬性傷害。同屬性套裝 4 件是 +24～25%，S1 套裝是全屬性 +20%，所以 S1 套裝只推薦給 2 件效果同屬性（龍、冰）的角色；尤米婭有持續多段攻擊，容易在 3 秒內命中 5 次（不屈毀滅者升為 +30%），薇特拉娜有防禦動作（風暴之主宰再 +10% 冰），所以排第一。
  - 控場型看奧義：會給減益的用「影繪之武技」，只有壓制的用「影繪之引導」；核心被動吃蓄能效率的菈雅兩者都能觸發，以蓄能效率的引導優先。
  - 輔助型看奧義和隊友技能：會給全隊增益的用「影繪之恩賜」，有回復或護盾的加上「影繪之守護」。
  - 2 件效果配合核心被動：吃屬性傷害的補同屬性，吃會心率的補「影繪之武技」（影繪之共鳴的 2 件效果相同，可替換），吃蓄能效率的補引導、恩賜或守護。
- `teamSkills`：隊友技能（不當主控時自動觸發）的觸發條件和效果，數值以 GameWith.ai 為準。尤米婭、薇特拉娜、主角在 GameWith.ai 沒有，取自 GameKee 角色頁的「队友技」；主角依類型有三種，奧義能量的點數兩站不一致，所以不寫。
- 效果標明「限S0賽季生效」的套裝不放。

隨從用 `src/data/index.ts` 的 `ADVENTURER_BUDDY_IDS`。

### `visages.json`

繪影圖鑑（`/visages`）使用，來源是 [GameKee 繪影圖鑑](https://www.gamekee.com/mho/database/j32g5b)。圖鑑只顯示自帶詞條的種類；配裝頁只記錄裝了哪些繪影（5 格、佔用上限 12，第 1 格是核心欄位，套裝件數算兩件；同一張繪影重複裝只算一次），不輸入主／副屬性數值。已發動的套裝效果會計入「技能合計」的最高理想化（換算表在 `src/composables/visageBuild.ts` 的 `SET_BONUSES`，改套裝資料時要一起改），核心效果和主／副屬性不計入。核心效果標明「限S0賽季生效」的古龍（鋼龍、滅盡龍、光稜龍）在 S0 結束後已失效，判斷寫在 `src/composables/visageBuild.ts`。

```jsonc
{
  "source": { "name": "gamekee.com", "url": "…" },
  "maxLevel": 10,
  "sets": [
    { "id": "ink-of-dragon", "name": "影繪之破龍", "image": "…",
      "effects": [ { "pieces": 2, "effect": "龍屬性傷害+5%。" } ] }
  ],
  // 主屬性（自帶詞條）：同佔用的繪影共用一組；tiers[品階][等級 - 1]，cost-3-fixed 是數值固定的天光盡伏・光稜龍
  "mainStats": { "cost-3": { "slots": 2, "options": [ { "stat": "屬性傷害", "tag": "屬性", "unit": "%", "tiers": [[2.44, …]] } ] } },
  // 副屬性：所有繪影共用；tiers[品階] 是可能出現的數值
  "subStats": { "unlockLevels": [2, 4, 6, 8, 10], "options": [ { "stat": "防禦力", "unit": "", "tiers": [[4, 5, 6], …] } ] },
  "visages": [
    { "id": "great-jagras/ink-of-dragon",   // 魔物 id/套裝 id；同魔物不同套裝是不同繪影
      "name": "繪影・大凶豺龍", "monsterId": "great-jagras",
      "kind": "large",                      // large 魔物、small 小怪（佔用 1，沒有核心效果）
      "cost": 3, "season": "S0", "setId": "ink-of-dragon",
      "core": { "id": 4001, "effect": "…" },
      "mainStats": "cost-3", "image": "…", "sourceId": "10001500-1008" }
  ]
}
```

### 已知的來源資料缺漏


- 「融光種大凶顎龍套裝」在來源網站的魔物連結指向小型的「融光種凶顎龍」，但素材全是「融光種大凶顎龍的…」，所以 `parse_pages.py` 的 `MONSTER_OVERRIDES` 把它修正為 `radiant-great-girros`。
- `radiant-jyuratodus/arms` 稀有度 10 的「獵手直覺」來源網站沒有標等級，遊戲內確認是 Lv1，由 `parse_pages.py` 的 `SKILL_LEVEL_OVERRIDES` 補上。之後若再遇到沒標等級又沒補的技能，會存成 `level: null`（配裝頁暫以 Lv1 計算並標「?」）。
- 套裝「土砂龍的泥障」加成「泥耐性+1」，但來源網站沒有「泥耐性」技能頁 → `grants[0].skillId: null`。
- 套裝「搔鳥的閃擊」標籤寫「全力+1」，實際加成的是技能「極力」（`instinct`）。
- `carving-pro`（剝取鐵人）與 5 個「冒險團之力」技能沒有總說明（`description: null`），但各等級效果有資料。

## 更新資料

完整更新會抓取數百個頁面。為避免快取混入 Git 或解析器直接覆寫正式資料，請先輸出到系統暫存目錄、檢查差異後再採用。步驟與手動資料維護方式見[資料更新說明](docs/data-update.md)。
