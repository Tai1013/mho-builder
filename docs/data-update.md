# 遊戲資料更新流程

`src/data/*.json` 是網站使用的正式資料。抓取結構化遊戲資料時，來源優先順序為 **GameKee → GameWith.ai**：先用 [GameKee 防具圖鑑](https://www.gamekee.com/mho/database/o5qra8) 與其他 GameKee 圖鑑取得防具、等級、稀有度、技能欄位、角色/隨從目錄及圖示；再用 [GameWith.ai 繁中攻略](https://gamewith.ai/monster-hunter-outlanders/zh-hant) 交叉核對並補足 GameKee 缺漏。

**所有面向使用者的繁體中文文字，來源優先順序相反：GameWith.ai → GameKee。** 包含角色/隨從/魔物名稱、技能名稱與說明、防具系列名稱及其他術語；GameWith.ai 有繁中名稱或原文時，必須保留該用語，不可被 GameKee 的簡體機翻覆蓋。GameKee 文字只在 GameWith.ai 沒有對應內容時作候補，使用 OpenCC 轉繁體後仍要人工核對語意及專案既有術語；OpenCC 只轉字形，不等於翻譯。新增的角色或隨從若 GameWith.ai 尚無頁面，暫用 GameKee 轉繁體結果並人工核對，不推測譯名。若兩邊都缺少技能說明或等級效果，再用 MHO Hub 技能頁補充；MHO Hub 不用來新增防具或魔物。

GameKee 防具圖鑑可檢視單套各部位的技能和稀有度資料，並包含 R15–R17。其公開目錄 API 為 `https://www.gamekee.com/api/games/mho/catalogs/catalog_ca5cc01243f14219aa846f9988a6c834/generic/items`；以 `?id=<圖鑑項目 id>&view=detail` 取得單套詳情。裝備技能圖鑑為 `catalog_e732f31c60fc449fb9312e26da149e97`，可取得賽季技能的完整等級效果。執行 `npm run data:gamekee` 會更新既有防具 R15–R17 階段、十套 S1 防具、S1–S3 防具裝備技能、GameKee 有提供的魔物圖示、冒險者/隨從頭像與欄位及缺漏技能，隨從清單會依 SSR → SR → R 排序，並使用 OpenCC 轉成繁體中文。目前技能目錄已提供的防具賽季技能為 S1；S2、S3 上架後同一匯入流程會自動納入。需要只更新技能時可執行 `npm run data:gamekee -- --skills-only`，不改動其他資料或下載圖檔。對於已有 GameWith.ai 名稱的角色與隨從，匯入器必須保留 GameWith.ai 的名稱；只有 GameWith.ai 尚無對應名稱時才用 GameKee 文字候補。CDN 圖片會下載到 `public/images/gamekee-*/`，避免防盜連造成破圖。匯入前仍須檢查系列對應、部位完整性、技能等級及來源更新時間，不要只依目錄卡片摘要填資料。GameKee 目前未提供 27 隻小型／特殊魔物的對應圖示，這些項目保留原圖。

抓取會下載數百個頁面，解析器會一次產生多份 JSON；**不要在第一次解析時直接輸出到 `src/data/`**。先在系統暫存目錄產生，再檢查差異。

## 完整抓取與解析

在專案根目錄執行。需要已安裝 Python 3 和專案 npm 相依套件。

```bash
CACHE="$(mktemp -d "${TMPDIR:-/tmp}/mho-data.XXXXXX")"
python3 scripts/fetch_pages.py "$CACHE"
python3 scripts/parse_pages.py "$CACHE" "$CACHE/generated"
```

使用全新的暫存目錄可避免抓取腳本重用舊頁面。抓取過程會在 `CACHE` 中建立 GameWith 頁面及一個 MHO Hub 技能頁，檔案數量多、容量也可能數十 MB；它們不是網站資料，也不應提交到 Git。GameKee 匯入由 `scripts/import_gamekee_armor.mjs` 個別處理，不走 `fetch_pages.py`。

## 檢查輸出，再決定是否採用

1. 檢查解析器輸出中的 `WARN`、`FAIL`、`mismatch`。若出現未預期錯誤，先不要複製輸出。
2. 比較暫存輸出與正式資料：

   ```bash
   diff -ru src/data "$CACHE/generated"
   ```

   大量技能突然變成空陣列、資料筆數大幅減少、或原有系列消失，都代表解析結果不可信；不要整批覆蓋。
3. 確認差異合理後，只複製要更新的 JSON 檔案到 `src/data/`，不要未檢查就整批複製。
4. 在專案根目錄執行 `npm run build`，再檢查 `git status --short` 與 `git diff --stat`，確認只有預期檔案變更。
5. 完成比對後，刪除命令輸出的那個暫存目錄。它位於系統暫存區，不在專案內；刪除前先確認 `CACHE` 的實際路徑。

若只修正單一裝備或技能，不必重新抓取數百頁；直接修改對應資料並檢查 JSON／建置即可。

## 腳本注意事項

- `scripts/fetch_pages.py [cache_dir]`：下載 GameWith 技能、防具等頁面，以及 MHO Hub 技能補充頁；傳入全新的目錄可確保不沿用舊快取。GameKee 防具使用獨立的 `npm run data:gamekee` 匯入器。
- `scripts/import_gamekee_armor.mjs`：取得 GameKee 既有防具 R15–R17 補階、S1 新防具 R14–R17、技能與魔物圖示；預設輸出到系統暫存目錄預覽，附上 `--apply` 才會寫入 `src/data/`。GameKee 新系列目前沒有可讀取的套裝技能效果欄位，因此新增系列的套裝技能仍為空，勿自行推測填入。
- `scripts/parse_pages.py [cache_dir] [out_dir]`：解析快取。務必提供 `out_dir`，並指向暫存目錄，而非 `src/data/`。
- `parse_pages.py` 會容忍來源頁面空白防禦值及部分 HTML 屬性變動；但來源網站仍可能改版，故每次都要人工檢查解析警告與輸出差異。
- 抓取完成後不需要把 HTML 快取加入版本控制；專案已忽略 `scripts/.cache` 與 `scripts/.cache-refresh/`，建議仍使用系統暫存目錄。
- `scripts/import_gamekee_visages.mjs`：取得 GameKee 繪影圖鑑。`node scripts/import_gamekee_visages.mjs` 只輸出到系統暫存目錄預覽，確認後用 `npm run data:visages` 寫入 `src/data/visages.json` 並下載圖示。文字已對照 [GameWith.ai 繪影一覽](https://gamewith.ai/monster-hunter-outlanders/zh-hant/visages) 的繁中用語（例外：cost 在遊戲內是「佔用」，不用 GameWith.ai 的「消耗」），差異寫在腳本的 `terms`、`coreOverrides`、`setEffectOverrides`；S1 繪影目前只有 GameKee 有，GameWith.ai 上架後要再核對。遇到新套裝、新魔物或看不懂的格式時腳本會直接報錯，不會寫出不完整的資料。
- `scripts/import_gamekee_passives.mjs`：取得 GameKee 角色頁「銘刻養成」的核心被動與核心屬性。不加參數只輸出預覽，確認後用 `npm run data:passives` 寫入 `src/data/adventurer-passives.json`。用語差異寫在腳本的 `terms`；其中屬性攻擊力門檻 GameKee 舊版角色寫 1500，GameKee 新版角色和 GameWith.ai 都是 1000，以 1000 為準。新角色要補 `adventurerIds`，格式看不懂時腳本會直接報錯。
- `src/data/adventurer-guides.json`（角色圖鑑推薦的繪影套裝、隊友技能）沒有匯入腳本，要人工更新；2026-12-28 整理時 GameWith.ai 尚未收錄 S1 繪影，S1 的推薦是依效果文字判斷，等攻略更新後要再核對。
