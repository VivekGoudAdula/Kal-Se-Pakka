import {moves,type Move} from "../../lib/moves";
import Link from "next/link";
import {useEffect,useRef,useState} from "react";
import Mummy,{type Speech} from "../Mummy";
import {cleanName,greeting,welcomeBuffer} from "../../lib/welcome";
import "./home.css";
import {remember,streak,type HistoryData,type ReportData} from "../../lib/habit";
import Report from "./Report";
import {LanguagePicker} from "../Language";
import {captionLang,clipPath,labels,mom,samples,type Language} from "../../lib/language";

type Props={
  move:Move;choose:(move:Move)=>void;
  lang:Language; select:(lang:Language)=>void;hello:string;
  habit:HistoryData; compare:boolean; toggle:(value:boolean)=>void;
  report:ReportData|null; cautious:boolean; storageError:boolean;
  name:string; edit:(name:string)=>void; begin:(guided:boolean)=>void; error:string;
  result:null|{title:string;full:number;half:number;heard:string;remark:string}
};

export default function Home({move,choose,name,edit,begin,error,result,habit,compare,toggle,report,cautious,storageError,lang,select,hello}:Props){
  const coach=mom(lang);
  const [speech,animate]=useState<Speech|null>(null);
  const [loading,load]=useState(false);
  const [message,warn]=useState("");
  const [preview,show]=useState("");
  const cancel=useRef(()=>{});
  const dialog=useRef<HTMLDialogElement>(null);
  const nickname=cleanName(name);
  const invalid=!!name.trim()&&!nickname;
  const rest=result && !result.title.includes("complete");
  function stop(){
    cancel.current();
    animate(null);load(false);
  }
  useEffect(()=>{
    const hide=()=>{if(document.hidden)stop()};
    document.addEventListener("visibilitychange",hide);
    return ()=>{cancel.current();document.removeEventListener("visibilitychange",hide)};
  },[]);
  async function hear(){
    if(loading||speech){stop();return}
    warn("");load(true);
    const controller=new AbortController();
    const {signal}=controller;
    const ctx=new AudioContext();
    cancel.current=()=>{controller.abort();if(ctx.state!=="closed")void ctx.close()};
    try{
      await ctx.resume();
      const buffer=nickname?await welcomeBuffer(ctx,nickname,signal,lang):
        await ctx.decodeAudioData(await (await fetch(clipPath(lang,"hello"),{signal})).arrayBuffer());
      signal.throwIfAborted();
      const source=ctx.createBufferSource();
      source.buffer=buffer;source.connect(ctx.destination);
      const start=ctx.currentTime;
      show(nickname);load(false);animate({buffer,clock:ctx,start});
      source.onended=()=>{if(!signal.aborted)stop()};
      source.start(start);
    }catch{
      if(!signal.aborted){stop();warn("Couldn’t play the welcome. Retry or start with the standard voice.")}
    }
  }
  return <>
    <header className="top">
      <b><svg viewBox="0 0 40 40" width="38" aria-hidden="true"><rect width="40" height="40" rx="13" fill="#ff642b"/><path d="M9 20h22M13 13v14m14-14v14M8 17v6m24-6v6" stroke="#271c15" strokeWidth="3.6" strokeLinecap="round" transform="rotate(-32 20 20)"/></svg>Kal Se Pakka<span>.</span></b>
      <button onClick={()=>dialog.current?.showModal()}>How it works <span>?</span></button>
    </header>
    <div className="homeGrid">
      <div className="poster">
        <div className="portrait"><Mummy speech={speech} pose={speech?"greet":rest?"care":"idle"}/></div>
        <div className="quote" lang={captionLang(lang)}>{preview?greeting(preview,lang)[0]:result?.remark||remember(habit,undefined,lang)||hello}</div>
        <svg className="spark" viewBox="0 0 82 88" fill="#ff642b" aria-hidden="true"><path d="M31 0Q32 31 62 37Q33 40 31 76Q28 42 0 37Q28 33 31 0Z"/><path d="M66 49Q67 66 82 69Q67 71 66 88Q64 71 50 69Q64 66 66 49Z"/></svg>
      </div>
      <div className="intro">
        <LanguagePicker lang={lang} beforeListen={stop} select={next=>{stop();show("");warn("");select(next)}}/>
        <small className="eyebrow">{labels[lang].toUpperCase()} <i/> 1 SET <i/> 12 REPS</small>
        {result?<><h1>{result.title}</h1>
          <p className="summary"><strong>{result.full}</strong> {move.toLowerCase()} <strong>{result.half}</strong> partial reps</p>
          {result.heard&&<p className="heard">You · {result.heard}</p>}</>:
        <><h1>{move} with<br/><em>{coach}.</em></h1>
          <p className="lead">She counts your reps and listens when you need a break.</p></>}
        <div className="movePicker" role="group" aria-label="Choose exercise">
          {(Object.keys(moves) as Move[]).map(key=><button key={key} type="button" aria-pressed={move===key} onClick={()=>choose(key)}>{key}</button>)}
        </div>
        <p className="moveTip" aria-live="polite">{moves[move]}</p>
        {error&&<p role="alert">{error}</p>}
        {storageError&&<p role="alert">Browser storage unavailable. Your progress may disappear on reload.</p>}
        {report?<Report data={report} compare={compare}/>:!cautious&&habit.best>0&&
          <div className="memory"><b>{streak(habit)} day streak</b><span>Best across sets {habit.best}</span><span>Last set {habit.last}</span></div>}
        <form onSubmit={e=>{e.preventDefault();if(!invalid){stop();begin(true)}}}>
          <label htmlFor="nickname">What should {coach} call you? <span>Optional</span></label>
          <div className="nameBox">
            <input id="nickname" placeholder="Your first name" autoComplete="given-name" maxLength={32} value={name}
              onChange={e=>{stop();show("");warn("");edit(e.target.value)}} aria-invalid={invalid}/>
            <button type="button" className="preview" onClick={hear} disabled={invalid}>
              <svg width="19" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round"><path d="M2 9v3m4-7v10m4-13v16m4-12v8m4-6v4"/></svg>
              {loading?"Cancel":speech?"Stop audio":"Hear "+coach}
            </button>
          </div>
          {(invalid||message)&&<p role="alert">{invalid?"Use a short name with letters only.":message}</p>}
          <div className="privacy">Your name goes to Sarvam for the greeting. Clear it to forget it on this device.</div>
          {!cautious&&<button className="rivals" type="button" role="switch" aria-checked={compare} onClick={()=>toggle(!compare)}>
            <span aria-hidden="true"/> Fictional rivals {compare?"on":"off"}
          </button>}
          <button className="go" disabled={invalid}>Start workout <span>→</span></button>
        </form>
        <nav><button onClick={()=>{stop();begin(false)}}>Start camera only</button><i/><Link href="/voice">Voice practice</Link></nav>
      </div>
    </div>
    <footer className="bottom"><div>Camera stays on device · Voice clips go to Sarvam</div><div>Powered by <strong>Sarvam AI</strong></div></footer>
    <dialog ref={dialog}>
      <button aria-label="Close" onClick={()=>dialog.current?.close()}>×</button>
      <small>BEFORE YOUR FIRST SET</small><h2>Get in position</h2>
      <ol>
        <li><strong>Prop up your phone</strong> at hip height. Allow camera and mic access. Headphones help prevent echo.</li>
        <li><strong>{move}.</strong> {moves[move]} Hold still for 1.5 seconds and wait for Mummy.</li>
        <li><strong>Move at your own pace.</strong> Return to start for each count. Partial reps stay separate. Try saying “{samples[lang]}”</li>
        <li><strong>Say “{lang==="hi"?"bas ho gaya":lang==="te"?"Amma, chaalu":"stop"}” to end.</strong> Speech can be missed. Stop moving and tap Stop if you need to. A pain report ends the set.</li>
      </ol>
      <p>Try Hear {coach} first for a Bulbul greeting without camera or mic access.</p>
      <p>Fictional rivals are optional. Pass Sharma ji’s son at nine, then match Verma ji’s daughter at twelve. Tap the scoreboard to hide it.</p>
      <p>One full rep keeps your streak for the day. This browser remembers your streak, best and last set. Completed guided sets send the exercise and counts to Sarvam for your report.</p>
    </dialog>
  </>;
}
