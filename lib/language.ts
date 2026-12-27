export const modes=["hi","en","te","bn","gu","kn","ml","mr","od","pa","ta"] as const;
export type Language=typeof modes[number];
export const languages={hi:"Hindi",en:"English",te:"Telugu",bn:"Bengali",gu:"Gujarati",kn:"Kannada",ml:"Malayalam",mr:"Marathi",od:"Odia",pa:"Punjabi",ta:"Tamil"};
export const nativeNames={hi:"हिन्दी",en:"English",te:"తెలుగు",bn:"বাংলা",gu:"ગુજરાતી",kn:"ಕನ್ನಡ",ml:"മലയാളം",mr:"मराठी",od:"ଓଡ଼ିଆ",pa:"ਪੰਜਾਬੀ",ta:"தமிழ்"};
export const labels={...languages,hi:"Hindi + Hinglish",en:"Indian English",te:"Telugu + Tenglish"};
export const samples={hi:"Mummy, mann nahi kar raha.",en:"Mummy, I feel lazy.",te:"Amma, ivala mood ledu.",
  bn:"মা, আজ ইচ্ছে করছে না।",gu:"મમ્મી, આજે મન નથી.",kn:"ಅಮ್ಮ, ಇವತ್ತು ಮನಸ್ಸಿಲ್ಲ.",ml:"അമ്മേ, ഇന്ന് മടിയാണ്.",mr:"आई, आज मूड नाही.",od:"ମା, ଆଜି ଇଚ୍ଛା ନାହିଁ।",pa:"ਮਾਂ, ਅੱਜ ਮਨ ਨਹੀਂ ਕਰਦਾ।",ta:"அம்மா, இன்னைக்கு மூடு இல்லை."};
export function isLanguage(value:unknown):value is Language{
  return typeof value==="string"&&Object.hasOwn(languages,value);
}
export function fromCode(value:unknown):Language|undefined{
  if(typeof value!=="string")return;
  const prefix=value.toLowerCase().split("-")[0];
  if(prefix==="or")return "od";
  if(isLanguage(prefix))return prefix;
}
export function extra(lang:Language):lang is Exclude<Language,"en"|"te"|"hi">{
  return lang!=="en"&&lang!=="te"&&lang!=="hi";
}
export const captionLang=(lang:Language)=>lang==="od"?"or":lang==="hi"?"hi-Latn":lang;
export function language(value:unknown):Language{
  return isLanguage(value)?value:"hi";
}
export function clipPath(lang:Language,id:string){
  return "/voice/"+(lang==="hi"?"":lang+"/")+id+".mp3";
}
export function mom(lang:Language){
  return {hi:"Mummy",te:"Amma",en:"Mummy",bn:"Ma",gu:"Mummy",kn:"Amma",ml:"Amma",mr:"Aai",od:"Maa",pa:"Maa",ta:"Amma"}[lang];
}
export function rivalName(lang:Language,passed:boolean){
  if(lang==="te")return passed?"వర్మ గారి అమ్మాయి":"శర్మ గారి అబ్బాయి";
  if(lang!=="hi")return passed?"Verma’s daughter":"Sharma’s son";
  return passed?"Verma ji ki beti":"Sharma ji ka beta";
}
