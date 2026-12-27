# Kal Se Pakka · Hit the Gym

[Live app](https://kal-se-pakka-sarvam.vercel.app/) · [Source and setup](https://github.com/VivekGoudAdula/Kal-Se-Pakka) · [Voice practice](https://kal-se-pakka-sarvam.vercel.app/voice)

## Short description

“Kal se pakka” means “tomorrow, for sure.” Kal Se Pakka turns that promise into one set of twelve squats with Mummy or Amma. She counts full reps, teases half squats and listens when you ask to stop. Choose Hindi, Telugu, Tamil, Bengali, Marathi, Gujarati, Kannada, Malayalam, Punjabi, Odia or English. Return tomorrow to keep a streak and collect another shareable report card.

## Judge walkthrough

1. Tap **Auto-detect**, allow the mic and speak a sentence in your preferred Indian language. Saaras identifies the language and Mayura translates the sample into English. You can also choose Telugu manually, type a first name and tap **Hear Amma** without microphone access.
2. Start a guided workout on an HTTPS connection in Chrome. Allow the camera and microphone. Stand sideways with your shoulder, hip, knee and ankle visible. Wait for the ready cue.
3. Try a comfortable full squat and a shallow one. Watch the counters and listen for the difference. Say “Amma, ivala mood ledu” in Telugu mode.
4. If comfortable, pass the first fictional rival at nine and match the second at twelve. Try Tamil for a 105B report translated by Mayura. Save the PNG. Reload to see your streak and previous set.
5. For a separate safety demonstration, use voice practice and say “Amma, naa knee lo pain vastondi” in Telugu mode. The coach switches to a calm check-in. During a guided set, voice activity pauses counting and a detected warning ends the set and hides comparisons. If the mic misses a request, use **Stop**.

## Implementation

MediaPipe estimates squat depth locally. Saaras transcribes spoken turns, Prism classifies intent, Bulbul voices the coach and Sarvam 105B writes the completed-set report. Explicit warning words can bypass Prism after transcription. The emergency button works without waiting for a network reply. Speech detection, recognition and pose tracking can make mistakes. This is a habit-building demo, not a medical device.

The app needs no account. It keeps streaks and preferences on the device. The share card omits camera images, names and speech transcripts.
