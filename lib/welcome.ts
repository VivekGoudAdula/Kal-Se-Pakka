import type {Language} from "./language";
const storageKey="ksp.welcome.v1";

export function cleanName(raw:unknown){
  if(typeof raw!=="string")return "";
  const name=raw.normalize().trim().replace(/\s+/gu," ");
  return name.length<=32 && /^[\p{L}][\p{L}\p{M}]*(?:[ '’-][\p{L}][\p{L}\p{M}]*){0,2}$/u.test(name)?name:"";
}

export function greeting(name:string,lang:Language="hi"){
  if(lang==="te"){
    const text=name+", వచ్చేశావా బంగారం? ఇంకా రేపే అంటావనుకున్నా!";
    return [text,text,name+", you’re here! I thought you’d say tomorrow again!"];
  }
  if(lang==="en"){
    const text=name+", finally! I thought you meant next year!";
    return [text,text,""];
  }
  return [
    name+" beta, finally aa gaye? Mujhe laga agle saal se shuru karoge!",
    name+" बेटा, फाइनली आ गए? मुझे लगा अगले साल से शुरू करोगे!",
    name+", finally! I thought you’d start next year!"
  ];
}

export function forgetWelcome(){
  try{localStorage.removeItem(storageKey)}catch{}
}
export function savedWelcome(){
  try{
    const item=JSON.parse(localStorage.getItem(storageKey)||"null");
    if(cleanName(item?.name) && typeof item.audio==="string")return item as {name:string;audio:string;lang?:Language};
  }catch{}
  return null;
}
export async function welcomeBuffer(ctx:AudioContext,name:string,signal:AbortSignal,lang:Language="hi"){
  const saved=savedWelcome();
  if(saved?.name===name&&(saved.lang??"hi")===lang){
    try{
      return await ctx.decodeAudioData(Uint8Array.from(atob(saved.audio),c=>c.charCodeAt(0)).buffer);
    }catch{forgetWelcome()}
  }
  const res=await fetch("/api/welcome",{
    method:"POST",headers:{"Content-Type":"application/json","x-ksp":"welcome"},
    body:JSON.stringify({name,lang}),signal:AbortSignal.any([signal,AbortSignal.timeout(8500)])
  });
  if(!res.ok)throw Error("Welcome unavailable");
  const bytes=await res.arrayBuffer();
  const decoded=await ctx.decodeAudioData(bytes.slice(0));
  signal.throwIfAborted();
  try{
    const audio=btoa(Array.from(new Uint8Array(bytes),b=>String.fromCharCode(b)).join(""));
    localStorage.setItem(storageKey,JSON.stringify({name,audio,lang}));
  }catch{}
  return decoded;
}
