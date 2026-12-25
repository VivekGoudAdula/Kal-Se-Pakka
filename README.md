# Kal Se Pakka

**“Kal se pakka? Beta, kal aa gaya. Utho!”**

A Hindi and Hinglish coach for the days when getting started is the hardest part. Prop up your phone and do one set of twelve squats. Mummy counts out loud, notices the half reps, and knows when to drop the jokes.

[Start a workout](https://kal-se-pakka-sarvam.vercel.app/) · [Try voice only](https://kal-se-pakka-sarvam.vercel.app/voice) · Sarvam Year-End Hackathon · Hit the Gym

![Kal Se Pakka workout setup with Mummy](docs/home.jpg)

[View the mobile layout](docs/mobile.jpg)

## Try it in a minute

1. **Hear your name.** Type a first name and tap **Hear Mummy**. The server calls Bulbul for your Hindi greeting. No camera or microphone permission is needed for this preview.
2. **Start workout.** Allow the camera and mic. Set the phone at hip height. Stand sideways, fit your shoulder through ankle inside the guide and hold still for 1.5 seconds. The mic stays off until the ready cue.
3. **Try a full rep and a shallow one.** Stand up between attempts. Watch the skeleton and separate counts. Mummy picks from seven shuffled responses for half squats.
4. **Talk to her.** Try “Mummy, mann nahi kar raha” for a roast. Interrupt with “Mummy, ghutne mein dard hai” to see the set end with a caring check-in. “Bas ho gaya” also ends the set.

Headphones help avoid speaker echo. Keep to a comfortable range. Stop moving if something feels wrong. If speech is missed, tap **Stop**. This is a motion estimate, not medical advice.

## Where Sarvam powers the workout

| Product | What you can verify | Implementation |
| --- | --- | --- |
| **Bulbul** · `bulbul:v4-flash` | On a new name, **Hear Mummy** or **Start workout** requests a personalized Hindi greeting. The animated portrait follows the returned audio. | [Runtime TTS route](app/api/welcome/route.ts) · [Browser cache and playback buffer](lib/welcome.ts) · [Preview](app/squats/Home.tsx) |
| **Saaras** · `saaras:v4` | Transcribes Hindi and mixed English from the user's microphone in codemix mode. | [Speech endpoint](app/api/voice/route.ts) · [Live audio capture](lib/workout.ts) |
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
node --experimental-strip-types --test scripts/safety.test.mjs scripts/squats.test.mjs
node scripts/set.mjs http://localhost:3000
node scripts/welcome.mjs http://localhost:3000
```

The welcome check uses a real Bulbul call and checks playback, cache reuse after reload, deletion, validation and service failure. To run simulated voice and camera checks with real API calls, generate test speech with `node --env-file=.env scripts/voice.mjs --fixtures`. Save Google's [standing image](https://storage.googleapis.com/mediapipe-assets/male_full_height_hands.jpg) as `.test-voice/standing.jpg` and its [pose image](https://storage.googleapis.com/mediapipe-assets/pose.jpg) as `.test-voice/pose.jpg`.

```sh
node scripts/workout.mjs http://localhost:3000
node scripts/camera.mjs http://localhost:3000
node scripts/browser.mjs http://localhost:3000
```

Run `node --env-file=.env scripts/voice.mjs` to generate missing fixed lines. Add `--refresh` to regenerate the full library using credits. Check real devices separately for echo, lighting, camera framing, rep accuracy and spoken interruptions.
