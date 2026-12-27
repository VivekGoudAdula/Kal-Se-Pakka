"use client";
import {useEffect,useRef,useState} from "react";
import {language,languages,modes,nativeNames,isLanguage,type Language} from "../lib/language";
import {listen} from "../lib/listen";
import hi from "../lib/lines.json";
import te from "../lib/te.json";
import en from "../lib/en.json";

import bn from "../lib/voices/bn.json";
import gu from "../lib/voices/gu.json";
import kn from "../lib/voices/kn.json";
import ml from "../lib/voices/ml.json";
import mr from "../lib/voices/mr.json";
import od from "../lib/voices/od.json";
import pa from "../lib/voices/pa.json";
import ta from "../lib/voices/ta.json";
function localize(voice:Record<keyof typeof en,string>){
  const result={...en};
  for(const key of Object.keys(en) as (keyof typeof en)[]){
    result[key]=[voice[key],voice[key],en[key][2]||en[key][0]];
  }
  return result;
}
const catalog:Record<Language,typeof hi>={hi,te,en,
  bn:localize(bn),gu:localize(gu),kn:localize(kn),ml:localize(ml),mr:localize(mr),od:localize(od),pa:localize(pa),ta:localize(ta)};
const key="ksp.language.v1";
export function useCoach(){
  const [lang,set]=useState<Language>("hi");
  useEffect(()=>{
    try{set(language(localStorage.getItem(key)))}catch{}
  },[]);
  function select(value:Language){
    set(value);
    try{localStorage.setItem(key,value)}catch{}
  }
  return {lang,select,lines:catalog[lang]};
}
export function LanguagePicker({lang,select,beforeListen}:{lang:Language;select:(lang:Language)=>void;beforeListen?:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  const cancel=useRef(()=>{});
  const [status,setStatus]=useState("");
  const [message,show]=useState("");
  const [error,warn]=useState("");
  useEffect(()=>{
    function hide(){if(document.hidden){cancel.current();dialog.current?.close()}}
    document.addEventListener("visibilitychange",hide);
    return ()=>{document.removeEventListener("visibilitychange",hide);cancel.current()};
  },[]);
  async function detect(){
    beforeListen?.();show("");warn("");
    const controller=new AbortController();
    const {signal}=controller;
    let stream:MediaStream|undefined,ctx:AudioContext|undefined;
    function release(){
      stream?.getTracks().forEach(t=>t.stop());
      if(ctx&&ctx.state!=="closed")void ctx.close();
    }
    cancel.current=()=>{controller.abort();release()};
    setStatus("Allow microphone access");dialog.current?.showModal();
    try{
      if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder||!window.AudioContext)
        throw Error("Microphone unavailable. Choose a language manually.");
      ctx=new AudioContext();
      await ctx.resume();signal.throwIfAborted();
      stream=await navigator.mediaDevices.getUserMedia({audio:true});
      signal.throwIfAborted();
      setStatus("Listening…");
      const {audio}=await listen(ctx,stream,signal,()=>{},()=>{});
      release();setStatus("Identifying language…");
      const response=await fetch("/api/voice",{method:"POST",body:audio,
        headers:{"x-ksp":"voice","x-ksp-lang":"auto"},
        signal:AbortSignal.any([signal,AbortSignal.timeout(14500)])});
      const data=await response.json();
      signal.throwIfAborted();
      const detected:unknown=data.detected;
      if(!response.ok||!isLanguage(detected))throw Error(data.error||"Try a longer sentence.");
      select(detected);
      show("Detected "+languages[detected]+" · "+data.transcript+(data.translation?" · Approx. English: "+data.translation:""));
    }catch(e){
      if(!signal.aborted)warn(e instanceof DOMException&&e.name==="NotAllowedError"?"Mic blocked. Select your language manually.":
        e instanceof Error&&!(e instanceof TypeError)?e.message:"Detection unavailable. Pick a language manually.");
    }finally{
      release();
      if(!signal.aborted)dialog.current?.close();
    }
  }
  return <div className="languageBox">
    <div className="languages">
      <select aria-label="Coach language" value={lang} onChange={e=>{show("");warn("");select(language(e.target.value))}}>
        {modes.map(id=><option key={id} value={id}>{languages[id]}{id==="en"?"":" · "+nativeNames[id]}</option>)}
      </select>
      <button type="button" onClick={detect}>
        <svg width="17" height="18" viewBox="0 0 20 22" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="7" y="1" width="6" height="12" rx="3"/><path d="M3 9a7 7 0 0 0 14 0M10 16v5M6 21h8"/></svg>
        Auto-detect
      </button>
    </div>
    {message&&<p className="detected" role="status">{message}</p>}
    {error&&<p role="alert">{error}</p>}
    <dialog className="detect" aria-label="Detect coach language" ref={dialog} onCancel={()=>cancel.current()}>
      <h2 aria-live="polite">{status}</h2>
      <p>Say a full sentence in your preferred language, then pause. Sarvam identifies the language and translates your sample into English.</p>
      <button type="button" onClick={()=>{cancel.current();dialog.current?.close()}}>Cancel</button>
    </dialog>
  </div>;
}
