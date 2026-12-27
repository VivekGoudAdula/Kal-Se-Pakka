import { chromium } from "playwright-core";
import {readFile} from "node:fs/promises";
import assert from "node:assert/strict";

const browser=await chromium.launch({channel:"chrome"});
const fixture=async id=>(await readFile(".test-voice/"+id)).toString("base64");
try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  page.setDefaultTimeout(90000);
  page.on("pageerror",e=>console.error(e.message));
  page.on("requestfailed",req=>console.error(req.url(),req.failure()));
  page.on("console",msg=>{if(msg.type()==="error")console.log(msg.text().slice(0,220))});
  page.on("response",r=>{if(!r.ok())console.log(r.url(),r.status())});
  page.on("response",async r=>{if(r.url().endsWith("/api/voice"))console.log(await r.text().catch(()=>"cancelled"))});
  await page.goto((process.argv[2]||"http://127.0.0.1:3002")+"/squats");
 await page.getByText('Skip intro',{exact:true}).click();
 await page.getByRole('button',{name:'Squats',exact:true}).click();

  await page.evaluate(async image=>{
    const photo=new Image();
    photo.src="data:image/jpeg;base64,"+image;
    await photo.decode();
    const canvas=document.createElement("canvas");
    canvas.height=640;canvas.width=640*photo.width/photo.height;
    setInterval(()=>{
      const paint=canvas.getContext("2d");
      if(window.inFrame)paint.drawImage(photo,0,0,canvas.width,canvas.height);
      else paint.fillRect(0,0,canvas.width,canvas.height);
    },70);
    const ctx=new AudioContext();
    navigator.mediaDevices.getUserMedia=async()=>{
      await ctx.resume();
      window.input=ctx.createMediaStreamDestination();
      window.stream=new MediaStream([...canvas.captureStream(15).getTracks(),...window.input.stream.getTracks()]);
      return window.stream;
    };
    window.feed=async data=>{
      const player=ctx.createBufferSource();
      player.buffer=await ctx.decodeAudioData(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer);
      player.connect(window.input);
      player.start();
    };
  },await fixture("standing.jpg"));
  const begin=async()=>{
    await page.evaluate(()=>{window.inFrame=false});
    await page.getByText("Start workout",{exact:false}).click();
    await page.getByText(/GET IN FRAME/).or(page.locator("main [role=alert]")).waitFor().catch(async()=>{throw Error(await page.locator("main").innerText())});
    if(await page.locator("main [role=alert]").count())throw Error(await page.locator("main").innerText());
    assert(await page.evaluate(()=>!window.stream.getAudioTracks()[0].enabled));
    await page.evaluate(()=>{window.inFrame=true});
    await page.getByText(/MIC ON/).waitFor().catch(async()=>{throw Error(await page.locator("main").innerText())});
  };
  const speak=async id=>{
    await page.evaluate(audio=>window.feed(audio),await fixture(id+".mp3"));
    await page.getByText(/COUNT PAUSED/).waitFor({timeout:3000});
    console.log("Local pause",id);
  };
  const stopped=async label=>{
    await page.getByRole("heading",{name:label}).waitFor();
    assert(await page.evaluate(()=>window.stream.getTracks().every(t=>t.readyState==="ended")));
    console.log(label,"both tracks released");
  };
  await begin();
  if(process.argv.includes("--layout")){
    const avatar=page.locator(".coach canvas");
    await page.locator(".speaking").waitFor();
    await page.waitForTimeout(320);
    const centered=await avatar.boundingBox();
    assert(Math.abs(centered.x+centered.width/2-195)<4);
    for(const [width,height] of [[390,844],[1366,768],[844,390]]){
      await page.setViewportSize({width,height});
      await page.waitForTimeout(450);
      const box=await avatar.boundingBox();
      const stage=await page.locator(".view").boundingBox();
      assert(Math.abs(stage.width/stage.height-9/16)<.01);
      const speaking=await page.locator(".speaking").count();
      if(speaking)assert(Math.abs(box.x+box.width/2-width/2)<4);
      await page.screenshot({path:".next/stage-"+width+".png"});
    }
    await page.waitForTimeout(3000);
    const resting=await avatar.boundingBox();
    const stage=await page.locator(".view").boundingBox();
    assert(resting.x-stage.x<25 && resting.y>240);
    await page.locator(".stop").click();
    console.log("Workout stage and return passed");
  }else{
  await page.waitForFunction(()=>document.querySelector(".score div:last-child strong").innerText.includes("°"));
  await page.screenshot({path:".next/live-workout.png"});
  await speak("excuse");
  await page.locator('[data-pose="tease"]').waitFor().catch(async()=>{throw Error(await page.locator("main").innerText())});
  await speak("pain");
  await stopped("Set stopped");
  await page.getByText(/Arey beta/).waitFor();
  await begin();
  await speak("stop");
  await stopped("Set stopped");
  await begin();
  await speak("tired");
  await stopped("Rest · Set ended");
  await page.route("**/api/voice",route=>route.abort());
  await begin();
  await speak("pain");
  await stopped("Set stopped");
  await page.getByRole("alert").filter({hasText:/connection/}).waitFor();
  console.log("Offline fail-closed passed");
  await begin();
  await page.locator(".stop").click();
  await stopped("Set stopped");
  }
}finally{await browser.close()}
