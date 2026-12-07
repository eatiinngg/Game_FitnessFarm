import { CROP_CATALOG, type ProteinTag } from './farmCatalog';

export interface EstimatedMealItem {
  name: string;
  portion: string;
  calories: number;
}

export interface MealMemoryContext {
  todayCalories: number;
  todayMealNames: string[];
  frequentFoods: string[];
  currentWeight: number | null;
  cropCount: number;
  noVeggieStreak: number;
}

export interface MealEstimateResult {
  source: 'gemini' | 'offline';
  viaCloudProxy?: boolean;
  modelUsed?: string;
  usedMemory?: boolean;
  items: EstimatedMealItem[];
  totalCalories: number;
  proteinTags: ProteinTag[];
  cropIds: string[];
  encouragement: string;
  fallbackNote?: string;
}

export interface CloudProxyStatus {
  available: boolean;
  configured: boolean;
  provider?: string;
}

let cachedCloudStatus: CloudProxyStatus | null = null;

export async function checkCloudProxyStatus(forceRefresh = false): Promise<CloudProxyStatus> {
  if (cachedCloudStatus && !forceRefresh) return cachedCloudStatus;
  try {
    const res = await fetchWithTimeout('/api/estimate-meal', { method: 'GET' }, 4000);
    if (!res.ok) {
      cachedCloudStatus = { available: false, configured: false };
      return cachedCloudStatus;
    }
    const contentType = res.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      cachedCloudStatus = { available: false, configured: false };
      return cachedCloudStatus;
    }
    const data = (await res.json()) as { ok?: boolean; configured?: boolean; provider?: string };
    cachedCloudStatus = {
      available: Boolean(data.ok),
      configured: Boolean(data.configured),
      provider: data.provider,
    };
    return cachedCloudStatus;
  } catch {
    cachedCloudStatus = { available: false, configured: false };
    return cachedCloudStatus;
  }
}

export interface QuickFoodPreset {
  id: string;
  label: string;
  icon: string;
  portion: string;
  calories: number;
  proteinTag?: ProteinTag;
  cropId?: string;
}

export const QUICK_FOOD_PRESETS: QuickFoodPreset[] = [
  {
    id: 'chicken-breast',
    label: '舒肥雞胸肉',
    icon: '/assets/foods/chicken-breast.png',
    portion: '1 份 (120g)',
    calories: 165,
    proteinTag: 'poultry',
  },
  {
    id: 'tea-egg',
    label: '茶葉蛋',
    icon: '/assets/foods/tea-egg.png',
    portion: '1 顆',
    calories: 75,
    proteinTag: 'poultry',
  },
  {
    id: 'salmon-fillet',
    label: '烤鮭魚',
    icon: '/assets/foods/salmon-fillet.png',
    portion: '1 片',
    calories: 240,
    proteinTag: 'seafood',
  },
  {
    id: 'pork-chop',
    label: '烤豬里肌',
    icon: '/assets/foods/pork-chop.png',
    portion: '1 份',
    calories: 210,
    proteinTag: 'pork',
  },
  {
    id: 'greek-yogurt',
    label: '希臘優格',
    icon: '/assets/foods/greek-yogurt.png',
    portion: '1 杯',
    calories: 130,
    proteinTag: 'beef_dairy',
  },
  {
    id: 'soy-milk',
    label: '無糖豆漿',
    icon: '/assets/foods/soy-milk.png',
    portion: '1 杯 (350ml)',
    calories: 110,
    proteinTag: 'plant_protein',
  },
  {
    id: 'broccoli',
    label: '燙花椰菜',
    icon: '/assets/crops/broccoli.png',
    portion: '1 份',
    calories: 55,
    cropId: 'broccoli',
  },
  {
    id: 'sweet-potato',
    label: '烤地瓜',
    icon: '/assets/crops/sweet-potato.png',
    portion: '1 條 (中型)',
    calories: 180,
    cropId: 'sweet-potato',
  },
  {
    id: 'red-apple',
    label: '蘋果',
    icon: '/assets/fruits/red-apple.png',
    portion: '1 顆',
    calories: 95,
    cropId: 'red-apple',
  },
  {
    id: 'guava',
    label: '芭樂',
    icon: '/assets/fruits/guava.png',
    portion: '1 顆',
    calories: 80,
    cropId: 'guava',
  },
];

interface LexiconEntry {
  keywords: string[];
  name: string;
  portion: string;
  calories: number;
  proteinTag?: ProteinTag;
  cropId?: string;
}

