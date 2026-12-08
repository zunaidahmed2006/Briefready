import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { buildSystemPrompt } from "@/lib/prompt";
import { verifyQuotes, norm } from "@/lib/verifyQuotes";

const MAX_CHARS = 3000;
const COOLDOWN_MS = 60_000;
const TIMEOUT_MS = 12_000;

const Schema = z.object({
  items: z.array(
    z.object({
      dimension: z.string(),
      status: z.enum(["confirmed", "unclear", "missing"]),
      quote: z.string().nullable(),
      action: z.string(),
    })
  ),
  questions: z.array(z.object({ text: z.string(), priority: z.number() })),
  urgency: z.object({ urgent: z.boolean(), quote: z.string().nullable() }).optional(),
});

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const withTimeout = <T>(p: Promise<T>, ms: number): Promise<T> =>
  Promise.race([
    p,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(Object.assign(new Error("timeout"), { status: 408 })), ms)
    ),
  ]);

// Models that just hit a rate limit are tried last for a minute (resets when the server restarts)
const cooldown = new Map<string, number>();

interface Attempt {
  provider: "groq" | "gemini";
  model: string;
}

const list = (v: string | undefined, fallback: string) =>
  (v || fallback)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

// Groq first (fast), then Gemini. A provider with no key is skipped.
function buildAttempts(): Attempt[] {
  const out: Attempt[] = [];
  if (process.env.GROQ_API_KEY) {
    list(process.env.GROQ_MODELS, "openai/gpt-oss-20b,qwen/qwen3.8-27b").forEach((model) =>
      out.push({ provider: "groq", model })
    );
  }
  if (process.env.GEMINI_API_KEY) {
    list(process.env.GEMINI_MODELS || process.env.GEMINI_MODEL, "gemini-3.5-flash-lite,gemini-3.5-flash").forEach(
      (model) => out.push({ provider: "gemini", model })
    );
  }
  return out;
}

async function callGroq(model: string, system: string, user: string): Promise<string> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        response_format: { type: "json_object" },
        temperature: 0,
      }),
      signal: ctrl.signal,
    });
    if (!res.ok) throw Object.assign(new Error(`Groq ${res.status}`), { status: res.status });
    const data = await res.json();
    return data.choices?.[0]?.message?.content ?? "";
  } catch (err) {
    if ((err as Error).name === "AbortError") throw Object.assign(new Error("timeout"), { status: 408 });
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function callGemini(model: string, system: string, user: string): Promise<string> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
  const response = await withTimeout(
    ai.models.generateContent({
      model,
      contents: user,
      config: { systemInstruction: system, responseMimeType: "application/json", temperature: 0 },
    }),
    TIMEOUT_MS
  );
  return response.text ?? "";
}

export async function POST(req: Request) {
  const attempts = buildAttempts();
  if (attempts.length === 0) {
    return NextResponse.json(
      { error: "Add GROQ_API_KEY or GEMINI_API_KEY to .env.local." },
      { status: 500 }
    );
  }

  let text = "";
  try {
    const body = await req.json();
    text = String(body.text ?? "").trim();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (text.length < 5) return NextResponse.json({ error: "Message is too short." }, { status: 400 });
  if (text.length > MAX_CHARS) return NextResponse.json({ error: `Message is over ${MAX_CHARS} characters.` }, { status: 400 });

  const system = buildSystemPrompt(new Date().toISOString().slice(0, 10));
  const user = `Client message:\n"""\n${text}\n"""`;

  // Models that are not cooling down go first
  const now = Date.now();
  const cooling = (a: Attempt) => (cooldown.get(`${a.provider}:${a.model}`) ?? 0) > now;
  const ordered = [...attempts.filter((a) => !cooling(a)), ...attempts.filter(cooling)];

  const badProviders = new Set<string>();
  const t0 = Date.now();

  for (const a of ordered) {
    if (badProviders.has(a.provider)) continue;
    const key = `${a.provider}:${a.model}`;

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const raw =
          a.provider === "groq" ? await callGroq(a.model, system, user) : await callGemini(a.model, system, user);

        // Strip thinking tags and code fences some models add
        const clean = raw
          .replace(/<think>[\s\S]*?<\/think>/g, "")
          .replace(/```json|```/g, "")
          .trim();
        const parsed = Schema.parse(JSON.parse(clean));

        // Any quote not found word-for-word becomes "missing"
        const items = verifyQuotes(parsed.items, text);
        const questions = parsed.questions
          .sort((x, y) => x.priority - y.priority)
          .slice(0, 6)
          .map((q, i) => ({ ...q, priority: i + 1 }));

        // The urgency flag is only kept if its quote really appears in the message
        const u = parsed.urgency;
        const urgency =
          u && u.urgent && u.quote && norm(text).includes(norm(u.quote))
            ? { urgent: true, quote: u.quote }
            : { urgent: false, quote: null };

        console.log(`[review] answered by ${key} in ${Date.now() - t0}ms`);
        return NextResponse.json({ items, questions, urgency });
      } catch (err) {
        const e = err as { status?: number; message?: string };
        const status = e.status;

        // Bad key: skip every model from that provider
        if (status === 401 || status === 403 || (a.provider === "gemini" && status === 400 && /api key/i.test(e.message ?? ""))) {
          badProviders.add(a.provider);
          console.warn(`[review] ${a.provider} key rejected, skipping provider`);
          break;
        }
        // Model name wrong, retired, or it produced invalid JSON: next model
        if (status === 404 || status === 400) {
          console.warn(`[review] ${key} unusable (${status}), skipping`);
          break;
        }
        // Rate limited: cool it down and move on straight away
        if (status === 429) {
          cooldown.set(key, Date.now() + COOLDOWN_MS);
          console.warn(`[review] ${key} rate limited, switching`);
          break;
        }
        // Too slow: move on
        if (status === 408) {
          console.warn(`[review] ${key} timed out, switching`);
          break;
        }
        // Busy or bad output: one retry, then the next model
        console.warn(`[review] ${key} failed (${status ?? "bad output"}), attempt ${attempt + 1}`);
        if (attempt === 0) await sleep(600);
      }
    }
  }

  const keyHint = badProviders.size > 0 ? ` Check the ${[...badProviders].join(" and ")} API key in .env.local.` : "";
  return NextResponse.json(
    { error: `Every AI model is busy or out of free quota right now. Try again in a minute.${keyHint}` },
    { status: 502 }
  );
}