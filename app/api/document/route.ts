import {moves} from "../../../lib/moves";

export const maxDuration=60;
const base="https://api.sarvam.ai/doc-ai/v1/job";
let since=0,count=0;
export async function POST(req:Request){
  const fail=(error:string,status=502)=>Response.json({error},{status});
  if(req.headers.get("x-ksp")!=="document"||req.headers.get("sec-fetch-site")==="cross-site")return fail("Invalid request.",403);
  const key=process.env.SARVAM_API_KEY?.trim();
  if(!key)return fail("Document AI is unavailable. Choose manually.",503);
  const size=Number(req.headers.get("content-length"));
  const type=req.headers.get("content-type");
  if(!size||size>4000000||!["image/png","image/jpeg"].includes(type||""))return fail("Use a PNG or JPEG under 4 MB.",400);
  const bytes=new Uint8Array(await req.arrayBuffer());
  const png=type==="image/png";
  if(bytes.length!==size||!(png?[137,80,78,71,13,10,26,10]:[255,216,255]).every((b,i)=>bytes[i]===b))return fail("Invalid image.",400);
  if(Date.now()-since>60000){since=Date.now();count=0}
  if(++count>5)return fail("Too many scans. Try again in a minute.",429);
  const body=new FormData();
  body.set("file",new Blob([bytes],{type:type!}),png?"plan.png":"plan.jpg");
  body.set("schema",JSON.stringify({type:"object",properties:{
    exercise:{type:"string",description:"First exercise explicitly named on the workout plan or report that matches one of these. Return the exact English label or NONE if absent. "+Object.keys(moves).join(", ")}
  }}));
  body.set("output_format","json");
  const signal=AbortSignal.any([req.signal,AbortSignal.timeout(50000)]);
  async function call(path:string,upload?:FormData){
    const response=await fetch(base+path,{method:upload?"POST":"GET",body:upload,signal,cache:"no-store",headers:{"api-subscription-key":key!}});
    if(!response.ok)throw Error("Document AI HTTP "+response.status);
    return response.json();
  }
  try{
    const {job_id}=await call("/extract",body);
    if(typeof job_id!=="string"||!/^[a-zA-Z0-9_-]+$/.test(job_id))throw Error("Missing job");
    while(!signal.aborted){
      await new Promise(resolve=>setTimeout(resolve,1600));
      const {status}=await call("/"+job_id+"/status");
      if(status==="failed"||status==="rejected")break;
      if(status==="completed"||status==="partially_completed"){
        const {result}=await call("/"+job_id+"/results");
        const exercise=Object.keys(moves).find(m=>m.toLowerCase()===result?.exercise?.trim?.().toLowerCase());
        return exercise?Response.json({exercise}):fail("No supported exercise found. Try a clearer photo or choose below.",422);
      }
    }
  }catch(e){
    if(e instanceof Error && e.message.startsWith("Document AI HTTP"))console.warn(e.message);
  }
  return fail("Scan unavailable. Retry or choose an exercise manually.");
}