const TAIWAN_FOOD_LEXICON: LexiconEntry[] = [
  // 禽肉與蛋
  { keywords: ['雞胸', '舒肥雞', '雞肉沙拉'], name: '雞胸肉', portion: '1 份', calories: 165, proteinTag: 'poultry' },
  { keywords: ['雞腿', '烤雞腿', '去皮雞腿'], name: '烤雞腿', portion: '1 支', calories: 250, proteinTag: 'poultry' },
  { keywords: ['雞肉', '雞肉飯', '雞絲'], name: '雞肉料理', portion: '1 份', calories: 220, proteinTag: 'poultry' },
  { keywords: ['水煮蛋', '白煮蛋'], name: '水煮蛋', portion: '1 顆', calories: 72, proteinTag: 'poultry' },
  { keywords: ['茶葉蛋'], name: '茶葉蛋', portion: '1 顆', calories: 75, proteinTag: 'poultry' },
  { keywords: ['荷包蛋', '太陽蛋', '煎蛋'], name: '荷包蛋', portion: '1 顆', calories: 110, proteinTag: 'poultry' },
  { keywords: ['溏心蛋', '溫泉蛋', '半熟蛋', '蒸蛋'], name: '溏心蛋／溫泉蛋', portion: '1 顆', calories: 78, proteinTag: 'poultry' },
  { keywords: ['蛋'], name: '雞蛋', portion: '1 顆', calories: 75, proteinTag: 'poultry' },

  // 豬肉
  { keywords: ['豬里肌', '里肌肉', '松阪豬', '瘦豬肉', '蒜泥白肉'], name: '瘦豬肉／里肌', portion: '1 份', calories: 210, proteinTag: 'pork' },
  { keywords: ['排骨便當', '排骨飯'], name: '排骨便當', portion: '1 份', calories: 780, proteinTag: 'pork' },
  { keywords: ['滷肉飯', '控肉飯'], name: '滷肉飯', portion: '1 碗', calories: 480, proteinTag: 'pork' },
  { keywords: ['豬排', '豬肉'], name: '豬肉料理', portion: '1 份', calories: 260, proteinTag: 'pork' },

  // 牛肉與乳製品
  { keywords: ['牛排', '嫩肩牛', '板腱牛'], name: '香煎牛排', portion: '1 份', calories: 290, proteinTag: 'beef_dairy' },
  { keywords: ['牛肉麵'], name: '牛肉麵', portion: '1 碗', calories: 620, proteinTag: 'beef_dairy' },
  { keywords: ['牛肉', '牛五花', '牛腱'], name: '牛肉料理', portion: '1 份', calories: 240, proteinTag: 'beef_dairy' },
  { keywords: ['希臘優格', '無糖優格', '優格'], name: '希臘優格', portion: '1 杯', calories: 130, proteinTag: 'beef_dairy' },
  { keywords: ['鮮奶', '牛奶', '拿鐵'], name: '鮮奶／拿鐵', portion: '1 杯', calories: 160, proteinTag: 'beef_dairy' },
  { keywords: ['起司', '乳酪'], name: '起司', portion: '1 份', calories: 100, proteinTag: 'beef_dairy' },
  { keywords: ['乳清', '高蛋白', '蛋白粉'], name: '高蛋白飲', portion: '1 杯', calories: 130, proteinTag: 'beef_dairy' },

  // 魚類與海鮮
  { keywords: ['鮭魚'], name: '烤鮭魚', portion: '1 片', calories: 240, proteinTag: 'seafood' },
  { keywords: ['鯖魚'], name: '烤鯖魚', portion: '1 片', calories: 260, proteinTag: 'seafood' },
  { keywords: ['鮪魚', '鯛魚', '鱸魚', '魚排', '魚肉', '生魚片'], name: '鮮魚料理', portion: '1 份', calories: 190, proteinTag: 'seafood' },
  { keywords: ['蝦', '透抽', '花枝', '蛤蜊', '海鮮'], name: '海鮮料理', portion: '1 份', calories: 150, proteinTag: 'seafood' },

  // 植物蛋白
  { keywords: ['毛豆'], name: '毛豆', portion: '1 份', calories: 115, proteinTag: 'plant_protein' },
  { keywords: ['板豆腐', '嫩豆腐', '豆腐', '豆干'], name: '豆腐／豆製品', portion: '1 份', calories: 110, proteinTag: 'plant_protein' },
  { keywords: ['無糖豆漿', '豆漿'], name: '無糖豆漿', portion: '1 杯', calories: 110, proteinTag: 'plant_protein' },
  { keywords: ['鷹嘴豆'], name: '鷹嘴豆', portion: '1 份', calories: 145, proteinTag: 'plant_protein' },
  { keywords: ['納豆'], name: '納豆', portion: '1 盒', calories: 100, proteinTag: 'plant_protein' },

  // 蔬菜農作物
  { keywords: ['花椰菜', '青花菜'], name: '綠花椰菜', portion: '1 份', calories: 55, cropId: 'broccoli' },
  { keywords: ['青江菜'], name: '青江菜', portion: '1 份', calories: 35, cropId: 'bok-choy' },
  { keywords: ['生菜', '沙拉', '萵苣', '溫沙拉'], name: '生菜沙拉', portion: '1 碗', calories: 85, cropId: 'lettuce' },
  { keywords: ['大白菜', '白菜'], name: '大白菜', portion: '1 份', calories: 35, cropId: 'napa-cabbage' },
  { keywords: ['菠菜'], name: '菠菜', portion: '1 份', calories: 40, cropId: 'spinach' },
  { keywords: ['高麗菜', '燙青菜', '炒青菜', '青菜', '蔬菜'], name: '高麗菜／時蔬', portion: '1 份', calories: 55, cropId: 'cabbage' },
  { keywords: ['玉米筍'], name: '玉米筍', portion: '1 份', calories: 45, cropId: 'baby-corn' },
  { keywords: ['蘆筍'], name: '蘆筍', portion: '1 份', calories: 40, cropId: 'asparagus' },
  { keywords: ['四季豆'], name: '四季豆', portion: '1 份', calories: 50, cropId: 'green-beans' },
  { keywords: ['地瓜', '番薯', '烤地瓜'], name: '地瓜', portion: '1 條', calories: 180, cropId: 'sweet-potato' },
  { keywords: ['南瓜'], name: '南瓜', portion: '1 份', calories: 95, cropId: 'pumpkin' },
  { keywords: ['白蘿蔔', '菜頭'], name: '白蘿蔔', portion: '1 份', calories: 35, cropId: 'daikon' },
  { keywords: ['紅蘿蔔', '胡蘿蔔'], name: '紅蘿蔔', portion: '1 份', calories: 45, cropId: 'carrot' },
  { keywords: ['小番茄', '聖女番茄'], name: '小番茄', portion: '1 份', calories: 45, cropId: 'cherry-tomatoes' },
  { keywords: ['番茄', '牛番茄'], name: '番茄', portion: '1 顆', calories: 35, cropId: 'tomato' },
  { keywords: ['小黃瓜', '黃瓜'], name: '小黃瓜', portion: '1 條', calories: 25, cropId: 'cucumber' },
  { keywords: ['甜椒', '彩椒', '黃椒'], name: '黃甜椒', portion: '1 份', calories: 40, cropId: 'yellow-pepper' },
  { keywords: ['金針菇'], name: '金針菇', portion: '1 份', calories: 40, cropId: 'enoki' },
  { keywords: ['杏鮑菇'], name: '杏鮑菇', portion: '1 份', calories: 50, cropId: 'king-oyster' },
  { keywords: ['香菇', '菇'], name: '香菇', portion: '1 份', calories: 45, cropId: 'shiitake' },

  // 水果農作物
  { keywords: ['草莓'], name: '草莓', portion: '1 份', calories: 60, cropId: 'strawberry' },
  { keywords: ['蘋果'], name: '蘋果', portion: '1 顆', calories: 95, cropId: 'red-apple' },
  { keywords: ['藍莓'], name: '藍莓', portion: '1 份', calories: 65, cropId: 'blueberry' },
  { keywords: ['奇異果'], name: '奇異果', portion: '1 顆', calories: 60, cropId: 'kiwi-fruit' },
  { keywords: ['芭樂'], name: '芭樂', portion: '1 顆', calories: 80, cropId: 'guava' },
  { keywords: ['葡萄柚'], name: '葡萄柚', portion: '半顆', calories: 55, cropId: 'grapefruit' },
  { keywords: ['水梨', '梨子'], name: '水梨', portion: '1 顆', calories: 95, cropId: 'pear' },
  { keywords: ['木瓜'], name: '木瓜', portion: '1 份', calories: 75, cropId: 'papaya' },
  { keywords: ['酪梨'], name: '酪梨', portion: '半顆', calories: 160, cropId: 'avocado' },
  { keywords: ['香蕉'], name: '香蕉', portion: '1 根', calories: 105, cropId: 'banana' },
  { keywords: ['橘子', '柑橘', '柳丁'], name: '橘子', portion: '1 顆', calories: 65, cropId: 'tangerine' },
  { keywords: ['水蜜桃', '桃子'], name: '水蜜桃', portion: '1 顆', calories: 70, cropId: 'peach' },
  { keywords: ['西瓜'], name: '西瓜', portion: '1 片', calories: 85, cropId: 'watermelon' },
  { keywords: ['鳳梨'], name: '鳳梨', portion: '1 份', calories: 80, cropId: 'pineapple' },
  { keywords: ['葡萄'], name: '葡萄', portion: '1 串', calories: 95, cropId: 'grapes' },
  { keywords: ['櫻桃'], name: '櫻桃', portion: '1 份', calories: 70, cropId: 'cherries' },
  { keywords: ['芒果'], name: '芒果', portion: '1 份', calories: 110, cropId: 'mango' },
  { keywords: ['火龍果'], name: '火龍果', portion: '半顆', calories: 90, cropId: 'dragon-fruit' },

  // 常見主食與點心（零懲罰、誠實紀錄！）
  { keywords: ['白飯', '米飯', '糙米飯', '五穀飯'], name: '米飯', portion: '1 碗', calories: 280 },
  { keywords: ['飯糰', '御飯糰'], name: '超商飯糰', portion: '1 個', calories: 220 },
  { keywords: ['吐司', '麵包', '貝果'], name: '麵包／吐司', portion: '1 份', calories: 240 },
  { keywords: ['燕麥', '麥片'], name: '燕麥片', portion: '1 碗', calories: 190 },
  { keywords: ['水餃'], name: '水餃', portion: '8 顆', calories: 420 },
  { keywords: ['無糖綠', '無糖紅茶', '黑咖啡', '美式'], name: '無糖茶／美式咖啡', portion: '1 杯', calories: 5 },
  { keywords: ['珍奶', '珍珠奶茶', '奶茶'], name: '珍珠奶茶', portion: '1 杯', calories: 520 },
  { keywords: ['鹽酥雞', '炸雞', '雞排'], name: '炸雞／鹽酥雞', portion: '1 份', calories: 560 },
  { keywords: ['便當'], name: '外食便當', portion: '1 份', calories: 720 },
];

