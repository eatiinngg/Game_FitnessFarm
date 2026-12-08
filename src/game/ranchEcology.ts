import { CREATURE_BY_ID } from './farmCatalog';
import type { PlantedCropEntity, RanchAnimalEntity } from '../components/FarmCanvas';

export interface LiveCropRecord extends PlantedCropEntity {
  /** 已經歷過的天數（剛種下為 0，滿 3 天壽命自然消失） */
  ageDays: number;
  plantedOnDay: number;
}

export interface SpiritAnimalRecord {
  id: string;
  creatureId: string;
  name: string;
  sprite: string;
  category: 'food' | 'zoo';
  departedOnDay: number;
  reason: string;
}

export interface PastureTrashRecord {
  id: string;
  junkId: string;
  name: string;
  sprite: string;
  droppedOnDay: number;
  /** Normalized pasture coordinate (0..1) */
  nx: number;
  ny: number;
}

export interface DaySettlementReport {
  fromDay: number;
  toDay: number;
  ateVeggieYesterday: boolean;
  noVeggieStreakAfter: number;
  randomConsumedCropName: string | null;
  trashCountAtSettlement?: number;
  trashExtraConsumedCropName?: string | null;
  zombifiedAnimalName?: string | null;
  zombifiedByTrashName?: string | null;
  expiredCropNames: string[];
  remainingCropsCount: number;
  departedAnimal: SpiritAnimalRecord | null;
  warningText: string | null;
}

export const MAX_FIELD_SLOTS = 12;
export const CROP_MAX_LIFESPAN_DAYS = 3;
export const MAX_PASTURE_TRASH = 12;
export const TRASH_PENALTY_THRESHOLD = 3;

// === 負片殭屍動物（方案 1 平衡數值） ===
export const ZOMBIE_INSTANT_CHANCE = 0.2; // 吃垃圾食物當下 20% 機率被動物偷吃變殭屍
export const ZOMBIE_DAILY_PER_TRASH_CHANCE = 0.15; // 跨日每留 1 包垃圾 +15% 機率
export const ZOMBIE_DAILY_MAX_CHANCE = 0.5; // 跨日最高 50%（每天最多只會變 1 隻）
export const ZOMBIE_CURE_EXP_ORDINARY = 40; // 拯救普通動物所需 EXP（絕不降級）
export const ZOMBIE_CURE_EXP_SPECIAL = 80; // 拯救特別動物所需 EXP（絕不降級）

export function getZombieCureCost(creatureId: string): number {
  const spec = CREATURE_BY_ID[creatureId];
  return spec?.category === 'zoo' ? ZOMBIE_CURE_EXP_SPECIAL : ZOMBIE_CURE_EXP_ORDINARY;
}

export function tryZombifyOneAnimal(
  animals: RanchAnimalEntity[],
  eatenTrashName: string,
  dayNumber: number,
): { nextAnimals: RanchAnimalEntity[]; victim: RanchAnimalEntity | null } {
  const healthyIndices: number[] = [];
  animals.forEach((a, idx) => {
    if (!a.isZombie) healthyIndices.push(idx);
  });
  if (healthyIndices.length === 0) {
    return { nextAnimals: animals, victim: null };
  }
  const pickIdx = healthyIndices[Math.floor(Math.random() * healthyIndices.length)];
  const target = animals[pickIdx];
  const updatedVictim: RanchAnimalEntity = {
    ...target,
    isZombie: true,
    zombieReason: `偷吃了「${eatenTrashName}」`,
    zombifiedOnDay: dayNumber,
  };
  const nextAnimals = [...animals];
  nextAnimals[pickIdx] = updatedVictim;
  return { nextAnimals, victim: updatedVictim };
}

export function pickPastureTrashPoint(existing: PastureTrashRecord[]): { nx: number; ny: number } {
  for (let tries = 0; tries < 20; tries++) {
    const nx = 0.2 + Math.random() * 0.62;
    const ny = 0.39 + Math.random() * 0.37;
    const inField = nx < 0.35 && ny > 0.41 && ny < 0.6;
    const inPond = nx > 0.64 && ny > 0.4 && ny < 0.61;
    if (inField || inPond) continue;
    const tooClose = existing.some((t) => Math.hypot(t.nx - nx, t.ny - ny) < 0.085);
    if (!tooClose) return { nx, ny };
  }
  return {
    nx: 0.38 + Math.random() * 0.26,
    ny: 0.62 + Math.random() * 0.14,
  };
}

/**
 * 決定左側 12 格農田要畫哪些作物：
 * - 若田裡總株數 <= 12：每一株都直接畫出來
 * - 若田裡總株數 > 12：切換「代表制」，每種現存蔬菜各只擺 1 顆當代表（最多 12 種）
 */
