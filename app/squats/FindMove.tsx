import {useEffect,useRef,useState} from "react";
import {listen} from "../../lib/listen";
import type {Language} from "../../lib/language";
import {moves,type Move} from "../../lib/moves";

export default function FindMove({lang,choose}:{lang:Language;choose:(m:Move)=>void}){
  const [text,edit]=useState("");
  const [busy,status]=useState("");
  const [message,show]=useState("");
  const [matches,setMatches]=useState<Move[]>([]);
  const cancel=useRef(()=>{});
  useEffect(()=>{
    function hide(){if(document.hidden)cancel.current()}
    document.addEventListener("visibilitychange",hide);
    return ()=>{document.removeEventListener("visibilitychange",hide);cancel.current()};
  },[]);
  async function run(speak:boolean){
    if(busy)return;
    const controller=new AbortController();
    const {signal}=controller;
    let stream:MediaStream|undefined,ctx:AudioContext|undefined;
    function release(){
      stream?.getTracks().forEach(t=>t.stop());
      if(ctx&&ctx.state!=="closed")void ctx.close();
    }
    cancel.current=()=>{controller.abort();release();status("")};
    setMatches([]);show("");
    try{
      let body:string|Blob=text.trim();
      if(speak){
        status("Allow microphone access");
        ctx=new AudioContext();
        await ctx.resume();signal.throwIfAborted();
        stream=await navigator.mediaDevices.getUserMedia({audio:true});
        signal.throwIfAborted();
        status("Listening…");
        body=(await listen(ctx,stream,signal,()=>{},()=>{})).audio;
        release();signal.throwIfAborted();
      }
      status(speak?"Writing your description…":"Finding moves…");
      const response=await fetch("/api/find",{method:"POST",headers:{"x-ksp":"find","x-ksp-lang":lang},body,
        signal:AbortSignal.any([signal,AbortSignal.timeout(22000)])});
      const data=await response.json();
      signal.throwIfAborted();
      if(!response.ok){show(data.error||"Please try again.");return}
      if(speak){
        edit(data.text);
        show(data.degraded?"Raw transcript. Check before searching.":"Check the wording, then tap Find moves.");
      }else setMatches(data.matches);
    }catch(e){
      if(!signal.aborted)show(e instanceof DOMException&&e.name==="NotAllowedError"?"Microphone blocked. Type instead.":speak?"Couldn’t hear a description. Try typing.":"Search unavailable. Choose manually.");
    }finally{release();if(!signal.aborted)status("")}
  }
  return <details className="scan finder" onToggle={e=>{if(!e.currentTarget.open)cancel.current()}}>
    <summary>Forgot the name? Describe a move</summary>
    <p>Try “lift both arms out sideways”. Sarvam Dictate receives your voice clip. Find moves sends the text to Token Factory.</p>
    <input type="text" aria-label="Movement description" placeholder="Describe one movement" maxLength={180} value={text} disabled={!!busy}
      onChange={e=>{edit(e.target.value);setMatches([]);show("")}}/>
    <div aria-live="polite">{busy||message}</div>
    {busy?<button onClick={()=>cancel.current()}>Cancel</button>:<>
      <button onClick={()=>run(true)}>Speak</button>
      <button disabled={text.trim().length<2} onClick={()=>run(false)}>Find moves</button>
    </>}
    {!!matches.length&&<section aria-label="Closest exercises">
      <p>Closest matches from our six moves. Choose only if it fits.</p>
      {matches.map(m=><button key={m} onClick={()=>choose(m)}>{m}<small>{moves[m]}</small></button>)}
    </section>}
  </details>
}
