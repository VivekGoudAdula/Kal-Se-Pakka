"use client";

import Link from "next/link";
import {useEffect,useRef,useState} from "react";
import type {PoseLandmarker} from "@mediapipe/tasks-vision";
import {Counter,measure,Setup} from "../../lib/squats";
import Mummy,{type Speech} from "../Mummy";
import {Workout,type Line} from "../../lib/workout";
import lines from "../../lib/lines.json";
import "./camera.css";

const initial={full:0,half:0,angle:0,hint:"Stand sideways to the camera"};
export default function Squats(){
  const player=useRef<HTMLVideoElement>(null);
  const overlay=useRef<HTMLCanvasElement>(null);
  const cancel=useRef(()=>{});
  const [state,set]=useState<"idle"|"loading"|"tracking"|"stopped">("idle");
  const [stats,show]=useState(initial);
  const [error,warn]=useState("");
  const [guided,guide]=useState(true);
  const [positioning,position]=useState(false);
  const [line,say]=useState<Line>("hello");
  const [speech,animate]=useState<Speech|null>(null);
  const [pause,status]=useState("");
  const [heard,transcript]=useState("");
  const [ending,finish]=useState("");
  const active=state==="loading"||state==="tracking";
  function stop(){
    cancel.current();
    animate(null);say("stop");status("");finish("Set stopped");
    set("stopped");
  }
  useEffect(()=>{
    function hide(){if(document.hidden)stop()}
    document.addEventListener("visibilitychange",hide);
    return ()=>{document.removeEventListener("visibilitychange",hide);cancel.current()};
  },[]);

  async function begin(coached:boolean){
    cancel.current();
    const video=player.current!,canvas=overlay.current!;
    const ctx=canvas.getContext("2d")!;
    let stream:MediaStream|undefined,model:PoseLandmarker|undefined,lock:WakeLockSentinel|undefined;
    let ended=false,frame=0,last=-1,previous=-1,until=0,result="";
    const counter=new Counter(),setup=new Setup();
    let waiting=coached;
    let coach:Workout|undefined;
    const release=()=>{
      ended=true;
      position(false);
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach(t=>t.stop());
      video.srcObject=null;
      ctx.clearRect(0,0,canvas.width,canvas.height);
      model?.close();model=undefined;
      void lock?.release();
    };
    cancel.current=()=>{coach?.close();release()};
    guide(coached);position(coached);say("hello");animate(null);status("");transcript("");finish("");
    set("loading");warn("");show(initial);
    function fail(message:string){
      if(ended)return;
      coach?.close();release();animate(null);status("");say("unsure");warn(message);set("stopped");
    }
    if(!navigator.mediaDevices?.getUserMedia)return fail("Camera needs HTTPS or localhost. Try Chrome.");
    try{
      if(coached){
        coach=new Workout({
          display:(id,playing)=>{say(id);animate(playing)},
          heard:transcript,
          pause:message=>{
            until=0;
            counter.update(null,performance.now());
            status(message);
            if(message){animate(null);transcript("")}
          },
          end:(reason,message)=>{
            release();
            status("");warn(message??"");set("stopped");
            finish(reason==="finish"?"12 squats complete!":reason==="tired"?"Rest · Set ended":"Set stopped");
          }
        });
        try{await coach.prepare()}catch{return fail("Couldn’t load Mummy’s voice. Check your connection and retry.")}
        if(ended)return;
      }
      stream=await navigator.mediaDevices.getUserMedia({audio:coached?{echoCancellation:true,noiseSuppression:true,autoGainControl:false}:false,video:{facingMode:"user",width:{ideal:720},height:{ideal:1280},aspectRatio:{ideal:9/16}}});
      if(ended){stream.getTracks().forEach(t=>t.stop());return}
      stream.getVideoTracks()[0].onended=()=>fail("Camera disconnected. Please reconnect and retry.");
      if(coach){
        const mic=stream.getAudioTracks()[0];
        if(!mic)return fail("Microphone unavailable. Set stopped.");
        mic.enabled=false;
        mic.onended=mic.onmute=()=>fail("Microphone disconnected. Set stopped.");
      }
      video.srcObject=new MediaStream(stream.getVideoTracks());
      await video.play();
    }catch(e){
      return fail(e instanceof DOMException && e.name==="NotAllowedError"?
        (coached?"Camera or mic blocked. Allow both in site settings.":"Camera blocked. Allow camera access in site settings and try again."):"Camera or microphone unavailable. Close other recording apps and retry.");
    }
    if(ended)return;
    navigator.wakeLock?.request("screen").then(l=>{if(ended)void l.release();else lock=l}).catch(()=>{});
    try{
      const {FilesetResolver,PoseLandmarker}=await import("@mediapipe/tasks-vision");
      const files=await FilesetResolver.forVisionTasks("/vision");
      if(ended)return;
      const detector=await PoseLandmarker.createFromOptions(files,{
        baseOptions:{modelAssetPath:"/pose-lite.task"},runningMode:"VIDEO",numPoses:1
      });
      if(ended){detector.close();return}
      model=detector;
      if(coach){
        try{
          const {MicVAD}=await import("@ricky0123/vad-web");
          if(ended)return;
          await coach.connect(stream,MicVAD);
          if(ended)return;
        }catch{return fail("Couldn’t start speech detection. Reload or use camera only.")}
      }
      set("tracking");
      function tick(now:number){
        if(ended)return;
        frame=requestAnimationFrame(tick);
        if(now-last<48 || video.readyState<2 || video.currentTime===previous)return;
        previous=video.currentTime;last=now;
        try{
          const w=video.videoWidth,h=video.videoHeight;
          if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h}
          const points=detector.detectForVideo(video,now).landmarks[0]??[];
          const sample=measure(points,w,h,counter.side);
          if(waiting && setup.ready(sample,points,now)){
            waiting=false;
            position(false);
            stream!.getAudioTracks()[0].enabled=true;
            coach!.start();
          }
          const hint=waiting?(sample && sample.angle>=158?"Hold still for a moment":"Step back and stand tall"):
            coach?.paused?"Paused":counter.update(sample,now);
          if(hint==="Full squat!" || hint.startsWith("Half squat"))coach?.rep(counter.full,hint.startsWith("Half"));
          if(hint==="Full squat!"||hint.startsWith("Half squat")){until=now+1200;result=hint}
          if(!sample || hint==="Tracking squat")until=0;
          const label=now<until?result:hint;
          show({full:counter.full,half:counter.half,angle:Math.round(sample?.angle??0),hint:label});
          ctx.clearRect(0,0,w,h);
          const unit=Math.max(w,h)/240;
          ctx.lineWidth=unit;ctx.lineCap="round";
          ctx.strokeStyle=label==="Depth reached"||label==="Full squat!"?"#6cffad":"#ffda69";
          ctx.shadowBlur=unit;ctx.shadowColor="#351d21";
          const joints=new Set<number>();
          for(const {start,end} of PoseLandmarker.POSE_CONNECTIONS){
            const a=points[start],b=points[end];
            if(start<11 || !a || !b || Math.min(a.visibility,b.visibility)<.55)continue;
            ctx.beginPath();ctx.moveTo(a.x*w,a.y*h);ctx.lineTo(b.x*w,b.y*h);ctx.stroke();
            joints.add(start);joints.add(end);
          }
          for(const i of joints){
            const p=points[i];
            ctx.fillStyle=sample && i===25+sample.side?"#ff762f":"#fff";
            ctx.beginPath();ctx.arc(p.x*w,p.y*h,unit*1.45,0,Math.PI*2);ctx.fill();
          }
        }catch{fail("Tracking interrupted. Restart the camera to try again.")}
      }
      frame=requestAnimationFrame(tick);
    }catch{fail("Couldn’t load pose tracking. Check your connection and reload.")}
  }

  return <main className={"squats"+(active||speech?" live":"")+(speech?" speaking":"")}>
    <header><b>Kal Se Pakka<span>.</span></b>{active||speech?<button className="stop" onClick={stop}>■ Stop</button>:<Link className="mode" href="/">← Voice practice</Link>}</header>
    <div className="score">
      <div><small>FULL SQUATS</small><strong>{stats.full}{guided&&<span> / 12</span>}</strong></div>
      <div><small>HALF SQUATS</small><strong>{stats.half}</strong></div>
      <div><small>KNEE ANGLE</small><strong>{active&&stats.angle?stats.angle+"°":"—"}</strong></div>
    </div>
    {guided && <div className="coach">
      <Mummy speech={speech} pose={pause?"listen":["pain","unsure","tired","stop"].includes(line)?"care":
        line.startsWith("roast")||["excuse","later"].includes(line)?"tease":speech?"greet":"idle"}/>
      <div><small>{active?state==="loading"?"GETTING READY":positioning?"GET IN FRAME · MIC OFF":pause?"COUNT PAUSED":"MIC ON · SAY “STOP”":"MUMMY COACH"}</small>
        <h1 aria-live="polite">{pause || ending || (active?stats.hint:"One set with Mummy")}</h1>
        {(!active||speech||positioning||heard) && <p>{positioning?"Stand sideways with your shoulder, hip and ankle visible.":active&&!speech?"You · "+heard:lines[line][0]}</p>}
        {!pause && !positioning && (!active||speech) && <footer>{lines[line][2]}</footer>}
      </div>
    </div>}
    <div className="view" hidden={!active&&!speech}>
      <video ref={player} autoPlay muted playsInline/>
      <canvas ref={overlay} aria-hidden="true"/>
    </div>
    <article hidden={guided && (active||!!speech)}>
      {!guided && <><small>CAMERA PRACTICE · MIC OFF</small>
      <h1 aria-live="polite">{state==="loading"?"Starting camera…":state==="stopped"?"Camera off":stats.hint}</h1></>}
      {heard && <p className="heard">You · {heard}</p>}
      {error && <p role="alert">{error}</p>}
      {!active && <p>Prop your phone at hip height. Step back until your whole body fits, turn sideways and stand still.</p>}
      {!active && <><p>Mummy counts 12 full squats. Speak anytime to pause. Say “bas ho gaya” to end. Voice clips go to Sarvam.</p>
        <button onClick={()=>begin(true)}>Start workout →</button>
        <button className="practice" onClick={()=>begin(false)}>Start camera only</button></>}
      {active && <p>Return to standing to count each rep.</p>}
      <footer>Estimated depth · Stay within your comfortable range.<br/>Camera frames stay on this device.</footer>
    </article>
  </main>;
}
