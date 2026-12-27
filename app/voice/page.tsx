"use client";

import {useEffect, useRef, useState} from "react";
import {useCoach,LanguagePicker} from "../Language";
import {captionLang,clipPath,labels,mom,samples,type Language} from "../../lib/language";
import {guard, type Intent} from "../../lib/intent";
import {listen} from "../../lib/listen";
import Mummy, {type Speech} from "../Mummy";
import Link from "next/link";

type Line = keyof ReturnType<typeof useCoach>["lines"];
const titles = {
  idle:"Talk to Mummy", loading:"Getting ready…", speaking:"Mummy’s talking",
  listening:"I’m listening…", waiting:"Paused · Checking in",
  stopped:"Stopped", rest:"Take a break"
};

export default function Home(){
  const {lang,lines,select}=useCoach();
  const cache=useRef<{lang:Language;clips:Map<Line,AudioBuffer>}|null>(null);
  const [phase,set] = useState<keyof typeof titles>("idle");
  const [line,say] = useState<Line>("hello");
  const [heard,show] = useState("");
  const [error,warn] = useState("");
  const [stats,log] = useState("");
  const cancel = useRef(()=>{});
  const finish = useRef(()=>{});
  const meter = useRef<HTMLMeterElement>(null);
  const count = useRef(0);
  const busy = !["idle","rest","stopped"].includes(phase);
  const [speech,animate]=useState<Speech|null>(null);
  const careful = line==="pain" || line==="unsure" || line==="tired";
  function stop(){
    cancel.current();
    set("stopped");
    say("stop");
  }
  useEffect(()=>{
    const hide = ()=>{if(document.hidden) stop()};
    document.addEventListener("visibilitychange",hide);
    return ()=>{document.removeEventListener("visibilitychange",hide);cancel.current()};
  },[]);

  async function begin(){
    cancel.current();
    if(cache.current?.lang!==lang)cache.current={lang,clips:new Map()};
    const clips=cache.current.clips;
    const controller = new AbortController();
    const {signal} = controller;
    let stream:MediaStream|undefined, ctx:AudioContext|undefined, lock:WakeLockSentinel|undefined;
    const release = ()=>{
      controller.abort();
      stream?.getTracks().forEach(t=>t.stop());
      if(ctx && ctx.state!=="closed") void ctx.close();
      void lock?.release();
    };
    cancel.current=release;
    set("loading");warn("");show("");log("");
    try{
      if(!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder || !window.AudioContext)
        throw Error("Use Chrome on HTTPS or localhost for microphone access.");
      const audio = ctx = new AudioContext();
      await audio.resume();
      signal.throwIfAborted();
      navigator.wakeLock?.request("screen").then(l=>{if(signal.aborted) void l.release(); else lock=l}).catch(()=>{});
      const load = async(id:Line)=>{
        if(clips.has(id)) return;
        const res = await fetch(clipPath(lang,id),{signal:AbortSignal.any([signal,AbortSignal.timeout(10000)])});
        if(!res.ok) throw Error("Couldn’t load the coach’s voice. Try again.");
        clips.set(id,await audio.decodeAudioData(await res.arrayBuffer()));
      };
      await Promise.all((Object.keys(lines) as Line[]).map(load));
      signal.throwIfAborted();
      stream = await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
      if(signal.aborted) return release();
      stream.getTracks().forEach(t=>t.enabled=false);
      function play(id:Line){
        signal.throwIfAborted();
        say(id);set("speaking");
        const source=audio.createBufferSource();
        source.buffer=clips.get(id)!;
        source.connect(audio.destination);
        return new Promise<void>((resolve,reject)=>{
          const abort=()=>{animate(null);source.stop();reject(signal.reason)};
          signal.addEventListener("abort",abort,{once:true});
          source.onended=()=>{
            signal.removeEventListener("abort",abort);
            if(!signal.aborted) animate(null);
            resolve();
          };
          const start=audio.currentTime;
          source.start(start);
          animate({buffer:clips.get(id)!,clock:audio,start});
        });
      }
      if(phase==="idle") await play("hello");
      while(!signal.aborted){
        set("listening");
        const {audio:blob,end}=await listen(audio,stream,signal,
          v=>{if(meter.current)meter.current.value=v},fn=>{finish.current=fn});
        signal.throwIfAborted();
        set("waiting");
        const sent=performance.now();
        let intent:Intent="unsure";
        let timing, failure="";
        try{
          const res=await fetch("/api/voice",{method:"POST",headers:{"x-ksp":"voice","x-ksp-lang":lang},body:blob,
            signal:AbortSignal.any([signal,AbortSignal.timeout(15500)])});
          const result=await res.json();
          signal.throwIfAborted();
          if(!res.ok) failure=result.error || "Voice service unavailable.";
          else {
            show(result.transcript);
            const local=guard(result.transcript);
            intent=result.intent==="pain" || result.intent==="stop" ? result.intent : local || result.intent;
            timing=result.timing;
          }
        }catch{
          signal.throwIfAborted();
          failure="Connection lost or timed out. Please try again.";
        }
        warn(failure);
        const reply=play(intent==="excuse" && count.current++%2 ? "later" : intent);
        if(timing){
          const now=performance.now();
          const total=Math.round(now-end);
          console.info("Voice timing (ms)",{...timing,endpoint:Math.round(sent-end),total});
          log(intent+" · Saaras "+timing.saaras+" ms · "+(timing.prism===null?"Keyword stop":"Prism "+timing.prism+" ms")+" · Reply "+total+" ms");
        }
        await reply;
        if(intent!=="excuse" && intent!=="other"){
          set(intent==="tired"?"rest":"stopped");
          break;
        }
      }
    }catch(e){
      if(signal.aborted)return;
      warn(e instanceof DOMException && e.name==="NotAllowedError"?"Allow microphone access in site settings, then retry.":
        e instanceof Error?e.message:"Microphone or playback unavailable.");
      set("stopped");say("unsure");
    }finally{release()}
  }

  return <main className={careful?"care":""}>
    <header><b>Kal Se Pakka<span>.</span></b>{busy?<button className="stop" onClick={stop}>■ Stop</button>:<Link className="mode" href="/squats">Live workout →</Link>}</header>
    <section>
      <div className="bubble" lang={captionLang(lang)}>{lines[line][0]}</div>
      <Mummy speech={speech} pose={
        phase==="listening" || phase==="waiting" ? "listen" :
        careful || line==="stop" ? "care" :
        line==="excuse" || line==="later" ? "tease" :
        speech ? "greet" : "idle"
      }/>
    </section>
    <article>
      {!busy&&<LanguagePicker lang={lang} select={next=>{select(next);set("idle");say("hello");show("");log("");warn("");count.current=0}}/>}
      <small>VOICE PRACTICE · {phase==="listening"?"MIC ON":busy?"MIC OFF":labels[lang].toUpperCase()}</small>
      <h1 aria-live="polite">{titles[phase].replace("Mummy",mom(lang))}</h1>
      {lines[line][2]&&<p>{lines[line][2]}</p>}
      {heard && <p className="heard">You · {heard}</p>}
      {error && <p role="alert">{error}</p>}
      {phase==="listening" && <><meter aria-label="Microphone volume" ref={meter}/><button onClick={()=>finish.current()}>Done speaking</button></>}
      {!busy && <button onClick={begin}>{phase==="idle"?"Start talking  →":"New conversation  →"}</button>}
      {phase==="idle" && <p>Try “{samples[lang]}”</p>}
      {stats && <output>{stats}</output>}
      <footer>{busy?"Mic records only while listening. Stop ends the conversation.":"Voice clips go to Sarvam for recognition. No camera."}</footer>
    </article>
  </main>;
}
