import { useEffect, useMemo, useState } from 'react';
import {
  FarmCanvas,
  type RanchAnimalEntity,
  type RanchZone,
} from './components/FarmCanvas';
import { FarmDrawer, type DrawerTab } from './components/FarmDrawer';
import { StatusHud } from './components/StatusHud';
import {
  CREATURE_BY_ID,
  CROP_BY_ID,
  CROP_CATALOG,
  FARM_CREATURE_CATALOG,
  pickCreatureForProtein,
  ZOO_CREATURES,
} from './game/farmCatalog';
import type { MealEstimateResult, MealMemoryContext } from './game/mealEstimator';
import {
  getZombieCureCost,
  MAX_FIELD_SLOTS,
  MAX_PASTURE_TRASH,
  pickPastureTrashPoint,
  selectDisplayedFieldCrops,
  settleNextDay,
  TRASH_PENALTY_THRESHOLD,
  tryZombifyOneAnimal,
  ZOMBIE_INSTANT_CHANCE,
  type LiveCropRecord,
  type PastureTrashRecord,
} from './game/ranchEcology';
import {
  isMuted,
  playAnimalSummon,
  playCleanup,
  playHarvest,
  playLevelUp,
  playMealLog,
  playRareUnlock,
  playRevive,
  playSpiritDepart,
  playTap,
  playTrashDrop,
  playWeightLog,
  playWorkout,
  playZombieCure,
  playZombieInfect,
  setMuted,
} from './game/sfx';
import { JUNK_BY_ID, resolveFoodVisual } from './game/taiwanFoodKnowledge';
import {
  clearSaveData,
  createInitialSaveData,
  diffCalendarDays,
  exportSaveJson,
  getLocalDateString,
  getLocalTimeString,
  loadSaveData,
  parseImportedSaveJson,
  persistSaveData,
  type DefitFarmSaveData,
  type MealLogEntry,
} from './game/storage';

const ZONE_WHISPERS: Record<RanchZone, string[]> = {
  barn: [
    '紅穀倉正敞開大門，所有進度已自動儲存在這支手機裡，重整不會消失！',
    '隨著動物和健康紀錄累積，荒地會一步步演化成開滿野花的翠綠大牧場！',
  ],
  field: [
    '左側農田專種你吃過的蔬菜和水果（每株壽命 3 天，每天隨機消耗 1 株給動物吃）！',
    '只要每天吃點蔬菜水果，動物們就能吃飽飽不會進入生靈區喔！',
  ],
  pond: [
    '安靜的小池塘適合魚類海鮮招來的小鴨、白天鵝與海獺，累計記錄 2 餐還能邀請水豚君！',
    '完成 1 次運動打卡，灰毛小企鵝就會跑來池塘玩水喔！',
  ],
  pasture: [
    '這座牧場的主人就是你！點擊下方「＋記錄飲食算熱量」，AI 會記得你今天吃過什麼喔！',
    '體重上升或吃大餐絕不會扣血，但記得每天吃點青菜餵飽牧場夥伴！',
  ],
};

function getMaxExpForLevel(level: number): number {
  return 100 + (level - 1) * 50;
}

function getTotalAccumulatedExp(level: number, exp: number): number {
  let total = Math.max(0, exp);
  for (let lv = 1; lv < level; lv++) {
    total += getMaxExpForLevel(lv);
  }
  return total;
}

function spendExpAllowDelevel(
  level: number,
  exp: number,
  cost: number,
):
  | { ok: true; nextLevel: number; nextExp: number; deleveled: boolean }
  | { ok: false; missing: number } {
  const total = getTotalAccumulatedExp(level, exp);
  if (total < cost) {
    return { ok: false, missing: cost - total };
  }
  let nextLevel = level;
  let nextExp = exp - cost;
  let deleveled = false;
  while (nextExp < 0 && nextLevel > 1) {
    nextLevel -= 1;
    nextExp += getMaxExpForLevel(nextLevel);
    deleveled = true;
  }
  return { ok: true, nextLevel, nextExp: Math.max(0, nextExp), deleveled };
}

function computeNaturalMapStage(save: DefitFarmSaveData): 0 | 1 | 2 {
  // Cumulative prosperity never regresses (barren -> sprouting -> lush)
  const prosperity =
    save.discoveredAnimalIds.length * 2 + save.mealCount + save.workoutCount;
  if (prosperity >= 10) return 2;
  if (prosperity >= 4) return 1;
  return 0;
}

function getFarmStageLabel(mapStage: 0 | 1 | 2): string {
  if (mapStage === 0) return '荒地牧場';
  if (mapStage === 1) return '萌芽綠地';
  return '翠綠大牧場';
}

function updateCheckInStreak(
  save: DefitFarmSaveData,
  todayStr: string,
): { streakDays: number; lastCheckInDate: string } {
  if (save.lastCheckInDate === todayStr) {
    return { streakDays: Math.max(1, save.streakDays), lastCheckInDate: todayStr };
  }
  if (save.lastCheckInDate && diffCalendarDays(save.lastCheckInDate, todayStr) === 1) {
    return { streakDays: save.streakDays + 1, lastCheckInDate: todayStr };
  }
  return { streakDays: 1, lastCheckInDate: todayStr };
}

