import lines from "./lines.json";
import {clipPath,type Language} from "./language";
import {guard} from "./intent";
import type {Speech} from "../app/Mummy";
import type {MicVAD} from "@ricky0123/vad-web";

export type Line=keyof typeof lines;
const roasts=(Object.keys(lines) as Line[]).filter(key=>key.startsWith("roast"));
import type {Move} from "./moves";
const offsets:Record<Move,number>={"Squats":-1,"Push-ups":0,"Arm curls":3,"Knee lifts":6,"Lateral raises":9,"Overhead reaches":12};
export function roastIndex(move:Move,key:Line){
  return move==="Squats" || !key.startsWith("roast") ? -1 : offsets[move]+Number(key.slice(5))-1;
}
const decks=new Map<Move,Line[]>();
export function nextRoast(move:Move="Squats"){
  const deck=decks.get(move)??[];
  const storage="lastRoast:"+move;
  if(!deck.length){
    deck.push(...(move==="Squats"?roasts:roasts.slice(0,3)));
    for(let i=deck.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [deck[i],deck[j]]=[deck[j],deck[i]];
    }
    const end=deck.length-1;
    try{
      if(deck[end]===localStorage.getItem(storage))[deck[0],deck[end]]=[deck[end],deck[0]];
    }catch{}
    decks.set(move,deck);
  }
  const pick=deck.pop()!;
  try{localStorage.setItem(storage,pick)}catch{}
  return pick;
}
type Ending="pain"|"stop"|"tired"|"unsure"|"finish";
type Hooks={
  pause:(status:string)=>void;
  display:(line:Line,speech:Speech|null)=>void;
  heard:(text:string)=>void;
  end:(reason:Ending,error?:string)=>void;
};

function wav(pcm:Int16Array,rate:number){
  const header=new ArrayBuffer(44);
  const view=new DataView(header);
  function tag(at:number,text:string){
    for(let i=0;i<text.length;i++)view.setUint8(at+i,text.charCodeAt(i));
  }
  tag(0,"RIFF");tag(8,"WAVE");tag(12,"fmt ");tag(36,"data");
  for(const [at,value] of [[4,36+pcm.byteLength],[16,16],[24,rate],[28,rate*2],[40,pcm.byteLength]])
    view.setUint32(at,value,true);
  for(const [at,value] of [[20,1],[22,1],[32,2],[34,16]])view.setUint16(at,value,true);
  return new Blob([header,pcm.slice().buffer],{type:"audio/wav"});
}

export class Workout {
  private audio=new AudioContext();
  private clips=new Map<Line,AudioBuffer>();
  private source?:AudioBufferSourceNode;
  private mic?:MicVAD;
  private pending=0;
  private talking=false;
  private speechTimer=0;
  private queue:Line[]=[];
  private life=new AbortController();
  private excuses=0;
  private challenge=false;
  private speaking?:Line;
  get excuseCount(){return this.excuses}
  comparisons(enabled:boolean){
    this.challenge=enabled;
    if(enabled)return;
    this.queue=this.queue.filter(key=>key!=="verma");
    if(this.speaking==="verma" && this.source){
      this.interrupt();
      this.hooks.display("other",null);
      this.drain();
    }
  }
  private finished=false;
  private target=false;
  paused=true;
  constructor(private hooks:Hooks,private lang:Language="hi",private move:Move="Squats"){}

  async prepare(welcome?:(audio:AudioContext,signal:AbortSignal)=>Promise<AudioBuffer>){
    const audio=this.audio;
    await audio.resume();
    const {signal}=this.life;
    signal.throwIfAborted();
    const personal=welcome?.(audio,signal).catch(()=>null);
    await Promise.all([
      ...(Object.keys(lines) as Line[]).map(async key=>{
        if(this.move!=="Squats" && roasts.indexOf(key)>=3)return;
        const index=roastIndex(this.move,key);
        const response=await fetch(clipPath(this.lang,index<0?key:"move"+index),{signal:AbortSignal.any([signal,AbortSignal.timeout(15000)])});
        if(!response.ok)throw Error("Missing voice clip");
        this.clips.set(key,await audio.decodeAudioData(await response.arrayBuffer()));
      })]);
    const greeting=await personal;
    signal.throwIfAborted();
    if(greeting)this.clips.set("ready",greeting);
    return !!greeting;
  }

