// THE ONLY FILE THAT TALKS TO THE AI.
//
// This is the only file that changes if the AI provider or the hosting
// changes. Everything else in the project asks this file for an answer and
// never calls an AI itself.
//
// Why keep it all in one place? The AI needs a secret key, and anyone who
// sees the key can use it and run up the bill. A web page cannot keep a
// secret: every file the browser downloads can be read by whoever opens it.
// So this file only ever runs on the computer doing the hosting, never in
// the browser, and the key stays there.
//
// Today it uses Gemini, the same as Projects 3 and 4. To use something else,
// rewrite the inside of askAI below. Keep the shape the same: a prompt goes
// in, text comes out. Nothing else in the project will notice the change.

import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const envModel = process.env.AI_MODEL?.trim();
const MODEL = envModel && /^(models\/)?gemini-/i.test(envModel) ? envModel : 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.1-flash-lite';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let cachedClient = null;
let cachedKey = null;

function getClient(key) {
  if (!cachedClient || cachedKey !== key) {
    cachedKey = key;
    cachedClient = new GoogleGenAI({
      apiKey: key,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

// Asks once. Returns the answer, or says the AI was too busy to answer.
async function askOnce(prompt, key, model) {
  const ai = getClient(key);
  let timer;
  try {
    const params = {
      model,
      contents: prompt,
    };
    if (/gemini-4-/i.test(model)) {
      params.config = { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } };
    }
    const response = await Promise.race([
      ai.models.generateContent(params),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('TIMEOUT')), 15000);
      }),
    ]);

    const text = response.text || '';
    if (!text.trim()) throw new Error('The AI sent back an empty answer.');
    return { text };
  } catch (err) {
    const status = err?.status;
    const msg = err?.message || String(err);
    if (
      msg === 'TIMEOUT' ||
      status === 429 ||
      status === 500 ||
      status === 503 ||
      /\b(429|500|503)\b|RESOURCE_EXHAUSTED|UNAVAILABLE/i.test(msg)
    ) {
      console.error(`The AI was busy (${model}): ${msg.slice(0, 300)}`);
      return { busy: true };
    }
    throw new Error(`The AI answered with an error: ${msg.slice(0, 200)}`);
  } finally {
    clearTimeout(timer);
  }
}

export async function askAI(prompt) {
  const key =
    process.env.GEMINI_API_KEY_2?.trim() ||
    process.env.GEMINI_API_KEY2?.trim() ||
    process.env['GEMINI_API_KEY 2']?.trim() ||
    process.env.GEMINI_API_KEY?.trim();
  if (!key) {
    throw new Error('The GEMINI_API_KEY secret is missing, so the judges cannot think. See the README.');
  }

  // Try the primary model first, and fall back to gemini-3.1-flash-lite if busy or slow.
  const attempts = [
    { model: MODEL, wait: 0 },
    ...(MODEL !== FALLBACK_MODEL ? [{ model: FALLBACK_MODEL, wait: 0 }] : []),
    { model: FALLBACK_MODEL, wait: 2000 },
    { model: MODEL, wait: 2000 },
  ];
  for (const attempt of attempts) {
    if (attempt.wait) await sleep(attempt.wait);
    const answer = await askOnce(prompt, key, attempt.model);
    if (!answer.busy) return answer.text;
  }

  const err = new Error('The AI is very busy right now. Wait a minute, then try again.');
  err.busy = true; // lets other code tell "busy" apart from "broken"
  throw err;
}
