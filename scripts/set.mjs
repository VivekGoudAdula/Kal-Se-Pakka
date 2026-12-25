// Exercise the real counter and Web Audio player against synthetic joint motion.
// Bundle these TS modules only in the test page. No test hooks ship in the app.
import {chromium} from "playwright-core";
import {readFile} from "node:fs/promises";
import ts from "typescript";
import assert from "node:assert/strict";
const url=process.argv[2] || "http://127.0.0.1:3002";
const browser=await chromium.launch({channel:"chrome",args:["--autoplay-policy=no-user-gesture-required"]});
try{
  const page=await browser.newPage();
  await page.goto(url+"/squats");
  const modules={};
  for(const key of ["intent","squats","language","workout"]){
    const source=await readFile("lib/"+key+".ts","utf8");
    const js=ts.transpile(source,{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022});
    modules[key]="data:text/javascript;base64,"+Buffer.from(js
      .replace('"./intent"',JSON.stringify(modules.intent))
      .replace('"./language"',JSON.stringify(modules.language))
      .replace('import lines from "./lines.json";',"const lines="+await readFile("lib/lines.json","utf8")+";")).toString("base64");
  }
  const events=await page.evaluate(async modules=>{
    const {Workout,nextRoast}=await import(modules.workout);
    const picks=Array.from({length:70},()=>nextRoast());
    for(let i=0;i<70;i+=7){
      if(new Set(picks.slice(i,i+7)).size!==7 || picks[i]===picks[i-1])throw Error("Roast deck repeated");
    }
    const {Counter}=await import(modules.squats);
    const events=[];
    const workout=new Workout({
      display:(id,speech)=>{if(speech)events.push(id)},
      end:reason=>events.push("end:"+reason),
      pause:()=>{},heard:()=>{}
    });
    const ctx=new AudioContext();
    const input=ctx.createMediaStreamDestination();
    const c=new Counter();
    let t=0;
    function hold(angle,frames){
      const r=angle*Math.PI/180;
      for(let i=0;i<frames;i++){
        if(workout.paused)continue;
        const hint=c.update({angle,depth:-Math.cos(r),height:(1-Math.cos(r))/2,side:0},t+=50);
        if(hint==="Full squat!"||hint.startsWith("Half squat"))workout.rep(c.full,hint.startsWith("Half"));
      }
    }
    const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
    try{
      await workout.prepare();
      workout.start();
      hold(175,12);
      for(const a of [125,125,...Array(12).fill(90)]){
        hold(135,4);hold(a,6);hold(140,3);hold(175,6);
        await delay(a===125?500:c.full===1?14500:1050);
      }
      await delay(1200);
      return {events,full:c.full,half:c.half};
    } finally {workout.close();await ctx.close()}
  },modules);
  console.log(events);
  const jokes=events.events.slice(1,3);
  assert(jokes.every(k=>k.startsWith("roast")) && jokes[0]!==jokes[1]);
  assert.deepEqual(events,{full:12,half:2,events:["ready",...jokes,...Array.from({length:12},(_,i)=>"rep"+(i+1)),"end:finish","finish"]});
}finally{await browser.close()}
