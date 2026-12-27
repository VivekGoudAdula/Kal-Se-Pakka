import {moves} from "../../../lib/moves";
import {extra,language,mom} from "../../../lib/language";
import {translate} from "../../../lib/mayura";
let windowStart=0,requests=0;
const style={hi:"colloquial Hindi in Latin letters with some English",te:"natural Telugu written with English letters (Tenglish), no Hindi. Address them as bangaram",en:"warm Indian English only, without Hindi or Telugu words"};
const prompt=`
Return only JSON with two strings "note" and "nudge". Each is one tiny sentence of at most ten words. Use Latin letters only.
Note celebrates 12 reps of the supplied exercise with a playful compliment about the workout. Do not label the person or call them lazy. Personalize from the supplied totals only. Zero previousReps means no history.
Never invent events, individual reps, form, effort, feelings, time or past behaviour. Use digits for counts.
Nudge invites them back tomorrow if they feel ready. Never shame, compare to other people, comment on appearance, suggest more reps, pressure, or give medical advice. No emoji or markdown.`;

export async function POST(req:Request){
  const fail=(status:number)=>Response.json({error:"Summary unavailable"},{status});
  if(req.headers.get("x-ksp")!=="summary"||req.headers.get("sec-fetch-site")==="cross-site")return fail(403);
  const size=Number(req.headers.get("content-length"));
  if(!size||size>256)return fail(413);
  const data=await req.json().catch(()=>null);
  if(data?.full!==12 || ![data.half,data.excuses,data.days,data.previous].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=100000))return fail(400);
  const move=data.move??"Squats";
  if(typeof move!=="string"||!Object.hasOwn(moves,move))return fail(400);
  const key=process.env.SARVAM_API_KEY?.trim();
  if(!key)return fail(503);
  if(Date.now()-windowStart>=60000){windowStart=Date.now();requests=0}
  if(++requests>10)return fail(429);
  const {full,half,excuses,days,previous}=data;
  const lang=language(req.headers.get("x-ksp-lang"));
  const persona="You are "+mom(lang)+", a warmly sarcastic Indian mom. Write both fields in "+style[extra(lang)?"en":lang]+".";
  try{
    const response=await fetch("https://api.sarvam.ai/v2/chat/completions",{
      method:"POST",cache:"no-store",signal:AbortSignal.any([req.signal,AbortSignal.timeout(12000)]),
      headers:{"api-subscription-key":key,"Content-Type":"application/json"},
      body:JSON.stringify({model:"sarvam-105b",reasoning_effort:"none",max_tokens:220,
        messages:[{role:"system",content:persona+prompt},{role:"user",content:JSON.stringify({
          exercise:move,fullReps:full,partialReps:half,excuses,streakDays:days,previousReps:previous
        })}]})
    });
    if(!response.ok)return fail(502);
    const content=(await response.json()).choices[0].message.content;
    const {note,nudge}=JSON.parse(content.trim().replace(/^```(?:json)?|```$/gi,""));
    if(![note,nudge].every(s=>typeof s==="string"&&s.trim()&&s.length<=180&&!/[<>\n\u0900-\u0dff]/.test(s)))return fail(502);
    const counts=[full,half,excuses,days,previous];
    if(/\b(lazy|stupid|fat|loser|useless|idiot|dumb|ugly|nikamm\w*|mota|moti|aalasi|aalsi|somari\w*|baddhakast\w*)\b/i.test(note+" "+nudge))return fail(502);
    if((note+" "+nudge).match(/\d+/g)?.some((n:string)=>!counts.includes(Number(n))))return fail(502);
    if(extra(lang)){
      const [remark,tomorrow]=await Promise.all([note,nudge].map(input=>translate(input,"en",lang,key,req.signal)));
      if(remark.text.length>230||tomorrow.text.length>230)return fail(502);
      return Response.json({note:remark.text,nudge:tomorrow.text},{headers:{"Cache-Control":"no-store"}});
    }
    return Response.json({note:note.trim(),nudge:nudge.trim()},{headers:{"Cache-Control":"no-store"}});
  }catch{return fail(502)}
}
