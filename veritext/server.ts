import "dotenv/config";
import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

const app = express();
const PORT = 3000;
const MAX_WORDS = 1500;

app.use(express.json({ limit: "5mb" }));

const NO_DASH_RULE = `Style rule, follow strictly: never use an em dash (—), en dash (–), or a
double hyphen (--) anywhere in your output. If you would normally reach for one,
use a period, comma, colon, or parentheses instead. Also avoid starting sentences
with "Furthermore," "Moreover," or "In conclusion."`;

function countWords(input: string): number {
  return input.trim().split(/\s+/).filter(Boolean).length;
}

/** Belt-and-suspenders: strip any dash characters the model slips in anyway. */
function stripDashes(input: string): string {
  return input
    .replace(/\s*[—–]\s*/g, ", ")
    .replace(/\s+--\s+/g, ", ")
    .replace(/,\s*,/g, ",");
}

/**
 * Call the Groq API. The key is always read from the server-side .env file,
 * never accepted from the client.
 */
async function generateAIResponse(
  prompt: string,
  systemInstruction: string,
  options: {
    temperature?: number;
    frequencyPenalty?: number;
    presencePenalty?: number;
    appendNoDashRule?: boolean;
  } = {}
): Promise<string> {
  const groqApiKey = process.env.GROQ_API_KEY;

  if (!groqApiKey) {
    throw new Error("GROQ_API_KEY is not configured on the server.");
  }

  const {
    temperature = 0.2,
    frequencyPenalty = 0,
    presencePenalty = 0,
    appendNoDashRule = true,
  } = options;

  const response = await fetch(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${groqApiKey}`,
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [
          {
            role: "system",
            content: appendNoDashRule
              ? `${systemInstruction}\n\n${NO_DASH_RULE}`
              : systemInstruction,
          },
          { role: "user", content: prompt },
        ],
        response_format: { type: "json_object" },
        temperature,
        frequency_penalty: frequencyPenalty,
        presence_penalty: presencePenalty,
      }),
    }
  );

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`Groq API error: ${errText || response.statusText}`);
  }

  const data = await response.json();
  const text = data.choices?.[0]?.message?.content;
  if (!text) {
    throw new Error("Groq API returned an empty response.");
  }
  return text;
}

function parseJson(raw: string): any {
  try {
    return JSON.parse(raw);
  } catch {
    const cleaned = raw.replace(/```json|```/g, "").trim();
    return JSON.parse(cleaned);
  }
}

// Health Check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

// AI Detector API
app.post("/api/detect", async (req, res) => {
  try {
    const { text } = req.body;

    if (!text || typeof text !== "string" || text.trim().length === 0) {
      return res.status(400).json({ error: "Text is required for analysis." });
    }

    const wordCount = countWords(text);
    if (wordCount > MAX_WORDS) {
      return res.status(400).json({
        error: `Text is ${wordCount} words. Trim it to ${MAX_WORDS} words or fewer.`,
      });
    }

    const systemInstruction = `You are an elite AI Text Detector and Linguistic Analysis Engine. You do not
guess impressionistically. You work through an explicit multi-factor rubric, score each factor, then
combine them, so that the same kind of text produces the same kind of verdict every time.

STEP 1 — Score each factor independently on its own 0-100 scale (0 = strongly human signal, 100 =
strongly AI signal). Do this analysis silently, but let it govern your final numbers.

1. Sentence-length variance (burstiness). Compute the rough spread of sentence lengths. Human writing
   swings between very short and long sentences in the same paragraph. AI writing tends to hover in a
   narrow band (commonly 15-25 words) with few outliers. Tight variance = high score on this factor.
2. Lexical predictability (perplexity proxy). Are word choices the single most expected next word given
   the context, or does the text take less-obvious, more idiosyncratic phrasing? Formulaic, "safe" word
   choice throughout = high score.
3. Structural uniformity. Do paragraphs repeat the same shape (topic sentence, 2-3 supporting points,
   wrap-up)? Do lists use suspiciously parallel/symmetrical construction ("not only... but also",
   perfect triads)? Uniform shape = high score.
4. Stock AI phrasing. Count concrete hits for: "furthermore", "moreover", "in conclusion", "it is
   imperative", "cutting-edge", "paramount", "seamlessly", "delve", "boasts", "underscores", "robust",
   "landscape", "realm", "in today's world", "plays a vital role", "it's important to note that", and
   similar. Score proportional to density, not raw count (a 40-word text with two hits is a bigger deal
   than a 1000-word text with two hits).
5. Human disfluency signals (this factor runs in reverse: high score here pulls the OVERALL result
   toward human, it does not average against the others). Look for: typos/misspellings, inconsistent
   capitalization or spacing, run-on sentences, comma splices, dropped words, informal contractions,
   digressions/tangents, self-corrections, inconsistent register within the same piece. Real AI output
   is virtually never internally inconsistent like this — genuine hits here are strong, close-to-decisive
   evidence of human origin and should dominate the other four factors rather than being outvoted by them.

STEP 2 — Combine factors into overallAiScore:
- Start from a weighted blend of factors 1-4 (roughly equal weight, adjust for how much evidence each
  actually offers in this specific text — a very short text may not give factor 1 enough sentences to
  be meaningful, in which case lean more on 2-4).
- If factor 5 found genuine, clear disfluencies (not just informal tone, actual errors or inconsistency),
  cap the final overallAiScore at 35 regardless of how high factors 1-4 scored. One or two real typos or
  a broken sentence in an otherwise clean piece is still enough to justify capping in the 20-35 range,
  not just under 40.
- If factor 5 found nothing, the final score can legitimately sit anywhere the other factors support,
  including above 85.
- Do not default to the middle of the range as a "safe" answer. A score in the 40-60 band should only
  appear when you can articulate specific conflicting evidence on both sides, not as a hedge against
  uncertainty.

STEP 3 — Sanity-check against these calibration anchors before finalizing:
- 0-15: Clear, unmistakable human markers — multiple disfluencies, strong tangents, inconsistent style.
- 15-40: Probably human, or human with heavy AI-assisted polish. Some unevenness, or clean text with at
  least one genuine disfluency capping it here.
- 40-60: Truly ambiguous — evidence pulls both directions with similar weight. This should be a minority
  of texts you evaluate, not a common landing spot.
- 60-85: Likely AI — even rhythm, generic/safe word choice, and/or structural uniformity, with no
  disfluency signal to counteract it.
- 85-100: Near-certainly AI — extreme uniformity across multiple factors simultaneously, textbook-perfect
  and mechanically regular throughout, heavy stock phrasing.

Be explicit internally about which factors drove the number, and reflect that reasoning in the summary
field so the score is auditable rather than a black-box guess.

IMPORTANT HONESTY NOTE: this is a single language model's estimate based on textual heuristics, not a
calibrated statistical classifier. Do not claim or imply forensic certainty in the summary; phrase
conclusions as "signals suggest" rather than "this is definitively."

Return ONLY valid JSON with this exact structure:
{
  "overallAiScore": number (0 to 100 percentage of AI probability),
  "overallHumanScore": number (0 to 100, where 100 - overallAiScore),
  "confidence": "High" | "Medium" | "Low" (High only when factors 1-4 agree with each other AND factor 5 is unambiguous either way; Medium when most factors agree but one conflicts; Low when the text is short, mixed, or factors genuinely disagree),
  "readability": string (e.g. "College Level - Flesch score 54.2"),
  "perplexity": number (score index 0 to 100, where lower means more predictable AI),
  "burstiness": number (score index 0 to 100, where lower means uniform AI sentence structure),
  "formality": number (0 to 100 percentage),
  "aiTriggersCount": number (total count of flagged AI words/phrases),
  "flaggedSentences": [
    {
      "sentence": string (exact sentence from input text),
      "aiScore": number (0 to 100 AI likelihood for this sentence),
      "reason": string (brief explanation why this sentence sounds AI or human)
    }
  ],
  "flaggedWords": [
    {
      "word": string (exact AI-sounding word or phrase present in the text),
      "category": "overused_phrase" | "academic_jargon" | "robotic_transition" | "predictable_pattern" | "formal_cliche",
      "reason": string (brief reason e.g. "Overused transition phrase common in ChatGPT outputs"),
      "confidence": "high" | "medium" | "low",
      "alternatives": string[] (array of 2-3 human-like synonym replacements)
    }
  ],
  "summary": string (concise 2-3 sentence overview explaining the linguistic evaluation, and if typos or disfluencies pulled the score down, say so explicitly)
}`;

    const prompt = `Analyze the following text for AI probability, identifying specific AI-sounding words, sentences, and perplexity/burstiness metrics:\n\n"""\n${text}\n"""`;

    const jsonText = await generateAIResponse(prompt, systemInstruction);
    const parsed = parseJson(jsonText);

    const result = {
      overallAiScore: Math.min(100, Math.max(0, parsed.overallAiScore ?? 50)),
      overallHumanScore: Math.min(
        100,
        Math.max(0, parsed.overallHumanScore ?? 100 - (parsed.overallAiScore ?? 50))
      ),
      confidence: parsed.confidence || "Medium",
      readability: parsed.readability || "General Reading Level",
      perplexity: parsed.perplexity ?? 45,
      burstiness: parsed.burstiness ?? 35,
      formality: parsed.formality ?? 60,
      aiTriggersCount: parsed.aiTriggersCount ?? (parsed.flaggedWords?.length || 0),
      flaggedSentences: parsed.flaggedSentences || [],
      flaggedWords: parsed.flaggedWords || [],
      summary: stripDashes(parsed.summary || "Analysis complete."),
      analyzedAt: new Date().toISOString(),
    };

    return res.json(result);
  } catch (err: any) {
    console.error("Error in /api/detect:", err);
    return res
      .status(500)
      .json({ error: err.message || "Failed to analyze text." });
  }
});

// Humanizer API
app.post("/api/humanize", async (req, res) => {
  try {
    const {
      text,
      tone = "natural_academic",
      intensity = "balanced",
      targetReadability = "general",
    } = req.body;

    if (!text || typeof text !== "string" || text.trim().length === 0) {
      return res.status(400).json({ error: "Text is required to humanize." });
    }

    const wordCount = countWords(text);
    if (wordCount > MAX_WORDS) {
      return res.status(400).json({
        error: `Text is ${wordCount} words. Trim it to ${MAX_WORDS} words or fewer.`,
      });
    }

    // ---- Pass 1: structural rewrite -----------------------------------
    // The old version ran at temperature 0.2, which is exactly what makes a
    // rewrite re-flag as AI: low temperature means low perplexity and very
    // even sentence rhythm, the two signals detectors weight most heavily.
    // A single lexical find-and-replace pass on top of an already-uniform
    // draft doesn't touch that. This pass runs hot and is told to restructure
    // at the sentence and paragraph level, not just swap words.
    const systemInstructionPass1 = `You are an expert human editor. You take AI-drafted text and rewrite it from
scratch in your own words so it reads like a specific person wrote it in one sitting, not like a template.

Do all of the following, every time:
- Vary sentence length hard: mix short, blunt sentences (3-6 words) with longer, winding ones in the
  same paragraph. Never let three sentences in a row land within a few words of each other.
- Break at least one "rule" of tidy writing on purpose per paragraph: start a sentence with "And" or
  "But", use a sentence fragment for emphasis, or let a thought trail off before circling back.
- Vary paragraph openers. Do not start consecutive paragraphs with the same part of speech or a
  transition word.
- Use contractions where a person would (it's, that's, don't, can't).
- Cut every instance of: "furthermore", "moreover", "in conclusion", "it is imperative", "cutting-edge",
  "paramount", "seamlessly", "delve", "boasts", "underscores", "robust", "landscape", "realm", "in
  today's world", "plays a vital role", "it's important to note that". Replace with a plain, direct
  statement instead of a fancier synonym for the same clause shape.
- Avoid symmetric lists and rule-of-three constructions ("not only... but also", perfectly parallel
  triads). Real writers list two things, or four, or just say it in a sentence.
- Reorder clauses and recombine sentences rather than swapping words in place; at least a third of the
  sentences should have a different shape than the original, not just different vocabulary.
- Keep every fact, name, number, and claim exactly as given. Do not add or remove information.

Tone setting requested: ${tone}
Humanization intensity requested: ${intensity} (subtle: light polish, still applying the rules above lightly;
balanced: natural flow rewrite; maximum: thorough restructuring, reorder paragraphs' internal logic if it
helps the rhythm)
Target readability level: ${targetReadability}

Return ONLY valid JSON with this exact structure:
{
  "humanizedText": string (the complete rewritten text)
}`;

    const prompt = `Rewrite the following text so it reads as one specific human's natural writing, keeping every fact intact:\n\n"""\n${text}\n"""`;

    const draftJson = await generateAIResponse(prompt, systemInstructionPass1, {
      temperature: 1.05,
      frequencyPenalty: 0.5,
      presencePenalty: 0.4,
    });
    const draft = parseJson(draftJson);
    const draftText: string = stripDashes(draft.humanizedText || text);

    // ---- Pass 2: adversarial re-audit ----------------------------------
    // This is the step that actually addresses "the score skyrockets the
    // second time I run it": instead of trusting pass 1, we make a second
    // model call whose only job is to read the pass-1 draft the way a
    // detector would and flag/fix whatever still looks machine-written,
    // before the text ever reaches the user.
    const systemInstructionPass2 = `You are a strict AI-content auditor. You are handed a draft that a previous
writing pass produced, and your only job is to find anything in it that would still trip an AI detector,
then rewrite those parts. Look specifically for:
- Sentences that are all roughly the same length as their neighbors (low burstiness).
- Any leftover stock AI phrasing, hedging, or overly tidy transitions.
- Paragraphs that all follow the identical shape (topic sentence, three supporting points, wrap-up).
- Wording that is *too* clean or symmetrical for how a person actually types.
Fix every instance you find by rewriting that sentence or paragraph, not by lightly editing it. Leave
genuinely natural-sounding parts alone. Keep all facts and meaning unchanged.

Return ONLY valid JSON with this exact structure:
{
  "humanizedText": string (the complete final text after auditing and fixing),
  "changesMade": [
    {
      "original": string (phrase or sentence from the draft that still looked AI-written),
      "replacedWith": string (what you changed it to),
      "reason": string (which detector signal this fixes, e.g. "low burstiness", "stock transition", "too-symmetrical structure")
    }
  ],
  "estimatedBypassScore": number (your honest estimate of remaining AI likelihood percentage, 0 to 100, after your fixes),
  "keyImprovements": string[] (3-4 bullet descriptions of the structural fixes applied, not just word swaps)
}`;

    const auditPrompt = `Here is the draft to audit and fix:\n\n"""\n${draftText}\n"""`;

    const jsonText = await generateAIResponse(auditPrompt, systemInstructionPass2, {
      temperature: 0.7,
      frequencyPenalty: 0.3,
      presencePenalty: 0.2,
    });
    const parsed = parseJson(jsonText);

    const result = {
      originalText: text,
      humanizedText: stripDashes(parsed.humanizedText || text),
      changesMade: parsed.changesMade || [],
      estimatedBypassScore: parsed.estimatedBypassScore ?? 3,
      keyImprovements: (
        parsed.keyImprovements || [
          "Varying sentence structure and length",
          "Removing robotic AI transition words",
          "Enhancing conversational flow and active cadence",
        ]
      ).map(stripDashes),
      tone,
      intensity,
      humanizedAt: new Date().toISOString(),
    };

    return res.json(result);
  } catch (err: any) {
    console.error("Error in /api/humanize:", err);
    return res
      .status(500)
      .json({ error: err.message || "Failed to humanize text." });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
