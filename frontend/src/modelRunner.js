// src/modelRunner.js
import { initChatModule } from 'https://esm.run/webllm@0.2.2/dist/webllm.global.js';

/* --------------------------------------------------------------
   CONFIGURAÇÕES – ajuste para o seu caso
   -------------------------------------------------------------- */
const CONFIG = {
  // Nome do modelo (ver https://webllm.mlc.ai/models)
  // Ex.: "Llama-3.2-1B-Instruct-q4f32_1" → 1B, 4-bit, pronto para offload
  // Ou "gemma-2b-it-q4f32_1" para modelos menores.
  modelName: "Llama-3.2-1B-Instruct-q4f32_1",

  // Tamanho máximo de **VRAM** que você quer usar (em GB).
  // Quando a GPU tem menos memória que isso, usamos offload.
  maxVramGb: 2, // ex.: 2 GB → para modelos leves

  // Offload automático? (true = parte na CPU quando VRAM insuficiente)
  gpuOffload: true,

  // Parâmetros de geração (temperatura, max tokens, etc.)
  generationOpts: {
    temperature: 0.7,
    top_p: 0.9,
    max_gen_len: 256,
    // Se quiser streaming de tokens:
    // stream: true,
  },

  // URL da API fallback (vLLM ou OpenAI)
  fallbackUrl: "/api/ask", // pode ser "http://localhost:8080/v1/chat/completions"

  // Forçar uso de fallback (útil em testes)
  forceFallback: false,
};

/* --------------------------------------------------------------
   UTILIDADES
   -------------------------------------------------------------- */
function bytesToGb(bytes) {
  return bytes / (1024 ** 3);
}

/**
 * Detecta se o browser tem WebGPU e quanto de VRAM está disponível.
 * WebGPU ainda não expõe VRAM diretamente, portanto usamos heurísticas:
 *  - navigator.gpu.limits.maxStorageBufferBindingSize (em bytes)
 *  - device.limits.maxComputeWorkgroupStorageSize (em bytes)
 *
 * Se a soma desses limites for < maxVramGb, consideramos que a GPU é "pequena".
 */
async function getGpuInfo() {
  if (!navigator.gpu) return null;

  try {
    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) return null;
    
    const device = await adapter.requestDevice();

    // Limite total de storage que pode ser usado (approx.) – não é VRAM real,
    // mas dá uma boa ideia do tamanho de buffers que a GPU aceita.
    const limits = device.limits;
    const maxBuffer = limits.maxStorageBufferBindingSize; // bytes
    const maxCompute = limits.maxComputeWorkgroupStorageSize; // bytes

    // Converte para GB (aprox.)
    const approxVramGb = Math.min(bytesToGb(maxBuffer), bytesToGb(maxCompute)) || 0;
    return { device, approxVramGb };
  } catch (error) {
    console.warn('Erro ao detectar GPU:', error);
    return null;
  }
}

/**
 * Carrega o modelo via WebLLM com as opções corretas.
 * Se a GPU não tem memória suficiente, usa offload automaticamente.
 */
async function loadModel() {
  const { modelName, maxVramGb, gpuOffload } = CONFIG;

  // Cria opções base
  const opts = {
    // Se a GPU tem pouca memória, offload = true
    gpuOffload,
    // Sessão de progresso para o usuário
    initProgressCallback: (state) => {
      const pct = Math.round(state.progress * 100);
      console.log(`[WebLLM] ${state.text} ${pct}%`);
    },
  };

  // Carrega o modelo (a biblioteca faz o download do JSON + WASM)
  const chat = await initChatModule(opts);
  await chat.reload(modelName);
  console.log("[WebLLM] Modelo carregado:", modelName);
  return chat;
}

/**
 * Função de geração usando o modelo WebLLM.
 * @param {ChatModule} chat   Instância já carregada (cacheada)  
 * @param {string} prompt     Texto do usuário
 * @returns {Promise<object>} JSON (ou erro)
 */
