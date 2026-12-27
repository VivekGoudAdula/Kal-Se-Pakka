import {useEffect,useRef,useState} from "react";
import {moves,type Move} from "../../lib/moves";

export default function Scan({choose}:{choose:(move:Move)=>void}){
  const [file,setFile]=useState<File>();
  const [busy,setBusy]=useState(false);
  const [error,warn]=useState("");
  const [suggestion,suggest]=useState<Move>();
  const current=useRef<AbortController|null>(null);
  useEffect(()=>()=>current.current?.abort(),[]);
  async function scan(){
    if(!file||busy)return;
    const controller=current.current=new AbortController();
    setBusy(true);warn("");suggest(undefined);
    try{
      const res=await fetch("/api/document",{method:"POST",headers:{"x-ksp":"document"},body:file,signal:controller.signal});
      const data=await res.json();
      if(res.ok&&Object.hasOwn(moves,data.exercise))suggest(data.exercise);
      else warn(data.error||"Couldn’t read that plan. Choose manually.");
    }catch{if(!controller.signal.aborted)warn("Connection lost. Retry or choose manually.")}
    finally{setBusy(false)}
  }
  return <details className="scan">
    <summary>Scan a plan or report · Document AI</summary>
    <p>Send a workout photo to Sarvam to find the first supported exercise. Crop out personal details. JPEG or PNG up to 4 MB.</p>
    <input type="file" aria-label="Workout image" accept="image/jpeg,image/png" disabled={busy} onChange={e=>{
      const f=e.target.files?.[0];
      const bad=f&&(f.size>4000000||!["image/png","image/jpeg"].includes(f.type));
      setFile(bad?undefined:f);warn(bad?"Choose a JPEG or PNG up to 4 MB.":"");suggest(undefined);
    }}/>
    {file&&!suggestion&&<button type="button" onClick={()=>busy?current.current?.abort():scan()}>{busy?"Scanning… Cancel":"Send to Sarvam & scan"}</button>}
    {error&&<p role="alert">{error}</p>}
    {suggestion&&<button type="button" onClick={()=>choose(suggestion)}>Use {suggestion} →</button>}
  </details>
}
