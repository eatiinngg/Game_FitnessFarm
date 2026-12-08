import type { RanchAnimalEntity } from '../components/FarmCanvas';
import type {
  DaySettlementReport,
  LiveCropRecord,
  PastureTrashRecord,
  SpiritAnimalRecord,
} from './ranchEcology';
import type { EstimatedMealItem } from './mealEstimator';

export const SAVE_STORAGE_KEY = 'defitfarm_save_v1';
export const SAVE_SCHEMA_VERSION = 1;

export interface MealLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  items: EstimatedMealItem[];
  totalCalories: number;
  source: 'gemini' | 'offline';
  encouragement: string;
  summonedNames: string[];
  cropNames: string[];
  droppedTrashNames?: string[];
  cleanedTrashCount?: number;
}

export interface WeightLogEntry {
  date: string; // YYYY-MM-DD
  weightKg: number;
}

export interface MissingFoodRecord {
  name: string;
  category: string;
  count: number;
  lastSeenDate: string; // YYYY-MM-DD
}

export interface DefitFarmSaveData {
  version: number;
  lastActiveDate: string; // YYYY-MM-DD
  lastCheckInDate: string | null;
  streakDays: number;
  currentDay: number;
  level: number;
  exp: number;
  coins: number;
  todayCalories: number;
  weightKg: number | null;
  weightHistory: WeightLogEntry[];
  mealCount: number;
  weightCount: number;
  workoutCount: number;
  /** 運動累積的復活能量（每次運動 +1，普通動物復活需 1 點、特別動物需 2 點） */
  reviveTokens: number;
  reviveCount: number;
  hadProteinToday: boolean;
  ateVeggieToday: boolean;
  noVeggieStreak: number;
  eatenCropIdsToday: string[];
  animals: RanchAnimalEntity[];
  discoveredAnimalIds: string[];
  crops: LiveCropRecord[];
  trashItems: PastureTrashRecord[];
  spirits: SpiritAnimalRecord[];
  mealLogs: MealLogEntry[];
  missingFoods: MissingFoodRecord[];
  lastSettlement: DaySettlementReport | null;
}

