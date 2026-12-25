# 機械小鎮

整座平面城鎮就是一條生產線。劃街道、排工坊、加高樓層，把鐵礦做成腳踏車，再讓送貨員騎上自己做的腳踏車。

- `bun install`、`bun run dev`、`bun run build`、`bun run test`
- 實際操作檢查：先 build，再 `node tools/playtest.mjs desk|touch`
- 規則 `src/sim`（純邏輯，每秒 20 步，可重現），畫面 `src/render`（PixiJS 8），介面 `src/ui`（React）
- 數值在 `src/sim/data.ts`，委託在 `src/sim/orders.ts`，地圖在 `src/sim/map.ts`（要和 `tools/art/town_ground.py` 的礦地、沃土位置一致）
- 美術：`tools/art/*.py` 用 Blender Python 模組（`uv pip install bpy==5.3.1`，Python 3.13）。`town_sprites.py all`、`town_ground.py art-raw/town/ground.png 5760 3240 18 6`，再用 `tools/pack.py` 整理成 `public/a/`。樹木沿用前一版的 `art-raw/s`（不在 git 裡）
- 字型：`tools/font.py <chiron-goround-tc 的 files 資料夾>`，新增中文字後要重跑

## 第一個可玩版的範圍
有：一個街區、9 種工具、隔牆直送、手推車與貨運腳踏車、最高 3 層（樓上可放不同工坊）、5 個委託、夜晚、復原、存檔、觸控。
沒有：電車、纜車、水管、天橋、輸送帶、貨船、其他街區、街坊組合加成、音效。

前一版「天空方舟計畫 M0」在提交 `b07f6d6`。
