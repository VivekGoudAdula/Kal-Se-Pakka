import {useState} from "react";
import {mom,captionLang,extra} from "../../lib/language";
import {challengeText,type ReportData} from "../../lib/habit";

async function picture(data:ReportData,challenge:boolean){
  const family=getComputedStyle(document.documentElement).getPropertyValue("--scripts").trim();
  await document.fonts.load("600 36px "+family,data.note+data.nudge);
  await document.fonts.ready;
  const canvas=document.createElement("canvas");
  canvas.width=1080;canvas.height=1350;
  const c=canvas.getContext("2d")!;
  function block(x:number,y:number,w:number,h:number,r:number,color:string){
    c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  }
  const ink="#281e1a",teal="#075b50",paper="#fff8e9";
  function text(value:string,x:number,y:number,size:number,color=ink,title=false,max=880){
    c.fillStyle=color;c.font=title?"600 "+size+"px Fredoka":"800 "+size+"px "+family;
    c.fillText(value,x,y,max);
  }
  function wrap(value:string,y:number){
    for(let size=36;size>=18;size-=2){
      c.font="800 "+size+"px "+family;
      const rows=[""];
      for(const word of value.split(/\s+/)){
        const last=rows.length-1;
        const next=(rows[last]+" "+word).trim();
        if(rows[last]&&c.measureText(next).width>860)rows.push(word);
        else rows[last]=next;
      }
      if(rows.length*size*1.25<=150||size===18){
        rows.forEach((row,i)=>text(row,100,y+i*size*1.25,size));
        break;
      }
    }
  }
  block(0,0,1080,1350,0,"#ff682f");
  block(46,56,996,1256,54,ink);block(38,38,996,1256,54,paper);
  text("Kal Se Pakka.",96,147,74,ink,true);
  text(mom(data.lang).toUpperCase()+"   /   "+(data.move||"Squats").toUpperCase(),100,220,32,teal,false,675);
  const portrait=new Image();
  portrait.src="/mummy-atlas.webp";
  try{
    await portrait.decode();
    block(794,62,176,176,88,"#ff682f");
    c.save();c.beginPath();c.arc(882,150,80,0,Math.PI*2);c.clip();
    c.drawImage(portrait,0,0,627,627,802,70,160,160);
    c.restore();
  }catch{/* The text card still works without the portrait. */}
  block(92,260,886,260,40,teal);
  text(String(data.full),132,444,174,paper,true,356);
  text("full reps",541,409,74,paper,true,396);
  [data.half,data.excuses,data.days,data.best].forEach((value,i)=>{
    const x=100+i*222;
    text(String(value),x,626,70,ink,true,189);
    text(["PARTIAL","EXCUSES","STREAK (DAYS)","BEST SET"][i],x,672,24,teal,false,195);
  });
  if(challenge)text("Fictional rivals · "+challengeText(data.full,data.lang),100,746,30);
  text(mom(data.lang).toUpperCase()+"’S REMARKS",100,821,27,teal);
  wrap(data.note,879);
  if(data.nudge){text("TOMORROW",100,1060,27,teal);wrap(data.nudge,1115)}
  return new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(),"image/png"));
}

export default function Report({data,compare}:{data:ReportData;compare:boolean}){
  const [error,warn]=useState(false);
  const challenge=data.challenge&&compare;
  async function exportCard(share:boolean){
    warn(false);
    try{
      const blob=await picture(data,challenge);
      const file=new File([blob],"Kal-Se-Pakka.png",{type:"image/png"});
      if(share&&navigator.canShare?.({files:[file]})){
        await navigator.share({files:[file]});
        return;
      }
      const a=document.createElement("a");
      a.href=URL.createObjectURL(blob);a.download=file.name;a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    }catch(e){if(!(e instanceof DOMException&&e.name==="AbortError"))warn(true)}
  }
  const coach=mom(data.lang);
  return <section className="report" aria-label={coach+" certified report card"}>
    <div className="seal">{coach.toUpperCase()} CERTIFIED <span>★</span> REPORT CARD</div>
    <div className="memory"><b>{data.days} day streak</b><span>Best {data.best}</span><span>Excuses {data.excuses}</span></div>
    {challenge&&<p className="victory">{challengeText(data.full,data.lang)}</p>}
    <div aria-live="polite">
      {data.source==="pending"?<p>{coach} is writing your report…</p>:<>
        <p lang={extra(data.lang)?captionLang(data.lang):data.lang+"-Latn"}>{data.note}</p>
        {data.nudge&&<p><strong>Tomorrow</strong> · {data.nudge}</p>}
        {data.source==="offline"&&<small>Summary unavailable · Showing a saved coaching line</small>}
        {data.source==="105B"&&<small>Written with Sarvam 105B{extra(data.lang)?" · Translated by Mayura":""}</small>}
      </>}
    </div>
    {data.source!=="pending"&&<div className="exports">
      <button onClick={()=>exportCard(false)}>Save PNG ↓</button>
      {typeof navigator.share==="function"&&<button onClick={()=>exportCard(true)}>Share card ↗</button>}
    </div>}
    {error&&<p role="alert">Couldn’t export the card. Please try Save PNG again.</p>}
  </section>
}
