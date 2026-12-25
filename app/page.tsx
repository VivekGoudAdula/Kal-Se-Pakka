"use client";

import { useEffect, useRef, useState } from "react";

export default function Home() {
  const [phase, set] = useState<"idle"|"asking"|"recording"|"ready">("idle");
  const [error, warn] = useState("");
  const [clip, show] = useState("");
  const cancel = useRef<() => void>(() => {});
  const finish = useRef<() => void>(() => {});

  useEffect(() => {
    function reset() {
      if (document.hidden) {
        cancel.current();
        set("idle");
        show("");
      }
    }
    document.addEventListener("visibilitychange", reset);
    return () => {
      document.removeEventListener("visibilitychange", reset);
      cancel.current();
    };
  }, []);

  async function record() {
    cancel.current();
    show("");
    warn("");
    if (!window.isSecureContext) return warn("Open this page over HTTPS to enable your mic.");
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
      return warn("Recording unavailable. Try the latest Chrome on Android.");
    set("asking");
    let active = true;
    let stream: MediaStream | undefined;
    let url = "";
    let timer: number;
    function release() {
      clearTimeout(timer);
      stream?.getTracks().forEach(track => track.stop());
    }
    cancel.current = () => {
      active = false;
      release();
      if (url) URL.revokeObjectURL(url);
    };
    function fail(message: string) {
      if (!active) return;
      cancel.current();
      warn(message);
      set("idle");
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({audio:true});
      if (!active) return release();
      const mic = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      mic.ondataavailable = e => chunks.push(e.data);
      mic.onerror = () => fail("Recording interrupted. Check your microphone and retry.");
      mic.onstop = () => {
        release();
        if (!active) return;
        const audio = new Blob(chunks, {type:mic.mimeType});
        if (!audio.size) return fail("No audio captured. Please try again.");
        url = URL.createObjectURL(audio);
        show(url);
        set("ready");
      };
      finish.current = () => {
        if (mic.state === "recording") mic.stop();
        release();
      };
      mic.start();
      set("recording");
      timer = window.setTimeout(finish.current, 5000);
    } catch (e) {
      fail(e instanceof DOMException && e.name === "NotAllowedError"
        ? "Mic blocked. Allow microphone access in site settings and retry."
        : "Can't open your mic. Close other recording apps and retry.");
    }
  }
  const live = phase === "recording";
  return <main>
    <header><b>Kal Se Pakka<span>.</span></b><small>HINDI + ENGLISH</small></header>
    <section>
      <div className="bubble" lang="hi-Latn">Kal se pakka? Beta,<br/>kal aa gaya. <em>Utho!</em></div>
      <img src="/mummy.svg" width="300" height="253" alt="Mummy in an orange sari with one eyebrow raised"/>
    </section>
    <article>
      <small>SQUATS WITH MUMMY</small>
      <h1 aria-live="polite">{{idle:"Let’s check your mic",asking:"Allow mic access",recording:"I’m listening…",ready:"Can you hear yourself?"}[phase]}</h1>
      {clip ? <audio controls src={clip} onError={()=>warn("Playback failed. Try Chrome on Android.")}/> :
      <p>Say “Mummy, aaj pakka!” and play it back.</p>}
      {error && <p role="alert">{error}</p>}
      <button onClick={live ? finish.current : phase==="asking" ? ()=>{cancel.current();set("idle")} : record}>
        {live ? "■  Stop recording" : phase==="asking" ? "Cancel" : clip ? "Record again" : "Test my mic  →"}
      </button>
      <footer>5 seconds max · Audio stays on this device</footer>
    </article>
  </main>;
}
