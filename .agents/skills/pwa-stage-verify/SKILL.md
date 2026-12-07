---
name: pwa-stage-verify
description: >-
  執行 DefitFarm 每個開發階段完工後的標準驗收流程，包含 TypeScript 與 Vite 建置檢查、
  PWA／Safe Area 防回歸確認、區網開發伺服器狀態確認，以及產出電腦與 iPhone 驗收清單。
  每個階段完成並向使用者回報前皆應啟用此技能。
---

# PWA 階段驗收流程技能

每個開發階段完成後、交付使用者驗收前，依序執行以下 4 個步驟。

## 執行步驟

1. **型別與生產建置檢查**
   - 在 Windows PowerShell 中確認 PATH 包含 Node.js（`$env:PATH = "C:\Program Files\nodejs;$env:PATH"`），執行：
     ```powershell
     npm run build
     ```
   - 確認 TypeScript（`tsc -b`）與 Vite 打包皆為 0 錯誤。

2. **開發範圍與規則合規稽核**
   - 確認本次改動嚴格符合目前指定階段，沒有偷跑下一階段的功能。
   - 逐項核對 [AGENTS.md](../../../AGENTS.md) 核心不變條件：
     - 電腦版手機模擬外框維持置中、最大寬度 `430px`、高度 `100dvh`、外圍深灰背景。
     - `index.html` 完整保留 `viewport-fit=cover`、`apple-mobile-web-app-capable`、`manifest.json` 與圖示設定。
     - `.safe-area-frame` 維持生效，底部互動元件不會被 iPhone Home Indicator 遮擋。
     - 畫面與邏輯中沒有任何減重懲罰、扣血、降級或責備文案。

3. **確認即時預覽伺服器運作中**
   - 確認 Vite `--host` 開發伺服器仍在背景執行（連接埠 `5173`）；若已停止則重新以 daemon 模式啟動 `npm run dev -- --host`。
   - 整理最新可用的本機網址（`localhost:5173`）與區網／USB 熱點網址（例如 `172.20.10.2:5173`）。

4. **提供階段驗收摘要**
   - 列出本次新增或修改的檔案連結（使用可點擊的 `file:///` 格式）。
   - 提供簡潔的 3～5 點「電腦＋iPhone 驗收清單」方便使用者快速核對。
   - 明確停下來等待使用者確認通過，確認後才進入下一個開發階段。