const GEMINI_KEY_STORAGE = 'defitfarm_gemini_api_key';

export function getStoredGeminiKey(): string {
  try {
    return localStorage.getItem(GEMINI_KEY_STORAGE)?.trim() ?? '';
  } catch {
    return '';
  }
}

export function setStoredGeminiKey(key: string): void {
  cachedModelId = null;
  try {
    const trimmed = key.trim();
    if (trimmed) {
      localStorage.setItem(GEMINI_KEY_STORAGE, trimmed);
    } else {
      localStorage.removeItem(GEMINI_KEY_STORAGE);
    }
  } catch {
    // Ignore storage errors
  }
}

function detectMultiplier(segment: string): { mult: number; prefix: string } {
  if (/半(碗|顆|份|條|杯|片|個)/.test(segment)) return { mult: 0.5, prefix: '半份 ' };
  const numMatch = segment.match(/([2-5]|兩|二|三)\s*(顆|份|片|條|杯|支|碗|個)/);
  if (numMatch) {
    const raw = numMatch[1];
    const map: Record<string, number> = { 兩: 2, 二: 2, 三: 3 };
    const mult = map[raw] ?? Number(raw);
    return { mult, prefix: `${mult} 份 ` };
  }
  return { mult: 1, prefix: '' };
}

export function estimateMealOffline(text: string): MealEstimateResult {
  const cleaned = text.trim();
  const segments = cleaned
    .split(/[+＋,，、\n/]+|(?:\s+)|(?:和|跟|配|加)/)
    .map((s) => s.trim())
    .filter(Boolean);

  const items: EstimatedMealItem[] = [];
  const proteinSet = new Set<ProteinTag>();
  const cropSet = new Set<string>();

  for (const seg of segments) {
    const { mult, prefix } = detectMultiplier(seg);
    let matchedInSeg = false;
    for (const entry of TAIWAN_FOOD_LEXICON) {
      if (entry.keywords.some((kw) => seg.includes(kw))) {
        const calories = Math.round(entry.calories * mult);
        items.push({
          name: entry.name,
          portion: prefix ? `${prefix.trim()} (${entry.portion})` : entry.portion,
          calories,
        });
        if (entry.proteinTag) proteinSet.add(entry.proteinTag);
        if (entry.cropId) cropSet.add(entry.cropId);
        matchedInSeg = true;
        break;
      }
    }
    if (!matchedInSeg && seg.length > 0) {
      // Check whole phrase fallback lightly or record as custom meal
      items.push({
        name: seg,
        portion: '1 份（估算）',
        calories: 250,
      });
    }
  }

  if (items.length === 0) {
    items.push({ name: cleaned || '美味餐點', portion: '1 份', calories: 300 });
  }

  const totalCalories = items.reduce((sum, it) => sum + it.calories, 0);
  const proteinTags = Array.from(proteinSet);
  const cropIds = Array.from(cropSet);

  let encouragement = '誠實記錄每一餐就是最棒的開始，牧場又充滿元氣了！';
  if (proteinTags.length > 0 && cropIds.length > 0) {
    encouragement = '太讚了！優質蛋白加上新鮮蔬果，動物夥伴和農田同時開心成長！';
  } else if (proteinTags.length > 0) {
    encouragement = '補充滿滿優質蛋白質，牧場迎來了新的動物夥伴一起散步！';
  } else if (cropIds.length > 0) {
    encouragement = '清爽又健康的蔬果！左側農田立刻長出新鮮作物囉！';
  } else if (totalCalories >= 500) {
    encouragement = '偶爾享受豐盛美食也很開心！絕不扣血，明天繼續一起輕鬆照顧牧場～';
  }

  return {
    source: 'offline',
    items,
    totalCalories,
    proteinTags,
    cropIds,
    encouragement,
  };
}

