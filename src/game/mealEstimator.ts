import { CROP_CATALOG, type ProteinTag } from './farmCatalog';
import {
  detectJunkForItem,
  findRelevantFoodReferences,
  FOOD_REFERENCE_DB,
  GENERIC_FOOD_ICONS,
  JUNK_FOOD_CATALOG,
  resolveFoodVisual,
  TAIWAN_NUTRITION_BASIC_KNOWLEDGE,
} from './taiwanFoodKnowledge';

export interface EstimatedMealItem {
  name: string;
  portion: string;
  calories: number;
  grams?: number;
  proteinG?: number;
  carbsG?: number;
  fatG?: number;
  note?: string;
  icon?: string;
  hasSpecificIcon?: boolean;
  categoryLabel?: string;
  junkId?: string;
}

export interface DetectedJunkItem {
  junkId: string;
  name: string;
  sprite: string;
}

export interface MealMemoryContext {
  todayCalories: number;
  todayMealNames: string[];
  frequentFoods: string[];
  currentWeight: number | null;
  cropCount: number;
  noVeggieStreak: number;
  trashCount?: number;
}

export interface MealEstimateResult {
  source: 'gemini' | 'offline';
  viaCloudProxy?: boolean;
  modelUsed?: string;
  usedMemory?: boolean;
  usedKnowledgeCount?: number;
  items: EstimatedMealItem[];
  totalCalories: number;
  totalProteinG?: number;
  totalCarbsG?: number;
  totalFatG?: number;
  proteinTags: ProteinTag[];
  cropIds: string[];
  junkItems: DetectedJunkItem[];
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
    calories: 156,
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
    calories: 245,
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
    calories: 128,
    proteinTag: 'beef_dairy',
  },
  {
    id: 'soy-milk',
    label: '無糖豆漿',
    icon: '/assets/foods/soy-milk.png',
    portion: '1 瓶 (400ml)',
    calories: 136,
    proteinTag: 'plant_protein',
  },
  {
    id: 'broccoli',
    label: '燙花椰菜',
    icon: '/assets/crops/broccoli.png',
    portion: '1 份',
    calories: 35,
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
    calories: 75,
    cropId: 'red-apple',
  },
  {
    id: 'guava',
    label: '芭樂',
    icon: '/assets/fruits/guava.png',
    portion: '1 顆',
    calories: 75,
    cropId: 'guava',
  },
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
  cachedFastModelId = null;
  cachedAccurateModelId = null;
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
  if (/半(碗|顆|份|條|杯|片|個|包|盒|罐|瓶)/.test(segment)) {
    return { mult: 0.5, prefix: '半份 ' };
  }
  const numMatch = segment.match(/([2-9]|兩|二|三|四|五)\s*(顆|份|片|條|杯|支|碗|個|包|盒|罐|瓶)/);
  if (numMatch) {
    const raw = numMatch[1];
    const map: Record<string, number> = { 兩: 2, 二: 2, 三: 3, 四: 4, 五: 5 };
    const mult = map[raw] ?? Number(raw);
    return { mult, prefix: `${mult} 份 ` };
  }
  return { mult: 1, prefix: '' };
}

function computeAtwaterKcal(proteinG: number, carbsG: number, fatG: number): number {
  return Math.max(0, Math.round(proteinG * 4 + carbsG * 4 + fatG * 9));
}

