# VeriText — AI Detector & Humanizer

Check text for AI-generated patterns and rewrite it to read naturally, in a
calm, easy-on-the-eyes workspace. Runs on Groq only — no other provider, no
provider picker in the UI.

## Run locally

**Prerequisites:** Node.js 18+

1. Install dependencies:
   `npm install`
2. Open `.env` and paste a Groq API key into `GROQ_API_KEY`. Get one at
   https://console.groq.com/keys.

   **Important:** the Groq key that shipped with the original version of this
   project was shared in plaintext, so treat it as already exposed. Rotate it
   in the Groq console and use the new key here — do not reuse the old one.
3. Run the app:
   `npm run dev`
4. Open http://localhost:3000

## Security note

The API key is read from `.env` on the server only — the UI has no field to
enter a key, and no key is ever sent to the browser. `.env` is already listed
in `.gitignore`, so it won't be committed if you push this to a repo.

## What changed from the previous version

- One provider (Groq) — the settings modal, provider switcher, and Gemini
  fallback are gone.
- History is gone; nothing is saved to `localStorage` between sessions.
- The "recheck with detector" and "re-humanize" buttons are gone — each pass
  is a deliberate, single action.
- Input is capped at 1,500 words, enforced in the UI and on the server.
- The rewrite prompt is instructed never to use em dashes, en dashes, or `--`,
  with a server-side safety net that strips any that slip through.
- Visual identity: a warm ivory workspace (flipped from the earlier dark
  version), Literata (a reading-optimized typeface) for body text, Fraunces
  for display type, a forest-pine/brass-gold/clay accent trio, and a
  word-count "margin" ledger instead of a stats dashboard.
- The humanizer is now a two-pass pipeline instead of one low-temperature
  call:
  1. **Rewrite pass** runs hot (temperature 1.05, with frequency/presence
     penalties) and is instructed to restructure sentences and paragraphs,
     not just swap words. The old 0.2-temperature pass produced very even,
     low-perplexity text, which is exactly what a detector flags on a second
     pass.
  2. **Audit pass** re-reads that draft the way a detector would, specifically
     hunting for uniform sentence rhythm, leftover stock phrasing, and
     too-symmetrical paragraph shapes, and rewrites just those parts.

  This is a real fix for round-tripping (paste the output back into a
  detector and the score holds instead of spiking), not a guarantee against
  every detector. Treat `estimatedBypassScore` as an estimate, as the UI
  already notes.

## Production build

- `npm run build` — builds the frontend with Vite and bundles the server with esbuild
- `npm start` — runs the production server from `dist/server.cjs`