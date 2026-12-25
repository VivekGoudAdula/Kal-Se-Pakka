export const modes=["hi","en","te"] as const;
export type Language=typeof modes[number];
export const languages={hi:"Hindi",en:"English",te:"Telugu"};
export const labels={hi:"Hindi + Hinglish",en:"Indian English",te:"Telugu + Tenglish"};
export const samples={hi:"Mummy, mann nahi kar raha.",en:"Mummy, I feel lazy.",te:"Amma, ivala mood ledu."};
export function language(value:unknown):Language{
  return value==="te"||value==="en"?value:"hi";
}
export function clipPath(lang:Language,id:string){
  return "/voice/"+(lang==="hi"?"":lang+"/")+id+".mp3";
}
export function mom(lang:Language){
  return lang==="te"?"Amma":"Mummy";
}
export function rivalName(lang:Language,passed:boolean){
  if(lang==="te")return passed?"వర్మ గారి అమ్మాయి":"శర్మ గారి అబ్బాయి";
  if(lang==="en")return passed?"Verma’s daughter":"Sharma’s son";
  return passed?"Verma ji ki beti":"Sharma ji ka beta";
}
