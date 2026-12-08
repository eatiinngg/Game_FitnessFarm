export interface StatusHudProps {
  farmStageLabel: string;
  currentDay: number;
  streakDays: number;
  level: number;
  exp: number;
  maxExp: number;
  todayCalories: number;
  weightKg: number | null;
  cropCount: number;
  noVeggieStreak: number;
  unlockedCount: number;
  totalCreatures: number;
  spiritCount: number;
  zombieCount?: number;
  trashCount?: number;
  coins: number;
  muted: boolean;
  onToggleMute: () => void;
  onOpenEncyclopedia?: () => void;
  onOpenSpiritSanctuary?: () => void;
  onOpenZombies?: () => void;
  onOpenTrashInfo?: () => void;
}

export function StatusHud({
  farmStageLabel,
  currentDay,
  streakDays,
  level,
  exp,
  maxExp,
  todayCalories,
  weightKg,
  cropCount,
  noVeggieStreak,
  unlockedCount,
  totalCreatures,
  spiritCount,
  zombieCount = 0,
  trashCount = 0,
  coins,
  muted,
  onToggleMute,
  onOpenEncyclopedia,
  onOpenSpiritSanctuary,
  onOpenZombies,
  onOpenTrashInfo,
}: StatusHudProps) {
  const expPercent = Math.min(100, Math.max(0, Math.round((exp / maxExp) * 100)));

  return (
    <header className="safe-top pointer-events-none absolute top-0 left-2.5 right-2.5 z-20 pt-2 flex flex-col gap-1.5">
      {/* Row 1: Compact ranch level, day, EXP bar, coins & sound toggle */}
      <div className="rpg-hud-bar rounded-sm px-2 py-1.5 text-amber-50 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className="font-pixel-en text-[9px] leading-none px-1.5 py-1 bg-amber-400 text-amber-950 border border-amber-900 shrink-0">
            Lv.{level}
          </span>
          <div className="flex flex-col gap-1 min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1 text-[11px] leading-none">
              <span className="font-pixel-zh text-amber-100 truncate pixel-text-shadow">
                D{currentDay}·{farmStageLabel}
              </span>
              <span className="font-pixel-en text-[7px] text-amber-200 shrink-0">
                {streakDays > 0 ? `🔥${streakDays} ` : ''}{exp}/{maxExp}
              </span>
            </div>
            <div className="h-1.5 w-full bg-amber-950/90 border border-amber-700 p-[1px]">
              <div
                className="h-full bg-emerald-400 transition-all duration-300"
                style={{ width: `${expPercent}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 pl-1.5 border-l border-amber-700/80">
          <div className="flex items-center gap-1">
            <img
              src="/assets/icons/coin.png"
              alt="金幣"
              className="pixel-art w-3.5 h-3.5 object-contain"
            />
            <span className="font-pixel-en text-[9px] text-yellow-300">{coins}</span>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? '開啟 8-bit 音效' : '靜音'}
            title={muted ? '開啟音效' : '靜音'}
            className="pointer-events-auto px-1.5 py-0.5 rounded-sm bg-amber-900/70 border border-amber-400/50 text-[11px] leading-none cursor-pointer active:scale-95"
          >
            {muted ? '🔇' : '🔊'}
          </button>
        </div>
      </div>

      {/* Row 2: Floating micro pills (Calories, Weight, Crops/Veggie stock, Encyclopedia, Spirit Counter) */}
      <div className="flex items-center justify-between gap-1 flex-wrap">
        <div className="rpg-hud-bar rounded-sm px-1.5 py-1 flex items-center gap-1 text-amber-50">
          <img
            src="/assets/icons/strawberry.png"
            alt="今日熱量"
            className="pixel-art w-3.5 h-3.5 object-contain shrink-0"
          />
          <span className="font-pixel-en text-[8px] leading-none text-amber-200">
            {todayCalories}kcal
          </span>
        </div>

        <div className="rpg-hud-bar rounded-sm px-1.5 py-1 flex items-center gap-1 text-amber-50">
          <img
            src="/assets/icons/weight-scale.png"
            alt="體重"
            className="pixel-art w-3.5 h-3.5 object-contain shrink-0"
          />
          <span className="font-pixel-en text-[8px] leading-none text-white">
            {weightKg !== null ? `${weightKg.toFixed(1)}kg` : '--.-kg'}
          </span>
        </div>

        <div
          className={`rpg-hud-bar rounded-sm px-1.5 py-1 flex items-center gap-1 text-amber-50 ${
            cropCount === 0 || noVeggieStreak >= 2 ? 'border-amber-300' : ''
          }`}
        >
          <img
            src="/assets/icons/sprout.png"
            alt="田裡蔬菜"
            className="pixel-art w-3.5 h-3.5 object-contain shrink-0"
          />
          <span className="text-[10px] leading-none text-emerald-200">菜</span>
          <span className="font-pixel-en text-[8px] leading-none text-emerald-300">
            {cropCount}
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenEncyclopedia}
          className="pointer-events-auto rpg-hud-bar rounded-sm px-1.5 py-1 flex items-center gap-1 text-amber-50 cursor-pointer active:scale-95 transition-transform"
        >
          <span className="text-[10px] leading-none text-amber-100">🐾</span>
          <span className="font-pixel-en text-[8px] leading-none text-amber-200">
            {unlockedCount}/{totalCreatures}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenSpiritSanctuary}
          title="查看生靈區"
          className="pointer-events-auto rpg-hud-bar rounded-sm px-1.5 py-1 flex items-center gap-1 text-amber-50 cursor-pointer active:scale-95 transition-transform"
        >
          <span className="text-[10px] leading-none">😇</span>
          <span className="font-pixel-en text-[8px] leading-none text-yellow-200">
            {spiritCount}
          </span>
        </button>

        {zombieCount > 0 && (
          <button
            type="button"
            onClick={onOpenZombies}
            title="有動物變成負片殭屍！點擊消費 EXP 拯救"
            className="pointer-events-auto rpg-hud-bar rounded-sm px-1.5 py-1 flex items-center gap-1 text-lime-200 border-lime-400 cursor-pointer active:scale-95 transition-transform"
          >
            <span className="text-[10px] leading-none">🧟</span>
            <span className="font-pixel-en text-[8px] leading-none text-lime-300">
              {zombieCount}
            </span>
          </button>
        )}

        {trashCount > 0 && (
          <button
            type="button"
            onClick={onOpenTrashInfo}
            title="草地零食包裝（吃蔬果或運動可清理）"
            className={`pointer-events-auto rpg-hud-bar rounded-sm px-1.5 py-1 flex items-center gap-1 text-amber-50 cursor-pointer active:scale-95 transition-transform ${
              trashCount >= 3 ? 'border-amber-300' : ''
            }`}
          >
            <span className="text-[10px] leading-none">🧹</span>
            <span
              className={`font-pixel-en text-[8px] leading-none ${
                trashCount >= 3 ? 'text-amber-300' : 'text-amber-100'
              }`}
            >
              {trashCount}
            </span>
          </button>
        )}
      </div>
    </header>
  );
}