export function selectDisplayedFieldCrops(crops: LiveCropRecord[]): {
  displayed: LiveCropRecord[];
  isRepresentativeMode: boolean;
  speciesCount: number;
} {
  const uniqueBySpecies = new Map<string, LiveCropRecord>();
  for (const crop of crops) {
    uniqueBySpecies.set(crop.cropId, crop);
  }

  if (crops.length <= MAX_FIELD_SLOTS) {
    return {
      displayed: crops,
      isRepresentativeMode: false,
      speciesCount: uniqueBySpecies.size,
    };
  }

  // Representative mode: 1 crop per distinct veggie/fruit species (capped at 12 slots)
  const reps = Array.from(uniqueBySpecies.values()).slice(-MAX_FIELD_SLOTS);
  return {
    displayed: reps,
    isRepresentativeMode: true,
    speciesCount: uniqueBySpecies.size,
  };
}

function pickRandomIndex(length: number): number {
  return Math.floor(Math.random() * length);
}

/**
 * 執行「跨日結算（模擬過一天 / 真正換日共用）」：
 * 1. 更新連續沒吃菜天數：昨天有吃菜 -> 歸 0；沒吃菜 -> +1
 * 2. 檢查開飯前田裡是否有菜 (hadVeggieBeforeFeed)
 * 3. 蔬菜代謝：
 *    - 若田裡有菜，隨機讓 1 株消失（供牧場食用）
 *    - 其餘存活蔬菜年齡 +1，凡滿 3 天壽命者一併消失
 * 4. 輕量處罰（一天最多只會少 1 隻動物）：
 *    - 若連續 3 天沒吃菜（健康大忌）：優先隨機讓 1 隻特別動物進入生靈區（無特別動物則退而由普通動物遞補）
 *    - 否則若開飯前田裡已是 0 株菜：隨機讓 1 隻普通動物進入生靈區
 */
