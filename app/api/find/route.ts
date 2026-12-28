import {closest,descriptions,labels} from "../../../lib/find";
import {isLanguage} from "../../../lib/language";
import {guard} from "../../../lib/intent";

let since=0,count=0;
const formats:Record<string,string>={"audio/webm":"webm","audio/ogg":"ogg","audio/mp4":"mp4","audio/mpeg":"mp3","audio/wav":"wav"};
export async function POST(req:Request){
  const fail=(error:string,status=400)=>Response.json({error},{status});
  const key=process.env.SARVAM_API_KEY?.trim();
  if(req.headers.get("x-ksp")!=="find"||req.headers.get("sec-fetch-site")==="cross-site")return fail("Open the app directly.",403);
  if(!key)return fail("Search unavailable. Choose manually.",503);
  const size=Number(req.headers.get("content-length"));
  const type=req.headers.get("content-type")?.split(";")[0]||"";
  const audio=Object.hasOwn(formats,type);
  if(!audio&&type!=="text/plain")return fail("Unsupported format.",415);
  if(!(size>0&&size<=(audio?1500000:1024)))return fail("Try a shorter description.",413);
  if(Date.now()-since>60000){since=Date.now();count=0}
  if(++count>20)return fail("Try again in a minute.",429);
  async function call(endpoint:string,body:FormData|string){
    const headers=new Headers({"api-subscription-key":key!});
    if(typeof body==="string")headers.set("Content-Type","application/json");
    const res=await fetch("https://api.sarvam.ai/v2/"+endpoint,{method:"POST",body,headers,
      signal:AbortSignal.any([req.signal,AbortSignal.timeout(18000)]),cache:"no-store"});
    if(!res.ok)throw Error("Service unavailable");
    return res.json();
  }
  try{
    if(audio){
      const lang=req.headers.get("x-ksp-lang");
      if(!isLanguage(lang))return fail("Select a coach language.");
      const form=new FormData();
      form.set("file",await req.blob(),"move."+formats[type]);
      form.set("language_code",lang+"-IN");
      form.set("model","dictate-v1");
      const result=await call("dictate",form);
      const text=result.text?.trim();
      if(!text||text.length>180)return fail("Try a short description.",422);
      return Response.json({text,degraded:!!result.degraded});
    }
    const text=(await req.text()).trim();
    if(text.length<2||text.length>180)return fail("Describe one movement in a short sentence.");
    if(guard(text))return fail("Search paused. If you need a break, stop and rest.",422);
    const input=["task: search result | query: "+text,...labels.map(m=>"title: none | text: "+descriptions[m])];
    const result=await call("embeddings",JSON.stringify({model:"embeddinggemma-2",input}));
    const vectors:number[][]=[];
    for(const row of result.data){
      if(!Number.isInteger(row.index)||row.index<0||row.index>=input.length)throw Error();
      vectors[row.index]=row.embedding;
    }
    return Response.json({matches:closest(Array.from(vectors))});
  }catch{return fail(audio?"Dictation unavailable. Type instead.":"Search unavailable. Pick a move directly.",502)}
}