export function getLocalDateString(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getLocalTimeString(date = new Date()): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function diffCalendarDays(fromDateStr: string, toDateStr: string): number {
  const [fy, fm, fd] = fromDateStr.split('-').map(Number);
  const [ty, tm, td] = toDateStr.split('-').map(Number);
  if (!fy || !fm || !fd || !ty || !tm || !td) return 0;
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.max(0, Math.round((toUtc - fromUtc) / 86400000));
}

export function createInitialSaveData(today = getLocalDateString()): DefitFarmSaveData {
  return {
    version: SAVE_SCHEMA_VERSION,
    lastActiveDate: today,
    lastCheckInDate: null,
    streakDays: 0,
    currentDay: 1,
    level: 1,
    exp: 0,
    coins: 0,
    todayCalories: 0,
    weightKg: null,
    weightHistory: [],
    mealCount: 0,
    weightCount: 0,
    workoutCount: 0,
    reviveTokens: 0,
    reviveCount: 0,
    hadProteinToday: false,
    ateVeggieToday: false,
    noVeggieStreak: 0,
    eatenCropIdsToday: [],
    animals: [],
    discoveredAnimalIds: [],
    crops: [],
    trashItems: [],
    spirits: [],
    mealLogs: [],
    missingFoods: [],
    lastSettlement: null,
  };
}

function sanitizeSaveData(raw: unknown): DefitFarmSaveData {
  const defaults = createInitialSaveData();
  if (!raw || typeof raw !== 'object') return defaults;
  const obj = raw as Partial<DefitFarmSaveData>;

  return {
    version: SAVE_SCHEMA_VERSION,
    lastActiveDate:
      typeof obj.lastActiveDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.lastActiveDate)
        ? obj.lastActiveDate
        : defaults.lastActiveDate,
    lastCheckInDate:
      typeof obj.lastCheckInDate === 'string' ? obj.lastCheckInDate : null,
    streakDays: typeof obj.streakDays === 'number' && obj.streakDays >= 0 ? obj.streakDays : 0,
    currentDay: typeof obj.currentDay === 'number' && obj.currentDay >= 1 ? obj.currentDay : 1,
    level: typeof obj.level === 'number' && obj.level >= 1 ? obj.level : 1,
    exp: typeof obj.exp === 'number' && obj.exp >= 0 ? obj.exp : 0,
    coins: typeof obj.coins === 'number' && obj.coins >= 0 ? obj.coins : 0,
    todayCalories:
      typeof obj.todayCalories === 'number' && obj.todayCalories >= 0 ? obj.todayCalories : 0,
    weightKg: typeof obj.weightKg === 'number' && obj.weightKg > 0 ? obj.weightKg : null,
    weightHistory: Array.isArray(obj.weightHistory) ? obj.weightHistory.slice(-30) : [],
    mealCount: typeof obj.mealCount === 'number' && obj.mealCount >= 0 ? obj.mealCount : 0,
    weightCount: typeof obj.weightCount === 'number' && obj.weightCount >= 0 ? obj.weightCount : 0,
    workoutCount:
      typeof obj.workoutCount === 'number' && obj.workoutCount >= 0 ? obj.workoutCount : 0,
    reviveTokens:
      typeof obj.reviveTokens === 'number' && obj.reviveTokens >= 0 ? obj.reviveTokens : 0,
    reviveCount:
      typeof obj.reviveCount === 'number' && obj.reviveCount >= 0 ? obj.reviveCount : 0,
    hadProteinToday: Boolean(obj.hadProteinToday),
    ateVeggieToday: Boolean(obj.ateVeggieToday),
    noVeggieStreak:
      typeof obj.noVeggieStreak === 'number' && obj.noVeggieStreak >= 0
        ? obj.noVeggieStreak
        : 0,
    eatenCropIdsToday: Array.isArray(obj.eatenCropIdsToday)
      ? obj.eatenCropIdsToday.filter((s): s is string => typeof s === 'string')
      : [],
    animals: Array.isArray(obj.animals) ? obj.animals : [],
    discoveredAnimalIds: Array.isArray(obj.discoveredAnimalIds)
      ? obj.discoveredAnimalIds.filter((s): s is string => typeof s === 'string')
      : [],
    crops: Array.isArray(obj.crops) ? obj.crops : [],
    trashItems: Array.isArray(obj.trashItems) ? obj.trashItems.slice(0, 12) : [],
    spirits: Array.isArray(obj.spirits) ? obj.spirits : [],
    mealLogs: Array.isArray(obj.mealLogs) ? obj.mealLogs.slice(0, 40) : [],
    missingFoods: Array.isArray(obj.missingFoods) ? obj.missingFoods.slice(0, 80) : [],
    lastSettlement: obj.lastSettlement ?? null,
  };
}

export function loadSaveData(): { data: DefitFarmSaveData; hadExistingSave: boolean } {
  try {
    const rawStr = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!rawStr) {
      return { data: createInitialSaveData(), hadExistingSave: false };
    }
    const parsed = JSON.parse(rawStr);
    return { data: sanitizeSaveData(parsed), hadExistingSave: true };
  } catch {
    return { data: createInitialSaveData(), hadExistingSave: false };
  }
}

export function persistSaveData(data: DefitFarmSaveData): void {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota or privacy mode errors gracefully
  }
}

export function clearSaveData(): void {
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function exportSaveJson(data: DefitFarmSaveData): string {
  return JSON.stringify(data);
}

export function parseImportedSaveJson(jsonText: string): DefitFarmSaveData | null {
  try {
    const parsed = JSON.parse(jsonText.trim());
    if (!parsed || typeof parsed !== 'object') return null;
    return sanitizeSaveData(parsed);
  } catch {
    return null;
  }
}
