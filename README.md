# Kal Se Pakka

Hindi / Hinglish squat coach with two practice modes. Start talking, wait for Mummy to finish, then speak. She teases harmless excuses, offers rest for fatigue and drops the jokes on a warning. Choose **Squat camera** for on-device counting with the microphone off.

## Squat camera

Open /squats on localhost or HTTPS. Prop your phone at hip height, turn sideways, show your whole body and stand still until Ready. The mirrored skeleton shows the tracked knee in orange. The camera stops on Stop or when the page is hidden.

The counter estimates angles from the side view. A full rep needs a bent knee (at most 110°), a thigh within about 10° of horizontal or lower, and a return to standing. A shallower bend with enough hip movement increments only the half count. Occlusion or an extended gap discards the current attempt. Estimates depend on framing and perspective. Use a comfortable range.

The app serves Google's [Pose Landmarker Lite](https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task) and the MediaPipe runtime locally. npm run dev and npm run build prepare the runtime from the installed package. Camera frames are never uploaded.

Run `node --experimental-strip-types --test scripts/squats.test.mjs` for simulated counter tests. Run `node scripts/camera.mjs http://localhost:3000 path/to/pose.jpg` with [Google's pose fixture](https://storage.googleapis.com/mediapipe-assets/pose.jpg) for Chrome camera checks. Physical acceptance requires ten correctly counted full repetitions and separate shallow attempts on a phone.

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