function bootstrapSaveWithRollover(): {
  initialSave: DefitFarmSaveData;
  welcomeBanner: { text: string; highlight?: boolean };
} {
  const todayStr = getLocalDateString();
  const { data, hadExistingSave } = loadSaveData();

  if (!hadExistingSave) {
    return {
      initialSave: data,
      welcomeBanner: {
        text: '歡迎來到 DefitFarm！已開啟永久自動存檔，記錄健康食物讓荒地變翠綠吧！',
      },
    };
  }

  const elapsedDays = diffCalendarDays(data.lastActiveDate, todayStr);
  if (elapsedDays <= 0) {
    return {
      initialSave: data,
      welcomeBanner: {
        text: `歡迎回到你的牧場（第 ${data.currentDay} 天）！已自動載入上次存檔紀錄。`,
      },
    };
  }

  // Real-world calendar day rollover (cap at 7 simulated days to stay gentle & fast)
  const daysToSimulate = Math.min(7, elapsedDays);
  let working = { ...data };
  let departedCount = 0;
  let zombieCountNew = 0;

  for (let i = 0; i < daysToSimulate; i++) {
    const res = settleNextDay({
      currentDay: working.currentDay,
      ateVeggieToday: working.ateVeggieToday,
      noVeggieStreak: working.noVeggieStreak,
      animals: working.animals,
      crops: working.crops,
      trashItems: working.trashItems,
    });
    if (res.newSpirit) {
      departedCount += 1;
      working.spirits = [res.newSpirit, ...working.spirits];
    }
    if (res.newZombie) {
      zombieCountNew += 1;
    }
    working = {
      ...working,
      currentDay: res.nextDay,
      noVeggieStreak: res.nextNoVeggieStreak,
      animals: res.nextAnimals,
      crops: res.nextCrops,
      trashItems: res.nextTrashItems,
      todayCalories: 0,
      hadProteinToday: false,
      ateVeggieToday: false,
      eatenCropIdsToday: [],
      lastSettlement: res.report,
    };
  }

  working.lastActiveDate = todayStr;
  persistSaveData(working);

  const summary =
    departedCount > 0
      ? `🌅 經過 ${elapsedDays} 天回來囉！期間有 ${departedCount} 隻夥伴進入生靈區${zombieCountNew > 0 ? `、${zombieCountNew} 隻偷吃變殭屍` : ''}！`
      : zombieCountNew > 0
        ? `🌅 經過 ${elapsedDays} 天回來囉！有 ${zombieCountNew} 隻夥伴偷吃草地零食變成負片殭屍，快花 EXP 拯救牠吧！`
        : `🌅 早安！已進入第 ${working.currentDay} 天，所有牧場夥伴都元氣滿滿等你！`;

  return {
    initialSave: working,
    welcomeBanner: { text: summary, highlight: departedCount > 0 || zombieCountNew > 0 },
  };
}