function extractJunkItemsFromEstimated(items: EstimatedMealItem[]): DetectedJunkItem[] {
  const seen = new Set<string>();
  const out: DetectedJunkItem[] = [];
  for (const it of items) {
    const junk = detectJunkForItem(it.name, it.junkId);
    if (!junk) continue;
    // Allow multiple distinct generic junk items by item name, dedupe identical branded items
    const dedupeKey = junk.isGeneric ? `${junk.id}:${it.name}` : junk.id;
    if (!seen.has(dedupeKey)) {
      seen.add(dedupeKey);
      out.push({
        junkId: junk.id,
        name: junk.isGeneric ? it.name : junk.name,
        sprite: junk.sprite,
      });
    }
  }
  return out;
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
  let matchedRefCount = 0;

  for (const seg of segments) {
    const lowerSeg = seg.toLowerCase();
    const { mult, prefix } = detectMultiplier(seg);

    // Find best (longest keyword) match in unified Taiwan reference DB
    let bestEntry: (typeof FOOD_REFERENCE_DB)[number] | null = null;
    let bestScore = 0;
    for (const entry of FOOD_REFERENCE_DB) {
      for (const kw of entry.keywords) {
        const k = kw.toLowerCase();
        if (lowerSeg.includes(k)) {
          const score = k.length * 10 + (entry.isOfficialLabel ? 3 : 0);
          if (score > bestScore) {
            bestScore = score;
            bestEntry = entry;
          }
        }
      }
    }

    if (bestEntry) {
      matchedRefCount += 1;
      const isStirFried = /炒|炸|油|便當/.test(seg) && Boolean(bestEntry.cropId);
      const extraOilFat = isStirFried ? 6 : 0;
      const p = Math.round(bestEntry.proteinG * mult);
      const c = Math.round(bestEntry.carbsG * mult);
      const f = Math.round(bestEntry.fatG * mult + extraOilFat);
      const grams = Math.round(bestEntry.grams * mult);
      const kcal = bestEntry.isOfficialLabel
        ? Math.round(bestEntry.calories * mult)
        : computeAtwaterKcal(p, c, f);

      const detectedJunk = detectJunkForItem(seg, bestEntry.junkId);
      const visual = resolveFoodVisual(seg, detectedJunk?.id);
      // Preserve user's original food name instead of forcing dictionary entry's name!
      const cleanSegName = seg.replace(/^([0-9半兩二三四五]+\s*(顆|份|片|條|杯|支|碗|個|包|盒|罐|瓶))/, '').trim() || seg;
      items.push({
        name: cleanSegName,
        portion: prefix ? `${prefix.trim()} (${bestEntry.portion})` : bestEntry.portion,
        grams,
        proteinG: p,
        carbsG: c,
        fatG: f,
        calories: kcal,
        note: bestEntry.isOfficialLabel
          ? '依台灣包裝營養標示'
          : isStirFried
            ? '依衛福部代換表（含炒菜油約1茶匙）'
            : '依衛福部食物代換表',
        icon: visual.icon,
        hasSpecificIcon: visual.hasSpecificIcon,
        categoryLabel: visual.categoryLabel,
        junkId: detectedJunk?.id,
      });
      if (bestEntry.proteinTag) proteinSet.add(bestEntry.proteinTag);
      if (bestEntry.cropId) cropSet.add(bestEntry.cropId);
    } else if (seg.length > 0) {
      const detectedJunk = detectJunkForItem(seg);
      const visual = resolveFoodVisual(seg, detectedJunk?.id);
      const cleanSegName = seg.replace(/^([0-9半兩二三四五]+\s*(顆|份|片|條|杯|支|碗|個|包|盒|罐|瓶))/, '').trim() || seg;
      items.push({
        name: cleanSegName,
        portion: '1 份（估算）',
        grams: 150,
        proteinG: 10,
        carbsG: 30,
        fatG: 9,
        calories: 241,
        note: '離線一般餐點估算',
        icon: visual.icon,
        hasSpecificIcon: visual.hasSpecificIcon,
        categoryLabel: visual.categoryLabel,
        junkId: detectedJunk?.id,
      });
    }
  }

  if (items.length === 0) {
    items.push({
      name: cleaned || '美味餐點',
      portion: '1 份',
      grams: 200,
      proteinG: 12,
      carbsG: 38,
      fatG: 10,
      calories: 290,
      icon: GENERIC_FOOD_ICONS.meal,
      hasSpecificIcon: false,
      categoryLabel: '主食',
    });
  }

  const totalCalories = items.reduce((sum, it) => sum + it.calories, 0);
  const totalProteinG = items.reduce((sum, it) => sum + (it.proteinG ?? 0), 0);
  const totalCarbsG = items.reduce((sum, it) => sum + (it.carbsG ?? 0), 0);
  const totalFatG = items.reduce((sum, it) => sum + (it.fatG ?? 0), 0);
  const proteinTags = Array.from(proteinSet);
  const cropIds = Array.from(cropSet);
  const junkItems = extractJunkItemsFromEstimated(items);

  let encouragement = '誠實記錄每一餐就是最棒的開始，牧場又充滿元氣了！';
  if (proteinTags.length > 0 && cropIds.length > 0) {
    encouragement = '太讚了！優質蛋白加上新鮮蔬果，動物夥伴和農田同時開心成長！';
  } else if (junkItems.length > 0 && cropIds.length === 0) {
    encouragement = '偶爾解饞完全沒關係！記得吃點蔬菜或去運動順手幫牧場清一下草地喔～';
  } else if (proteinTags.length > 0) {
    encouragement = '補充滿滿優質蛋白質，牧場迎來了新的動物夥伴一起散步！';
  } else if (cropIds.length > 0) {
    encouragement = '清爽又健康的蔬果！左側農田立刻長出新鮮作物囉！';
  }

  return {
    source: 'offline',
    usedKnowledgeCount: matchedRefCount,
    items,
    totalCalories,
    totalProteinG,
    totalCarbsG,
    totalFatG,
    proteinTags,
    cropIds,
    junkItems,
    encouragement,
  };
}