/** Compress an uploaded/captured iPhone photo to a lightweight base64 JPEG (max 768px) */
export function compressImageToBase64(file: File, maxDim = 768): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        const base64 = dataUrl.split(',')[1] ?? '';
        resolve({ base64, mimeType: 'image/jpeg' });
      };
      img.onerror = () => reject(new Error('無法讀取圖片'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('檔案讀取失敗'));
    reader.readAsDataURL(file);
  });
}

const VALID_PROTEIN_TAGS = new Set<ProteinTag>([
  'poultry',
  'pork',
  'beef_dairy',
  'seafood',
  'plant_protein',
]);
const VALID_CROP_IDS = new Set<string>(CROP_CATALOG.map((c) => c.id));

let cachedModelId: string | null = null;

interface GeminiModelInfo {
  name?: string;
  supportedGenerationMethods?: string[];
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit | undefined,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(`連線逾時（超過 ${Math.round(timeoutMs / 1000)} 秒未回應）`);
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
  }
}

async function extractErrorDetail(res: Response): Promise<string> {
  let detail = `HTTP ${res.status}`;
  try {
    const errJson = (await res.json()) as { error?: { message?: string } };
    if (errJson?.error?.message) detail = `${detail}: ${errJson.error.message}`;
  } catch {
    // ignore
  }
  return detail;
}

