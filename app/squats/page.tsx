"use client";

import Link from "next/link";
import {useEffect,useRef,useState} from "react";
import type {PoseLandmarker} from "@mediapipe/tasks-vision";
import {Counter,measure} from "../../lib/squats";
import "./camera.css";

const initial={full:0,half:0,angle:0,hint:"Stand sideways to the camera"};
export default function Squats(){
  const player=useRef<HTMLVideoElement>(null);
  const overlay=useRef<HTMLCanvasElement>(null);
  const cancel=useRef(()=>{});
  const [state,set]=useState<"idle"|"loading"|"tracking"|"stopped">("idle");
  const [stats,show]=useState(initial);
  const [error,warn]=useState("");
  const active=state==="loading"||state==="tracking";
  function stop(){
    cancel.current();
    set("stopped");
  }
  useEffect(()=>{
    function hide(){if(document.hidden)stop()}
    document.addEventListener("visibilitychange",hide);
    return ()=>{document.removeEventListener("visibilitychange",hide);cancel.current()};
  },[]);

  async function begin(){
    cancel.current();
    const video=player.current!,canvas=overlay.current!;
    const ctx=canvas.getContext("2d")!;
    let stream:MediaStream|undefined,model:PoseLandmarker|undefined,lock:WakeLockSentinel|undefined;
    let ended=false,frame=0,last=-1,previous=-1,until=0,result="";
    const counter=new Counter();
    const release=()=>{
      ended=true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach(t=>t.stop());
      if(video.srcObject===stream)video.srcObject=null;
      ctx.clearRect(0,0,canvas.width,canvas.height);
      model?.close();model=undefined;
      void lock?.release();
    };
    cancel.current=release;
    set("loading");warn("");show(initial);
    function fail(message:string){
      if(ended)return;
      release();warn(message);set("stopped");
    }
    if(!navigator.mediaDevices?.getUserMedia)return fail("Camera needs HTTPS or localhost. Try Chrome.");
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:"user",width:{ideal:960},height:{ideal:720}}});
      if(ended){stream.getTracks().forEach(t=>t.stop());return}
      stream.getVideoTracks()[0].onended=()=>fail("Camera disconnected. Please reconnect and retry.");
      video.srcObject=stream;
      await video.play();
    }catch(e){
      return fail(e instanceof DOMException && e.name==="NotAllowedError"?
        "Camera blocked. Allow camera access in site settings and try again.":"Camera unavailable. Close other camera apps and try again.");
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
          const hint=counter.update(sample,now);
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

  return <main className="squats">
    <header><b>Kal Se Pakka<span>.</span></b>{active?<button className="stop" onClick={stop}>■ Stop</button>:<Link className="mode" href="/">← Voice practice</Link>}</header>
    <div className="score">
      <div><small>FULL SQUATS</small><strong>{stats.full}</strong></div>
      <div><small>HALF SQUATS</small><strong>{stats.half}</strong></div>
      <div><small>KNEE ANGLE</small><strong>{active&&stats.angle?stats.angle+"°":"—"}</strong></div>
    </div>
    <div className="view" hidden={!active}>
      <video ref={player} autoPlay muted playsInline/>
      <canvas ref={overlay} aria-hidden="true"/>
    </div>
    <article>
      <small>CAMERA PRACTICE · MIC OFF</small>
      <h1 aria-live="polite">{state==="loading"?"Starting camera…":state==="stopped"?"Camera off":stats.hint}</h1>
      {error && <p role="alert">{error}</p>}
      {!active && <p>Prop your phone at hip height. Step back until your whole body fits, turn sideways and stand still.</p>}
      {!active && <button onClick={begin}>{state==="idle"?"Start camera →":"Start a new set →"}</button>}
      <p>Counting starts from standing. A full rep needs a near-horizontal thigh and a return to standing. Half squats stay separate.</p>
      <footer>Estimated depth · Stay within your comfortable range.<br/>Camera frames stay on this device.</footer>
    </article>
  </main>;
}