async function generateWithWebLLM(chat, prompt) {
  const systemPrompt = `
You are a Clawbot controller. ALWAYS respond with a pure JSON object.
The JSON must contain at least:
  - "action": string (one of "move","turn","pick","drop","inspect","error")
Optional fields (depending on action):
  - "distance_cm": number
  - "angle_deg": number
  - "color": string
If you cannot understand, answer:
  {"action":"error","msg":"I don't understand the request"}
`;

  const fullPrompt = `${systemPrompt}\nUser: ${prompt}\nAssistant:`;

  const result = await chat.generate(fullPrompt, CONFIG.generationOpts);

  // Tenta parsear; se falhar devolve um objeto de erro padrão
  try {
    return JSON.parse(result);
  } catch {
    return {
      action: "error",
      msg: "Model output could not be parsed as JSON",
      raw: result,
    };
  }
}

/**
 * Fallback – envia a mesma mensagem para a sua API (vLLM ou OpenAI).
 * O payload inclui o provider (vllm | openai | hf) para que o backend escolha.
 */
async function generateWithFallback(prompt) {
  const payload = {
    prompt,
    provider: "webllm", // ajuste: "vllm", "openai", "hf", ou deixe vazio para o padrão da sua API
  };

  const resp = await fetch(CONFIG.fallbackUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!resp.ok) {
    const txt = await resp.text();
    throw new Error(`Fallback API error ${resp.status}: ${txt}`);
  }

  const data = await resp.json();
  if (!data.success) {
    throw new Error(`Fallback returned error: ${JSON.stringify(data)}`);
  }
  return data.answer; // já JSON estruturado
}

/* --------------------------------------------------------------
   PUBLIC API
   -------------------------------------------------------------- */
let _cachedChat = null; // evitar recarregamento a cada chamada

/**
 * Função única que seu front‑end chama.
 * Ela decide dinamicamente a estratégia (GPU‑only, offload, fallback).
 *
 * @param {string} prompt Texto do usuário
 * @returns {Promise<object>} Resposta JSON da IA
 */
export async function askModel(prompt) {
  // 1️⃣ Se o usuário quiser forçar fallback (por ex., debug), usamos direto
  if (CONFIG.forceFallback) {
    console.log("[Runner] Forced fallback");
    return await generateWithFallback(prompt);
  }

  // 2️⃣ Detecta WebGPU
  const gpuInfo = await getGpuInfo();
  if (!gpuInfo) {
    console.warn("[Runner] WebGPU not available → fallback");
    return await generateWithFallback(prompt);
  }

  console.log(
    `[Runner] GPU detected – approx VRAM: ${gpuInfo.approxVramGb.toFixed(
      2
    )} GB`
  );

  // 3️⃣ Decide se cabe na GPU
  const needsOffload = gpuInfo.approxVramGb < CONFIG.maxVramGb;
  if (needsOffload && !CONFIG.gpuOffload) {
    // Se não queremos offload, caímos no fallback
    console.warn(
      `[Runner] GPU too small (${gpuInfo.approxVramGb.toFixed(
        2
      )} GB < ${CONFIG.maxVramGb} GB) and offload disabled → fallback`
    );
    return await generateWithFallback(prompt);
  }

  // 4️⃣ Carrega (ou reutiliza) o modelo WebLLM
  if (!_cachedChat) {
    console.log("[Runner] Loading model via WebLLM …");
    _cachedChat = await loadModel();
  } else {
    console.log("[Runner] Model already loaded (cached)");
  }

  // 5️⃣ Gera a resposta
  try {
    const answer = await generateWithWebLLM(_cachedChat, prompt);
    // Se a IA devolveu um objeto de erro, ainda assim retornamos (para o front saber)
    return answer;
  } catch (e) {
    console.error(`[Runner] Erro durante geração WebLLM: ${e.message}`);
    // Como último recurso, tentamos fallback
    console.warn("[Runner] Trying fallback after WebLLM failure …");
    return await generateWithFallback(prompt);
  }
}