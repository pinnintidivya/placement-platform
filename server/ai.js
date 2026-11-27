// One small helper for every AI feature. Set GEMINI_API_KEY or ANTHROPIC_API_KEY in .env.
// Without a key the AI routes return a friendly message and the rest of the site works normally.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Asks Google which Flash models this key can call, so we never depend on old model names
let cache = { at: 0, list: [] };
async function discover() {
  if (Date.now() - cache.at < 3600e3 && cache.list.length) return cache.list;
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key=${process.env.GEMINI_API_KEY}`);
    const d = await r.json();
    const list = (d.models || [])
      .filter((m) => (m.supportedGenerationMethods || []).includes("generateContent"))
      .map((m) => m.name.replace("models/", ""))
      .filter((n) => /^gemini-.*flash/.test(n) && !/(tts|live|image|audio|embedding|transcribe|omni|robotics|computer|thinking|exp)/.test(n))
      .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
    cache = { at: Date.now(), list };
    return list;
  } catch { return []; }
}

// Tries up to 5 models. A busy model (429/503) gets one retry, then we move to the next.
async function gemini(prompt) {
  const models = [...new Set([process.env.GEMINI_MODEL, ...(await discover()), "gemini-3.5-flash", "gemini-3.5-flash-lite"].filter(Boolean))].slice(0, 5);
  let last = "AI request failed";
  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json" } }),
      });
      const d = await r.json().catch(() => ({}));
      if (r.ok) { const t = d.candidates?.[0]?.content?.parts?.[0]?.text; if (t) return t; last = "empty answer"; break; }
      last = d.error?.message || last;
      if (/api key/i.test(last)) throw new Error("Google rejected the API key. Create a new key in AI Studio and update GEMINI_API_KEY in .env.");
      if (r.status === 429 || r.status === 503) { await sleep(1500); continue; }
      break; // model not found or not allowed for this key: try the next one
    }
  }
  const e = new Error(`The AI service is busy or unavailable right now. Please try again in a minute. (${last})`);
  e.status = 503;
  throw e;
}

async function ask(prompt) {
  if (process.env.GEMINI_API_KEY) return gemini(prompt);
  if (process.env.ANTHROPIC_API_KEY) {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: process.env.AI_MODEL || "claude-haiku-5-5", max_tokens: 1800, messages: [{ role: "user", content: prompt }] }),
    });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error?.message || "AI request failed");
    return (d.content || []).map((b) => b.text || "").join("");
  }
  const e = new Error("AI is not switched on yet. The site owner needs to add an AI key in the server settings.");
  e.status = 503;
  throw e;
}

// Turns the model's reply into an object, even if it wrapped it in code fences
function parse(text) {
  const t = text.replace(/```json|```/g, "").trim();
  try { return JSON.parse(t); } catch {
    const a = t.indexOf("{"), b = t.lastIndexOf("}");
    if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch {} }
    throw new Error("The AI gave an unreadable answer. Please try again.");
  }
}

// Each student gets 40 AI calls per day so a shared key cannot be drained
const used = new Map();
function allowed(userId) {
  const key = new Date().toISOString().slice(0, 10);
  const e = used.get(userId);
  if (!e || e.key !== key) { used.set(userId, { key, n: 1 }); return true; }
  return ++e.n <= 40;
}

module.exports = { ask, parse, allowed };