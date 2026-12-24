# 天空方舟計畫 M0 大地圖技術版

- `bun install`、`bun run dev`、`bun run build`、`bun run test`
- 實際操作檢查：先 build，再 `node tools/playtest.mjs desk|touch|bench`
- 模擬 `src/sim`（純邏輯，20 步／秒，可重現），背景執行 `src/worker`，畫面 `src/render`（PixiJS 8），介面 `src/ui`（React）
- 美術：`tools/art/*.py` 用 Blender Python 模組（`uv pip install bpy==5.3.1`，Python 3.13）算圖到 `art-raw/`，再用 `tools/pack.py` 整理成 `public/a/`。順序：`worldgen.py` → `terrain.py 0 120`（約 15 分鐘）、`sprites_game.py t`、`sprites_game.py b` → `pack.py`
- 字型：`tools/font.py`，新增中文字後要重跑，否則新字會用系統字型

## M0 的範圍
有：採礦、熔煉、沖壓、切削、組裝、分流、倉庫、總部、自動佈線、復原、存檔、2 萬件效能測試。
沒有：電力、坡道與跨崖、地下輸送帶、無人機、火車、研究、口袋模組、音效。煤目前沒有用途。建造不花材料。
