---
name: retro-sfx
description: >-
  使用 Web Audio API 即時合成 8-bit 復古電玩音效，具備 iOS Safari 首次點擊解鎖相容性
  且不依賴外部音檔。凡加入或調整飲食記錄、體重、運動打卡、作物收成與升級音效時
  （例如階段三與階段四）皆應啟用此技能。
---

# 復古 8-bit 音效技能（Web Audio API）

使用此流程建立零外部音檔、輕量且能在 iPhone Safari PWA 與電腦瀏覽器穩定發聲的 8-bit 音效模組。

## iOS Safari 音效解鎖模式

iPhone Safari 預設會將網頁音效鎖定為 `suspended`，必須在「使用者點擊按鈕的手勢事件內」同步建立或喚醒 `AudioContext`：

1. 在 `src/game/sfx.ts` 中維護單一組延遲初始化（Lazy Singleton）的 `AudioContext`：
   ```ts
   let audioCtx: AudioContext | null = null;

   function getAudioContext(): AudioContext | null {
     if (typeof window === 'undefined') return null;
     const AudioContextCtor =
       window.AudioContext ||
       (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
     if (!AudioContextCtor) return null;
     if (!audioCtx) {
       audioCtx = new AudioContextCtor();
     }
     if (audioCtx.state === 'suspended') {
       void audioCtx.resume();
     }
     return audioCtx;
   }
   ```
2. 音效播放務必在按鈕的 `onClick` / 手勢事件中直接觸發（避免在首次互動前才用非同步計時器播放）。
3. 播放邏輯以 `try/catch` 包裹，確保即使環境不支援音效也不會中斷打卡互動。

## 無爆音 8-bit 音色合成規則

- 波形選用：經典紅白機主音用 `'square'`（方波）、溫潤水滴與泡泡音用 `'triangle'`（三角波）、`'sawtooth'`（鋸齒波）僅在低音量下點綴。
- 每個音符皆須加上快速淡入／淡出音量包絡線（從 `0.001` 升至目標音量 ≤ `0.15`，結束前透過 `exponentialRampToValueAtTime` 降回 `0.001`），避免喇叭產生「啵」的爆音。
- 每個振盪器在音符結束時呼叫 `stop(endTime)` 釋放資源。

## DefitFarm 標準音效組

保持所有音效短促、輕快、正向不吵耳：
- `playTap()`：極短選單點擊聲（`660Hz`，45ms，方波）。
- `playMealLog()`：記錄飲食並替農田澆水的輕快雙音（`523Hz → 784Hz`，三角波，約 140ms）。
- `playHarvest()`：農田作物成熟收成的 4 音符閃亮慶祝琶音（`C5 → E5 → G5 → C6`，方波＋三角波）。
- `playWeightLog()`：記錄體重的溫暖鼓勵確認音（`440Hz → 554Hz → 659Hz`，三角波／方波）。
- `playWorkout()`：完成運動的活力強化號角（`392Hz → 523Hz → 659Hz → 784Hz`）。
- `playLevelUp()`：經典 RPG 升級勝利琶音（`C5 → E5 → G5 → B5 → C6`）。

## 靜音開關支援
- 提供 `isMuted()` / `setMuted(muted: boolean)` 介面，讓使用者隨時靜音且不影響動畫與打卡運作。

## 驗收檢查項目
- 確認在電腦瀏覽器與 iPhone Safari（未開啟手機側邊靜音鍵時）首次點擊按鈕就能發聲。
- 確認快速連點按鈕（例如連續記錄食物）時音效自然疊加，無破音、無報錯。
