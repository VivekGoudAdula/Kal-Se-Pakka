import {cleanName,greeting} from "../../../lib/welcome";
import {language} from "../../../lib/language";

// Only a short name can change. This endpoint never accepts arbitrary speech text.
let start=0, calls=0;
export async function POST(req:Request){
  const fail=(status:number)=>Response.json({error:"Welcome unavailable"},{status});
  if(req.headers.get("x-ksp")!=="welcome" || req.headers.get("sec-fetch-site")==="cross-site")return fail(403);
  const length=Number(req.headers.get("content-length"));
  if(!length || length>256)return fail(413);
  const input=await req.json().catch(()=>null);
  const name=cleanName(input?.name);
  const lang=language(input?.lang);
  if(!name)return fail(400);
  const key=process.env.SARVAM_API_KEY?.trim();
  if(!key)return fail(503);
  if(Date.now()-start>60000){start=Date.now();calls=0}
  if(++calls>10)return fail(429);
  try{
    const response=await fetch("https://api.sarvam.ai/text-to-speech",{
      method:"POST",cache:"no-store",signal:AbortSignal.any([req.signal,AbortSignal.timeout(7000)]),
      headers:{"api-subscription-key":key,"Content-Type":"application/json"},
      body:JSON.stringify({
        model:"bulbul:v4-flash",language_code:lang+"-IN",speaker:"roopa_hi_companion",
        text:greeting(name,lang)[1],output_audio_codec:"mp3"
      })
    });
    if(!response.ok)return fail(502);
    const audio=Buffer.from((await response.json()).audios[0],"base64");
    if(audio.length<500)return fail(502);
    return new Response(audio,{headers:{"Content-Type":"audio/mpeg","Cache-Control":"private, no-store"}});
  }catch{return fail(502)}
}