export function settleNextDay(input: {
  currentDay: number;
  ateVeggieToday: boolean;
  noVeggieStreak: number;
  animals: RanchAnimalEntity[];
  crops: LiveCropRecord[];
  trashCount?: number;
  trashItems?: PastureTrashRecord[];
}): {
  nextDay: number;
  nextNoVeggieStreak: number;
  nextAnimals: RanchAnimalEntity[];
  nextCrops: LiveCropRecord[];
  nextTrashItems: PastureTrashRecord[];
  newSpirit: SpiritAnimalRecord | null;
  newZombie: RanchAnimalEntity | null;
  report: DaySettlementReport;
} {
  const nextDay = input.currentDay + 1;
  const nextNoVeggieStreak = input.ateVeggieToday ? 0 : input.noVeggieStreak + 1;
  const hadVeggieBeforeFeed = input.crops.length > 0;
  let workingTrash = input.trashItems ? [...input.trashItems] : [];
  const trashCount = Math.max(0, input.trashItems ? workingTrash.length : (input.trashCount ?? 0));

  // Step 1: Daily random crop consumption (1 random crop eaten per day if any exist)
  const workingCrops = [...input.crops];
  let randomConsumedCropName: string | null = null;
  if (workingCrops.length > 0) {
    const rmIdx = pickRandomIndex(workingCrops.length);
    const [removed] = workingCrops.splice(rmIdx, 1);
    randomConsumedCropName = removed.name;
  }

  // Step 1b (Option A Junk Food Gentle Rule): If >= 3 trash items remain on pasture, consume 1 extra veggie
  let trashExtraConsumedCropName: string | null = null;
  if (trashCount >= TRASH_PENALTY_THRESHOLD && workingCrops.length > 0) {
    const extraIdx = pickRandomIndex(workingCrops.length);
    const [extraRemoved] = workingCrops.splice(extraIdx, 1);
    trashExtraConsumedCropName = extraRemoved.name;
  }

  // Step 2: Age remaining crops +1 day, expire any that hit lifespan (3 days)
  const expiredCropNames: string[] = [];
  const nextCrops: LiveCropRecord[] = [];
  for (const crop of workingCrops) {
    const nextAge = crop.ageDays + 1;
    if (nextAge >= CROP_MAX_LIFESPAN_DAYS) {
      expiredCropNames.push(crop.name);
    } else {
      nextCrops.push({ ...crop, ageDays: nextAge });
    }
  }

  // Step 3: Gentle penalty — at most 1 animal leaves per day!
  const nextAnimals = [...input.animals];
  let newSpirit: SpiritAnimalRecord | null = null;

  const isThreeDayNoVeggie = nextNoVeggieStreak >= 3;
  const isFieldEmptyAtMealtime = !hadVeggieBeforeFeed;

  if (nextAnimals.length > 0 && (isThreeDayNoVeggie || isFieldEmptyAtMealtime)) {
    const specialIndices: number[] = [];
    const ordinaryIndices: number[] = [];

    nextAnimals.forEach((a, idx) => {
      const spec = CREATURE_BY_ID[a.creatureId];
      if (spec?.category === 'zoo') {
        specialIndices.push(idx);
      } else {
        ordinaryIndices.push(idx);
      }
    });

    let victimIdx: number | null = null;
    let reason = '';

    if (isThreeDayNoVeggie && specialIndices.length > 0) {
      // Health taboo: 3 consecutive days without veggies -> 1 random special animal goes to Spirit Sanctuary
      victimIdx = specialIndices[pickRandomIndex(specialIndices.length)];
      reason = `第 ${nextDay} 天・連續 ${nextNoVeggieStreak} 天沒吃菜`;
    } else if (isFieldEmptyAtMealtime && ordinaryIndices.length > 0) {
      // Empty field -> 1 random ordinary (food) animal goes to Spirit Sanctuary
      victimIdx = ordinaryIndices[pickRandomIndex(ordinaryIndices.length)];
      reason = `第 ${nextDay} 天・田裡沒菜了`;
    } else if (isThreeDayNoVeggie && ordinaryIndices.length > 0) {
      // Fallback if 3 days no veggie and no special animal exists yet
      victimIdx = ordinaryIndices[pickRandomIndex(ordinaryIndices.length)];
      reason = `第 ${nextDay} 天・連續 ${nextNoVeggieStreak} 天沒吃菜`;
    }

    if (victimIdx !== null) {
      const [victim] = nextAnimals.splice(victimIdx, 1);
      const spec = CREATURE_BY_ID[victim.creatureId];
      newSpirit = {
        id: `spirit-${victim.instanceId}`,
        creatureId: victim.creatureId,
        name: victim.name,
        sprite: victim.sprite,
        category: spec?.category ?? 'food',
        departedOnDay: nextDay,
        reason,
      };
    }
  }

  // Step 4 (Plan 1 Zombie Ecology): If trash remains overnight, up to 1 healthy animal may sneak-eat 1 bag & turn negative-zombie!
  let finalAnimals = nextAnimals;
  let newZombie: RanchAnimalEntity | null = null;
  let zombifiedByTrashName: string | null = null;

  if (trashCount > 0 && finalAnimals.some((a) => !a.isZombie)) {
    const zombieChance = Math.min(ZOMBIE_DAILY_MAX_CHANCE, trashCount * ZOMBIE_DAILY_PER_TRASH_CHANCE);
    if (Math.random() < zombieChance) {
      let eatenName = '草地零食包裝';
      if (workingTrash.length > 0) {
        const trashIdx = pickRandomIndex(workingTrash.length);
        const [eatenTrash] = workingTrash.splice(trashIdx, 1);
        eatenName = eatenTrash.name;
      }
      const zRes = tryZombifyOneAnimal(finalAnimals, eatenName, nextDay);
      if (zRes.victim) {
        finalAnimals = zRes.nextAnimals;
        newZombie = zRes.victim;
        zombifiedByTrashName = eatenName;
      }
    }
  }

  let warningText: string | null = null;
  if (newZombie) {
    warningText = `🧟 半夜【${newZombie.name}】偷吃了草地上的「${zombifiedByTrashName}」變成負片殭屍！花一點 EXP 就能拯救牠！`;
  } else if (nextNoVeggieStreak === 2) {
    warningText = '⚠️ 已連續 2 天沒吃菜囉！明天再沒吃菜，特別動物就會餓肚子進入生靈區！';
  } else if (trashCount >= TRASH_PENALTY_THRESHOLD) {
    warningText = `🧹 草地上有 ${trashCount} 個零食包裝，跨日多耗了 1 株菜！吃蔬果或運動就能大掃除喔！`;
  } else if (nextCrops.length === 0 && finalAnimals.length > 0) {
    warningText = '⚠️ 田裡目前是空的（0 株菜），記得吃點蔬菜水果補糧喔！';
  }

  const report: DaySettlementReport = {
    fromDay: input.currentDay,
    toDay: nextDay,
    ateVeggieYesterday: input.ateVeggieToday,
    noVeggieStreakAfter: nextNoVeggieStreak,
    randomConsumedCropName,
    trashCountAtSettlement: trashCount,
    trashExtraConsumedCropName,
    zombifiedAnimalName: newZombie?.name ?? null,
    zombifiedByTrashName,
    expiredCropNames,
    remainingCropsCount: nextCrops.length,
    departedAnimal: newSpirit,
    warningText,
  };

  return {
    nextDay,
    nextNoVeggieStreak,
    nextAnimals: finalAnimals,
    nextCrops,
    nextTrashItems: workingTrash,
    newSpirit,
    newZombie,
    report,
  };
}
