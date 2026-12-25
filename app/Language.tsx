"use client";
import {useEffect,useState} from "react";
import {language,languages,modes,type Language} from "../lib/language";
import hi from "../lib/lines.json";
import te from "../lib/te.json";
import en from "../lib/en.json";

const catalog:Record<Language,typeof hi>={hi,te,en};
const key="ksp.language.v1";
export function useCoach(){
  const [lang,set]=useState<Language>("hi");
  useEffect(()=>{
    try{set(language(localStorage.getItem(key)))}catch{}
  },[]);
  function select(value:Language){
    set(value);
    try{localStorage.setItem(key,value)}catch{}
  }
  return {lang,select,lines:catalog[lang]};
}
export function LanguagePicker({lang,select}:{lang:Language;select:(lang:Language)=>void}){
  return <div className="languages" role="group" aria-label="Coach language">
    {modes.map(id=><button type="button" key={id} aria-pressed={id===lang}
      onClick={()=>{if(id!==lang)select(id)}}>{languages[id]}</button>)}
  </div>;
}
