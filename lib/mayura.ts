import type {Language} from "./language";

// Only used during setup and after a completed set. Never block a safety decision.
export async function translate(input:string,source:Language|"auto",target:Language,key:string,signal:AbortSignal){
  const response=await fetch("https://api.sarvam.ai/translate",{
    method:"POST",cache:"no-store",signal:AbortSignal.any([signal,AbortSignal.timeout(5500)]),
    headers:{"api-subscription-key":key,"Content-Type":"application/json"},
    body:JSON.stringify({input,model:"mayura:v1",source_language_code:source==="auto"?"auto":source+"-IN",
      target_language_code:target+"-IN"})
  });
  if(!response.ok)throw Error("Mayura unavailable");
  const result=await response.json();
  const value=result.translated_text;
  if(typeof value!=="string"||!value.trim()||value.length>500)throw Error("Invalid translation");
  return {text:value.trim(),source:result.source_language_code as unknown};
}
