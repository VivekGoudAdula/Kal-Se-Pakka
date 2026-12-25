import { chromium } from "playwright-core";
import {readFile} from "node:fs/promises";
import assert from "node:assert/strict";

const browser=await chromium.launch({channel:"chrome"});
const fixture=async id=>(await readFile(".test-voice/"+id)).toString("base64");
try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  page.setDefaultTimeout(35000);
  page.on("pageerror",e=>console.error(e.message));
  page.on("response",async r=>{if(r.url().endsWith("/api/voice"))console.log(await r.text().catch(()=>"cancelled"))});
  await page.goto((process.argv[2]||"http://127.0.0.1:3002")+"/squats");
  await page.evaluate(async image=>{
    const photo=new Image();
    photo.src="data:image/jpeg;base64,"+image;
    await photo.decode();
    const canvas=document.createElement("canvas");
    canvas.width=photo.width;canvas.height=photo.height;
    setInterval(()=>canvas.getContext("2d").drawImage(photo,0,0),70);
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
  },await fixture("pose.jpg"));
  const begin=async()=>{
    await page.getByText("Start workout",{exact:false}).click();
    await page.getByText(/MIC ON/).waitFor();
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
  await page.waitForFunction(()=>document.querySelector(".score div:last-child strong").innerText.includes("°"));
  await page.screenshot({path:".next/live-workout.png"});
  await speak("excuse");
  await page.locator('[data-pose="tease"]').waitFor();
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
}finally{await browser.close()}
