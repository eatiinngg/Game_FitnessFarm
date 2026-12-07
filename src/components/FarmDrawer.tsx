import { useEffect, useRef, useState } from 'react';
import {
  CROP_BY_ID,
  FOOD_CREATURES,
  ZOO_CREATURES,
  type FarmCreatureSpec,
} from '../game/farmCatalog';
import {
  checkCloudProxyStatus,
  estimateMealWithAI,
  getStoredGeminiKey,
  QUICK_FOOD_PRESETS,
  setStoredGeminiKey,
  testGeminiConnection,
  type CloudProxyStatus,
  type MealEstimateResult,
  type MealMemoryContext,
  type QuickFoodPreset,
} from '../game/mealEstimator';
import type {
  DaySettlementReport,
  LiveCropRecord,
  SpiritAnimalRecord,
} from '../game/ranchEcology';
import { playTap } from '../game/sfx';
import type { MealLogEntry } from '../game/storage';

export type DrawerTab = 'meal' | 'checkin' | 'encyclopedia' | 'settings';

export interface FarmDrawerProps {
  isOpen: boolean;
  activeTab: DrawerTab;
  currentDay: number;
  todayDateStr: string;
  ateVeggieToday: boolean;
  noVeggieStreak: number;
  mapStage: 0 | 1 | 2;
  mapPreviewOverride: 0 | 1 | 2 | null;
  crops: LiveCropRecord[];
  isCropRepMode: boolean;
  cropSpeciesCount: number;
  discoveredAnimalIds: Set<string>;
  livingAnimalIds: Set<string>;
  spirits: SpiritAnimalRecord[];
  reviveTokens: number;
  todayMealLogs: MealLogEntry[];
  totalMealLogsCount: number;
  memoryContext: MealMemoryContext;
  lastSettlement: DaySettlementReport | null;
  currentWeight: number | null;
  workoutCount: number;
  onToggleOpen: (open: boolean) => void;
  onTabChange: (tab: DrawerTab) => void;
  onCommitMeal: (result: MealEstimateResult, adjustedCalories: number) => void;
  onDeleteMealLog: (logId: string) => void;
  onCommitWeight: (weightKg: number) => void;
  onCommitWorkout: (label: string, expReward: number, coinReward: number) => void;
  onReviveSpirit: (spiritId: string) => void;
  onSimulateNextDay: () => void;
  onSeedTestAnimals: () => void;
  onSeedTestCrops15: () => void;
  onCycleMapPreview: () => void;
  onResetTestRanch: () => void;
  onExportSave: () => string;
  onImportSave: (jsonText: string) => { ok: boolean; message: string };
}

const WORKOUT_OPTIONS = [
  { id: 'steps', label: '達標步數（8000+ 步）', exp: 40, coins: 20 },
  { id: 'cardio', label: '慢跑 / 飛輪有氧', exp: 60, coins: 30 },
  { id: 'strength', label: '肌力重訓 / 核心', exp: 60, coins: 30 },
  { id: 'yoga', label: '瑜珈 / 伸展拉筋', exp: 35, coins: 15 },
];

const MAP_STAGE_NAMES: Record<0 | 1 | 2, string> = {
  0: '荒地牧場',
  1: '萌芽綠地',
  2: '繁榮翠綠大牧場',
};

function PixelHaloIcon({ sprite, alt }: { sprite: string; alt: string }) {
  return (
    <div className="relative w-11 h-11 shrink-0 rounded-sm bg-sky-50 border-2 border-amber-500 flex items-end justify-center pb-0.5 overflow-visible">
      <div
        aria-hidden="true"
        className="absolute -top-1 left-1/2 -translate-x-1/2 w-6 h-2 rounded-full border-2 border-yellow-400 bg-yellow-100/60 shadow-[0_0_4px_rgba(250,204,21,0.9)]"
      />
      <img
        src={sprite}
        alt={alt}
        className="pixel-art w-8 h-8 object-contain opacity-90"
      />
    </div>
  );
}

