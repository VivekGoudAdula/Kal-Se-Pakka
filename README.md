# Kal Se Pakka

**“Kal se pakka? Beta, kal aa gaya. Utho!”**

One hands-free set of twelve squats, coached by an Indian mum. Pick **Hindi, English or Telugu**. Talk back in Hinglish or Tenglish. Mummy or Amma counts your full reps, calls out the shortcuts and drops the jokes when you need to stop.

[Start a workout](https://kal-se-pakka-sarvam.vercel.app/) · [Try voice only](https://kal-se-pakka-sarvam.vercel.app/voice) · Sarvam Year-End Hackathon · Hit the Gym

![Kal Se Pakka workout setup with Mummy](docs/home.jpg)

[Hindi on mobile](docs/mobile.jpg) · [Telugu on mobile](docs/telugu.jpg) · [Submission overview](docs/submission.md)

## Pick a coach voice

| Mode | Try an excuse | Try a stop | Try a warning |
| --- | --- | --- | --- |
| Hindi · Hinglish | Mummy, aaj mood nahi hai | Bas ho gaya | Mere ghutne mein dard hai |
| English | Mummy, I feel lazy | Please stop | My knee hurts |
| Telugu · Tenglish | అమ్మా, ఇవాళ మూడ్ లేదు | అమ్మా, చాలు | Amma, naa knee lo pain vastondi |

Choose before starting a set or a voice conversation. The app remembers your preference on this browser. Controls stay in English. Telugu speech has Telugu-script captions with English translations, Hindi speech has Romanized captions with English translations. Reports use English, Hinglish or Tenglish. Speech recognition is guided by your selection.

## Try it in a minute

1. **Hear your name.** Type a first name and tap **Hear Mummy** or **Hear Amma**. The server calls Bulbul for a greeting in your chosen language. No camera or microphone permission is needed for this preview.
2. **Start workout.** Allow the camera and mic. Set the phone at hip height. Stand sideways, fit your shoulder through ankle inside the guide and hold still for 1.5 seconds. The mic stays off until the ready cue.
3. **Try a full rep and a shallow one.** Stand up between attempts. Watch the skeleton and separate counts. Mummy picks from seven shuffled responses for half squats.
4. **Talk to her.** Try “Mummy, mann nahi kar raha” for a roast. Interrupt with “Mummy, ghutne mein dard hai” to see the set end with a caring check-in. “Bas ho gaya” also ends the set.

Headphones help avoid speaker echo. Keep to a comfortable range. Stop moving if something feels wrong. If speech is missed, tap **Stop**. This is a motion estimate, not medical advice.

## The twelve-rep challenge

Turn **Fictional rivals** on for a guided set. Sharma ji ka beta starts three reps ahead and stops at eight. Rep nine triggers Mummy’s introduction to Verma ji ki beti. Rep twelve matches her target. Tap the scoreboard to turn comparisons off. Speech hides the scoreboard while the app checks what you said.

One full squat earns a day on your local calendar. More sets on the same day can raise your best without extending the streak. The browser stores the last qualifying set count, best, day, streak and rival preference. Clearing site data resets them. These are device-level records, shared by anyone using the same browser profile.

Complete a guided set to get Mummy’s report and an optional nudge for tomorrow. **Save PNG** exports counts and remarks without your name, camera image or transcript. Compatible devices also offer a share sheet. Pain, fatigue and uncertain speech skip the report and comparisons. If the summary service fails, completed sets still have a downloadable card with a clearly labelled fallback.

## Where Sarvam powers the workout

| Product | What you can verify | Implementation |
| --- | --- | --- |
| **Sarvam 105B** · `sarvam-105b` | Writes a remark and tomorrow’s nudge after twelve guided squats. Uses language preference and counts for full reps, half reps, excuses, streak and previous set. | [Server route](app/api/summary/route.ts) · [Report card](app/squats/Report.tsx) · [Streak and rivals](lib/habit.ts) |
| **Bulbul** · `bulbul:v4-flash` | A new name or language triggers a personalized greeting on preview or workout start. The animated portrait follows the audio. | [Runtime TTS route](app/api/welcome/route.ts) · [Playback cache](lib/welcome.ts) · [Telugu dialogue](lib/te.json) |
| **Saaras** · `saaras:v4` | Transcribes the microphone with `hi-IN`, `te-IN` or `en-IN` and codemix mode. | [Speech endpoint](app/api/voice/route.ts) · [Live audio capture](lib/workout.ts) |
| **Sarvam Prism** · `sarvam-prism` | Distinguishes harmless excuses, fatigue, explicit stops, pain, ordinary speech and uncertainty. Clear warning or stop keywords bypass classification. | [Decision request](app/api/voice/route.ts) · [Intent rules](lib/intent.ts) |

**Why two Bulbul paths?** A name is only known at runtime. The server builds a fixed greeting, calls `POST /text-to-speech` with the `roopa_hi_companion` speaker, and returns MP3 audio. The browser saves the most recent successful name and audio on this device. Clear the name to remove both. A blank name or failed synthesis uses the standard ready line for the workout.

For predictable lines like “Ek!” and the pain check-in, [the generation script](scripts/voice.mjs) uses the same model and voice ahead of time. [The workout player](lib/workout.ts) preloads the [MP3s](public/voice) and cancels playback when speech interrupts. [Listen to a roast](https://kal-se-pakka-sarvam.vercel.app/voice/roast7.mp3) or [the caring response](https://kal-se-pakka-sarvam.vercel.app/voice/pain.mp3).

## Camera, voice and privacy

- [MediaPipe Pose Landmarker Lite](https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task) runs in the browser. No frames are uploaded. [The counter](lib/squats.ts) uses a side view, a flexed knee, a near-horizontal thigh and a return to standing. Losing the leg cancels an incomplete rep.
- Silero detects speech on the device. In guided mode the mic stays active during playback. Speech pauses counting locally, then the server sends audio to Saaras and, when needed, the transcript to Prism. Pain, fatigue, uncertainty, lost voice service or a stop request end the set. Hiding the tab releases the camera and mic.
- The app does not persist recordings or transcripts. The optional name is sent to Sarvam for synthesis. Camera-only mode needs no Sarvam key. Voice-only practice disables the mic while Mummy talks.
- The main workout works at both `/` and `/squats`. Standalone voice practice is at `/voice`.

## Run locally

Use Node 22.15+, npm and a [Sarvam API key](https://indus.sarvam.ai/). From a fresh checkout run:

```sh
npm ci
```

Copy `.env.example` to `.env`, set `SARVAM_API_KEY` privately, then run:

```sh
npm run dev
```

Open [localhost:3000](http://localhost:3000). For production use `npm run build` and `npm start`. The npm prebuild and predev hooks copy the browser model runtimes into `public/vision`. On Vercel use the Next.js preset, `npm run build`, HTTPS and the server-only environment variable. Never expose the key through a public client variable. Request limits are per server process. Configure deployment-wide usage limits for a shared credit budget.

## Reproduce the checks

Use a local production server and installed Chrome. Tests below assume port 3000. The first two checks require no Sarvam calls.

```sh
node --experimental-strip-types --test scripts/safety.test.mjs scripts/squats.test.mjs scripts/habit.test.mjs
node scripts/set.mjs http://localhost:3000
node scripts/welcome.mjs http://localhost:3000
node scripts/habit-browser.mjs http://localhost:3000
node scripts/languages.mjs http://localhost:3000
```

The welcome check uses a real Bulbul call and checks playback, cache reuse after reload, deletion, validation and service failure. To run simulated voice and camera checks with real API calls, generate test speech with `node --env-file=.env scripts/voice.mjs --fixtures`. Save Google's [standing image](https://storage.googleapis.com/mediapipe-assets/male_full_height_hands.jpg) as `.test-voice/standing.jpg` and its [pose image](https://storage.googleapis.com/mediapipe-assets/pose.jpg) as `.test-voice/pose.jpg`.

```sh
node scripts/workout.mjs http://localhost:3000
node scripts/camera.mjs http://localhost:3000
node scripts/browser.mjs http://localhost:3000
```

The habit browser check supplies synthetic landmarks in Chrome and simulates a summary outage. Append `--live-summary` to use one real 105B call. With the speech fixtures installed, use `--pain` instead to interrupt the ninth rep with recorded speech and a local pain classification.

Run `node --env-file=.env scripts/voice.mjs` to generate missing fixed lines. Use `--lang=te` or `--lang=en` for another language, also supported with `--fixtures`. Add `--refresh` to regenerate that library using credits. Run `node scripts/browser.mjs http://localhost:3000 te` or replace `te` with `en` for voice checks with those fixtures. Pass `--te` or `--en` to the habit browser test to switch coach. Check real devices separately for echo, lighting, camera framing, rep accuracy and spoken interruptions.