async function discoverFlashModels(key: string): Promise<string[]> {
  const res = await fetchWithTimeout(
    `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`,
    undefined,
    10000,
  );
  if (!res.ok) {
    throw new Error(await extractErrorDetail(res));
  }
  const data = (await res.json()) as { models?: GeminiModelInfo[] };
  const models = (data.models ?? [])
    .filter((m) => m.supportedGenerationMethods?.includes('generateContent'))
    .map((m) => (m.name ?? '').replace(/^models\//, ''))
    .filter(
      (id) =>
        id.startsWith('gemini-') &&
        !/(tts|image|audio|embedding|robotics|computer-use|thinking|vision-only|deep-research|pro)/i.test(
          id,
        ),
    );

  // Rank fastest low-latency models first: flash-lite-latest -> stable flash-lite -> flash-latest -> stable flash -> any flash
  const ordered: string[] = [];
  const pushUnique = (id?: string) => {
    if (id && !ordered.includes(id)) ordered.push(id);
  };

  pushUnique(models.find((id) => id === 'gemini-flash-lite-latest'));
  for (const id of models.filter((m) => /flash-lite/i.test(m) && !/preview|exp/i.test(m)).sort().reverse()) {
    pushUnique(id);
  }
  for (const id of models.filter((m) => /flash-lite/i.test(m)).sort().reverse()) {
    pushUnique(id);
  }
  pushUnique(models.find((id) => id === 'gemini-flash-latest'));
  for (const id of models.filter((m) => /flash/i.test(m) && !/preview|exp/i.test(m)).sort().reverse()) {
    pushUnique(id);
  }
  for (const id of models.sort().reverse()) {
    pushUnique(id);
  }

  if (ordered.length === 0) {
    throw new Error('找不到可用的 Gemini Flash 生成模型');
  }
  return ordered;
}

async function callGenerateContent(
  key: string,
  modelId: string,
  parts: Array<{ text?: string; inline_data?: { mime_type: string; data: string } }>,
  options?: { thinkingMode?: 'minimal' | 'none'; timeoutMs?: number },
): Promise<Response> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(key)}`;
  const generationConfig: Record<string, unknown> = {
    responseMimeType: 'application/json',
    temperature: 0.2,
    maxOutputTokens: 1024,
  };
  if (options?.thinkingMode === 'minimal') {
    generationConfig.thinkingConfig = { thinkingLevel: 'MINIMAL' };
  }
  return fetchWithTimeout(
    endpoint,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig,
      }),
    },
    options?.timeoutMs ?? 25000,
  );
}

async function generateWithAutoFallback(
  key: string,
  parts: Array<{ text?: string; inline_data?: { mime_type: string; data: string } }>,
  timeoutMs = 25000,
): Promise<{ response: Response; modelId: string }> {
  // Always discover the fastest available flash-lite/flash model on first run
  let candidates: string[] = [];
  if (cachedModelId) {
    candidates = [cachedModelId];
  } else {
    try {
      candidates = await discoverFlashModels(key);
    } catch {
      candidates = ['gemini-flash-lite-latest', 'gemini-flash-latest'];
    }
  }

  let lastResponse: Response | null = null;
  let lastModel = candidates[0] ?? 'gemini-flash-lite-latest';

  for (const modelId of candidates.slice(0, 3)) {
    lastModel = modelId;
    let response = await callGenerateContent(key, modelId, parts, {
      thinkingMode: 'minimal',
      timeoutMs,
    });

    // Older models that don't support thinkingLevel return 400 -> retry without thinkingConfig
    if (response.status === 400) {
      const cloneText = await response.clone().text();
      if (/thinking/i.test(cloneText)) {
        response = await callGenerateContent(key, modelId, parts, {
          thinkingMode: 'none',
          timeoutMs,
        });
      }
    }

    lastResponse = response;
    if (response.ok) {
      cachedModelId = modelId;
      return { response, modelId };
    }
    // Only try next candidate if 404 (not found) or 429 (quota on specific model)
    if (response.status !== 404 && response.status !== 429) {
      break;
    }
  }

  if (!lastResponse) {
    throw new Error('無法呼叫 Gemini 模型');
  }
  return { response: lastResponse, modelId: lastModel };
}

export async function testGeminiConnection(apiKey?: string): Promise<{
  ok: boolean;
  model?: string;
  message: string;
}> {
  const key = (apiKey ?? getStoredGeminiKey()).trim();
  if (!key) {
    return { ok: false, message: '請先貼上 Gemini API Key 再測試連線。' };
  }
  cachedModelId = null;
  const started = performance.now();
  try {
    const models = await discoverFlashModels(key);
    const { response, modelId } = await generateWithAutoFallback(
      key,
      [{ text: '請回傳 JSON：{"ok":true}' }],
      20000,
    );
    if (!response.ok) {
      throw new Error(`${modelId} -> ${await extractErrorDetail(response)}`);
    }
    const sec = ((performance.now() - started) / 1000).toFixed(1);
    cachedModelId = modelId;
    return {
      ok: true,
      model: modelId,
      message: `✅ 連線成功！使用模型：${modelId}（耗時 ${sec} 秒，偵測到 ${models.length} 個可用 Flash 模型）`,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : '連線失敗';
    return { ok: false, message: `❌ 連線失敗：${msg}` };
  }
}

function parseGeminiMealJson(
  rawText: string,
  fallbackLabel: string,
  meta: { modelUsed: string; viaCloudProxy: boolean; usedMemory: boolean },
): MealEstimateResult {
  const jsonText = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
  const parsed = JSON.parse(jsonText) as {
    items?: Array<{ name?: string; portion?: string; calories?: number }>;
    totalCalories?: number;
    proteinTags?: string[];
    cropIds?: string[];
    encouragement?: string;
  };

  const items: EstimatedMealItem[] =
    Array.isArray(parsed.items) && parsed.items.length > 0
      ? parsed.items.map((it) => ({
          name: String(it.name || '餐點'),
          portion: String(it.portion || '1 份'),
          calories: Math.max(0, Math.round(Number(it.calories) || 0)),
        }))
      : [
          {
            name: fallbackLabel || 'AI 辨識餐點',
            portion: '1 份',
            calories: Math.max(0, Math.round(Number(parsed.totalCalories) || 250)),
          },
        ];

  const totalCalories =
    typeof parsed.totalCalories === 'number' && parsed.totalCalories >= 0
      ? Math.round(parsed.totalCalories)
      : items.reduce((sum, it) => sum + it.calories, 0);

  const proteinTags = (Array.isArray(parsed.proteinTags) ? parsed.proteinTags : []).filter(
    (t): t is ProteinTag => VALID_PROTEIN_TAGS.has(t as ProteinTag),
  );
  const cropIds = (Array.isArray(parsed.cropIds) ? parsed.cropIds : []).filter((id) =>
    VALID_CROP_IDS.has(id),
  );

  return {
    source: 'gemini',
    viaCloudProxy: meta.viaCloudProxy,
    modelUsed: meta.modelUsed,
    usedMemory: meta.usedMemory,
    items,
    totalCalories,
    proteinTags,
    cropIds,
    encouragement:
      parsed.encouragement?.trim() || 'AI 已幫你記好這一餐囉！誠實記錄超棒的！',
  };
}

export async function estimateMealWithAI(options: {
  text: string;
  imageFile?: File | null;
  apiKey?: string;
  memory?: MealMemoryContext;
}): Promise<MealEstimateResult> {
  const key = (options.apiKey ?? getStoredGeminiKey()).trim();
  const hasText = options.text.trim().length > 0;
  const hasImage = Boolean(options.imageFile);
  const mem = options.memory;
  const usedMemory = Boolean(
    mem && (mem.todayMealNames.length > 0 || mem.frequentFoods.length > 0 || mem.todayCalories > 0),
  );

  const buildPersonalizedOffline = (base: MealEstimateResult): MealEstimateResult => {
    if (!mem) return base;
    const projected = mem.todayCalories + base.totalCalories;
    if (base.cropIds.length === 0 && (mem.cropCount === 0 || mem.noVeggieStreak >= 1)) {
      return {
        ...base,
        usedMemory: true,
        encouragement: `今天已累計 ${projected} kcal！田裡快沒菜了，下餐順手加點青菜水果餵飽牧場夥伴吧～`,
      };
    }
    if (mem.todayMealNames.length > 0) {
      return {
        ...base,
        usedMemory: true,
        encouragement: `加上這餐今天已累計 ${projected} kcal，每一餐都誠實記錄的你超棒！`,
      };
    }
    return base;
  };

  // Build prompt once (shared by both Cloud Proxy and direct browser Gemini mode)
  const cropList = CROP_CATALOG.map((c) => `${c.id}(${c.name})`).join(', ');
  const memoryLines: string[] = [];
  if (mem) {
    memoryLines.push(`- 今日稍早已累計熱量：${mem.todayCalories} kcal`);
    if (mem.todayMealNames.length > 0) {
      memoryLines.push(`- 今日稍早已吃過：${mem.todayMealNames.slice(0, 6).join('、')}`);
    }
    if (mem.frequentFoods.length > 0) {
      memoryLines.push(`- 近期常吃的食物：${mem.frequentFoods.slice(0, 5).join('、')}`);
    }
    if (mem.currentWeight !== null) {
      memoryLines.push(`- 目前記錄體重：${mem.currentWeight.toFixed(1)} kg`);
    }
    memoryLines.push(
      `- 牧場田裡現有蔬菜：${mem.cropCount} 株（已連續 ${mem.noVeggieStreak} 天沒吃菜）`,
    );
  }

  const memorySection =
    memoryLines.length > 0
      ? `\n玩家近期記憶背景（請自然融入一句貼心鼓勵語中，例如記得今天已經吃過什麼、若田裡沒菜可溫柔提醒下餐加點菜，但絕不可責備）：\n${memoryLines.join('\n')}\n`
      : '';

  const promptText = `你是溫柔正向的台灣營養與像素牧場助手。請根據使用者輸入的餐點文字與/或照片，估算食物品項、份量與熱量（kcal），並分類包含哪些健康食物以召喚牧場動物或作物。
嚴格原則：絕不責備或嘲諷（就算吃炸物、手搖飲也要給暖心正向鼓勵）。
${memorySection}
請只回傳 JSON，格式如下：
{
  "items": [{ "name": "食物名稱(繁體中文)", "portion": "估算份量", "calories": 整數kcal }],
  "totalCalories": 總熱量整數,
  "proteinTags": ["僅限從以下挑選: poultry(雞肉/鴨肉/內臟/禽肉/蛋), pork(豬肉), beef_dairy(牛肉/牛奶/優格/起司/乳清), seafood(魚/海鮮), plant_protein(豆腐/豆漿/毛豆/納豆/鷹嘴豆)"],
  "cropIds": ["若餐點含有蔬果，請從以下 ID 挑選最接近的: ${cropList}"],
  "encouragement": "一句 32 字以內、溫暖正向且結合玩家今日／近期紀錄記憶的繁體中文牧場鼓勵語"
}

使用者本餐描述：${hasText ? options.text.trim() : '（請直接辨識附圖中的食物與份量）'}`;

  let compressedImage: { base64: string; mimeType: string } | null = null;
  if (options.imageFile) {
    try {
      compressedImage = await compressImageToBase64(options.imageFile);
    } catch {
      compressedImage = null;
    }
  }

  // 1. Prefer Cloud Serverless Proxy (/api/estimate-meal) so deployed players need ZERO API key setup!
  const cloudStatus = await checkCloudProxyStatus();
  if (cloudStatus.configured) {
    try {
      const proxyRes = await fetchWithTimeout(
        '/api/estimate-meal',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            promptText,
            imageBase64: compressedImage?.base64,
            imageMimeType: compressedImage?.mimeType,
          }),
        },
        hasImage ? 30000 : 25000,
      );
      if (proxyRes.ok) {
        const payload = (await proxyRes.json()) as {
          ok?: boolean;
          modelUsed?: string;
          rawText?: string;
          error?: string;
        };
        if (payload.ok && payload.rawText) {
          return parseGeminiMealJson(payload.rawText, options.text.trim(), {
            modelUsed: payload.modelUsed ?? 'cloud-flash',
            viaCloudProxy: true,
            usedMemory,
          });
        }
        throw new Error(payload.error || '雲端 AI 回傳空結果');
      }
      const errData = (await proxyRes.json().catch(() => ({}))) as { error?: string };
      throw new Error(errData.error || `Cloud Proxy HTTP ${proxyRes.status}`);
    } catch (err) {
      // If user also has a local key, fall through to direct key; otherwise gracefully fall back to offline lexicon
      if (!key) {
        const offline = buildPersonalizedOffline(estimateMealOffline(options.text || '餐點'));
        const errMsg = err instanceof Error ? err.message : '雲端連線失敗';
        return {
          ...offline,
          fallbackNote: `雲端 AI 暫時忙碌（${errMsg}），已自動切換成內建詞庫保底估算，不影響打卡！`,
        };
      }
    }
  }

  // 2. Fallback to direct browser Gemini key (local dev / custom user key)
  if (!key) {
    const offline = buildPersonalizedOffline(
      estimateMealOffline(options.text || (hasImage ? '拍照餐點' : '')),
    );
    return {
      ...offline,
      fallbackNote: hasImage
        ? '目前未連線雲端 AI 且未填個人 Key，無法直接辨識照片內容；已先建立基礎估算。'
        : '使用內建台灣常見食物詞庫估算（部署到 Vercel 並填入環境變數後即可全自動啟用雲端 AI）。',
    };
  }

  try {
    const parts: Array<{ text?: string; inline_data?: { mime_type: string; data: string } }> = [
      { text: promptText },
    ];
    if (compressedImage) {
      parts.push({
        inline_data: { mime_type: compressedImage.mimeType, data: compressedImage.base64 },
      });
    }

    const { response, modelId } = await generateWithAutoFallback(
      key,
      parts,
      hasImage ? 30000 : 25000,
    );

    if (!response.ok) {
      throw new Error(`Gemini API ${await extractErrorDetail(response)}`);
    }

    cachedModelId = modelId;
    const data = await response.json();
    const rawText: string = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';

    return parseGeminiMealJson(rawText, options.text.trim(), {
      modelUsed: modelId,
      viaCloudProxy: false,
      usedMemory,
    });
  } catch (err) {
    const offline = buildPersonalizedOffline(estimateMealOffline(options.text || '餐點'));
    const errMsg = err instanceof Error ? err.message : '連線失敗';
    return {
      ...offline,
      fallbackNote: `Gemini 連線失敗（${errMsg}），已自動切換成內建詞庫保底估算，不影響打卡！`,
    };
  }
}
