// monitor.js
import fetch from "node-fetch";
import pino from "pino";

// =============================
//  CONFIGURAÇÕES (alterar aqui)
// =============================
const BASE_URL = process.env.BASE_URL || "http://localhost:4000/api/ask"; // ← sua API
const INTERVAL_MS = 10_000;               // 10 s entre cada chamada (ajuste conforme precisar)
const TIMEOUT_MS = 8_000;                // tempo máximo de espera por resposta
const PROMPT_LIST = [                    // prompts que queremos testar
  "Qual a cor do céu?",
  "Qual a capital da França?",
  "Conte uma piada curta sobre robôs.",
  "Qual a ação mais segura para pegar um bloco vermelho?",
];                                        // pode ficar vazio → será usado prompt fixo abaixo
const FIXED_PROMPT = "Está tudo funcionando?"; // usado se PROMPT_LIST estiver vazia

// =============================
//  LOGGER (pino – escreve no console + arquivo)
// =============================
const logger = pino({
  level: "info",
  transport: {
    target: "pino-pretty",
    options: {
      colorize: true,
      translateTime: "SYS:standard",
    },
  },
});
// opcional: gravar em arquivo
// const logger = pino(pino.destination({ dest: "monitor.log", sync: false }));

// =============================
//  FUNÇÃO que faz a chamada à IA
// =============================
async function askIA(prompt) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(BASE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, provider: "webllm" }), // ajuste provider se precisar
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} – ${await response.text()}`);
    }

    const data = await response.json();

    // A API que construímos devolve { success: true, answer: {...} }
    if (!data.success) {
      throw new Error(`API retornou error: ${JSON.stringify(data)}`);
    }

    return data.answer; // já JSON (ex.: {action:"move",distance_cm:12})
  } catch (err) {
    // Se abortou, transforma em erro legível
    if (err.name === "AbortError") {
      throw new Error(`Timeout após ${TIMEOUT_MS} ms`);
    }
    throw err;
  }
}

// =============================
//  LOOP principal (setInterval)
// =============================
let counter = 0;

async function runCycle() {
  const prompt = PROMPT_LIST.length
    ? PROMPT_LIST[counter % PROMPT_LIST.length]
    : FIXED_PROMPT;

  logger.info(`=== Pergunta #${counter + 1} ===`);
  logger.info(`Prompt enviado: "${prompt}"`);

  try {
    const answer = await askIA(prompt);
    logger.info(`Resposta da IA: ${JSON.stringify(answer, null, 2)}`);
  } catch (err) {
    logger.error(`Erro ao conversar com a IA: ${err.message}`);
  }

  counter += 1;
}

// Executa imediatamente e depois a cada intervalo
runCycle(); // primeira chamada agora
setInterval(runCycle, INTERVAL_MS);