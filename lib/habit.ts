import type {Language} from "./language";
export type HistoryData={day:number;days:number;best:number;last:number};
export const emptyHistory:HistoryData={day:0,days:0,best:0,last:0};
export const historyKey="ksp.habit.v1";
export const rivalKey="ksp.rivals.v1";

export function localDay(date=new Date()){
  return Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000;
}
export function readHistory(){
  try{
    const h=JSON.parse(localStorage.getItem(historyKey)||"null");
    if(h && [h.day,h.days,h.best,h.last].every(n=>Number.isSafeInteger(n)&&n>0) && h.best>=h.last)
      return {day:h.day,days:h.days,best:h.best,last:h.last} as HistoryData;
  }catch{}
  return emptyHistory;
}
export function streak(h:HistoryData,today=localDay()){
  return today===h.day || today===h.day+1?h.days:0;
}
export function record(h:HistoryData,full:number,today=localDay()):HistoryData{
  if(!Number.isSafeInteger(full)||full<1)return h;
  return {day:today,days:today===h.day?h.days:streak(h,today)+1,best:Math.max(h.best,full),last:full};
}
export function remember(h:HistoryData,today=localDay(),lang:Language="hi"){
  if(!h.last)return "";
  if(lang==="te")return today-h.day>=7?"ఏంటీ, చాలా రోజులకి కనిపించావే!":(today-h.day===1?"నిన్న ":"కిందటిసారి ")+h.last+" చేశావు. నాకు గుర్తుందిలే!";
  if(lang==="en")return today-h.day>=7?"Look who remembered my address!":"You did "+h.last+(today-h.day===1?" yesterday.":" last time.")+" I remember everything!";
  if(lang!=="hi")return {
    ta:"போன முறை "+h.last+" செஞ்சே, எனக்கு ஞாபகம் இருக்கு!",
    ml:"കഴിഞ്ഞ തവണ "+h.last+" ചെയ്തു, എനിക്ക് ഓർമയുണ്ട്!",
    kn:"ಹಿಂದಿನ ಸಲ "+h.last+" ಮಾಡಿದ್ದೆ, ನನಗೆ ನೆನಪಿದೆ!",
    bn:"গতবার "+h.last+" করেছিলি, আমার মনে আছে!",
    gu:"ગયા વખતે "+h.last+" કર્યા, મને યાદ છે!",
    mr:"मागच्या वेळी "+h.last+" केले, माझ्या लक्षात आहे!",
    pa:"ਪਿਛਲੀ ਵਾਰ "+h.last+" ਕੀਤੇ ਸੀ, ਮੈਨੂੰ ਯਾਦ ਹੈ!",
    od:"ଗତ ଥର "+h.last+" କରିଥିଲୁ, ମୋର ମନେ ଅଛି!"
  }[lang];
  if(today-h.day>=7)return "Aaiye, aaiye! Bade dinon baad darshan diye.";
  return (today-h.day===1?"Kal ":"Pichhli baar ")+h.last+" kiye the. Mujhe sab yaad hai!";
}
export function rival(full:number){
  return full>8?{name:"Verma ji ki beti",score:12}:{name:"Sharma ji ka beta",score:Math.min(full+3,8)};
}
export type ReportData={
  move?:string;
  lang:Language;
  full:number;half:number;excuses:number;days:number;best:number;challenge:boolean;
  note:string;nudge:string;source:"pending"|"local"|"105B"|"offline";
};
export function challengeText(full:number,lang:ReportData["lang"]="hi"){
  if(lang!=="hi"&&full===12)return "Passed Sharma’s son · Matched Verma’s daughter";
  return full===12?"Sharma ji ka beta beaten · Verma ji ki beti matched":
    full>8?"Sharma ji ka beta beaten · Verma ji ki beti 12":
    full===8?"Tied with Sharma ji ka beta":"Sharma ji ka beta · "+rival(full).score+" reps";
}
