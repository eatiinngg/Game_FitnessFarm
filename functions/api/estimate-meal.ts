// Cloudflare Pages Function: /api/estimate-meal
// Compatible drop-in equivalent of Vercel's api/estimate-meal.ts if deploying to Cloudflare Pages later.

interface PagesEnv {
  GEMINI_API_KEY?: string;
}

interface PagesContext {
  request: Request;
  env: PagesEnv;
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

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

async function discoverFlashModels(key: string, preferAccurate = false): Promise<string[]> {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`,
  );
  if (!res.ok) {
    return preferAccurate
      ? ['gemini-flash-latest', 'gemini-flash-lite-latest']
      : ['gemini-flash-lite-latest', 'gemini-flash-latest'];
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
  const pushFull = () => {
    pushUnique(models.find((id) => id === 'gemini-flash-latest'));
    for (const id of models.filter((m) => /flash/i.test(m) && !/flash-lite/i.test(m)).sort().reverse()) pushUnique(id);
  };
  const pushLite = () => {
    pushUnique(models.find((id) => id === 'gemini-flash-lite-latest'));
    for (const id of models.filter((m) => /flash-lite/i.test(m)).sort().reverse()) pushUnique(id);
  };
  if (preferAccurate) {
    pushFull();
    pushLite();
  } else {
    pushLite();
    pushFull();
  }
  return ordered.length > 0 ? ordered : ['gemini-flash-latest', 'gemini-flash-lite-latest'];
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const configured = Boolean((context.env.GEMINI_API_KEY ?? '').trim());
  return jsonResponse({ ok: true, configured, provider: 'cloudflare' }, 200);
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const apiKey = (context.env.GEMINI_API_KEY ?? '').trim();
  if (!apiKey) {
    return jsonResponse(
      { ok: false, configured: false, error: '雲端尚未設定 GEMINI_API_KEY 環境變數' },
      503,
    );
  }

  let body: EstimateRequestBody;
  try {
    body = (await context.request.json()) as EstimateRequestBody;
  } catch {
    return jsonResponse({ ok: false, error: '無效的 JSON 請求格式' }, 400);
  }

  const promptText = String(body.promptText ?? '').trim();
  if (!promptText || promptText.length > 12000) {
    return jsonResponse({ ok: false, error: '餐點描述為空或過長' }, 400);
  }
  const preferAccurate = Boolean(body.preferAccurate || body.imageBase64);

  const parts: Array<{ text?: string; inline_data?: { mime_type: string; data: string } }> = [
    { text: promptText },
  ];
  if (body.imageBase64) {
    parts.push({
      inline_data: {
        mime_type: body.imageMimeType || 'image/jpeg',
        data: body.imageBase64,
      },
    });
  }

  try {
    const candidates = await discoverFlashModels(apiKey, preferAccurate);
    let lastError = 'Gemini 模型無法回應';

    for (const modelId of candidates.slice(0, 3)) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const makeReq = (withThinking: boolean) => {
        const generationConfig: Record<string, unknown> = {
          responseMimeType: 'application/json',
          temperature: 0.15,
          maxOutputTokens: 1536,
        };
        if (withThinking) {
          generationConfig.thinkingConfig = { thinkingLevel: 'MINIMAL' };
        }
        return fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig }),
        });
      };

      let response = await makeReq(true);
      if (response.status === 400) {
        const errText = await response.clone().text();
        if (/thinking/i.test(errText)) {
          response = await makeReq(false);
        }
      }

      if (response.ok) {
        const data = (await response.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
        return jsonResponse({ ok: true, modelUsed: modelId, rawText }, 200);
      }

      lastError = `${modelId} -> HTTP ${response.status}`;
      if (response.status !== 404 && response.status !== 429) break;
    }

    return jsonResponse({ ok: false, error: lastError }, 502);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Cloudflare Proxy 錯誤';
    return jsonResponse({ ok: false, error: msg }, 500);
  }
}