function CreatureCard({
  item,
  discovered,
  currentlyLiving,
}: {
  item: FarmCreatureSpec;
  discovered: boolean;
  currentlyLiving: boolean;
}) {
  return (
    <div
      className={`rpg-card px-2.5 py-2 flex items-center gap-2.5 ${
        discovered ? 'bg-[#fffaf0]' : 'opacity-90'
      }`}
    >
      <div
        className={`w-10 h-10 shrink-0 rounded-sm border-2 flex items-center justify-center relative overflow-hidden ${
          currentlyLiving
            ? 'bg-emerald-100 border-emerald-700'
            : discovered
              ? 'bg-sky-100 border-amber-600'
              : 'bg-[#e6d1aa] border-[#8c5e35]'
        }`}
      >
        <img
          src={item.sprite}
          alt={discovered ? item.name : '未解鎖動物'}
          className={`pixel-art w-8 h-8 object-contain transition-all ${
            discovered ? '' : 'brightness-0 opacity-35'
          }`}
        />
        {!discovered && (
          <span className="font-pixel-en absolute bottom-0 right-0.5 text-[7px] text-[#5a3825]">
            ?
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[12px] font-bold text-[#3f2616] truncate">{item.name}</span>
          <span
            className={`shrink-0 text-[9px] px-1.5 py-0.5 border ${
              currentlyLiving
                ? 'bg-emerald-200 border-emerald-700 text-emerald-950 font-bold'
                : discovered
                  ? 'bg-amber-100 border-amber-700 text-amber-950 font-bold'
                  : 'bg-[#ead5ae] border-[#9a6e42] text-[#6b4220]'
            }`}
          >
            {currentlyLiving ? '牧場中 ✓' : discovered ? '曾解鎖 😇' : item.triggerLabel}
          </span>
        </div>
        <p className="text-[10px] text-[#7a5534] leading-snug mt-0.5 line-clamp-2">
          {item.unlockHint}
        </p>
      </div>
    </div>
  );
}

export function FarmDrawer({
  isOpen,
  activeTab,
  currentDay,
  todayDateStr,
  ateVeggieToday,
  noVeggieStreak,
  mapStage,
  mapPreviewOverride,
  crops,
  isCropRepMode,
  cropSpeciesCount,
  discoveredAnimalIds,
  livingAnimalIds,
  spirits,
  reviveTokens,
  todayMealLogs,
  totalMealLogsCount,
  memoryContext,
  lastSettlement,
  currentWeight,
  workoutCount,
  onToggleOpen,
  onTabChange,
  onCommitMeal,
  onDeleteMealLog,
  onCommitWeight,
  onCommitWorkout,
  onReviveSpirit,
  onSimulateNextDay,
  onSeedTestAnimals,
  onSeedTestCrops15,
  onCycleMapPreview,
  onResetTestRanch,
  onExportSave,
  onImportSave,
}: FarmDrawerProps) {
  const touchStartYRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragOffset, setDragOffset] = useState(0);

  // Meal AI state
  const [mealText, setMealText] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [isEstimating, setIsEstimating] = useState(false);
  const [estimate, setEstimate] = useState<MealEstimateResult | null>(null);
  const [editableKcal, setEditableKcal] = useState('');

  // Weight input state
  const [weightInput, setWeightInput] = useState(currentWeight ? String(currentWeight) : '');
  const [weightFeedback, setWeightFeedback] = useState<string | null>(null);

  // Gemini API Key & Cloud Proxy status
  const [apiKeyInput, setApiKeyInput] = useState(() => getStoredGeminiKey());
  const [hasSavedKey, setHasSavedKey] = useState(() => Boolean(getStoredGeminiKey()));
  const [cloudStatus, setCloudStatus] = useState<CloudProxyStatus>({
    available: false,
    configured: false,
  });
  const [keyStatusMsg, setKeyStatusMsg] = useState<string | null>(null);
  const [isTestingKey, setIsTestingKey] = useState(false);

  useEffect(() => {
    void checkCloudProxyStatus().then(setCloudStatus);
  }, []);

  const isAiReady = cloudStatus.configured || hasSavedKey;

  // Save backup export / import state
  const [backupText, setBackupText] = useState('');
  const [backupMsg, setBackupMsg] = useState<string | null>(null);

  // Encyclopedia filter & hidden Dev Mode (tap version footer 5 times to unlock!)
  const [dexFilter, setDexFilter] = useState<'all' | 'food' | 'zoo' | 'unlocked'>('all');
  const [devModeUnlocked, setDevModeUnlocked] = useState(false);
  const devTapCountRef = useRef(0);
  const devTapTimerRef = useRef<number | null>(null);

  const handleVersionTap = () => {
    devTapCountRef.current += 1;
    if (devTapTimerRef.current) window.clearTimeout(devTapTimerRef.current);
    if (devTapCountRef.current >= 5) {
      devTapCountRef.current = 0;
      playTap();
      setDevModeUnlocked((prev) => !prev);
      onTabChange('settings');
      return;
    }
    devTapTimerRef.current = window.setTimeout(() => {
      devTapCountRef.current = 0;
    }, 2500);
  };

  const totalCreatures = FOOD_CREATURES.length + ZOO_CREATURES.length;
  const todayLoggedKcal = todayMealLogs.reduce((sum, m) => sum + m.totalCalories, 0);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
    setDragOffset(0);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartYRef.current === null) return;
    const currentY = e.touches[0]?.clientY ?? touchStartYRef.current;
    const deltaY = currentY - touchStartYRef.current;
    setDragOffset(Math.max(-60, Math.min(80, deltaY)));
  };

  const handleTouchEnd = () => {
    if (touchStartYRef.current === null) return;
    if (!isOpen && dragOffset < -28) {
      playTap();
      onToggleOpen(true);
    } else if (isOpen && dragOffset > 36) {
      playTap();
      onToggleOpen(false);
    }
    touchStartYRef.current = null;
    setDragOffset(0);
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
    setPhotoFile(file);
    setPhotoPreviewUrl(file ? URL.createObjectURL(file) : null);
    setEstimate(null);
  };

  const clearPhoto = () => {
    if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
    setPhotoFile(null);
    setPhotoPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleQuickPresetClick = (preset: QuickFoodPreset) => {
    playTap();
    setMealText((prev) => (prev.trim() ? `${prev.trim()}＋${preset.label}` : preset.label));
    setEstimate(null);
  };

  const handleEstimateMeal = async () => {
    if (!mealText.trim() && !photoFile) return;
    playTap();
    setIsEstimating(true);
    try {
      const result = await estimateMealWithAI({
        text: mealText,
        imageFile: photoFile,
        memory: memoryContext,
      });
      setEstimate(result);
      setEditableKcal(String(result.totalCalories));
    } finally {
      setIsEstimating(false);
    }
  };

  const handleConfirmMeal = () => {
    if (!estimate) return;
    const kcal = Math.max(0, Math.round(Number(editableKcal) || estimate.totalCalories));
    onCommitMeal(estimate, kcal);
    setMealText('');
    clearPhoto();
    setEstimate(null);
    setEditableKcal('');
  };

  const handleSubmitWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(weightInput);
    if (Number.isNaN(val) || val < 20 || val > 250) {
      setWeightFeedback('請輸入合理的體重數字（例如 58.5）喔！');
      return;
    }
    setWeightFeedback(null);
    onCommitWeight(Math.round(val * 10) / 10);
  };

  const handleSaveApiKey = async () => {
    playTap();
    setStoredGeminiKey(apiKeyInput);
    const saved = Boolean(apiKeyInput.trim());
    setHasSavedKey(saved);
    if (!saved) {
      setKeyStatusMsg('已清除 API Key，切換回內建台灣常見食物詞庫保底模式。');
      return;
    }
    setIsTestingKey(true);
    setKeyStatusMsg('已儲存，正在測試 Gemini 連線與自動配對最新 Flash 模型…');
    try {
      const res = await testGeminiConnection(apiKeyInput);
      setKeyStatusMsg(res.message);
    } finally {
      setIsTestingKey(false);
    }
  };

  const handleClearApiKey = () => {
    playTap();
    setApiKeyInput('');
    setStoredGeminiKey('');
    setHasSavedKey(false);
    setKeyStatusMsg('已清除 API Key，目前使用內建詞庫保底模式。');
  };

  const handleExportClick = async () => {
    playTap();
    const json = onExportSave();
    setBackupText(json);
    try {
      await navigator.clipboard.writeText(json);
      setBackupMsg('✅ 已複製存檔備份碼到剪貼簿！可貼在備忘錄保存。');
    } catch {
      setBackupMsg('✅ 已產生存檔備份碼在下方框內，請全選複製保存。');
    }
  };

  const handleImportClick = () => {
    playTap();
    if (!backupText.trim()) {
      setBackupMsg('請先將存檔備份碼貼在下方框內再匯入。');
      return;
    }
    const res = onImportSave(backupText);
    setBackupMsg(res.message);
  };

  return (
    <>
      {isOpen && (
        <button
          type="button"
          aria-label="收起選單欣賞牧場"
          onClick={() => {
            playTap();
            onToggleOpen(false);
          }}
          className="absolute inset-0 z-20 bg-black/25 cursor-pointer"
        />
      )}

      <section
        aria-label="牧場收拉選單"
        style={{
          transform: dragOffset !== 0 ? `translateY(${Math.round(dragOffset * 0.35)}px)` : undefined,
        }}
        className={`absolute left-0 right-0 bottom-0 z-30 flex flex-col transition-all duration-300 ease-out ${
          isOpen ? 'max-h-[78%]' : 'max-h-[150px]'
        }`}
      >
        <div className="safe-bottom bg-[#e9d5b0] border-t-4 border-[#5a3825] shadow-[0_-6px_20px_rgba(0,0,0,0.4)] flex flex-col overflow-hidden rounded-t-xl">
          {/* 頂部滑動／點擊把手列 */}
          <div
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onClick={() => {
              playTap();
              onToggleOpen(!isOpen);
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                playTap();
                onToggleOpen(!isOpen);
              }
            }}
            className="w-full pt-2 pb-1.5 px-3 flex flex-col items-center gap-1 cursor-pointer select-none bg-[#dfc290] border-b-2 border-[#b98d52]"
          >
            <div className="w-11 h-1.5 rounded-full bg-[#7a4b25]/80" />
            <div className="w-full flex items-center justify-between text-[11px] text-[#5a3825]">
              <span className="font-bold">
                {isOpen ? '▼ 收起選單（看滿版牧場）' : '▲ 拉開牧場選單'}
              </span>
              <span className="font-pixel-en text-[8px] text-[#7a5230]">
                {cloudStatus.configured ? 'CLOUD AI' : hasSavedKey ? 'LOCAL AI' : 'OFFLINE'}
              </span>
            </div>
          </div>

          {/* 收起狀態：超精簡底部快捷列 */}
          {!isOpen && (
            <div className="px-3 py-2 flex items-center gap-2 bg-[#e9d5b0]">
              <button
                type="button"
                onClick={() => {
                  playTap();
                  onTabChange('meal');
                  onToggleOpen(true);
                }}
                className="rpg-card flex-1 px-2.5 py-1.5 flex items-center justify-center gap-1.5 cursor-pointer hover:bg-[#fffaf0] active:translate-y-[1px] transition-transform"
              >
                <img
                  src="/assets/foods/chicken-breast.png"
                  alt=""
                  className="pixel-art w-5 h-5 object-contain"
                />
                <span className="text-[12px] font-bold text-[#3f2616]">＋ 記錄飲食算熱量</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playTap();
                  onTabChange('checkin');
                  onToggleOpen(true);
                }}
                className="rpg-card px-2.5 py-1.5 flex items-center justify-center gap-1 cursor-pointer hover:bg-[#fffaf0] active:translate-y-[1px] transition-transform shrink-0"
              >
                <img
                  src="/assets/icons/dumbbell.png"
                  alt=""
                  className="pixel-art w-5 h-5 object-contain"
                />
                <span className="text-[12px] font-bold text-[#3f2616]">體重/運動</span>
              </button>
            </div>
          )}

          {/* 展開狀態 */}
          {isOpen && (
            <div className="flex flex-col min-h-0 max-h-[66dvh] px-3 pt-2 pb-2.5 gap-2">
              {/* 4 分頁切換列 */}
              <div className="grid grid-cols-4 gap-1.5 shrink-0">
                {(
                  [
                    { id: 'meal', label: `🍽️ 飲食${todayMealLogs.length > 0 ? `(${todayMealLogs.length})` : ''}` },
                    { id: 'checkin', label: '⚖️ 打卡' },
                    { id: 'encyclopedia', label: `🐾 ${discoveredAnimalIds.size}/${totalCreatures}` },
                    { id: 'settings', label: '⚙️ 設定' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      playTap();
                      onTabChange(t.id);
                    }}
                    className={`py-1.5 px-1 text-[11px] font-bold border-2 cursor-pointer transition truncate ${
                      activeTab === t.id
                        ? 'bg-[#5a3825] text-amber-100 border-[#3a2316]'
                        : 'bg-[#f6e7cb] text-[#5a3825] border-[#9a6e42]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* 分頁內容 */}
              <div className="flex-1 overflow-y-auto pr-0.5 flex flex-col gap-2 min-h-0">
                {/* === TAB 1: AI 飲食熱量記錄 + 今日飲食明細 === */}
                {activeTab === 'meal' && (
                  <div className="flex flex-col gap-2 pb-1">
                    <div>
                      <div className="text-[11px] text-[#6b4220] font-bold mb-1">
                        快速點選健康食材（召喚對應動物／種出蔬果）：
                      </div>
                      <div className="flex gap-1.5 overflow-x-auto pb-1">
                        {QUICK_FOOD_PRESETS.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => handleQuickPresetClick(preset)}
                            className="rpg-card shrink-0 px-2 py-1 flex items-center gap-1 text-[11px] text-[#3f2616] cursor-pointer hover:bg-[#fffdf7] active:scale-95"
                          >
                            <img
                              src={preset.icon}
                              alt=""
                              className="pixel-art w-5 h-5 object-contain"
                            />
                            <span>{preset.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="rpg-wood-panel p-2 flex flex-col gap-2">
                      <textarea
                        rows={2}
                        value={mealText}
                        onChange={(e) => {
                          setMealText(e.target.value);
                          setEstimate(null);
                        }}
                        placeholder="輸入吃了什麼，例如：雞胸肉一份＋一顆茶葉蛋＋燙花椰菜"
                        className="w-full bg-[#fffaf0] border-2 border-[#9a6e42] px-2 py-1.5 text-[12px] text-[#3f2616] placeholder:text-[#a6835c] focus:outline-none focus:border-[#5a3825] resize-none"
                      />

                      <div className="flex items-center gap-2">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          capture="environment"
                          onChange={handlePhotoChange}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            playTap();
                            fileInputRef.current?.click();
                          }}
                          className="rpg-card px-2.5 py-1.5 text-[11px] font-bold text-[#3f2616] cursor-pointer active:scale-95 shrink-0"
                        >
                          📷 {photoFile ? '換照片' : '拍餐點照'}
                        </button>

                        <button
                          type="button"
                          disabled={isEstimating || (!mealText.trim() && !photoFile)}
                          onClick={handleEstimateMeal}
                          className="flex-1 py-1.5 px-3 bg-emerald-600 hover:bg-emerald-500 disabled:bg-[#bfa680] text-white font-bold text-[12px] border-2 border-[#2a4a2b] shadow-[0_2px_0_#1e361f] cursor-pointer active:translate-y-[1px]"
                        >
                          {isEstimating ? 'AI 分析份量與熱量中…' : '✨ 估算份量與熱量'}
                        </button>
                      </div>

                      {photoPreviewUrl && (
                        <div className="flex items-center justify-between gap-2 bg-[#fff6e5] border border-[#b98d52] p-1.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <img
                              src={photoPreviewUrl}
                              alt="已選擇的餐點照片"
                              className="w-10 h-10 object-cover border border-[#5a3825]"
                            />
                            <span className="text-[11px] text-[#5a3825] truncate">
                              已附加照片{isAiReady ? '（將送 Gemini 辨識）' : '（未連 AI 則用詞庫）'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={clearPhoto}
                            className="text-[11px] px-2 py-0.5 bg-rose-100 border border-rose-700 text-rose-900 cursor-pointer shrink-0"
                          >
                            移除
                          </button>
                        </div>
                      )}
                    </div>

                    {estimate && (
                      <div className="rpg-card p-2.5 flex flex-col gap-2 bg-[#fffdf6]">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1 min-w-0">
                            <span className="text-[11px] font-bold text-emerald-800 truncate">
                              {estimate.source === 'gemini'
                                ? `${estimate.viaCloudProxy ? '☁️ 雲端 AI' : '✨ Gemini AI'}${estimate.modelUsed ? ` (${estimate.modelUsed})` : ''}`
                                : '📋 台灣詞庫估算結果'}
                            </span>
                            {estimate.usedMemory && (
                              <span className="shrink-0 text-[9px] px-1 py-0.5 bg-sky-100 border border-sky-600 text-sky-900">
                                🧠 結合記憶
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <input
                              type="number"
                              inputMode="numeric"
                              value={editableKcal}
                              onChange={(e) => setEditableKcal(e.target.value)}
                              className="w-16 text-right font-pixel-en text-[10px] bg-amber-50 border border-[#8c5e35] px-1 py-0.5 text-[#3f2616]"
                            />
                            <span className="font-pixel-en text-[9px] text-[#5a3825]">kcal</span>
                          </div>
                        </div>

                        <ul className="text-[11px] text-[#4a2b17] flex flex-col gap-0.5 border-y border-[#e6cda0] py-1">
                          {estimate.items.map((it, idx) => (
                            <li key={idx} className="flex items-center justify-between gap-2">
                              <span className="truncate">
                                • {it.name}（{it.portion}）
                              </span>
                              <span className="font-pixel-en text-[8px] text-[#7a5230] shrink-0">
                                {it.calories}kcal
                              </span>
                            </li>
                          ))}
                        </ul>

                        {(estimate.proteinTags.length > 0 || estimate.cropIds.length > 0) && (
                          <div className="text-[11px] text-emerald-900 bg-emerald-50 border border-emerald-400 px-2 py-1">
                            🎉 本餐將召喚：
                            {estimate.proteinTags.length > 0 && (
                              <span className="font-bold"> 牧場動物 ×{estimate.proteinTags.length}</span>
                            )}
                            {estimate.cropIds.length > 0 && (
                              <span className="font-bold">
                                {' '}
                                農田作物（
                                {estimate.cropIds.map((id) => CROP_BY_ID[id]?.name ?? id).join('、')}）
                              </span>
                            )}
                          </div>
                        )}

                        <p className="text-[11px] text-[#5a3825] leading-snug">
                          💬 {estimate.encouragement}
                        </p>

                        {estimate.fallbackNote && (
                          <p className="text-[10px] text-[#8a653d] leading-snug">
                            💡 {estimate.fallbackNote}
                          </p>
                        )}

                        <button
                          type="button"
                          onClick={handleConfirmMeal}
                          className="w-full py-2 bg-amber-500 hover:bg-amber-400 text-amber-950 font-bold text-[13px] border-2 border-[#5a3825] shadow-[0_2px_0_#3a2316] cursor-pointer active:translate-y-[1px]"
                        >
                          ✅ 確認記錄 · 召喚進牧場！
                        </button>
                      </div>
                    )}

                    {/* 今日飲食明細（永久存檔） */}
                    <div className="rpg-wood-panel p-2 flex flex-col gap-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-[#5a3825]">
                          📋 今日飲食明細（{todayDateStr}）
                        </span>
                        <span className="font-pixel-en text-[8px] text-[#7a4b25]">
                          {todayMealLogs.length}餐 · {todayLoggedKcal}kcal
                        </span>
                      </div>

                      {todayMealLogs.length === 0 ? (
                        <p className="text-[10px] text-[#7a5534]">
                          今天還沒記錄餐點喔！歷史累計已保存 {totalMealLogsCount} 筆紀錄。
                        </p>
                      ) : (
                        <div className="flex flex-col gap-1.5">
                          {todayMealLogs.map((log) => (
                            <div
                              key={log.id}
                              className="bg-[#fffaf0] border border-[#b98d52] px-2 py-1.5 flex flex-col gap-0.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-bold text-[#3f2616] truncate">
                                  {log.time} · {log.items.map((it) => it.name).join('＋')}
                                </span>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className="font-pixel-en text-[8px] text-amber-800">
                                    {log.totalCalories}kcal
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      playTap();
                                      onDeleteMealLog(log.id);
                                    }}
                                    title="刪除此筆紀錄"
                                    className="text-[10px] px-1 bg-rose-50 border border-rose-300 text-rose-800 cursor-pointer"
                                  >
                                    ×
                                  </button>
                                </div>
                              </div>
                              {(log.summonedNames.length > 0 || log.cropNames.length > 0) && (
                                <div className="text-[10px] text-emerald-800">
                                  {log.summonedNames.length > 0 && `🐾 ${log.summonedNames.join('、')} `}
                                  {log.cropNames.length > 0 && `🌱 ${log.cropNames.join('、')}`}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* === TAB 2: 體重與運動打卡 === */}
                {activeTab === 'checkin' && (
                  <div className="flex flex-col gap-2.5">
                    <form onSubmit={handleSubmitWeight} className="rpg-card p-2.5 flex flex-col gap-2">
                      <div className="flex items-center gap-2">
                        <img
                          src="/assets/icons/weight-scale.png"
                          alt=""
                          className="pixel-art w-7 h-7 object-contain"
                        />
                        <div>
                          <h3 className="text-[13px] font-bold text-[#3f2616]">記錄今日體重</h3>
                          <p className="text-[10px] text-[#7a5534]">
                            體重浮動很正常！誠實記錄就送 +15 EXP，絕不扣血不責備
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          step="0.1"
                          inputMode="decimal"
                          value={weightInput}
                          onChange={(e) => setWeightInput(e.target.value)}
                          placeholder="輸入體重 (kg)，例 58.5"
                          className="flex-1 bg-[#fffaf0] border-2 border-[#9a6e42] px-2.5 py-1.5 text-[13px] text-[#3f2616] focus:outline-none focus:border-[#5a3825]"
                        />
                        <button
                          type="submit"
                          className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[12px] border-2 border-[#2a4a2b] shadow-[0_2px_0_#1e361f] cursor-pointer active:translate-y-[1px]"
                        >
                          記錄
                        </button>
                      </div>
                      {weightFeedback && (
                        <p className="text-[11px] text-rose-700">{weightFeedback}</p>
                      )}
                    </form>

                    <div className="rpg-card p-2.5 flex flex-col gap-2">
                      <div className="flex items-center gap-2">
                        <img
                          src="/assets/icons/dumbbell.png"
                          alt=""
                          className="pixel-art w-7 h-7 object-contain"
                        />
                        <div>
                          <h3 className="text-[13px] font-bold text-[#3f2616]">
                            完成運動 / 達標步數
                          </h3>
                          <p className="text-[10px] text-[#7a5534]">
                            累計運動 {workoutCount} 次 · 現有復活能量 ⚡{reviveTokens}（每次運動 +1⚡，可復活生靈區夥伴！）
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        {WORKOUT_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => onCommitWorkout(opt.label, opt.exp, opt.coins)}
                            className="bg-[#fff5dc] hover:bg-[#fffaf0] border-2 border-[#8c5e35] px-2 py-2 text-left cursor-pointer active:scale-95 transition-transform"
                          >
                            <div className="text-[11px] font-bold text-[#3f2616] leading-tight">
                              {opt.label}
                            </div>
                            <div className="font-pixel-en text-[8px] text-emerald-700 mt-1">
                              +{opt.exp}EXP +{opt.coins}G
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* === TAB 3: 生靈區 + 田地庫存 + 真實像素圖鑑 === */}
                {activeTab === 'encyclopedia' && (
                  <div className="flex flex-col gap-2 pb-1">
                    <div className="rpg-wood-panel p-2.5 flex flex-col gap-2 bg-[#f5f3e8]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] font-bold text-[#5a3825]">
                          😇 生靈區（{spirits.length} 隻）
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 bg-amber-100 border border-amber-600 text-amber-950 font-bold">
                          ⚡ 運動能量：{reviveTokens} 點
                        </span>
                      </div>

                      <p className="text-[10px] text-[#7a5534]">
                        每完成 1 次運動獲得 +1⚡（復活普通動物需 1⚡，特別動物需 2⚡）。
                      </p>

                      {spirits.length === 0 ? (
                        <p className="text-[11px] text-[#7a5534]">
                          目前沒有小天使！保持田裡有菜，動物們就會開開心心吃飽散步～
                        </p>
                      ) : (
                        <div className="flex flex-col gap-1.5">
                          {spirits.map((sp) => {
                            const cost = sp.category === 'zoo' ? 2 : 1;
                            const canRevive = reviveTokens >= cost;
                            const missing = Math.max(0, cost - reviveTokens);
                            return (
                              <div
                                key={sp.id}
                                className="bg-[#fffdf7] border-2 border-amber-500/80 px-2 py-1.5 flex items-center gap-2"
                              >
                                <PixelHaloIcon sprite={sp.sprite} alt={sp.name} />
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[12px] font-bold text-[#3f2616] truncate">
                                      {sp.name}
                                    </span>
                                    <span className="text-[9px] px-1 py-0.5 bg-sky-100 border border-sky-600 text-sky-900 shrink-0">
                                      {sp.category === 'zoo' ? '特別' : '普通'}
                                    </span>
                                  </div>
                                  <p className="text-[10px] text-[#7a5534] mt-0.5 truncate">
                                    {sp.reason}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onReviveSpirit(sp.id)}
                                  className={`shrink-0 px-2 py-1.5 text-[10px] font-bold border-2 cursor-pointer active:scale-95 transition-transform ${
                                    canRevive
                                      ? 'bg-amber-400 hover:bg-amber-300 text-amber-950 border-[#5a3825] shadow-[0_2px_0_#3a2316]'
                                      : 'bg-[#f1e1c4] text-[#7a5534] border-[#b98d52]'
                                  }`}
                                >
                                  {canRevive ? `✨ 復活 -${cost}⚡` : `差${missing}次運動`}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="rpg-wood-panel p-2">
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="text-[11px] font-bold text-[#5a3825]">
                          🌱 田裡現存蔬果（{crops.length} 株 / {cropSpeciesCount} 種）
                        </span>
                        {isCropRepMode && (
                          <span className="text-[9px] px-1.5 py-0.5 bg-emerald-100 border border-emerald-700 text-emerald-900">
                            滿田代表模式
                          </span>
                        )}
                      </div>
                      {crops.length === 0 ? (
                        <p className="text-[10px] text-[#7a5534]">
                          田裡目前是空的（0 株），吃蔬菜或水果可種下新鮮作物（壽命 3 天）。
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {crops.map((c) => (
                            <span
                              key={c.id}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#fffaf0] border border-[#9a6e42] text-[10px] text-[#3f2616]"
                            >
                              <img
                                src={c.sprite}
                                alt={c.name}
                                className="pixel-art w-4 h-4 object-contain"
                              />
                              <span>{c.name}</span>
                              <span className="text-[9px] text-[#8a653d]">
                                剩{Math.max(1, 3 - c.ageDays)}天
                              </span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* 45 隻全圖鑑篩選列 */}
                    <div className="grid grid-cols-4 gap-1">
                      {(
                        [
                          { id: 'all', label: `全部 ${totalCreatures}` },
                          { id: 'food', label: `食物 ${FOOD_CREATURES.length}` },
                          { id: 'zoo', label: `稀有 ${ZOO_CREATURES.length}` },
                          { id: 'unlocked', label: `已收 ${discoveredAnimalIds.size}` },
                        ] as const
                      ).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => {
                            playTap();
                            setDexFilter(f.id);
                          }}
                          className={`py-1 px-1 text-[10px] font-bold border cursor-pointer ${
                            dexFilter === f.id
                              ? 'bg-[#6b4220] text-amber-100 border-[#3a2316]'
                              : 'bg-[#f6e7cb] text-[#5a3825] border-[#b98d52]'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>

                    {(dexFilter === 'all' || dexFilter === 'food' || dexFilter === 'unlocked') && (
                      <>
                        <div className="text-[11px] font-bold text-[#6b4220] px-0.5">
                          🍖 吃健康食物召喚動物（
                          {FOOD_CREATURES.filter((c) => discoveredAnimalIds.has(c.id)).length}/
                          {FOOD_CREATURES.length}）
                        </div>
                        <div className="flex flex-col gap-1.5">
                          {FOOD_CREATURES.filter(
                            (c) => dexFilter !== 'unlocked' || discoveredAnimalIds.has(c.id),
                          ).map((item) => (
                            <CreatureCard
                              key={item.id}
                              item={item}
                              discovered={discoveredAnimalIds.has(item.id)}
                              currentlyLiving={livingAnimalIds.has(item.id)}
                            />
                          ))}
                        </div>
                      </>
                    )}

                    {(dexFilter === 'all' || dexFilter === 'zoo' || dexFilter === 'unlocked') && (
                      <>
                        <div className="text-[11px] font-bold text-[#6b4220] px-0.5 mt-1">
                          ✨ 達成條件解鎖：稀有動物園獎勵（
                          {ZOO_CREATURES.filter((c) => discoveredAnimalIds.has(c.id)).length}/
                          {ZOO_CREATURES.length}）
                        </div>
                        <div className="flex flex-col gap-1.5">
                          {ZOO_CREATURES.filter(
                            (c) => dexFilter !== 'unlocked' || discoveredAnimalIds.has(c.id),
                          ).map((item) => (
                            <CreatureCard
                              key={item.id}
                              item={item}
                              discovered={discoveredAnimalIds.has(item.id)}
                              currentlyLiving={livingAnimalIds.has(item.id)}
                            />
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* === TAB 4: AI 設定 + 存檔備份 + 生態測試工具 === */}
                {activeTab === 'settings' && (
                  <div className="flex flex-col gap-2.5 pb-1">
                    {/* Gemini API Key 設定 */}
                    <div className="rpg-card p-2.5 flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-[13px] font-bold text-[#3f2616]">
                          🤖 Gemini Flash AI 設定
                        </h3>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 border font-bold ${
                            cloudStatus.configured
                              ? 'bg-sky-100 border-sky-700 text-sky-900'
                              : hasSavedKey
                                ? 'bg-emerald-100 border-emerald-700 text-emerald-900'
                                : 'bg-amber-100 border-amber-700 text-amber-900'
                          }`}
                        >
                          {cloudStatus.configured
                            ? '☁️ 雲端代理已啟用'
                            : hasSavedKey
                              ? '本機 Key 已啟用'
                              : '詞庫保底中'}
                        </span>
                      </div>

                      {cloudStatus.configured ? (
                        <p className="text-[11px] text-sky-900 bg-sky-50 border border-sky-400 px-2 py-1.5 leading-snug">
                          ✅ 雲端安全 AI 服務（{cloudStatus.provider ?? 'cloud'}）已自動連線！免登入、免填任何 API Key 即可直接打字與拍餐點照估算熱量。
                        </p>
                      ) : (
                        <>
                          <p className="text-[10px] text-[#7a5534] leading-snug">
                            本機測試期可貼入個人免費 Gemini API Key；正式部署至 Vercel 並設定環境變數 GEMINI_API_KEY 後，玩家無須填寫即可直接使用。
                          </p>
                          <input
                            type="password"
                            value={apiKeyInput}
                            onChange={(e) => setApiKeyInput(e.target.value)}
                            placeholder="貼上您的 Gemini API Key (AIza...)"
                            className="w-full bg-[#fffaf0] border-2 border-[#9a6e42] px-2.5 py-1.5 text-[12px] text-[#3f2616] focus:outline-none focus:border-[#5a3825]"
                          />

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isTestingKey}
                              onClick={handleSaveApiKey}
                              className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-[#bfa680] text-white font-bold text-[12px] border-2 border-[#2a4a2b] cursor-pointer"
                            >
                              {isTestingKey ? '測試連線中…' : '儲存並測試連線'}
                            </button>
                            <button
                              type="button"
                              onClick={handleClearApiKey}
                              className="px-3 py-1.5 bg-[#ead5ae] hover:bg-[#dfc290] text-[#5a3825] font-bold text-[12px] border-2 border-[#9a6e42] cursor-pointer"
                            >
                              清除
                            </button>
                          </div>

                          {keyStatusMsg && (
                            <p className="text-[11px] text-emerald-900 bg-emerald-50 border border-emerald-400 px-2 py-1">
                              {keyStatusMsg}
                            </p>
                          )}
                        </>
                      )}
                    </div>

                    {/* 永久存檔備份（防換機遺失） */}
                    <div className="rpg-card p-2.5 flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-[13px] font-bold text-[#3f2616]">
                          💾 牧場永久存檔與備份
                        </h3>
                        <span className="text-[9px] px-1.5 py-0.5 bg-emerald-100 border border-emerald-700 text-emerald-900">
                          自動存檔中
                        </span>
                      </div>
                      <p className="text-[10px] text-[#7a5534]">
                        所有紀錄已自動存進手機瀏覽器（重整不遺失）。換手機前可匯出備份碼保存。
                      </p>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={handleExportClick}
                          className="py-1.5 px-2 bg-[#fff5dc] hover:bg-[#fffaf0] text-[#3f2616] font-bold text-[11px] border-2 border-[#8c5e35] cursor-pointer"
                        >
                          📤 匯出存檔碼
                        </button>
                        <button
                          type="button"
                          onClick={handleImportClick}
                          className="py-1.5 px-2 bg-[#fff5dc] hover:bg-[#fffaf0] text-[#3f2616] font-bold text-[11px] border-2 border-[#8c5e35] cursor-pointer"
                        >
                          📥 匯入還原
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={backupText}
                        onChange={(e) => setBackupText(e.target.value)}
                        placeholder="按「匯出存檔碼」會出現在這，或在此貼上備份碼按「匯入還原」"
                        className="w-full bg-[#fffaf0] border border-[#9a6e42] px-2 py-1 text-[10px] text-[#3f2616] resize-none"
                      />
                      {backupMsg && (
                        <p className="text-[10px] text-emerald-900 bg-emerald-50 border border-emerald-400 px-2 py-1">
                          {backupMsg}
                        </p>
                      )}
                    </div>

                    {/* 生態與演化測試工具（預設隱藏，連點底部版本號 5 下開啟，防玩家誤觸） */}
                    {devModeUnlocked && (
                    <div className="rpg-card p-2.5 flex flex-col gap-2 bg-[#fffdf5]">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-[13px] font-bold text-[#3f2616]">
                          🧪 開發者測試工具
                        </h3>
                        <div className="flex items-center gap-1.5">
                          <span className="font-pixel-en text-[8px] px-1.5 py-0.5 bg-amber-200 border border-[#8c5e35] text-[#3f2616]">
                            DAY {currentDay}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              playTap();
                              setDevModeUnlocked(false);
                            }}
                            className="text-[10px] px-1.5 py-0.5 bg-[#ead5ae] border border-[#9a6e42] text-[#5a3825] cursor-pointer"
                          >
                            收起
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-1 text-[11px] bg-[#f6e7cb] border border-[#b98d52] p-2 text-[#4a2b17]">
                        <div>今日吃菜：{ateVeggieToday ? '✅ 有' : '❌ 尚無'}</div>
                        <div>連沒吃菜：{noVeggieStreak} 天</div>
                        <div>田裡：{crops.length} 株（{cropSpeciesCount} 種）</div>
                        <div>生靈區：😇 {spirits.length} 隻</div>
                        <div className="col-span-2">
                          牧場演化：{MAP_STAGE_NAMES[mapStage]}
                          {mapPreviewOverride !== null ? '（預覽鎖定中）' : '（隨繁榮自動演化）'}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={onSimulateNextDay}
                        className="w-full py-2 bg-amber-500 hover:bg-amber-400 text-amber-950 font-bold text-[12px] border-2 border-[#5a3825] shadow-[0_2px_0_#3a2316] cursor-pointer active:translate-y-[1px]"
                      >
                        ⏭️ 模擬過一天（+1 天結算）
                      </button>

                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={onSeedTestAnimals}
                          className="py-1.5 px-2 bg-[#fff5dc] hover:bg-[#fffaf0] text-[#3f2616] font-bold text-[11px] border-2 border-[#8c5e35] cursor-pointer"
                        >
                          🐾 放 2普+2特動物
                        </button>
                        <button
                          type="button"
                          onClick={onSeedTestCrops15}
                          className="py-1.5 px-2 bg-[#fff5dc] hover:bg-[#fffaf0] text-[#3f2616] font-bold text-[11px] border-2 border-[#8c5e35] cursor-pointer"
                        >
                          🥬 一鍵種 15 種菜
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={onCycleMapPreview}
                          className="py-1.5 px-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-950 font-bold text-[11px] border-2 border-emerald-700 cursor-pointer"
                        >
                          🌿 切換綠地演化預覽
                        </button>
                        <button
                          type="button"
                          onClick={onResetTestRanch}
                          className="py-1.5 px-2 bg-rose-100 hover:bg-rose-200 text-rose-900 font-bold text-[11px] border-2 border-rose-700 cursor-pointer"
                        >
                          🔄 清空存檔重置
                        </button>
                      </div>

                      {lastSettlement && (
                        <div className="bg-[#f7f2e4] border-2 border-[#8c5e35] p-2 text-[11px] text-[#3f2616] flex flex-col gap-1">
                          <div className="font-bold text-[#5a3825]">
                            📅 結算日報（第 {lastSettlement.fromDay} 天 → 第 {lastSettlement.toDay} 天）
                          </div>
                          <div>
                            • 昨日吃菜：
                            {lastSettlement.ateVeggieYesterday
                              ? '✅ 有吃菜（連沒吃歸 0）'
                              : `❌ 沒吃菜（累計連 ${lastSettlement.noVeggieStreakAfter} 天）`}
                          </div>
                          <div>
                            • 每日隨機消耗：
                            {lastSettlement.randomConsumedCropName
                              ? `消耗 1 株「${lastSettlement.randomConsumedCropName}」`
                              : '田裡無菜可消耗'}
                          </div>
                          {lastSettlement.expiredCropNames.length > 0 && (
                            <div>
                              • 滿 3 天壽命消失：{lastSettlement.expiredCropNames.join('、')}（共{' '}
                              {lastSettlement.expiredCropNames.length} 株）
                            </div>
                          )}
                          <div>• 結算後田裡剩餘：{lastSettlement.remainingCropsCount} 株</div>
                          {lastSettlement.departedAnimal ? (
                            <div className="text-rose-800 font-bold bg-rose-50 border border-rose-300 px-1.5 py-1">
                              😇 【{lastSettlement.departedAnimal.name}】（
                              {lastSettlement.departedAnimal.category === 'zoo' ? '特別動物' : '普通動物'}
                              ）進入生靈區！（{lastSettlement.departedAnimal.reason}）
                            </div>
                          ) : (
                            <div className="text-emerald-800 font-bold">
                              ✅ 牧場所有動物都平安吃飽！
                            </div>
                          )}
                          {lastSettlement.warningText && (
                            <div className="text-amber-900 font-bold">{lastSettlement.warningText}</div>
                          )}
                        </div>
                      )}
                    </div>
                    )}
                  </div>
                )}
              </div>

              <footer className="flex items-center justify-between text-[10px] text-[#7a5534] px-0.5 shrink-0 pt-0.5 border-t border-[#cfa974]">
                <button
                  type="button"
                  onClick={handleVersionTap}
                  className="font-pixel-en text-[8px] text-[#7a5534] cursor-pointer select-none"
                  title="DefitFarm 版本"
                >
                  DefitFarm v1.1{devModeUnlocked ? ' [DEV]' : ''}
                </button>
                <span>45種動物全圖鑑・運動復活・雲端AI</span>
              </footer>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
