# Kal Se Pakka

Hindi / Hinglish voice practice for a squat coach. Start talking, wait for Mummy to finish, then speak. She teases harmless excuses, offers rest for fatigue and drops the jokes on a warning. Camera and rep tracking are future work.

## Setup

Use Node 22 and npm. Run `npm ci`, then `npm run dev`. Open http://localhost:3000 on the same computer. Run `npm run build` and `npm start` for production.

Before starting, copy .env.example to .env and set SARVAM_API_KEY privately. Set the same server variable on Vercel. Never use a NEXT_PUBLIC_ key. The app sends each turn to /api/voice and then to Sarvam. It does not persist recordings or transcripts. The server caps requests per process. Set a deployment-wide usage limit before sharing broadly.

## Try a conversation

1. Say “Mummy, mann nahi kar raha.” Listen for a roast and wait for the mic to reopen.
2. Say “Mummy, ghutne mein dard hai.” Expect a concerned check-in and a stop.
3. Start a new conversation and say “Main thak gaya.” Expect rest. Try “Bas ho gaya” separately for an explicit stop.

The mic is off during replies. Tap Stop at any time to cancel locally. Voice keywords require a transcript and cannot work offline. An ambiguous decision or service failure ends the conversation. The browser shows millisecond estimates from the last detected speech frame to playback scheduling, including the silence window. Manual send times start at the tap. The console logs timings without transcripts.

## Android acceptance

On an HTTPS preview in Android Chrome run the examples above, check timing and sound, stop during a reply, background the tab during capture and deny microphone access to check recovery. Physical phone verification is pending.

## Sarvam integrations

- [Saaras](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/rest-api) — POST /speech-to-text, multipart WebM, saaras:v4 with codemix.
- [Prism](https://docs.sarvam.ai/api-reference/decisions/systemone) — POST /v2/systemone, sarvam-prism. Evaluate probabilities. Pause locally on speech onset. Stop on danger, failed recognition or uncertainty. Honour explicit stops and rest requests. Keep a local stop control available even during playback.
- [Bulbul](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/overview) — POST /text-to-speech, bulbul:v4-flash. Pre-render fixed Hindi lines. No recording during playback.
- [105B](https://docs.sarvam.ai/api/token-factory/chat-completions) — POST /v2/chat/completions, sarvam-105b for the post-session summary only.

The first three are implemented. 105B is planned only for summaries.

## Verification

Run `node --experimental-strip-types --test scripts/safety.test.mjs` on Node 22.15 for offline intent checks. Run `node --env-file=.env scripts/voice.mjs` to generate missing Bulbul clips or append `--refresh` to replace them. The checked-in audio is pre-generated so ordinary playback costs no TTS credits.

For live tests, generate synthetic Hindi inputs with `node --env-file=.env scripts/voice.mjs --fixtures`. With the server running, use `node scripts/check-voice.mjs http://localhost:3000` for API checks or `node scripts/browser.mjs http://localhost:3000` for desktop Chrome with a synthetic mic. These tests use Sarvam credits. No real mic is needed.
