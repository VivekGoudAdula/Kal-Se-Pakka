# Kal Se Pakka

Hindi / Hinglish squat coach with a hands-free workout at **/squats**. Voice practice at **/** and camera-only practice are also available.

## Live workout

Open [the workout](https://kal-se-pakka-sarvam.vercel.app/squats), choose **Start workout** and grant camera and microphone access. Take your time stepping back. Stand sideways with shoulder, hip, knee and ankle visible. Hold still for 1.5 seconds, then wait for MIC ON. Mummy counts full reps in Hindi and queues a randomly selected joke for each shallow attempt. All seven play in shuffled order. Interruptions and the end of a 12-rep set clear pending jokes. Only attempt movements within your comfortable range.

Say “Mummy, mann nahi kar raha” to hear a roast. Try “Mummy, ghutne mein dard hai” during playback. “Bas ho gaya” ends the set too. After fatigue, pain, a stop request, an uncertain decision or a failed voice request, a new set requires an explicit start.

The microphone track is disabled during positioning. During the set, Silero VAD detects speech locally. Detected speech interrupts playback and pauses counting. Speech clips go through the server to Sarvam for transcription and classification. If two phrases arrive close together, the app waits for both decisions before resuming. Silence does not time out the set.

Keyword recognition needs a network connection. Background voices or speaker echo can trigger false pauses and quiet speech can be missed. Use headphones in a quiet space. Stop exercising yourself and use the always-visible Stop control if needed. Closing or hiding the tab stops capture.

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

In standalone voice practice the mic is off during replies. Tap Stop at any time to cancel locally. Voice keywords require a transcript and cannot work offline. An ambiguous decision or service failure ends the conversation. The browser shows millisecond estimates from the last detected speech frame to playback scheduling, including the silence window. Manual send times start at the tap. The console logs timings without transcripts.

## Android acceptance

On an HTTPS preview in Android Chrome run the examples above, check timing and sound, stop during a reply, background the tab during capture and deny microphone access to check recovery. Physical phone verification is pending.

## Sarvam integrations

- [Saaras](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/rest-api) — POST /speech-to-text, multipart WebM, saaras:v4 with codemix.
- [Prism](https://docs.sarvam.ai/api-reference/decisions/systemone) — POST /v2/systemone, sarvam-prism. Evaluate probabilities. Pause locally on speech onset. Stop on danger, failed recognition or uncertainty. Honour explicit stops and rest requests. Keep a local stop control available even during playback.
- [Bulbul](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/overview) — POST /text-to-speech, bulbul:v4-flash. Pre-render fixed Hindi lines including the twelve counts.
- [105B](https://docs.sarvam.ai/api/token-factory/chat-completions) — POST /v2/chat/completions, sarvam-105b for the post-session summary only.

The first three are implemented. 105B is planned only for summaries.

## Verification

Run `node scripts/set.mjs http://localhost:3000` for simulated movement and real clip playback. For the live integration check, generate the speech fixtures below, save [Google’s standing fixture](https://storage.googleapis.com/mediapipe-assets/male_full_height_hands.jpg) to .test-voice/standing.jpg and run `node scripts/workout.mjs http://localhost:3000`. This uses a simulated camera and microphone with live API calls. On Android, check a whole set without touching the screen, include a shallow attempt, and separately test interruption and stop commands.

Run `node --experimental-strip-types --test scripts/safety.test.mjs` on Node 22.15 for offline intent checks. Run `node --env-file=.env scripts/voice.mjs` to generate missing Bulbul clips or append `--refresh` to replace them. The checked-in audio is pre-generated so ordinary playback costs no TTS credits.

For live tests, generate synthetic Hindi inputs with `node --env-file=.env scripts/voice.mjs --fixtures`. With the server running, use `node scripts/check-voice.mjs http://localhost:3000` for API checks or `node scripts/browser.mjs http://localhost:3000` for desktop Chrome with a synthetic mic. These tests use Sarvam credits. No real mic is needed.
