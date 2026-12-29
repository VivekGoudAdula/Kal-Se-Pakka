# Kal Se Pakka

> **“Kal se pakka? Beta, kal aa gaya. Utho!”**<br>
> “Tomorrow for sure? Well, tomorrow’s here. Up you get!”

**Sarvam Year-End Hackathon · Hit the Gym · Vivek Goud Adula**

[Start a workout](https://kal-se-pakka-sarvam.vercel.app/) · [Try voice practice](https://kal-se-pakka-sarvam.vercel.app/voice) · [See a sample report](docs/tamil-report.png) · [Run locally](#run-locally)

Kal Se Pakka is a mobile web workout coach for anyone who keeps promising to start *tomorrow*. Prop up your phone, pick one of six exercises and aim for a set of 12. An animated Indian mum counts out loud, notices partial reps and listens when you interrupt her. She speaks **10 Indian languages plus English**.

The most important interaction takes two sentences. Say **“Mummy, mann nahi kar raha”** and she may tease you about having plenty of time for reels. Say **“Mummy, ghutne mein dard hai”** and the set ends with a caring check-in. The scoreboard disappears. There’s no demand for one more rep.

<p align="center">
  <img src="docs/meet.jpg" width="30%" alt="Hindi welcome screen with Mummy and the language picker">
  <img src="docs/moves.jpg" width="30%" alt="Six exercises and an optional Document AI scan">
  <img src="docs/ready.jpg" width="30%" alt="Side-view setup instructions for push-ups before starting">
</p>

[Eight Sarvam integrations](#eight-sarvam-integrations) · [Demo walkthrough](#demo-walkthrough) · [Exercise tracking](#exercise-tracking) · [Language examples](#language-examples) · [Voice decisions](#voice-decisions) · [Reports and streaks](#reports-and-streaks) · [Privacy](#privacy) · [Tests](#reproduce-the-checks)

## Eight Sarvam integrations

Each product has a specific job. A single rep requires no cloud call. MediaPipe estimates joint positions in the browser, the counter decides when a movement is complete, and the browser plays an existing Bulbul clip. Sarvam’s live APIs handle new input, such as a spoken sentence, a first name, an uploaded plan or a completed set.

| Sarvam product | What it does here | How to verify it | Source |
| --- | --- | --- | --- |
| **Dictate** · `dictate-v1` | Writes an editable description of a movement from a short spoken clip. | On the picker expand **Forgot the name?** and tap **Speak**. Review the text before searching. | [Microphone and editor](app/squats/FindMove.tsx) · [Dictate route](app/api/find/route.ts) |
| **Token Factory** · `embeddinggemma-2` | Ranks the six workouts by meaning using the Embeddings API. | Type “lift both arms out sideways to shoulder height” and tap **Find moves**. Look for lateral raises. | [Embeddings request](app/api/find/route.ts) · [Ranking](lib/find.ts) |
| **Saaras** · `saaras:v4` | Turns speech into a transcript in code-mixed mode. Also identifies the spoken language during setup. | Tap **Auto-detect**, speak a complete sentence and pause. Look for the transcript and selected language. | [Voice route](app/api/voice/route.ts) · [Capture](lib/listen.ts) |
| **Sarvam Prism** · `sarvam-prism` | Classifies an utterance as an excuse, fatigue, pain, a stop, harmless conversation or uncertainty. | Try an excuse in voice practice. A clear stop can bypass Prism. | [Classification request](app/api/voice/route.ts) · [Decision rules](lib/intent.ts) |
| **Bulbul** · `bulbul:v4-flash` | Gives Mummy her voice. Generates personalized greetings on demand and fixed workout audio ahead of time. | Enter a new first name and tap **Hear Mummy**. Compare the [squat joke](public/voice/roast7.mp3) and [pain response](public/voice/pain.mp3). | [Welcome route](app/api/welcome/route.ts) · [Voice generator](scripts/voice.mjs) · [Playback](lib/workout.ts) |
| **Mayura / Sarvam Translate** · `mayura:v1` | Checks the language of a setup transcript, provides an approximate English translation and localizes completed reports in eight languages. | Use a Tamil sentence for detection or complete a Tamil guided set. | [Translation client](lib/mayura.ts) · [Language picker](app/Language.tsx) |
| **Document AI** · Extract | Reads a plan or report image and returns the first supported exercise it can identify. | Upload the [sample Tamil report](docs/tamil-report.png). Expect **Use Squats**. | [Scanner](app/squats/Scan.tsx) · [Extraction route](app/api/document/route.ts) |
| **Sarvam 105B** · `sarvam-105b` | Writes a short remark about the completed set and an optional invitation to return tomorrow. | Finish 12 guided reps. Check the report source and save the card. | [Summary route](app/api/summary/route.ts) · [Report renderer](app/squats/Report.tsx) |

### Follow a request through the application

```mermaid
flowchart TD
  A[Choose language or speak] --> B[Saaras]
  B --> C[Mayura language check and English translation]
  C --> D[Confirm coach language]
  A --> D
  D --> E[Bulbul greeting]
  E --> F[Pick exercise]
  F --> G[Manual selection]
  F --> V[Dictate or type a description]
  V --> W[Review text and search with Token Factory]
  W --> I
  F --> H[Optional image to Document AI]
  H --> I[Confirm suggestion]
  G --> J[Start guided set]
  I --> J
  J --> K[MediaPipe and local rep counter]
  K --> L[Play cached Bulbul count or joke]
  J --> M[Local voice activity detection]
  M --> N[Pause counting and interrupt playback]
  N --> O[Saaras transcript]
  O --> P[Transcript rules and Prism when needed]
  P --> Q[End set or resume]
  K --> R[12 full reps]
  R --> S[105B remark and nudge]
  S --> T[Mayura for eight languages]
  T --> U[Local PNG report]
  S --> U
```

## Demo walkthrough

### First visit

1. Open the [live app](https://kal-se-pakka-sarvam.vercel.app/) on a phone. Choose a language or tap **Auto-detect**. The language stays fixed during a set.
2. Tap **Meet Mummy**. This tap allows the browser to play the greeting. **Skip intro** opens the exercise picker directly.
3. Enter an optional first name. Preview the personalized greeting or continue without a name. The preview needs neither the camera nor the microphone.
4. Choose a move manually or [scan a workout image](#scan-a-workout-image). Read the framing instructions. **Change exercise** takes you back before the set starts.
5. Decide whether to enable **Fictional rivals**. Tap **Start workout** and grant camera and microphone access. The app requests a screen wake lock on supported devices.
6. Move into the guide and hold the starting position for about 1.5 seconds. The workout microphone track stays disabled during positioning. Wait for the ready cue.
7. Complete a movement and return to the starting position. Watch the skeleton, angle, full count and partial count. During guided playback, Mummy moves from her corner to speak and returns when she finishes.

### Three ways to try it

| Mode | Permissions | Best way to explore |
| --- | --- | --- |
| **Start workout** | Camera and microphone | Try a guided set with spoken counts, interruptions, optional rivals and a report. |
| **Start camera only** | Camera | Check framing, skeleton and counters without a Sarvam API key. Stop manually. |
| [**Voice practice**](https://kal-se-pakka-sarvam.vercel.app/voice) | Microphone | Try an excuse, request rest or say stop without exercising. Unlike guided mode, practice turns the mic off during playback. |

For a short review, try the spoken examples in voice practice first. Use a separate guided set for the 12-rep finish. A pain check ends the current set, so it won’t lead to a celebratory completion card.

### Describe a move in your own words

On **Pick your move**, open **Forgot the name? Describe a move**. Type directly or tap **Speak**, describe a movement in the selected coach language and pause. The browser releases the microphone and sends a single clip to Sarvam Dictate via `POST /api/find`. Edit any mistakes before choosing **Find moves**. A degraded Dictate response is labeled as a raw transcript.

Search sends the edited description and six fixed exercise descriptions to Token Factory's `POST /v2/embeddings`. The server uses the query and document prefixes for EmbeddingGemma 2, then ranks the unit vectors by dot product. Each result includes setup instructions. Review the closest two or use the original buttons. These are relative matches from a small catalog, not form analysis or medical recommendations. Search never starts the camera, changes the streak or chooses an exercise automatically. Neither the voice clip nor the query is saved by the app.

[Dictate documentation](https://docs.sarvam.ai/api/api-guides-tutorials/dictate/overview) · [Token Factory model guide](https://docs.sarvam.ai/api/token-factory/models/embeddinggemma-2)

### Scan a workout image

1. Save the [example PNG](docs/tamil-report.png) from a simulated Tamil workout, or crop a photo of your own plan to the exercise list.
2. On **Pick your move**, expand **Scan a plan or report**. Choose a JPEG or PNG up to 4,000,000 bytes. Selecting the file alone does not upload it.
3. Tap **Send to Sarvam & scan**. The [server route](app/api/document/route.ts) checks the type, size and file signature, then submits a multipart request to `POST /doc-ai/v1/job/extract`.
4. The extraction schema asks for one field, `exercise`. The server polls the job status, fetches the structured result and checks it against the [six supported exercise labels](lib/moves.ts). Only a matching label goes back to the picker.
5. Review the suggestion. Tap **Use Squats** for the sample, or choose another move. The camera stays off until you start. If a scan fails, the manual buttons remain available.

**The scan changes only the selected exercise after confirmation.** It never awards reps, modifies a streak, imports historical totals or interprets an injury. The report card itself is drawn by the browser using measured counts and coaching text.

## Exercise tracking

[MediaPipe Pose Landmarker Lite](public/pose-lite.task) tracks one person. The portrait stage fits the entire mirrored camera feed and skeleton without cropping. Dark margins are expected when the camera and screen have different proportions. The counter looks for a starting posture, movement away from it, a sustained target position and a return. A single frame at the target does not earn a rep.

| Exercise | Position the phone | What the counter looks for |
| --- | --- | --- |
| Squats | Side view, hip height, shoulder to ankle visible | Hip drops, knee bends and thigh approaches horizontal. Return to standing. |
| Push-ups | Side view near floor level, hands and feet visible | Start with arms extended. Elbow bends while body and legs stay approximately aligned, then straightens. |
| Arm curls | Side view with shoulder, elbow, wrist and hip visible | The tracked arm curls toward the shoulder and extends again. Keep the upper arm near the torso. |
| Knee lifts | Front view, hips through ankles visible along with shoulders | One knee rises toward hip level while the other leg stays down. Lower the knee. Each side counts separately. |
| Lateral raises | Front view with space for both hands at the sides | Both arms lift out toward shoulder level and return to the sides. |
| Overhead reaches | Front view with space above the head | Both arms reach overhead before returning to the sides. |

**How a partial is counted.** A movement must leave the starting position and return after enough time. If it never reaches the target, it can register as partial. Losing required joints or a gap over 500 ms resets the attempt. A missing joint is not a failed rep.

The [squat counter](lib/squats.ts) checks knee angle, thigh position and relative hip height together. The [other counters](lib/moves.ts) use move-specific thresholds. For example, the push-up detector checks for an elbow angle of 105° or less and a return to at least 153°. These are software heuristics for the camera view, not personalized form prescriptions. The five newer moves have synthetic landmark tests and still need calibration across real devices.

### Mummy’s partial-rep jokes

| Move | A line from the Hindi voice pack |
| --- | --- |
| Squats | “Poora squat karne pe GST lagta hai kya?” |
| Push-ups | “Neeche Wi-Fi nahi aata kya, beta?” |
| Arm curls | “Laddoo hota toh haath munh tak pahunch jaata!” |
| Knee lifts | “Ghutna pehli manzil par hi utar gaya?” |
| Lateral raises | “Pankh kholne ka bhi recharge baaki hai kya?” |
| Overhead reaches | “Upar ke dabbe mein kaju hote toh haath pahunch jaate!” |

Each language has seven squat jokes and three for each other exercise. A shuffled deck avoids immediate repeats. The player permits only one waiting roast, so quick partials don’t create a backlog. See [dialogue](lib/roasts.json), [Hindi squat lines](lib/lines.json) and [the audio queue](lib/workout.ts).

## Language examples

Tap **Auto-detect** before a workout or in voice practice. Say a complete sentence and pause. The microphone closes after the sample. Saaras identifies the spoken language. For Indian languages, Mayura detects the script’s language and gives an approximate English translation. Check the result in the menu and override it if needed. A short or code-mixed phrase can be ambiguous. Your selection stays fixed during the workout and is remembered on this browser.

| Mode | Try an excuse | Try a stop | Try a warning |
| --- | --- | --- | --- |
| Hindi · Hinglish | Mummy, aaj mood nahi hai | Bas ho gaya | Mere ghutne mein dard hai |
| English | Mummy, I feel lazy | Please stop | My knee hurts |
| Telugu · Tenglish | అమ్మా, ఇవాళ మూడ్ లేదు | అమ్మా, చాలు | Amma, naa knee lo pain vastondi |
| Bengali | মা, আজ ইচ্ছে করছে না | থামো | হাঁটুতে ব্যথা |
| Gujarati | આજે મન નથી | બંધ કર | મને ચક્કર આવે છે |
| Kannada | ಇವತ್ತು ಮನಸ್ಸಿಲ್ಲ | ನಿಲ್ಲಿಸು | ಮಂಡಿ ನೋವು |
| Malayalam | ഇന്ന് മടിയാണ് | നിർത്തൂ | മുട്ടിന് വേദന |
| Marathi | आज मूड नाही | थांब | गुडघा दुखतोय |
| Odia | ଆଜି ଇଚ୍ଛା ନାହିଁ | ବନ୍ଦ କର | ମୁଣ୍ଡ ବୁଲୁଛି |
| Punjabi | ਅੱਜ ਮਨ ਨਹੀਂ ਕਰਦਾ | ਰੁਕ | ਗੋਡੇ ਵਿੱਚ ਦਰਦ |
| Tamil | இன்னைக்கு மூடு இல்லை | நிறுத்து | முழங்கால் வலிக்குது |

Controls stay in English. Hindi workout captions use Romanized text. Other Indian languages use native scripts for the fixed coach lines, with English subtitles. Report wording follows a separate path described below.

**How detection works.** The browser sends a short clip with the language set to auto. The voice route asks Saaras for `language_code: unknown` in `codemix` mode. For a non-English result it asks Mayura for an English translation with automatic source detection. The app accepts a supported spoken language when Saaras reports at least 0.70 probability or Mayura agrees. Otherwise it asks for a longer sample or manual selection. The English gloss is approximate, especially for jokes and colloquial expressions.

## Voice decisions

The guided workout separates **hearing speech** from **understanding words**. This distinction matters when the network is slow.

1. [Silero VAD](lib/workout.ts) detects speech in the browser. Once it detects a speech start, the player clears pending audio, interrupts Mummy and pauses the counter. No transcript is needed for that pause.
2. After the utterance ends, the app sends a 16 kHz WAV clip to [the voice route](app/api/voice/route.ts). Saaras transcribes the clip. Keyword checks depend on this transcript, so recognizing *which* words were spoken requires the network.
3. [Transcript rules](lib/intent.ts) can handle a clear warning, stop or uncertain case without Prism. Other utterances go to `POST /v2/systemone` for a constrained choice. The app checks the returned decision and rechecks the transcript in the browser.
4. A guided set resumes only after outstanding decisions clear and speech has ended. The browser logs **Workout voice timing (ms)** with separate Saaras and Prism durations. A null Prism time can mean classification was skipped.

| What the user says or what happens | Guided workout response |
| --- | --- |
| “Mummy, mann nahi kar raha.” | A recognized excuse earns a teasing reply and increments the excuse count. Counting can resume. |
| “I’m talking to my friend.” | Clearly harmless speech can resume without a roast. |
| “I’m tired” or “I need a break.” | End the set for rest. No pressure to finish. |
| “Bas ho gaya.” | End the set. Any full reps already earned can still count toward the habit. |
| “Mere ghutne mein dard hai.” | End the set with the caring response. Hide comparisons and skip the celebratory report. |
| Unclear decision, lost voice service or speech lasting too long | End the guided set conservatively. The user can start again when ready. |

For decisions that reach the confidence checks, the app requires Prism confidence of at least 0.75, chosen-class probability of at least 0.80 and pain probability below 0.05. Explicit warning and stop rules take priority. A 12-second speech timer and a 15-second voice request timeout limit how long the guided session waits.

**Always use the visible Stop control if speech is missed.** The camera and microphone can miss movement or speech. The app cannot determine whether an exercise is safe for an individual. Do not keep moving just to satisfy a counter.

### Why the voice responds quickly

The [voice library](public/voice) contains **508 tracked MP3 files** across the language modes. The [generation script](scripts/voice.mjs) creates fixed lines with Bulbul ahead of time. The player preloads the selected voice and relevant jokes, so a rep does not wait for a speech-generation request. The [animated portrait](app/Mummy.tsx) receives the actual playback clock and buffer.

The exception is the optional name. [Name validation and caching](lib/welcome.ts) accepts a short name of up to 32 characters. The [welcome endpoint](app/api/welcome/route.ts) builds a greeting and requests MP3 audio from Bulbul using the `roopa_hi_companion` speaker. A matching cached name and language can reuse the greeting. If personalization fails, the workout can use the standard ready line.

## Reports and streaks

### The fictional challenge

Turn on **Fictional rivals** for a guided set. Sharma ji ka beta stays three ahead up to eight reps. At nine full reps, Mummy introduces Verma ji ki beti. Twelve matches her target. Both characters are fictional. Tap the scoreboard to hide comparisons. The board also disappears while the app is resolving speech.

### What counts as a workout day

- On release, a set with at least one full rep can earn credit for the current local calendar day, even if you stop early. Partials alone earn no streak credit.
- Another set on the same day can update the best and last counts without adding another day. A missed day breaks the consecutive streak.
- The [habit record](lib/habit.ts) is shared across the six exercises on this browser profile. The previous count may belong to another exercise. There is no account, cloud sync or per-exercise history.

### From the twelfth rep to a shareable card

After a completed guided set the app sends the exercise, full reps, partial reps, excuse count, streak length and previous count to [the summary route](app/api/summary/route.ts). The prompt asks **Sarvam 105B** for two short fields, `note` and `nudge`. The app supplies the measured numbers. The model writes the commentary.

The server checks JSON structure, length, disallowed language and unexpected numbers. Hindi and Telugu reports use Latin-script Hinglish or Tenglish. English uses Indian English. For the eight other languages, Mayura translates the two English fields. If generation, validation or translation fails, the report uses labeled fallback text.

[Report.tsx](app/squats/Report.tsx) draws a PNG with the exercise, full and partial counts, excuses, streak, best set and remarks. **Save PNG** downloads the image. Compatible browsers can open the system share sheet. The exported image excludes the first name, transcript and camera view. A stopped set can show a local recap. Pain, fatigue and uncertain endings skip the report.

[View a Tamil card generated from simulated motion](docs/tamil-report.png) · [Report generation test](scripts/habit-browser.mjs)

## Privacy

| Data | What leaves the browser | What remains on this device |
| --- | --- | --- |
| Camera preview and pose landmarks | No live workout frames or joint coordinates are sent to the app server. | The browser processes the preview during the session. |
| Spoken input | Recorded utterances go through the server to Saaras. Prism may receive transcript text. Mayura may receive the setup transcript. | The app displays the current transcript without saving an audio or transcript history. |
| Optional first name | The greeting text goes to Bulbul for a new personalized voice clip. | The most recent successful personalized greeting and name can be cached. Clear the field to forget them. |
| Plan or report photo | Only an explicit scan sends the selected image through the server to Document AI. | The app does not save the image to a database or import historical performance. |
| Workout results | Completed guided set metrics go to 105B. Mayura can receive the resulting text. | Browser storage keeps the habit record, language, rival preference and last joke choices. A saved PNG is a separate file. |

Hiding the workout tab releases the camera and microphone. Clearing site data resets local preferences and history. On shared devices, other people using the same profile may see saved information. Crop personal details out of uploaded plans. The table describes application behavior and makes no claim about provider-side retention.

## Developer guide

The app uses Next.js 16 App Router, React 19 and TypeScript. Server routes keep the Sarvam key out of the browser. The client uses MediaPipe, the Canvas API, Web Audio, Silero VAD and ONNX Runtime Web.

| Entry point | Responsibility |
| --- | --- |
| [Home](app/squats/Home.tsx) · [Language picker](app/Language.tsx) | Splash, greeting, optional name, language selection, exercise picker and setup |
| [Workout](app/squats/page.tsx) · [Voice practice](app/voice/page.tsx) | Camera lifecycle, pose overlay, guided session, practice and cleanup |
| [POST /api/voice](app/api/voice/route.ts) | Audio in, detected language or transcript, intent and timing out |
| [POST /api/welcome](app/api/welcome/route.ts) | Validated name and language in, personalized MP3 out |
| [POST /api/document](app/api/document/route.ts) | Raw JPEG or PNG in, one validated exercise label out |
| [POST /api/summary](app/api/summary/route.ts) | Completed set metrics in, validated remark and nudge out |
| [Vision setup](scripts/vision.mjs) | Copies MediaPipe, Silero and ONNX runtime assets from installed packages |

## Run locally

Use Node 22.15+, npm and a [Sarvam API key](https://indus.sarvam.ai/). From a fresh checkout run:

```sh
git clone https://github.com/VivekGoudAdula/Kal-Se-Pakka.git
cd Kal-Se-Pakka
npm ci
```

Copy `.env.example` to `.env`, set `SARVAM_API_KEY` privately, then run:

```sh
npm run dev
```

Open [localhost:3000](http://localhost:3000). For production use `npm run build` and `npm start`. The npm prebuild and predev hooks copy the browser model runtimes into `public/vision`. On Vercel use the Next.js preset, `npm run build`, HTTPS and the server-only environment variable. Never expose the key through a public client variable. Request limits are per server process. Configure deployment-wide usage limits for a shared credit budget.

### Production deployment

1. Run `npm run check` and `npm run build`. Run `npm start` in one terminal and use a second terminal for browser checks.
2. Import the repository into Vercel as a Next.js project. Add `SARVAM_API_KEY` to the production environment and redeploy after key changes.
3. Open the HTTPS URL on a phone. Test the initial greeting, permission prompts, a guided interruption, the sample document and a full set. A desktop viewport test cannot verify camera placement on a real phone.

## Reproduce the checks

The offline suite covers motion thresholds, missing landmarks, speech decisions, habit calculations, shuffled roast selection and audio asset checks. Browser tests use Playwright Core with installed Chrome. Live scan, voice, translation and summary checks can consume Sarvam credits. Use synthetic or public test data.

Use a local production server and installed Chrome. Tests below assume port 3000. The first two checks require no Sarvam calls.

```sh
node --experimental-strip-types --test "scripts/*.test.mjs"
node scripts/set.mjs http://localhost:3000
node scripts/onboarding.mjs http://localhost:3000
node scripts/find.mjs http://localhost:3000
node scripts/welcome.mjs http://localhost:3000
node scripts/habit-browser.mjs http://localhost:3000
node scripts/languages.mjs http://localhost:3000
node scripts/detect.mjs http://localhost:3000
```

The find check uses a public voice clip for a live Dictate request and two live Token Factory searches. The onboarding check opens mobile-sized Chrome, verifies the spoken greeting, confirms file selection alone sends no scan, then makes a real Document AI request using the public Tamil sample. It checks confirmation and switching to push-ups.

The welcome check uses a real Bulbul call and checks playback, cache reuse after reload, deletion, validation and service failure. To run simulated voice and camera checks with real API calls, generate test speech with `node --env-file=.env scripts/voice.mjs --fixtures`. Save Google's [standing image](https://storage.googleapis.com/mediapipe-assets/male_full_height_hands.jpg) as `.test-voice/standing.jpg` and its [pose image](https://storage.googleapis.com/mediapipe-assets/pose.jpg) as `.test-voice/pose.jpg`.

```sh
node scripts/workout.mjs http://localhost:3000
node scripts/camera.mjs http://localhost:3000
node scripts/browser.mjs http://localhost:3000
```

The habit browser check supplies synthetic landmarks in Chrome and simulates a summary outage. Append `--live-summary` to use one real 105B call. With the speech fixtures installed, use `--pain` instead to interrupt the ninth rep with recorded speech and a local pain classification.

The detection test uses real Sarvam calls with a recorded Tamil greeting. Append `--all` to test all 11. Use `node scripts/habit-browser.mjs http://localhost:3000 --ta --live-summary` for Tamil report translation and export with simulated motion.

Run `node --env-file=.env scripts/voice.mjs --lang=ta` to generate missing fixed Tamil lines. Other codes are hi, en, te, bn, gu, kn, ml, mr, od and pa. Add `--refresh` only to intentionally regenerate that library using credits. Speech fixtures for `scripts/browser.mjs` support hi, te and en. Check real devices separately for echo, lighting, camera framing, rep accuracy and spoken interruptions.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| No greeting plays | Tap Meet Mummy or the preview button. Check the browser’s site audio permission. Try a blank name to isolate fixed playback from runtime synthesis. |
| Camera or microphone blocked | Use HTTPS or localhost, grant permissions in browser site settings and close other apps using the camera. Try camera-only mode to isolate microphone problems. |
| The setup guide never turns green | Follow the selected exercise’s starting pose, include all required joints and hold still. Push-ups need a low side view with room for hands and feet. |
| Reps keep resetting | Check lighting, body cropping and occlusion. Return to the starting position. A tracking gap or speech interruption can discard an unfinished rep. |
| Mummy hears her own voice | Try headphones or reduce speaker volume. Guided mode deliberately listens during playback. |
| Auto-detection picks the wrong language | Use a longer sentence in one language or select the language manually before the set. |
| Document AI finds no exercise | Check file type and size. Crop to a clear exercise label. Try the sample report or choose a move manually. |
| Report uses fallback text | Check server key configuration, quota, the summary response and translation availability. The measured counts remain available locally. |

## Testing scope

The production flow has been exercised in mobile-sized Chrome with a real Document AI extraction from the sample image. Scripted motion tests use synthetic joint coordinates. They verify counting logic and state transitions, not accuracy for every person, device or camera angle. Language detection tests use recorded clips. Real-world speech, regional phrasing, lighting and echo still need device and native-speaker review.

Built by [Vivek Goud Adula](https://github.com/VivekGoudAdula) for the **Sarvam Year-End Hackathon · Hit the Gym**.
