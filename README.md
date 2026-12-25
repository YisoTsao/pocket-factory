# 機械小鎮

整座平面城鎮就是一條生產線。劃街道、排工坊、加高樓層，把鐵礦做成腳踏車，再讓送貨員騎上自己做的腳踏車。

- `bun install`、`bun run dev`、`bun run build`、`bun run test`
- 實際操作檢查：先 build，再 `node tools/playtest.mjs desk|touch`
- 規則 `src/sim`（純邏輯，每秒 20 步，可重現），畫面 `src/render`（PixiJS 8），介面 `src/ui`（React）
- 數值在 `src/sim/data.ts`，委託在 `src/sim/orders.ts`，地圖在 `src/sim/map.ts`（要和 `tools/art/town_ground.py` 的礦地、沃土位置一致）
- 美術：`tools/art/*.py` 用 Blender Python 模組（`uv pip install bpy==5.3.1`，Python 3.13）。`town_sprites.py all`、`town_ground.py art-raw/town/ground.png 7680 4320 14 6 --quad`，再用 `tools/pack.py` 整理成 `public/a/`。樹木沿用前一版的 `art-raw/s`（不在 git 裡）
- 字型：`tools/font.py <chiron-goround-tc 的 files 資料夾>`，新增中文字後要重跑

## 目前範圍（P2：礦山區與纜車）
有：小鎮與礦山兩個街區、13 種工具、隔牆直送、手推車與貨運腳踏車、纜車站（兩岸各一座自動配對，最多 3 條線）、最高 3 層、9 個委託、通電、夜晚、復原、存檔（舊版存檔會自動轉換）、觸控。
沒有：電車、水管、天橋、輸送帶、貨船、其他街區、街坊組合加成、音效。

- 建築造型：`town_sprites.py` 的 `fine()`（樓層）和 `fineroof()`（屋頂）；煙囪位置改了要同步 `scene.ts` 的 `CHIM`
- 生活細節（水花、波光、飛鳥、貓狗、樹梢）都在 `scene.ts` 的「生活細節」段，「減少動態」開啟時全部關掉

- 座標：小鎮 x 0..39，礦山 x 為負（-33..-10），陣列一律用 `idx/xOf/yOf` 轉換
- 纜車規則在 `sim.ts` 的「纜車」段：`up` 是等車廂載走的貨、`inv` 是送達的貨、`want` 是對岸還缺多少
- 底圖分成 4 塊算（`town_ground.py … 7680 4320 14 6 --quad`），遊戲裡只載入畫面附近的清楚圖塊

第一個可玩版在提交 `33a5f6e`，更早的「天空方舟計畫 M0」在 `b07f6d6`。
