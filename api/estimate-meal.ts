// Vercel Serverless Function: /api/estimate-meal
// Keeps GEMINI_API_KEY strictly on the server so players never need an API key or subscription.

declare const process: { env: Record<string, string | undefined> };

interface VercelReq {
  method?: string;
  body?: unknown;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  setHeader: (name: string, value: string) => void;
  json: (data: unknown) => void;
  end: () => void;
}

interface GeminiModelInfo {
  name?: string;
  supportedGenerationMethods?: string[];
}

interface EstimateRequestBody {
  promptText?: string;
  imageBase64?: string;
  imageMimeType?: string;
  preferAccurate?: boolean;
}

let cachedFastModelId: string | null = null;
let cachedAccurateModelId: string | null = null;

async function fetchWithTimeout(
  url: string,
  init: RequestInit | undefined,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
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

  // Always rank fast, reliable flash-lite models first (with our Taiwan RAG + 4-4-9 verifier,
  // flash-lite responds in ~1.4s without Vercel timeouts), falling back to full flash on 404/429/timeout.
  pushLiteFlash();
  pushFullFlash();
  void preferAccurate;

  for (const id of models.sort().reverse()) {
    pushUnique(id);
  }

  return ordered.length > 0
    ? ordered
    : preferAccurate
      ? ['gemini-flash-latest', 'gemini-flash-lite-latest']
      : ['gemini-flash-lite-latest', 'gemini-flash-latest'];
}

async function callGenerateContent(
  key: string,
  modelId: string,
  parts: Array<{ text?: string; inline_data?: { mime_type: string; data: string } }>,
  thinkingMode: 'minimal' | 'none',
  timeoutMs: number,
): Promise<Response> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(key)}`;
  const generationConfig: Record<string, unknown> = {
    responseMimeType: 'application/json',
    temperature: 0.15,
    maxOutputTokens: 1536,
  };
  if (thinkingMode === 'minimal') {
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
    timeoutMs,
  );
}

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader('Cache-Control', 'no-store');

  const apiKey = (process.env.GEMINI_API_KEY ?? '').trim();

  if (req.method === 'GET') {
    return res.status(200).json({
      ok: true,
      configured: Boolean(apiKey),
      provider: 'vercel',
    });
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }

  if (!apiKey) {
    return res.status(503).json({
      ok: false,
      configured: false,
      error: '雲端尚未設定 GEMINI_API_KEY 環境變數',
    });
  }

  let body: EstimateRequestBody;
  try {
    body =
      typeof req.body === 'string'
        ? (JSON.parse(req.body) as EstimateRequestBody)
        : ((req.body ?? {}) as EstimateRequestBody);
  } catch {
    return res.status(400).json({ ok: false, error: '無效的 JSON 請求格式' });
  }

  const promptText = String(body.promptText ?? '').trim();
  if (!promptText || promptText.length > 12000) {
    return res.status(400).json({ ok: false, error: '餐點描述為空或過長' });
  }

  const preferAccurate = Boolean(body.preferAccurate || body.imageBase64);

  const parts: Array<{ text?: string; inline_data?: { mime_type: string; data: string } }> = [
    { text: promptText },
  ];

  if (body.imageBase64) {
    if (body.imageBase64.length > 5_500_000) {
      return res.status(413).json({ ok: false, error: '圖片檔案過大，請重新拍攝較小照片' });
    }
    parts.push({
      inline_data: {
        mime_type: body.imageMimeType || 'image/jpeg',
        data: body.imageBase64,
      },
    });
  }

  try {
    const cached = preferAccurate ? cachedAccurateModelId : cachedFastModelId;
    const discovered = cached ? [cached] : await discoverFlashModels(apiKey, preferAccurate);
    const candidates = cached
      ? [...discovered, 'gemini-flash-lite-latest', 'gemini-flash-latest'].filter(
          (v, idx, arr) => arr.indexOf(v) === idx,
        )
      : discovered;

    let lastError = 'Gemini 模型無法回應';
    const perAttemptTimeoutMs = body.imageBase64 ? 18000 : 12000;

    for (const modelId of candidates.slice(0, 3)) {
      try {
        let response = await callGenerateContent(
          apiKey,
          modelId,
          parts,
          'minimal',
          perAttemptTimeoutMs,
        );

        if (response.status === 400) {
          const errText = await response.clone().text();
          if (/thinking/i.test(errText)) {
            response = await callGenerateContent(
              apiKey,
              modelId,
              parts,
              'none',
              perAttemptTimeoutMs,
            );
          }
        }

        if (response.ok) {
          if (preferAccurate) {
            cachedAccurateModelId = modelId;
          } else {
            cachedFastModelId = modelId;
          }
          const data = (await response.json()) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          };
          const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
          return res.status(200).json({
            ok: true,
            modelUsed: modelId,
            rawText,
          });
        }

        lastError = `${modelId} -> ${await extractErrorDetail(response)}`;
        if (response.status !== 404 && response.status !== 429 && response.status !== 503) {
          break;
        }
      } catch (attemptErr) {
        lastError = `${modelId} -> ${attemptErr instanceof Error ? attemptErr.message : '逾時或連線異常'}`;
        // Continue to next fallback model on timeout/abort
      }
    }

    if (preferAccurate) {
      cachedAccurateModelId = null;
    } else {
      cachedFastModelId = null;
    }
    return res.status(502).json({ ok: false, error: lastError });
  } catch (err) {
    if (preferAccurate) {
      cachedAccurateModelId = null;
    } else {
      cachedFastModelId = null;
    }
    const msg = err instanceof Error ? err.message : '伺服器呼叫 Gemini 失敗';
    return res.status(500).json({ ok: false, error: msg });
  }
}