  async connect(stream:MediaStream,Detector:typeof MicVAD){
    const audio=this.audio;
    const base=new URL("/vision/",location.href).href;
    const detector=await Detector.new({
      model:"v5",audioContext:audio,baseAssetPath:base,onnxWASMBasePath:base,
      getStream:async()=>stream,pauseStream:async()=>{},
      ortConfig:ort=>{ort.env.wasm.numThreads=1},
      positiveSpeechThreshold:.6,negativeSpeechThreshold:.35,
      minSpeechMs:96,preSpeechPadMs:300,redemptionMs:800,
      onSpeechRealStart:()=>{
        if(this.finished)return;
        this.talking=this.paused=true;
        this.queue=[];
        this.interrupt();
        this.hooks.pause("Paused · Listening…");
        this.speechTimer=window.setTimeout(()=>this.end("unsure","Speech was too long."),12000);
      },
      onSpeechEnd:samples=>{
        if(this.finished)return;
        clearTimeout(this.speechTimer);
        this.talking=false;
        this.paused=true;
        void this.decide(Int16Array.from(samples,v=>Math.max(-1,Math.min(1,v))*32767));
      }
    });
    if(this.finished){await detector.destroy();return}
    this.mic=detector;
    if(!detector.listening)throw Error("Microphone detector unavailable");
    audio.onstatechange=()=>{
      if(audio.state!=="running" && !this.finished)this.end("unsure","Audio interrupted.");
    };
  }
  start(){
    if(this.finished)return;
    this.paused=false;
    this.play("ready");
  }

  private interrupt(){
    if(this.source){
      this.source.onended=null;
      this.source.stop();
      this.source.disconnect();
      this.source=undefined;
    }
  }
  private play(key:Line,after?:()=>void){
    this.interrupt();
    this.speaking=key;
    const source=this.source=this.audio.createBufferSource();
    const buffer=this.clips.get(key)!;
    source.buffer=buffer;
    source.connect(this.audio.destination);
    const start=this.audio.currentTime;
    source.onended=()=>{
      if(this.source!==source)return;
      this.source=undefined;
      source.disconnect();
      this.hooks.display(key,null);
      after?.();
      if(!this.finished)this.drain();
    };
    source.start(start);
    this.hooks.display(key,{buffer,clock:this.audio,start});
  }

  rep(full:number,half:boolean){
    if(this.finished || this.paused)return;
    if(half){
      if(!this.queue.some(k=>k.startsWith("roast")))this.queue.push(nextRoast(this.move));
    }
    else {
      this.target=full===12;
      if(this.target){this.paused=true;this.queue=[]}
      this.queue.push(("rep"+full) as Line);
      if(this.challenge && full===9)this.queue.push("verma");
    }
    this.drain();
  }
  private drain(){
    if(this.source||this.finished)return;
    const key=this.queue.shift();
    if(key)this.play(key,()=>{if(key==="rep12")this.end("finish")});
  }

  private async decide(pcm:Int16Array){
    this.hooks.pause("Paused · Checking in");
    this.pending++;
    try{
      const res=await fetch("/api/voice",{method:"POST",headers:{"x-ksp":"voice","x-ksp-lang":this.lang},
        body:wav(pcm,16000),signal:AbortSignal.any([this.life.signal,AbortSignal.timeout(15000)])});
      const data=await res.json();
      if(this.finished)return;
      this.pending--;
      if(!res.ok || typeof data.transcript!=="string")return this.end("unsure",data.error||"Speech unclear.");
      this.hooks.heard(data.transcript);
      console.info("Workout voice timing (ms)",data.timing);
      const local=guard(data.transcript);
      if(local==="pain" || data.intent==="pain")return this.end("pain");
      if(local==="stop" || data.intent==="stop")return this.end("stop");
      if(local==="tired" || data.intent==="tired")return this.end("tired");
      if(local || !["excuse","other"].includes(data.intent))return this.end("unsure");
      if(this.pending || this.talking)return;
      if(this.target)return this.end("finish");
      this.paused=false;
      this.hooks.pause("");
      if(data.intent==="excuse")this.play(this.excuses++%2?"later":"excuse");
      else this.hooks.display("other",null);
    }catch{
      if(!this.finished)this.end("unsure","Voice connection lost. Set stopped.");
    }
  }

  private disconnect(){
    this.finished=true;
    this.paused=true;
    clearTimeout(this.speechTimer);
    this.queue=[];
    this.life.abort();
    void this.mic?.destroy();
    this.mic=undefined;
    this.interrupt();
  }
  private end(reason:Ending,error?:string){
    if(this.finished)return;
    this.disconnect();
    this.hooks.end(reason,error);
    if(this.audio.state==="running")this.play(reason==="finish"&&this.challenge?"champ":reason,()=>this.close());
    else {this.hooks.display(reason,null);this.close()}
  }
  close(){
    this.life.abort();
    this.disconnect();
    if(this.audio.state!=="closed")void this.audio.close();
  }
}
