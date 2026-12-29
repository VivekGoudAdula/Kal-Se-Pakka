"use client";

import {moves,motion,MotionCounter,type Move} from "../../lib/moves";
import Home from "./Home";
import {emptyHistory,historyKey,readHistory,record,rival,rivalKey,type ReportData} from "../../lib/habit";
import {cleanName,greeting,welcomeBuffer,savedWelcome,forgetWelcome} from "../../lib/welcome";
import {useEffect,useRef,useState} from "react";
import type {PoseLandmarker} from "@mediapipe/tasks-vision";
import {Counter,measure,Setup} from "../../lib/squats";
import Mummy,{type Speech} from "../Mummy";
import jokes from "../../lib/roasts.json";
import {Workout,roastIndex,type Line} from "../../lib/workout";
import {useCoach} from "../Language";
import {mom,rivalName,extra,captionLang} from "../../lib/language";
import "./camera.css";

const initial={full:0,half:0,angle:0,hint:"Stand sideways to the camera"};
export default function Squats(){
  const {lang,lines,select}=useCoach();
  const [move,choose]=useState<Move>("Squats");
  const squat=move==="Squats";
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
  const [name,rename]=useState("");
  const [personal,personalize]=useState("");
  const [progress,advance]=useState(0);
  const [notice,notify]=useState("");
  const [habit,save]=useState(emptyHistory);
  const [storageError,storageFailed]=useState(false);
  const [report,card]=useState<ReportData|null>(null);
  const [compare,enable]=useState(true);
  const comparing=useRef(true);
  const current=useRef<Workout|null>(null);
  const summary=useRef<AbortController|null>(null);
  const opponent=rival(stats.full);
  function toggle(value:boolean){
    comparing.current=value;enable(value);
    current.current?.comparisons(value);
    try{localStorage.setItem(rivalKey,value?"on":"off")}catch{storageFailed(true)}
  }
  const joke=roastIndex(move,line);
  const caption=joke>=0?[jokes[lang][joke],jokes[lang][joke],lang==="en"?"":jokes.en[joke]]:line==="ready"&&personal?greeting(personal,lang):lines[line];
  const active=state==="loading"||state==="tracking";
  function stop(){
    if(!active){cancel.current();animate(null);return}
    cancel.current();
    animate(null);say("stop");status("");finish("Set stopped");
    set("stopped");
  }
  useEffect(()=>{
    rename(savedWelcome()?.name||"");
    save(readHistory());
    try{comparing.current=localStorage.getItem(rivalKey)!=="off";enable(comparing.current)}catch{storageFailed(true)}
    function hide(){if(document.hidden && player.current?.closest(".live"))stop()}
    document.addEventListener("visibilitychange",hide);
    return ()=>{document.removeEventListener("visibilitychange",hide);cancel.current();summary.current?.abort()};
  },[]);

  async function begin(coached:boolean){
    cancel.current();
    current.current=null;summary.current?.abort();card(null);
    const nickname=coached?cleanName(name):"";
    personalize("");advance(0);notify("");
    const video=player.current!,canvas=overlay.current!;
    const ctx=canvas.getContext("2d")!;
    let stream:MediaStream|undefined,model:PoseLandmarker|undefined,lock:WakeLockSentinel|undefined;
    let ended=false,frame=0,last=-1,previous=-1,until=0,result="";
    const counter=squat?new Counter():new MotionCounter(move),setup=new Setup();
    let waiting=coached;
    let coach:Workout|undefined;
    const release=(complete=false,safe=true)=>{
      if(ended)return;
      ended=true;
      position(false);
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach(t=>t.stop());
      video.srcObject=null;
      ctx.clearRect(0,0,canvas.width,canvas.height);
      model?.close();model=undefined;
      void lock?.release();
      current.current=null;
      const {full,half}=counter;
      if(!full)return;
      const prior=storageError?habit:readHistory();
      const updated=record(prior,full);
      save(updated);
      try{localStorage.setItem(historyKey,JSON.stringify(updated))}catch{storageFailed(true)}
      const excuses=coach?.excuseCount??0;
      const result:ReportData={move,full,half,excuses,days:updated.days,best:updated.best,lang,
        challenge:complete&&comparing.current,
        note:extra(lang)?(complete?lines.finish[0]:lines.stop[0]):complete?{hi:"Baarah ho gaye! Shabaash, training kisne di hai?",te:"Pannendu ayyaayi! Adi naa bidda!",en:"Twelve! Remind me again, who trained you?"}[lang]:
          {hi:"Aaj ka effort yaad rahega, beta.",te:"Nee kashtam naaku gurthuntundi, bangaram.",en:"I’ll remember today’s effort, sweetheart."}[lang],
        nudge:complete&&!extra(lang)?{hi:"Kal mann kare toh phir milte hain!",te:"Repu veelaithe malli kaluddaam!",en:"See you tomorrow if you feel ready!"}[lang]:"",
        source:complete?"pending":"local"};
      if(safe)card(result);
      if(!complete)return;
      const controller=summary.current=new AbortController();
      void fetch("/api/summary",{method:"POST",headers:{"x-ksp":"summary","x-ksp-lang":lang,"Content-Type":"application/json"},
        signal:AbortSignal.any([controller.signal,AbortSignal.timeout(16000)]),
        body:JSON.stringify({move:squat?undefined:move,full,half,excuses,days:updated.days,previous:prior.last})
      }).then(async response=>{
        if(!response.ok)throw Error();
        const {note,nudge}=await response.json();
        if(!controller.signal.aborted)card({...result,note,nudge,source:"105B"});
      }).catch(()=>{if(!controller.signal.aborted)card({...result,source:"offline"})});
    };
    cancel.current=()=>{coach?.close();release()};
    guide(coached);position(coached);say("hello");animate(null);status("");transcript("");finish("");
    set("loading");warn("");show({...initial,hint:moves[move]});
    function fail(message:string){
      if(ended)return;
      coach?.close();release(false,false);animate(null);status("");say("unsure");warn(message);set("stopped");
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
            release(reason==="finish",reason==="finish"||reason==="stop");
            status("");warn(message??"");set("stopped");
            finish(reason==="finish"?"12 "+move.toLowerCase()+" complete!":reason==="tired"?"Rest · Set ended":"Set stopped");
          }
        },lang,move);
        current.current=coach;
        coach.comparisons(comparing.current);
        try{
          const custom=await coach.prepare(nickname?(audio,signal)=>welcomeBuffer(audio,nickname,signal,lang):undefined);
          if(custom)personalize(nickname);
          else if(nickname)notify("Personal greeting unavailable. Using the standard welcome.");
        }catch{return fail("Couldn’t load the coach’s voice. Check your connection and retry.")}
        if(ended)return;
      }
      // The stage is portrait, but the native front camera may be 4:3 or landscape.
      // Prefer an uncropped capture mode and let CSS fit the entire sensor image.
      const camera:MediaTrackConstraints & {resizeMode:{ideal:string}}={
        facingMode:{ideal:"user"},resizeMode:{ideal:"none"},height:{ideal:720}
      };
      stream=await navigator.mediaDevices.getUserMedia({audio:coached?{echoCancellation:true,noiseSuppression:true,autoGainControl:false}:false,video:camera});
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
          if(!w||!h)return;
          if(canvas.width!==w || canvas.height!==h){
            canvas.width=w;canvas.height=h;
            canvas.parentElement?.style.setProperty("--camera-ratio",String(w/h));
          }
          const points=detector.detectForVideo(video,now).landmarks[0]??[];
          const sample=squat?measure(points,w,h,counter.side):motion(move,points,w,h,counter.side);
          if(waiting && setup.ready(sample,points,now)){
            waiting=false;
            position(false);
            stream!.getAudioTracks()[0].enabled=true;
            coach!.start();
          }
          if(waiting)advance(setup.progress);
          const hint=waiting?(sample && (sample.rest??(sample.angle>=158))?"Hold still for a moment":squat?"Step back and stand tall":"Get ready · "+move):
            coach?.paused?"Paused":counter.update(sample,now);
          const partial=hint.includes("not counted");
          if(hint.startsWith("Full ")||partial){
            coach?.rep(counter.full,partial);
            until=now+1200;result=hint;
          }
          if(!sample || hint==="Tracking squat")until=0;
          const label=now<until?result:hint;
          show({full:counter.full,half:counter.half,angle:Math.round(sample?.angle??0),hint:label});
          ctx.clearRect(0,0,w,h);
          const unit=Math.max(w,h)/240;
          ctx.lineWidth=unit;ctx.lineCap="round";
          ctx.strokeStyle=label==="Depth reached"||label.startsWith("Full ")||label==="Return to start"?"#6cffad":"#ffda69";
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
            ctx.fillStyle=sample && i===(squat?25:move==="Knee lifts"?23:move==="Push-ups"||move==="Arm curls"?13:11)+sample.side?"#ff762f":"#fff";
            ctx.beginPath();ctx.arc(p.x*w,p.y*h,unit*1.45,0,Math.PI*2);ctx.fill();
          }
        }catch{fail("Tracking interrupted. Restart the camera to try again.")}
      }
      frame=requestAnimationFrame(tick);
    }catch{fail("Couldn’t load pose tracking. Check your connection and reload.")}
  }

  const live=active||!!speech;
  return <main className={live?"squats live"+(speech?" speaking":""):"lobby"}>
    {!live && <Home move={move} choose={next=>{if(move!==next){summary.current?.abort();card(null);set("idle");warn("");choose(next)}}} name={name} edit={value=>{rename(value);if(!value)forgetWelcome()}} begin={begin}
      lang={lang} select={select} hello={lines.hello[0]}
      habit={habit} compare={compare} toggle={toggle} report={report} storageError={storageError}
      cautious={["pain","unsure","tired"].includes(line)}
      error={error} result={state==="stopped"?{title:ending||"Camera off",...stats,heard,remark:guided?caption[0]:""}:null}/>}
    {live && <>
    <header><b>Kal Se Pakka<span>.</span></b><button className="stop" onClick={stop}>{active?"■ Stop":"Skip audio"}</button></header>
    <div className="score">
      <div><small>{squat?"FULL SQUATS":"FULL REPS"}</small><strong>{stats.full}{guided&&<span> / 12</span>}</strong></div>
      <div><small>{squat?"HALF SQUATS":"PARTIAL"}</small><strong>{stats.half}</strong></div>
      <div><small>{squat?"KNEE ANGLE":move==="Knee lifts"?"HIP LIFT":move==="Push-ups"||move==="Arm curls"?"ELBOW":"ARM LIFT"}</small><strong>{active&&stats.angle?stats.angle+"°":"—"}</strong></div>
    </div>
    {guided&&state==="tracking"&&!positioning&&!pause&&<button className={"race"+(stats.full>=9?" passed":"")} onClick={()=>toggle(!compare)}
      aria-pressed={compare} aria-label={compare?"Hide fictional rival scoreboard":"Show fictional rival scoreboard"} data-testid="rival-scoreboard">
      {compare?<><span>FICTIONAL RACE · YOU {stats.full}</span><b lang={lang==="te"?"te":"en"}>{rivalName(lang,stats.full>8)} <strong>{opponent.score}</strong></b><span>Hide</span></>:"Show fictional rivals"}
    </button>}
    {guided && <div className="coach">
      <Mummy speech={speech} pose={pause?"listen":["pain","unsure","tired","stop"].includes(line)?"care":
        line.startsWith("roast")||["excuse","later"].includes(line)?"tease":speech?"greet":"idle"}/>
      <div><small>{active?state==="loading"?"GETTING READY":positioning?"GET IN FRAME · MIC OFF":pause?"COUNT PAUSED":"MIC ON · SAY “STOP”":mom(lang).toUpperCase()+" COACH"}</small>
        <h1 aria-live="polite">{pause || ending || (active?stats.hint:"One set with Mummy")}</h1>
        {(!active||speech||positioning||heard) && <p lang={positioning?"en":captionLang(lang)}>{positioning?notice||moves[move]:active&&!speech?"You · "+heard:caption[0]}</p>}
        {!pause && !positioning && (!active||speech) && caption[2]&&<footer>{caption[2]}</footer>}
      </div>
    </div>}
    </>}
    <div className="view" hidden={!live}>
      <video ref={player} autoPlay muted playsInline/>
      <canvas ref={overlay} aria-hidden="true"/>
      {positioning && state==="tracking" && <div className={"frameGuide"+(progress?" aligned":"")}>
        <i/><i/><i/><i/>
        <label>{progress?"Hold steady":"Fit your body here"}<progress value={progress} max={1}/></label>
      </div>}
    </div>
    {active&&!guided&&<article><small>CAMERA PRACTICE · MIC OFF</small>
      <h1 aria-live="polite">{state==="loading"?"Starting camera…":stats.hint}</h1></article>}
  </main>;
}
