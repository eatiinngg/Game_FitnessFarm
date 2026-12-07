# DefitFarm 像素減重牧場 PWA

專為 iPhone 直屏打造的 2D 3/4 俯視像素風減重養成 PWA 網頁遊戲。

## 核心玩法
- **玩家即農場主人**：從荒涼的 2D 牧場開始，隨健康飲食與運動累積逐步演化為萌芽綠地與翠綠大牧場。
- **吃什麼長什麼**：支援 **Gemini Flash AI** 自然口語文字與 iPhone 拍照估算熱量，吃健康蛋白質召喚動物入住牧場／池塘自由散步，吃蔬菜水果於左側農田種出對應像素作物。
- **蔬菜糧倉與生靈區**：每天吃幾種蔬果就種幾株（滿 12 格自動切為每種 1 顆代表），每株壽命 3 天且每日隨機消耗 1 株；若田裡斷糧或連續 3 天沒吃菜，每日最多 1 隻動物進入附金色光圈的「生靈區」（圖鑑永久保留解鎖紀錄，後續將擴充運動復活機制）。
- **永久記憶存檔**：自動儲存於瀏覽器 `localStorage`（`defitfarm_save_v1`），支援跨日自動結算、今日飲食明細、AI 貼心記憶與存檔碼匯出／匯入。

## Vercel 免費部署上線步驟
1. 前往 [Vercel](https://vercel.com/) → 點選 **Add New... → Project** → 匯入 `eatiinngg/Game_FitnessFarm`。
2. 在 **Environment Variables** 新增一組環境變數：
   - Name: `GEMINI_API_KEY`
   - Value: 貼上您的 Google AI Studio Gemini API Key
3. 點選 **Deploy**！完成後打開 Vercel 提供的 `https://xxx.vercel.app` 網址，所有玩家免填 API Key 即可直接使用雲端安全代理（`/api/estimate-meal`）進行文字與拍照估算熱量。
