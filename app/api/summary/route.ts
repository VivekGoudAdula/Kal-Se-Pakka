let windowStart=0,requests=0;
const prompt=`You are Mummy, a warmly sarcastic Indian mom. Write colloquial Hindi in Latin letters with some English.
Return only JSON with two strings "note" and "nudge", each under 85 characters.
Note celebrates 12 squats. Use a playful mum joke about keeping the promise of "kal se pakka" or take credit as their trainer. Personalize from the supplied totals only. Zero previousFullSquats means no history.
Never invent events, individual reps, form, effort, feelings, time or past behaviour. Use digits for counts.
Nudge is one complete, gentle invitation for tomorrow only if they feel ready. Never shame, compare to other people, comment on appearance, suggest more reps, pressure, or give medical advice. No emoji or markdown.`;

export async function POST(req:Request){
  const fail=(status:number)=>Response.json({error:"Summary unavailable"},{status});
  if(req.headers.get("x-ksp")!=="summary"||req.headers.get("sec-fetch-site")==="cross-site")return fail(403);
  const size=Number(req.headers.get("content-length"));
  if(!size||size>256)return fail(413);
  const data=await req.json().catch(()=>null);
  if(data?.full!==12 || ![data.half,data.excuses,data.days,data.previous].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=100000))return fail(400);
  const key=process.env.SARVAM_API_KEY?.trim();
  if(!key)return fail(503);
  if(Date.now()-windowStart>=60000){windowStart=Date.now();requests=0}
  if(++requests>10)return fail(429);
  const {full,half,excuses,days,previous}=data;
  try{
    const response=await fetch("https://api.sarvam.ai/v2/chat/completions",{
      method:"POST",cache:"no-store",signal:AbortSignal.any([req.signal,AbortSignal.timeout(12000)]),
      headers:{"api-subscription-key":key,"Content-Type":"application/json"},
      body:JSON.stringify({model:"sarvam-105b",reasoning_effort:"none",max_tokens:220,
        messages:[{role:"system",content:prompt},{role:"user",content:JSON.stringify({
          fullSquats:full,halfSquats:half,excuses,streakDays:days,previousFullSquats:previous
        })}]})
    });
    if(!response.ok)return fail(502);
    const content=(await response.json()).choices[0].message.content;
    const {note,nudge}=JSON.parse(content.trim().replace(/^```(?:json)?|```$/gi,""));
    if(![note,nudge].every(s=>typeof s==="string"&&s.trim()&&s.length<=120&&!/[<>\n]/.test(s)))return fail(502);
    const counts=[full,half,excuses,days,previous];
    if((note+" "+nudge).match(/\d+/g)?.some((n:string)=>!counts.includes(Number(n))))return fail(502);
    return Response.json({note:note.trim(),nudge:nudge.trim()},{headers:{"Cache-Control":"no-store"}});
  }catch{return fail(502)}
}