/** Compress an uploaded/captured iPhone photo to a lightweight base64 JPEG (max 896px for crisp nutrition-label OCR) */
export function compressImageToBase64(file: File, maxDim = 896): Promise<{ base64: string; mimeType: string }> {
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
        const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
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
const VALID_JUNK_IDS = new Set<string>(JUNK_FOOD_CATALOG.map((j) => j.id));

let cachedFastModelId: string | null = null;
let cachedAccurateModelId: string | null = null;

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

async function discoverFlashModels(key: string, preferAccurate = false): Promise<string[]> {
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

  const ordered: string[] = [];
  const pushUnique = (id?: string) => {
    if (id && !ordered.includes(id)) ordered.push(id);
  };

  const pushFullFlash = () => {
    pushUnique(models.find((id) => id === 'gemini-flash-latest'));
    for (const id of models
      .filter((m) => /flash/i.test(m) && !/flash-lite|preview|exp/i.test(m))
      .sort()
      .reverse()) {
      pushUnique(id);
    }
    for (const id of models
      .filter((m) => /flash/i.test(m) && !/flash-lite/i.test(m))
      .sort()
      .reverse()) {
      pushUnique(id);
    }
  };

  const pushLiteFlash = () => {
    pushUnique(models.find((id) => id === 'gemini-flash-lite-latest'));
    for (const id of models
      .filter((m) => /flash-lite/i.test(m) && !/preview|exp/i.test(m))
      .sort()
      .reverse()) {
      pushUnique(id);
    }
    for (const id of models.filter((m) => /flash-lite/i.test(m)).sort().reverse()) {
      pushUnique(id);
    }
  };

  // Always prioritize low-latency reliable flash-lite first (guided by Taiwan RAG + 4-4-9 math),
  // with full flash as automatic fallback.
  pushLiteFlash();
  pushFullFlash();
  void preferAccurate;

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
    temperature: 0.15,
    maxOutputTokens: 1536,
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
  options?: { timeoutMs?: number; preferAccurate?: boolean },
): Promise<{ response: Response; modelId: string }> {
  const preferAccurate = Boolean(options?.preferAccurate);
  const timeoutMs = options?.timeoutMs ?? 25000;
  const cached = preferAccurate ? cachedAccurateModelId : cachedFastModelId;

  let candidates: string[] = [];
  if (cached) {
    candidates = [cached];
  } else {
    try {
      candidates = await discoverFlashModels(key, preferAccurate);
    } catch {
      candidates = preferAccurate
        ? ['gemini-flash-latest', 'gemini-flash-lite-latest']
        : ['gemini-flash-lite-latest', 'gemini-flash-latest'];
    }
  }

  let lastResponse: Response | null = null;
  let lastModel = candidates[0] ?? 'gemini-flash-latest';

  for (const modelId of candidates.slice(0, 3)) {
    lastModel = modelId;
    let response = await callGenerateContent(key, modelId, parts, {
      thinkingMode: 'minimal',
      timeoutMs,
    });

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
      if (preferAccurate) {
        cachedAccurateModelId = modelId;
      } else {
        cachedFastModelId = modelId;
      }
      return { response, modelId };
    }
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
  cachedFastModelId = null;
  cachedAccurateModelId = null;
  const started = performance.now();
  try {
    const models = await discoverFlashModels(key, true);
    const { response, modelId } = await generateWithAutoFallback(
      key,
      [{ text: '請回傳 JSON：{"ok":true}' }],
      { timeoutMs: 20000, preferAccurate: true },
    );
    if (!response.ok) {
      throw new Error(`${modelId} -> ${await extractErrorDetail(response)}`);
    }
    const sec = ((performance.now() - started) / 1000).toFixed(1);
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

interface RawGeminiItem {
  name?: string;
  portion?: string;
  grams?: number;
  proteinG?: number;
  carbsG?: number;
  fatG?: number;
  calories?: number;
  note?: string;
  junkId?: string | null;
}

function parseGeminiMealJson(
  rawText: string,
  fallbackLabel: string,
  meta: {
    modelUsed: string;
    viaCloudProxy: boolean;
    usedMemory: boolean;
    usedKnowledgeCount: number;
  },
): MealEstimateResult {
  const jsonText = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
  const parsed = JSON.parse(jsonText) as {
    items?: RawGeminiItem[];
    totalCalories?: number;
    proteinTags?: string[];
    cropIds?: string[];
    encouragement?: string;
  };

  const items: EstimatedMealItem[] =
    Array.isArray(parsed.items) && parsed.items.length > 0
      ? parsed.items.map((it) => {
          const name = String(it.name || '餐點').trim();
          const portion = String(it.portion || '1 份').trim();
          const grams =
            typeof it.grams === 'number' && it.grams > 0 ? Math.round(it.grams) : undefined;
          const proteinG =
            typeof it.proteinG === 'number' && it.proteinG >= 0
              ? Math.round(it.proteinG * 10) / 10
              : undefined;
          const carbsG =
            typeof it.carbsG === 'number' && it.carbsG >= 0
              ? Math.round(it.carbsG * 10) / 10
              : undefined;
          const fatG =
            typeof it.fatG === 'number' && it.fatG >= 0
              ? Math.round(it.fatG * 10) / 10
              : undefined;

          const rawKcal =
            typeof it.calories === 'number' && it.calories >= 0
              ? Math.round(it.calories)
              : null;

          // Programmatic Atwater 4-4-9 check to prevent LLM calorie hallucination or math drift
          let finalKcal = rawKcal ?? 0;
          const hasMacros =
            proteinG !== undefined &&
            carbsG !== undefined &&
            fatG !== undefined &&
            proteinG + carbsG + fatG > 0;
          const isAlcohol = /酒|啤酒|紅酒|威士忌|調酒/.test(name);
          if (hasMacros && !isAlcohol) {
            const atwater = computeAtwaterKcal(proteinG, carbsG, fatG);
            if (rawKcal === null || rawKcal === 0) {
              finalKcal = atwater;
            } else {
              const diffRatio = Math.abs(rawKcal - atwater) / Math.max(atwater, 25);
              if (diffRatio > 0.14) {
                finalKcal = atwater;
              }
            }
          }

          const rawJunkId =
            typeof it.junkId === 'string' && VALID_JUNK_IDS.has(it.junkId)
              ? it.junkId
              : undefined;
          const detectedJunk = detectJunkForItem(name, rawJunkId);
          const resolvedJunkId = detectedJunk?.id;
          const visual = resolveFoodVisual(name, resolvedJunkId);

          return {
            name,
            portion,
            grams,
            proteinG: proteinG !== undefined ? Math.round(proteinG) : undefined,
            carbsG: carbsG !== undefined ? Math.round(carbsG) : undefined,
            fatG: fatG !== undefined ? Math.round(fatG) : undefined,
            calories: Math.max(0, finalKcal),
            note: typeof it.note === 'string' && it.note.trim() ? it.note.trim().slice(0, 36) : undefined,
            icon: visual.icon,
            hasSpecificIcon: visual.hasSpecificIcon,
            categoryLabel: visual.categoryLabel,
            junkId: resolvedJunkId,
          };
        })
      : [
          (() => {
            const label = fallbackLabel || 'AI 辨識餐點';
            const v = resolveFoodVisual(label);
            return {
              name: label,
              portion: '1 份',
              calories: Math.max(0, Math.round(Number(parsed.totalCalories) || 250)),
              icon: v.icon,
              hasSpecificIcon: v.hasSpecificIcon,
              categoryLabel: v.categoryLabel,
            };
          })(),
        ];

  // Always sum items programmatically so totalCalories is 100% consistent with line items
  const totalCalories = items.reduce((sum, it) => sum + it.calories, 0);
  const hasAnyMacro = items.some(
    (it) => it.proteinG !== undefined || it.carbsG !== undefined || it.fatG !== undefined,
  );
  const totalProteinG = hasAnyMacro
    ? items.reduce((sum, it) => sum + (it.proteinG ?? 0), 0)
    : undefined;
  const totalCarbsG = hasAnyMacro
    ? items.reduce((sum, it) => sum + (it.carbsG ?? 0), 0)
    : undefined;
  const totalFatG = hasAnyMacro
    ? items.reduce((sum, it) => sum + (it.fatG ?? 0), 0)
    : undefined;

  const proteinTags = (Array.isArray(parsed.proteinTags) ? parsed.proteinTags : []).filter(
    (t): t is ProteinTag => VALID_PROTEIN_TAGS.has(t as ProteinTag),
  );
  const cropIds = (Array.isArray(parsed.cropIds) ? parsed.cropIds : []).filter((id) =>
    VALID_CROP_IDS.has(id),
  );
  const junkItems = extractJunkItemsFromEstimated(items);

  return {
    source: 'gemini',
    viaCloudProxy: meta.viaCloudProxy,
    modelUsed: meta.modelUsed,
    usedMemory: meta.usedMemory,
    usedKnowledgeCount: meta.usedKnowledgeCount,
    items,
    totalCalories,
    totalProteinG,
    totalCarbsG,
    totalFatG,
    proteinTags,
    cropIds,
    junkItems,
    encouragement:
      parsed.encouragement?.trim() || 'AI 已依台灣熱量標準幫你記好這一餐囉！誠實記錄超棒的！',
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

  // Lightweight Local RAG: pull matching Taiwanese official nutrition references for user's text
  const matchedRefs = hasText ? findRelevantFoodReferences(options.text, 12) : [];
  const referenceSection =
    matchedRefs.length > 0
      ? `\n【命中台灣實測／官方營養標示基準（請優先依此單位按比例換算，勿憑空亂猜）】\n${matchedRefs
          .map(
            (r) =>
              `- ${r.name}｜標準份量 ${r.portion}（${r.grams}g）＝ ${r.calories} kcal（蛋${r.proteinG}g／醣${r.carbsG}g／脂${r.fatG}g）${r.junkId ? ` [junkId:${r.junkId}]` : ''}`,
          )
          .join('\n')}\n`
      : '';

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

  const cropList = CROP_CATALOG.map((c) => `${c.id}(${c.name})`).join(', ');
  const junkList = JUNK_FOOD_CATALOG.map((j) => `${j.id}(${j.name})`).join(', ');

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
    if ((mem.trashCount ?? 0) > 0) {
      memoryLines.push(`- 草地上目前有 ${mem.trashCount} 個零食包裝（吃蔬果或運動可清理）`);
    }
  }

  const memorySection =
    memoryLines.length > 0
      ? `\n玩家近期記憶背景（請自然融入一句貼心鼓勵語中，絕不可責備）：\n${memoryLines.join('\n')}\n`
      : '';

  const promptText = `你是專業且溫柔正向的台灣營養師與像素牧場助手。請嚴格依照下方「台灣營養師熱量估算標準」與「命中官方參考表」，根據使用者餐點文字與／或照片，精準拆解每一樣食物的克數、蛋白質、碳水、脂肪與熱量（kcal），不可低估外食炒菜油、炸物吸油或手搖飲糖量。
嚴格原則：絕不責備或嘲諷（就算吃炸物、零食、手搖飲也要給予暖心正向鼓勵）。

${TAIWAN_NUTRITION_BASIC_KNOWLEDGE}
${referenceSection}${memorySection}
請只回傳 JSON，格式如下：
{
  "items": [
    {
      "name": "食物名稱(繁體中文，務必忠實保留使用者輸入或照片中的真實食物名稱，絕不可為了湊參考表而改名)",
      "portion": "估算份量(例：1碗/半份/1包)",
      "grams": 估算克數或毫升整數,
      "proteinG": 蛋白質克數整數,
      "carbsG": 碳水化合物克數整數,
      "fatG": 脂肪克數整數,
      "calories": 該品項熱量整數(需符合 4*proteinG + 4*carbsG + 9*fatG),
      "note": "精簡估算依據(15字內，例如：含炒菜油1茶匙 / 依包裝標示 / 裹粉炸吸油)",
      "junkId": "僅當該食物明確是清單中的對應品牌商品時才填該品牌 ID；若為其他未列出的餅乾零食填 generic-snack、其他含糖飲料/手搖飲填 generic-drink、其他炸物/蛋糕/甜點填 generic-fried-dessert；健康正餐或無糖茶填 null：${junkList}"
    }
  ],
  "totalCalories": 所有items熱量加總整數,
  "proteinTags": ["僅限從以下挑選: poultry(雞肉/鴨肉/內臟/禽肉/蛋), pork(豬肉), beef_dairy(牛肉/牛奶/優格/起司/乳清), seafood(魚/海鮮), plant_protein(豆腐/豆漿/毛豆/納豆/鷹嘴豆)"],
  "cropIds": ["若餐點含有蔬果，請從以下 ID 挑選最接近的: ${cropList}"],
  "encouragement": "一句 32 字以內、溫暖正向且結合玩家今日／近期紀錄記憶的繁體中文牧場鼓勵語"
}

使用者本餐描述：${hasText ? options.text.trim() : '（請直接辨識附圖中的每一樣食物與份量；若圖為包裝背面營養標示請直接精準照讀）'}`;

  let compressedImage: { base64: string; mimeType: string } | null = null;
  if (options.imageFile) {
    try {
      compressedImage = await compressImageToBase64(options.imageFile);
    } catch {
      compressedImage = null;
    }
  }

  // Upgrade to full gemini-flash for photos or richer multi-item meals!
  const preferAccurate = Boolean(hasImage);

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
            preferAccurate,
          }),
        },
        hasImage ? 32000 : 25000,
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
            usedKnowledgeCount: matchedRefs.length,
          });
        }
        throw new Error(payload.error || '雲端 AI 回傳空結果');
      }
      const errData = (await proxyRes.json().catch(() => ({}))) as { error?: string };
      throw new Error(errData.error || `Cloud Proxy HTTP ${proxyRes.status}`);
    } catch (err) {
      if (!key) {
        const offline = buildPersonalizedOffline(estimateMealOffline(options.text || '餐點'));
        const errMsg = err instanceof Error ? err.message : '雲端連線失敗';
        return {
          ...offline,
          fallbackNote: `雲端 AI 暫時忙碌（${errMsg}），已自動切換成內建台灣營養詞庫估算，不影響打卡！`,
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
        : '使用內建台灣營養基準詞庫估算（部署到 Vercel 後將自動啟用雲端 AI）。',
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

    const { response, modelId } = await generateWithAutoFallback(key, parts, {
      timeoutMs: hasImage ? 32000 : 25000,
      preferAccurate,
    });

    if (!response.ok) {
      throw new Error(`Gemini API ${await extractErrorDetail(response)}`);
    }

    const data = await response.json();
    const rawText: string = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';

    return parseGeminiMealJson(rawText, options.text.trim(), {
      modelUsed: modelId,
      viaCloudProxy: false,
      usedMemory,
      usedKnowledgeCount: matchedRefs.length,
    });
  } catch (err) {
    const offline = buildPersonalizedOffline(estimateMealOffline(options.text || '餐點'));
    const errMsg = err instanceof Error ? err.message : '連線失敗';
    return {
      ...offline,
      fallbackNote: `Gemini 連線失敗（${errMsg}），已自動切換成內建台灣營養詞庫估算，不影響打卡！`,
    };
  }
}