export function App() {
  const [boot] = useState(() => bootstrapSaveWithRollover());
  const [save, setSave] = useState<DefitFarmSaveData>(boot.initialSave);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<DrawerTab>('meal');
  const [muted, setMutedState] = useState(() => isMuted());
  const [mapPreviewOverride, setMapPreviewOverride] = useState<0 | 1 | 2 | null>(null);

  const [celebrationTick, setCelebrationTick] = useState(0);
  const [banner, setBanner] = useState<{ text: string; highlight?: boolean } | null>(
    boot.welcomeBanner,
  );
  const [bannerSeq, setBannerSeq] = useState(0);
  const [zoneTapSeq, setZoneTapSeq] = useState(0);

  const todayDateStr = getLocalDateString();

  // Auto-persist every state change into versioned localStorage (`defitfarm_save_v1`)
  useEffect(() => {
    persistSaveData(save);
  }, [save]);

  const livingAnimalIds = useMemo(
    () => new Set(save.animals.map((a) => a.creatureId)),
    [save.animals],
  );
  const zombieAnimals = useMemo(
    () => save.animals.filter((a) => Boolean(a.isZombie)),
    [save.animals],
  );
  const discoveredAnimalIds = useMemo(
    () => new Set(save.discoveredAnimalIds),
    [save.discoveredAnimalIds],
  );

  const fieldView = useMemo(() => selectDisplayedFieldCrops(save.crops), [save.crops]);

  const naturalMapStage = useMemo(() => computeNaturalMapStage(save), [save]);
  const activeMapStage = mapPreviewOverride ?? naturalMapStage;

  const todayMealLogs = useMemo(
    () => save.mealLogs.filter((m) => m.date === todayDateStr),
    [save.mealLogs, todayDateStr],
  );

  // Build compact AI Memory Context from recent logs & ranch state
  const memoryContext = useMemo<MealMemoryContext>(() => {
    const todayMealNames = todayMealLogs
      .flatMap((log) => log.items.map((it) => it.name))
      .slice(0, 8);

    const freq = new Map<string, number>();
    for (const log of save.mealLogs.slice(0, 25)) {
      for (const it of log.items) {
        freq.set(it.name, (freq.get(it.name) ?? 0) + 1);
      }
    }
    const frequentFoods = Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name]) => name);

    return {
      todayCalories: save.todayCalories,
      todayMealNames,
      frequentFoods,
      currentWeight: save.weightKg,
      cropCount: save.crops.length,
      noVeggieStreak: save.noVeggieStreak,
      trashCount: save.trashItems.length,
    };
  }, [save, todayMealLogs]);

  useEffect(() => {
    if (!banner) return;
    const timer = window.setTimeout(() => setBanner(null), 6000);
    return () => window.clearTimeout(timer);
  }, [banner, bannerSeq]);

  const showBanner = (text: string, highlight = false) => {
    setBannerSeq((s) => s + 1);
    setBanner({ text, highlight });
  };

  const commitProgressWithMilestones = (
    draft: DefitFarmSaveData,
    expGain: number,
    coinGain: number,
    baseSfx: () => void,
    baseBanner: string,
  ) => {
    const prevMapStage = computeNaturalMapStage(save);
    let nextLevel = draft.level;
    let nextExp = draft.exp + expGain;
    let leveledUp = false;
    while (nextExp >= getMaxExpForLevel(nextLevel)) {
      nextExp -= getMaxExpForLevel(nextLevel);
      nextLevel += 1;
      leveledUp = true;
    }

    const discoveredSet = new Set([
      ...draft.discoveredAnimalIds,
      ...draft.animals.map((a) => a.creatureId),
    ]);
    const uniqueCropCount = new Set(draft.crops.map((c) => c.cropId)).size;
    const newlyUnlockedRare: RanchAnimalEntity[] = [];

    const checkMilestone = (key: (typeof ZOO_CREATURES)[number]['milestoneKey']): boolean => {
      switch (key) {
        case 'meals_2':
          return draft.mealCount >= 2;
        case 'meals_5':
          return draft.mealCount >= 5;
        case 'meals_8':
          return draft.mealCount >= 8;
        case 'meals_12':
          return draft.mealCount >= 12;
        case 'workout_1':
          return draft.workoutCount >= 1;
        case 'workout_2':
          return draft.workoutCount >= 2;
        case 'workout_3':
          return draft.workoutCount >= 3;
        case 'workout_5':
          return draft.workoutCount >= 5;
        case 'workout_8':
          return draft.workoutCount >= 8;
        case 'weight_1':
          return draft.weightCount >= 1;
        case 'weight_3':
          return draft.weightCount >= 3;
        case 'weight_5':
          return draft.weightCount >= 5;
        case 'balanced_day':
          return draft.hadProteinToday && draft.ateVeggieToday;
        case 'crops_3':
          return uniqueCropCount >= 3;
        case 'crops_5':
          return uniqueCropCount >= 5;
        case 'animals_4':
          return discoveredSet.size >= 4;
        case 'animals_6':
          return discoveredSet.size >= 6;
        case 'animals_10':
          return discoveredSet.size >= 10;
        case 'animals_15':
          return discoveredSet.size >= 15;
        case 'streak_2':
          return draft.streakDays >= 2;
        case 'streak_5':
          return draft.streakDays >= 5;
        case 'level_3':
          return nextLevel >= 3;
        case 'level_4':
          return nextLevel >= 4;
        case 'revive_or_level_6':
          return draft.reviveCount >= 1 || nextLevel >= 6;
        default:
          return false;
      }
    };

    for (const zoo of ZOO_CREATURES) {
      if (!discoveredSet.has(zoo.id) && checkMilestone(zoo.milestoneKey)) {
        discoveredSet.add(zoo.id);
        newlyUnlockedRare.push({
          instanceId: `${zoo.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          creatureId: zoo.id,
          name: zoo.name,
          sprite: zoo.sprite,
          zone: zoo.zone,
          summonedBy: `達成「${zoo.triggerLabel}」稀有獎勵`,
        });
      }
    }

    const finalAnimals =
      newlyUnlockedRare.length > 0 ? [...draft.animals, ...newlyUnlockedRare] : draft.animals;

    const finalSave: DefitFarmSaveData = {
      ...draft,
      lastActiveDate: todayDateStr,
      level: nextLevel,
      exp: nextExp,
      coins: draft.coins + coinGain,
      animals: finalAnimals,
      discoveredAnimalIds: Array.from(discoveredSet),
    };

    const nextMapStage = computeNaturalMapStage(finalSave);
    const evolvedLand = nextMapStage > prevMapStage;

    setSave(finalSave);

    if (newlyUnlockedRare.length > 0) {
      playRareUnlock();
      setCelebrationTick((t) => t + 1);
      const rareNames = newlyUnlockedRare.map((r) => r.name).join('、');
      showBanner(
        `🌟 稀有動物園解鎖！【${rareNames}】入住牧場${evolvedLand ? `，荒地也演化為「${getFarmStageLabel(nextMapStage)}」啦` : ''}！`,
        true,
      );
    } else if (evolvedLand) {
      playLevelUp();
      setCelebrationTick((t) => t + 1);
      showBanner(
        `🌿 牧場演化升級！荒地長出青草與野花，進化為「${getFarmStageLabel(nextMapStage)}」！`,
        true,
      );
    } else if (leveledUp) {
      playLevelUp();
      setCelebrationTick((t) => t + 1);
      showBanner(`🎉 牧場升級到 Lv.${nextLevel}！${baseBanner}`, true);
    } else {
      baseSfx();
      setCelebrationTick((t) => t + 1);
      showBanner(baseBanner, false);
    }
  };

  const handleCommitMeal = (result: MealEstimateResult, adjustedCalories: number) => {
    const workingDiscovered = new Set(save.discoveredAnimalIds);
    const summonedAnimals: RanchAnimalEntity[] = [];
    const foodLabel = result.items.map((it) => it.name).slice(0, 2).join('＋') || '健康餐點';

    for (const tag of result.proteinTags) {
      const picked = pickCreatureForProtein(tag, workingDiscovered);
      if (picked && save.animals.length + summonedAnimals.length < 24) {
        workingDiscovered.add(picked.id);
        summonedAnimals.push({
          instanceId: `${picked.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          creatureId: picked.id,
          name: picked.name,
          sprite: picked.sprite,
          zone: picked.zone,
          summonedBy: `吃「${foodLabel}」召喚`,
        });
      }
    }

    const eatenSetToday = new Set(save.eatenCropIdsToday);
    const newCrops: LiveCropRecord[] = [];
    for (const cid of result.cropIds) {
      const fieldHasRoom = save.crops.length + newCrops.length < MAX_FIELD_SLOTS;
      // 農田未滿 12 格時，重複蔬菜／水果也可以直接種上去；滿田後僅收錄當天新品種並切代表制
      if (eatenSetToday.has(cid) && !fieldHasRoom) continue;
      const spec = CROP_BY_ID[cid];
      if (spec) {
        eatenSetToday.add(cid);
        newCrops.push({
          id: `${cid}-d${save.currentDay}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          cropId: spec.id,
          name: spec.name,
          sprite: spec.sprite,
          ageDays: 0,
          plantedOnDay: save.currentDay,
        });
      }
    }

    const ateVeggieNow = result.cropIds.length > 0;
    const streakInfo = updateCheckInStreak(save, todayDateStr);

    // Record Plan A: Automatically track any unseen food (using generic icon) into local Wishlist for future custom pixel art!
    const missingMap = new Map(save.missingFoods.map((m) => [m.name, { ...m }]));
    for (const it of result.items) {
      const visual = resolveFoodVisual(it.name, it.junkId);
      const hasSpecific = it.hasSpecificIcon ?? visual.hasSpecificIcon;
      if (!hasSpecific) {
        const cleanName = it.name.trim();
        if (cleanName && cleanName !== '美味餐點' && cleanName !== 'AI 辨識餐點' && cleanName !== '拍照餐點') {
          const prev = missingMap.get(cleanName);
          if (prev) {
            prev.count += 1;
            prev.lastSeenDate = todayDateStr;
          } else {
            missingMap.set(cleanName, {
              name: cleanName,
              category: it.categoryLabel ?? visual.categoryLabel,
              count: 1,
              lastSeenDate: todayDateStr,
            });
          }
        }
      }
    }
    const nextMissingFoods = Array.from(missingMap.values())
      .sort((a, b) => b.count - a.count || b.lastSeenDate.localeCompare(a.lastSeenDate))
      .slice(0, 80);

    // Option A Trash Ecology: eating veggies cleans existing trash (1 per distinct veggie/fruit planted)
    let workingTrash = [...save.trashItems];
    const cleanedTrashCount =
      newCrops.length > 0 && workingTrash.length > 0
        ? Math.min(workingTrash.length, newCrops.length)
        : 0;
    if (cleanedTrashCount > 0) {
      workingTrash = workingTrash.slice(cleanedTrashCount);
    }

    // Plan 1 Zombie Ecology: 20% instant chance a healthy living animal sneaks & eats 1 newly dropped junk item!
    let workingAnimals = [...save.animals, ...summonedAnimals];
    let instantZombieVictim: RanchAnimalEntity | null = null;
    let eatenByZombieName: string | null = null;
    const droppedTrashNames: string[] = [];

    for (let ji = 0; ji < result.junkItems.length; ji++) {
      const j = result.junkItems[ji];
      // Check instant zombie steal only once per meal (at most 1 animal turns zombie)
      if (
        !instantZombieVictim &&
        save.animals.some((a) => !a.isZombie) &&
        Math.random() < ZOMBIE_INSTANT_CHANCE
      ) {
        const zRes = tryZombifyOneAnimal(workingAnimals, j.name, save.currentDay);
        if (zRes.victim) {
          workingAnimals = zRes.nextAnimals;
          instantZombieVictim = zRes.victim;
          eatenByZombieName = j.name;
          continue; // Animal ate this snack bag so it doesn't stay on the grass!
        }
      }
      if (workingTrash.length >= MAX_PASTURE_TRASH) break;
      const pt = pickPastureTrashPoint(workingTrash);
      workingTrash.push({
        id: `trash-${j.junkId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        junkId: j.junkId,
        name: j.name,
        sprite: j.sprite,
        droppedOnDay: save.currentDay,
        nx: pt.nx,
        ny: pt.ny,
      });
      droppedTrashNames.push(j.name);
    }

    const newLog: MealLogEntry = {
      id: `meal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: todayDateStr,
      time: getLocalTimeString(),
      items: result.items,
      totalCalories: adjustedCalories,
      source: result.source,
      encouragement: result.encouragement,
      summonedNames: summonedAnimals.map((a) => a.name),
      cropNames: newCrops.map((c) => c.name),
      droppedTrashNames: droppedTrashNames.length > 0 ? droppedTrashNames : undefined,
      cleanedTrashCount: cleanedTrashCount > 0 ? cleanedTrashCount : undefined,
    };

    const draft: DefitFarmSaveData = {
      ...save,
      ...streakInfo,
      mealCount: save.mealCount + 1,
      todayCalories: save.todayCalories + adjustedCalories,
      hadProteinToday: save.hadProteinToday || result.proteinTags.length > 0,
      ateVeggieToday: save.ateVeggieToday || ateVeggieNow,
      noVeggieStreak: ateVeggieNow ? 0 : save.noVeggieStreak,
      eatenCropIdsToday: Array.from(eatenSetToday),
      animals: workingAnimals,
      crops: [...save.crops, ...newCrops],
      trashItems: workingTrash,
      mealLogs: [newLog, ...save.mealLogs].slice(0, 40),
      missingFoods: nextMissingFoods,
    };

    const rewardExp = 25 + summonedAnimals.length * 10 + newCrops.length * 8 + cleanedTrashCount * 4;
    const rewardCoins = 12 + summonedAnimals.length * 6 + newCrops.length * 5 + cleanedTrashCount * 3;

    setDrawerOpen(false);

    const summaryParts: string[] = [`已記錄 ${adjustedCalories} kcal（+${rewardExp} EXP）`];
    if (summonedAnimals.length > 0) {
      summaryParts.push(`召喚了 ${summonedAnimals.map((a) => a.name).join('、')}`);
    }
    if (newCrops.length > 0) {
      summaryParts.push(`種出了 ${newCrops.map((c) => c.name).join('、')}`);
    }
    if (cleanedTrashCount > 0) {
      summaryParts.push(`順手清掉了草地 ${cleanedTrashCount} 個包裝 🧹`);
    }
    if (instantZombieVictim) {
      const cureCost = getZombieCureCost(instantZombieVictim.creatureId);
      summaryParts.push(
        `🧟 哎呀！【${instantZombieVictim.name}】偷吃「${eatenByZombieName}」變成負片殭屍了（花 ${cureCost} EXP 可拯救）`,
      );
    }
    if (droppedTrashNames.length > 0) {
      summaryParts.push(`草地掉落了「${droppedTrashNames.join('、')}」`);
    }

    const chosenSfx = instantZombieVictim
      ? playZombieInfect
      : summonedAnimals.length > 0
        ? playAnimalSummon
        : cleanedTrashCount > 0
          ? playCleanup
          : newCrops.length > 0
            ? playHarvest
            : droppedTrashNames.length > 0
              ? playTrashDrop
              : playMealLog;

    commitProgressWithMilestones(
      draft,
      rewardExp,
      rewardCoins,
      chosenSfx,
      `${summaryParts.join('，')}！`,
    );
  };

  const handleDeleteMealLog = (logId: string) => {
    const target = save.mealLogs.find((m) => m.id === logId);
    if (!target) return;
    setSave((prev) => ({
      ...prev,
      todayCalories:
        target.date === todayDateStr
          ? Math.max(0, prev.todayCalories - target.totalCalories)
          : prev.todayCalories,
      mealLogs: prev.mealLogs.filter((m) => m.id !== logId),
    }));
  };

  const handleCommitWeight = (newWeight: number) => {
    const streakInfo = updateCheckInStreak(save, todayDateStr);
    const filteredHistory = save.weightHistory.filter((w) => w.date !== todayDateStr);
    const draft: DefitFarmSaveData = {
      ...save,
      ...streakInfo,
      weightKg: newWeight,
      weightCount: save.weightCount + 1,
      weightHistory: [...filteredHistory, { date: todayDateStr, weightKg: newWeight }].slice(-30),
    };

    setDrawerOpen(false);
    commitProgressWithMilestones(
      draft,
      15,
      10,
      playWeightLog,
      `已記錄今日體重 ${newWeight.toFixed(1)} kg（+15 EXP）！誠實面對數字就很棒！`,
    );
  };

  const handleCommitWorkout = (label: string, expReward: number, coinReward: number) => {
    const streakInfo = updateCheckInStreak(save, todayDateStr);
    const nextTokens = save.reviveTokens + 1;
    // Option A: Each workout sweeps up to 2 junk-food packages from the pasture!
    const cleanedCount = Math.min(2, save.trashItems.length);
    const nextTrash = cleanedCount > 0 ? save.trashItems.slice(cleanedCount) : save.trashItems;

    const draft: DefitFarmSaveData = {
      ...save,
      ...streakInfo,
      workoutCount: save.workoutCount + 1,
      reviveTokens: nextTokens,
      trashItems: nextTrash,
    };

    const cleanupNote =
      cleanedCount > 0 ? ` 🧹 並大掃除清掉 ${cleanedCount} 個零食包裝！` : '';
    const spiritHint =
      save.spirits.length > 0
        ? `（＋1⚡ 復活能量，現有 ${nextTokens} 點，可去生靈區復活夥伴！）`
        : '（＋1⚡ 運動復活能量）';

    setDrawerOpen(false);
    commitProgressWithMilestones(
      draft,
      expReward + cleanedCount * 5,
      coinReward + cleanedCount * 3,
      cleanedCount > 0 ? playCleanup : playWorkout,
      `完成「${label}」！獲得 +${expReward + cleanedCount * 5} EXP、+${coinReward + cleanedCount * 3} 金幣${spiritHint}${cleanupNote}`,
    );
  };

  const handleReviveSpirit = (spiritId: string) => {
    const spirit = save.spirits.find((s) => s.id === spiritId);
    if (!spirit) return;

    const cost = spirit.category === 'zoo' ? 2 : 1;
    if (save.reviveTokens < cost) {
      playTap();
      setActiveTab('checkin');
      showBanner(`復活【${spirit.name}】需要 ${cost} 點運動能量，先來完成運動存能量吧！`, false);
      return;
    }

    const spec = CREATURE_BY_ID[spirit.creatureId];
    const revivedAnimal: RanchAnimalEntity = {
      instanceId: `revived-${spirit.creatureId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      creatureId: spirit.creatureId,
      name: spirit.name,
      sprite: spirit.sprite,
      zone: spec?.zone ?? 'pasture',
      summonedBy: '靠運動能量奇蹟復活！',
    };

    const draft: DefitFarmSaveData = {
      ...save,
      reviveTokens: save.reviveTokens - cost,
      reviveCount: save.reviveCount + 1,
      spirits: save.spirits.filter((s) => s.id !== spiritId),
      animals: [...save.animals, revivedAnimal],
    };

    setDrawerOpen(false);
    commitProgressWithMilestones(
      draft,
      20,
      15,
      playRevive,
      `✨ 奇蹟復活！【${spirit.name}】吸收你的運動能量重返牧場散步啦！（+20 EXP）`,
    );
  };

  const handleCureZombie = (instanceId: string) => {
    const target = save.animals.find((a) => a.instanceId === instanceId && a.isZombie);
    if (!target) return;
    const cost = getZombieCureCost(target.creatureId);
    const spendRes = spendExpAllowDelevel(save.level, save.exp, cost);
    if (!spendRes.ok) {
      playTap();
      showBanner(
        `🧪 拯救【${target.name}】需要 ${cost} EXP（目前累計經驗不足，還差 ${spendRes.missing} EXP，記一餐或運動就能輕鬆救回來喔！）`,
        false,
      );
      return;
    }

    playZombieCure();
    setSave((prev) => ({
      ...prev,
      level: spendRes.nextLevel,
      exp: spendRes.nextExp,
      animals: prev.animals.map((a) =>
        a.instanceId === instanceId
          ? { ...a, isZombie: false, zombieReason: undefined, zombifiedOnDay: undefined }
          : a,
      ),
    }));
    setCelebrationTick((t) => t + 1);
    setDrawerOpen(false);
    const levelNote = spendRes.deleveled
      ? `（經驗不足已自動退至 Lv.${spendRes.nextLevel} 補足，圖鑑與綠地不受影響）`
      : '';
    showBanner(
      `✨ 淨化成功！消費 ${cost} EXP${levelNote}，【${target.name}】解除負片殭屍狀態恢復原本可愛模樣啦！`,
      true,
    );
  };

  const handleClearMissingFoods = () => {
    playTap();
    setSave((prev) => ({ ...prev, missingFoods: [] }));
    showBanner('🗑️ 已清空待補圖食物清單！', false);
  };

  // === 生態與演化測試功能 ===
  const handleSimulateNextDay = () => {
    const outcome = settleNextDay({
      currentDay: save.currentDay,
      ateVeggieToday: save.ateVeggieToday,
      noVeggieStreak: save.noVeggieStreak,
      animals: save.animals,
      crops: save.crops,
      trashItems: save.trashItems,
    });

    setSave((prev) => ({
      ...prev,
      currentDay: outcome.nextDay,
      noVeggieStreak: outcome.nextNoVeggieStreak,
      animals: outcome.nextAnimals,
      crops: outcome.nextCrops,
      trashItems: outcome.nextTrashItems,
      spirits: outcome.newSpirit ? [outcome.newSpirit, ...prev.spirits] : prev.spirits,
      todayCalories: 0,
      hadProteinToday: false,
      ateVeggieToday: false,
      eatenCropIdsToday: [],
      lastSettlement: outcome.report,
    }));

    if (outcome.newZombie) {
      playZombieInfect();
      const cost = getZombieCureCost(outcome.newZombie.creatureId);
      showBanner(
        `🧟 第 ${outcome.nextDay} 天結算：【${outcome.newZombie.name}】半夜偷吃「${outcome.report.zombifiedByTrashName}」變負片殭屍！（花 ${cost} EXP 可拯救）`,
        true,
      );
    } else if (outcome.newSpirit) {
      playSpiritDepart();
      showBanner(
        `😇 第 ${outcome.nextDay} 天結算：【${outcome.newSpirit.name}】進入生靈區（${outcome.newSpirit.reason}）`,
        true,
      );
    } else {
      playTap();
      const eatenNote = outcome.report.randomConsumedCropName
        ? `消耗「${outcome.report.randomConsumedCropName}」`
        : '無菜可消耗';
      const trashExtraNote = outcome.report.trashExtraConsumedCropName
        ? `＋草地垃圾過多額外消耗「${outcome.report.trashExtraConsumedCropName}」`
        : '';
      const expNote =
        outcome.report.expiredCropNames.length > 0
          ? `，滿3天到期 ${outcome.report.expiredCropNames.length} 株`
          : '';
      showBanner(
        `📅 進入第 ${outcome.nextDay} 天：${eatenNote}${trashExtraNote}${expNote}，田裡剩 ${outcome.report.remainingCropsCount} 株！`,
        Boolean(outcome.report.trashExtraConsumedCropName),
      );
    }
  };

  const handleTestZombifyOne = () => {
    const zRes = tryZombifyOneAnimal(save.animals, '測試話匣子', save.currentDay);
    if (!zRes.victim) {
      playTap();
      showBanner('目前沒有健康的動物可以測試變殭屍喔（先放測試動物再按）！', false);
      return;
    }
    playZombieInfect();
    setSave((prev) => ({ ...prev, animals: zRes.nextAnimals }));
    const cost = getZombieCureCost(zRes.victim.creatureId);
    showBanner(
      `🧟 測試觸發！【${zRes.victim.name}】變成負片殭屍啦！可花 ${cost} EXP 在圖鑑分頁拯救！`,
      true,
    );
  };

  const handleSeedTestTrash3 = () => {
    playTrashDrop();
    const demoIds = ['huaxiazi', 'bubble-milk-tea', 'cadina-koloko'];
    setSave((prev) => {
      const nextTrash = [...prev.trashItems];
      for (const id of demoIds) {
        if (nextTrash.length >= MAX_PASTURE_TRASH) break;
        const spec = JUNK_BY_ID[id];
        if (!spec) continue;
        const pt = pickPastureTrashPoint(nextTrash);
        nextTrash.push({
          id: `seed-trash-${id}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          junkId: spec.id,
          name: spec.name,
          sprite: spec.sprite,
          droppedOnDay: prev.currentDay,
          nx: pt.nx,
          ny: pt.ny,
        });
      }
      return { ...prev, trashItems: nextTrash };
    });
    showBanner(
      `🍟 已在草地放入 3 個測試零食包裝！堆滿 ${TRASH_PENALTY_THRESHOLD} 個跨日會多耗 1 株菜，吃菜或運動可清掉喔！`,
      true,
    );
  };

  const handleSeedTestAnimals = () => {
    playAnimalSummon();
    const seedIds = ['chick', 'pig', 'capybara', 'penguin'];
    const seeded: RanchAnimalEntity[] = [];
    for (const id of seedIds) {
      const spec = CREATURE_BY_ID[id];
      if (!spec) continue;
      seeded.push({
        instanceId: `seed-${id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        creatureId: spec.id,
        name: spec.name,
        sprite: spec.sprite,
        zone: spec.zone,
        summonedBy: '測試工具快速召喚',
      });
    }
    setSave((prev) => {
      const mergedDiscovered = Array.from(new Set([...prev.discoveredAnimalIds, ...seedIds]));
      return {
        ...prev,
        animals: [...prev.animals, ...seeded],
        discoveredAnimalIds: mergedDiscovered,
      };
    });
    setCelebrationTick((t) => t + 1);
    showBanner('🧪 已放入 2 隻普通動物（小雞、小豬）＋ 2 隻特別動物（水豚君、小企鵝）！', false);
  };

  const handleSeedTestCrops15 = () => {
    playHarvest();
    const picked = CROP_CATALOG.slice(0, 15);
    const seededCrops: LiveCropRecord[] = picked.map((spec, idx) => ({
      id: `seed-crop-${spec.id}-${Date.now()}-${idx}`,
      cropId: spec.id,
      name: spec.name,
      sprite: spec.sprite,
      ageDays: 0,
      plantedOnDay: save.currentDay,
    }));
    setSave((prev) => ({
      ...prev,
      crops: [...prev.crops, ...seededCrops],
      ateVeggieToday: true,
      noVeggieStreak: 0,
    }));
    setCelebrationTick((t) => t + 1);
    showBanner('🥬 已種下 15 種蔬果！左側 12 格農田已自動切換「每種 1 顆代表顯示」模式！', false);
  };

  const handleCycleMapPreview = () => {
    playTap();
    setMapPreviewOverride((prev) => {
      if (prev === null) return 1;
      if (prev === 1) return 2;
      if (prev === 2) return 0;
      return null;
    });
  };

  const handleResetTestRanch = () => {
    playTap();
    clearSaveData();
    setMapPreviewOverride(null);
    setSave(createInitialSaveData(todayDateStr));
    showBanner('🔄 已清空本機存檔並重置牧場，回到第 1 天荒地牧場！', false);
  };

  const handleImportSave = (jsonText: string): { ok: boolean; message: string } => {
    const parsed = parseImportedSaveJson(jsonText);
    if (!parsed) {
      return { ok: false, message: '❌ 備份碼格式不正確，請確認是否完整複製整段文字。' };
    }
    setSave(parsed);
    persistSaveData(parsed);
    setCelebrationTick((t) => t + 1);
    return {
      ok: true,
      message: `✅ 還原成功！已載入第 ${parsed.currentDay} 天牧場（Lv.${parsed.level}，${parsed.animals.length} 隻動物）！`,
    };
  };

  const handleZoneTap = (zone: RanchZone) => {
    playTap();
    if (zone === 'field' && save.crops.length > 0) {
      const repNote = fieldView.isRepresentativeMode ? '（滿田代表模式：每種擺 1 顆）' : '';
      showBanner(
        `🌱 左側農田目前共 ${save.crops.length} 株蔬果（${fieldView.speciesCount} 種）${repNote}，每株壽命 3 天！`,
        false,
      );
      return;
    }
    const lines = ZONE_WHISPERS[zone];
    const next = zoneTapSeq + 1;
    setZoneTapSeq(next);
    showBanner(lines[next % lines.length], false);
  };

  const handleAnimalTap = (animal: RanchAnimalEntity) => {
    playTap();
    if (animal.isZombie) {
      const cost = getZombieCureCost(animal.creatureId);
      setActiveTab('encyclopedia');
      setDrawerOpen(true);
      showBanner(
        `🧟 咕嚕嚕…【${animal.name}】${animal.zombieReason ?? '偷吃了零食'}變成負片殭屍！花 ${cost} EXP 即可拯救！`,
        true,
      );
      return;
    }
    const spec = CREATURE_BY_ID[animal.creatureId];
    const categoryNote = spec?.category === 'zoo' ? '✨ 特別動物' : '🐾 普通動物';
    showBanner(`${categoryNote}【${animal.name}】— ${animal.summonedBy}！`, false);
  };

  const handleTrashTap = (trash: PastureTrashRecord) => {
    playTap();
    showBanner(
      `🧹 草地上的「${trash.name}」包裝！吃 1 種蔬果清 1 個、運動 1 次清 2 個（堆滿 ${TRASH_PENALTY_THRESHOLD} 個跨日會多耗 1 株菜喔）`,
      save.trashItems.length >= TRASH_PENALTY_THRESHOLD,
    );
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    setMutedState(next);
    if (!next) playTap();
  };

  return (
    <div className="min-h-[100dvh] w-full bg-neutral-800 flex items-center justify-center">
      <main className="relative w-full max-w-[430px] h-[100dvh] bg-[#6c754d] shadow-2xl border-x border-neutral-700 overflow-hidden">
        {/* 滿版 2D 3/4 俯視牧場（支援荒地→萌芽→翠綠三階段演化＋蝴蝶特效） */}
        <FarmCanvas
          animals={save.animals}
          crops={fieldView.displayed}
          trashItems={save.trashItems}
          mapStage={activeMapStage}
          celebrationTick={celebrationTick}
          onZoneTap={handleZoneTap}
          onAnimalTap={handleAnimalTap}
          onTrashTap={handleTrashTap}
        />

        {/* 頂部極簡懸浮狀態列 */}
        <StatusHud
          farmStageLabel={getFarmStageLabel(activeMapStage)}
          currentDay={save.currentDay}
          streakDays={save.streakDays}
          level={save.level}
          exp={save.exp}
          maxExp={getMaxExpForLevel(save.level)}
          todayCalories={save.todayCalories}
          weightKg={save.weightKg}
          cropCount={save.crops.length}
          noVeggieStreak={save.noVeggieStreak}
          unlockedCount={discoveredAnimalIds.size}
          totalCreatures={FARM_CREATURE_CATALOG.length}
          spiritCount={save.spirits.length}
          zombieCount={zombieAnimals.length}
          trashCount={save.trashItems.length}
          coins={save.coins}
          muted={muted}
          onToggleMute={handleToggleMute}
          onOpenEncyclopedia={() => {
            playTap();
            setActiveTab('encyclopedia');
            setDrawerOpen(true);
          }}
          onOpenSpiritSanctuary={() => {
            playTap();
            setActiveTab('encyclopedia');
            setDrawerOpen(true);
          }}
          onOpenZombies={() => {
            playTap();
            setActiveTab('encyclopedia');
            setDrawerOpen(true);
          }}
          onOpenTrashInfo={() => {
            playTap();
            setActiveTab('checkin');
            setDrawerOpen(true);
          }}
        />

        {/* 浮動慶祝／結算提示列 */}
        {!drawerOpen && banner && (
          <div className="pointer-events-none absolute left-3 right-3 bottom-[118px] z-20 flex justify-center">
            <div
              className={`rpg-hud-bar rounded-sm px-3 py-1.5 text-[11px] leading-snug text-center max-w-[96%] ${
                banner.highlight ? 'text-yellow-200 border-yellow-300' : 'text-amber-50'
              }`}
            >
              {banner.text}
            </div>
          </div>
        )}

        {/* 底部可收拉抽屜選單 */}
        <FarmDrawer
          isOpen={drawerOpen}
          activeTab={activeTab}
          currentDay={save.currentDay}
          todayDateStr={todayDateStr}
          ateVeggieToday={save.ateVeggieToday}
          noVeggieStreak={save.noVeggieStreak}
          mapStage={activeMapStage}
          mapPreviewOverride={mapPreviewOverride}
          crops={save.crops}
          trashItems={save.trashItems}
          zombieAnimals={zombieAnimals}
          currentExp={save.exp}
          currentLevel={save.level}
          totalAccumulatedExp={getTotalAccumulatedExp(save.level, save.exp)}
          missingFoods={save.missingFoods}
          isCropRepMode={fieldView.isRepresentativeMode}
          cropSpeciesCount={fieldView.speciesCount}
          discoveredAnimalIds={discoveredAnimalIds}
          livingAnimalIds={livingAnimalIds}
          spirits={save.spirits}
          reviveTokens={save.reviveTokens}
          todayMealLogs={todayMealLogs}
          totalMealLogsCount={save.mealLogs.length}
          memoryContext={memoryContext}
          lastSettlement={save.lastSettlement}
          currentWeight={save.weightKg}
          workoutCount={save.workoutCount}
          onToggleOpen={setDrawerOpen}
          onTabChange={setActiveTab}
          onCommitMeal={handleCommitMeal}
          onDeleteMealLog={handleDeleteMealLog}
          onCommitWeight={handleCommitWeight}
          onCommitWorkout={handleCommitWorkout}
          onReviveSpirit={handleReviveSpirit}
          onCureZombie={handleCureZombie}
          onClearMissingFoods={handleClearMissingFoods}
          onSimulateNextDay={handleSimulateNextDay}
          onSeedTestAnimals={handleSeedTestAnimals}
          onSeedTestCrops15={handleSeedTestCrops15}
          onSeedTestTrash3={handleSeedTestTrash3}
          onTestZombifyOne={handleTestZombifyOne}
          onCycleMapPreview={handleCycleMapPreview}
          onResetTestRanch={handleResetTestRanch}
          onExportSave={() => exportSaveJson(save)}
          onImportSave={handleImportSave}
        />
      </main>
    </div>
  );
}

export default App;
