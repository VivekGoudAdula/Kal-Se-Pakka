import lines from "./lines.json";
import {guard} from "./intent";
import type {Speech} from "../app/Mummy";

export type Line=keyof typeof lines;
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
  private mic?:AudioWorkletNode;
  private input?:MediaStreamAudioSourceNode;
  private request?:AbortController;
  private life=new AbortController();
  private lastHalf=-Infinity;
  private jokes=0;
  private excuses=0;
  private finished=false;
  private target=false;
  paused=true;
  constructor(private hooks:Hooks){}

  async prepare(){
    const audio=this.audio;
    await audio.resume();
    const {signal}=this.life;
    signal.throwIfAborted();
    await Promise.all([audio.audioWorklet.addModule("/workout-mic.js"),
      ...(Object.keys(lines) as Line[]).map(async key=>{
        const response=await fetch("/voice/"+key+".mp3",{signal:AbortSignal.any([signal,AbortSignal.timeout(15000)])});
        if(!response.ok)throw Error("Missing voice clip");
        this.clips.set(key,await audio.decodeAudioData(await response.arrayBuffer()));
      })]);
  }

  start(stream:MediaStream){
    const audio=this.audio;
    const mic=this.mic=new AudioWorkletNode(audio,"workout-mic");
    this.input=audio.createMediaStreamSource(stream);
    this.input.connect(mic);
    mic.connect(audio.destination); // Worklet outputs silence, never mic audio.
    mic.onprocessorerror=()=>this.end("unsure","Listening interrupted.");
    audio.onstatechange=()=>{
      if(audio.state!=="running" && !this.finished)this.end("unsure","Audio interrupted.");
    };
    mic.port.onmessage=({data})=>{
      if(this.finished)return;
      if(data==="onset"){
        this.paused=true;
        this.interrupt();
        this.hooks.pause("Paused · Listening…");
        // Never resume on an old decision when another utterance has begun.
        if(this.request)this.end("unsure","Overlapping speech. Set stopped.");
      }else if(data instanceof Int16Array)void this.decide(data);
      else this.end("unsure","Couldn’t separate speech from background sound.");
    };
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
    };
    source.start(start);
    this.hooks.display(key,{buffer,clock:this.audio,start});
  }

  rep(full:number,half:boolean){
    if(this.finished || this.paused)return;
    if(half){
      if(performance.now()-this.lastHalf<7000 || this.source)return;
      this.lastHalf=performance.now();
      this.play(this.jokes++%2?"half2":"half");
      return;
    }
    this.target=full===12;
    if(this.target)this.paused=true;
    this.play(("rep"+full) as Line,()=>{
      if(this.target)this.end("finish");
    });
  }

  private async decide(pcm:Int16Array){
    this.hooks.pause("Paused · Checking in");
    const request=this.request=new AbortController();
    try{
      const res=await fetch("/api/voice",{method:"POST",headers:{"x-ksp":"voice"},
        body:wav(pcm,this.audio.sampleRate),signal:AbortSignal.any([request.signal,AbortSignal.timeout(15000)])});
      const data=await res.json();
      if(this.finished)return;
      this.request=undefined;
      if(!res.ok || typeof data.transcript!=="string")return this.end("unsure",data.error||"Speech unclear.");
      this.hooks.heard(data.transcript);
      console.info("Workout voice timing (ms)",data.timing);
      const local=guard(data.transcript);
      if(local==="pain" || data.intent==="pain")return this.end("pain");
      if(local==="stop" || data.intent==="stop")return this.end("stop");
      if(local==="tired" || data.intent==="tired")return this.end("tired");
      if(local || !["excuse","other"].includes(data.intent))return this.end("unsure");
      if(this.target)return this.end("finish");
      this.play(data.intent==="excuse"?(this.excuses++%2?"later":"excuse"):"other",()=>{
        this.paused=false;
        this.hooks.pause("");
      });
    }catch{
      if(!this.finished)this.end("unsure","Voice connection lost. Set stopped.");
    }
  }

  private disconnect(){
    this.finished=true;
    this.paused=true;
    this.request?.abort();
    this.input?.disconnect();
    this.mic?.disconnect();
    this.mic?.port.close();
    this.interrupt();
  }
  private end(reason:Ending,error?:string){
    if(this.finished)return;
    this.disconnect();
    this.hooks.end(reason,error);
    if(this.audio.state==="running")this.play(reason,()=>this.close());
    else {this.hooks.display(reason,null);this.close()}
  }
  close(){
    this.life.abort();
    this.disconnect();
    if(this.audio.state!=="closed")void this.audio.close();
  }
}
