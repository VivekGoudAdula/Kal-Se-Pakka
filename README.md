# Kal Se Pakka

A Hindi / Hinglish squat coach. Phase 0 is a device check. Record up to five seconds and play it back locally. Hiding the page or recording again discards the clip. No uploads, AI calls, camera or rep tracking in this phase.

## Setup

Use Node 22 and npm. Run `npm ci`, then `npm run dev`. Open http://localhost:3000 on the same computer. Run `npm run build` and `npm start` for production.

For future server routes, copy .env.example to .env.local and set SARVAM_API_KEY privately. Keep it out of client variables and source control. The device check needs no key.

## Android acceptance

Use a Vercel HTTPS preview in Chrome. A phone visiting a laptop's plain HTTP LAN address won't have a secure context. Allow the mic, say “Mummy, aaj pakka!”, stop early and play back. Repeat and let the timer stop. Confirm mic use ends. Switch apps while recording and confirm capture ends. Block mic access and check the recovery message. Deployment and phone verification are pending.

## API references for subsequent phases

- [Saaras](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/rest-api) — POST /speech-to-text, multipart WebM, saaras:v4 with codemix.
- [Prism](https://docs.sarvam.ai/api-reference/decisions/systemone) — POST /v2/systemone, sarvam-prism. Evaluate probabilities. Pause locally on speech onset. Stop on danger, failed recognition or uncertainty. Honour explicit stops and rest requests. Keep a local stop control available even during playback.
- [Bulbul](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/overview) — POST /text-to-speech, bulbul:v4-flash. Pre-render fixed Hindi lines. No recording during playback.
- [105B](https://docs.sarvam.ai/api/token-factory/chat-completions) — POST /v2/chat/completions, sarvam-105b for the post-session summary only.

These are documentation checks. Live authentication, latency and speech quality remain untested.
