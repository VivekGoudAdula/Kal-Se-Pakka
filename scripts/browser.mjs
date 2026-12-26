import { chromium } from "playwright-core";
import {readFile} from "node:fs/promises";
import assert from "node:assert/strict";

const browser = await chromium.launch({channel:"chrome",headless:true});
try {
  const page=await browser.newPage({viewport:{width:390,height:844}});
  page.setDefaultTimeout(45000);
  page.on("pageerror",e=>console.error(e.message));
  page.on("response",async r=>{if(r.url().endsWith("/api/voice"))console.log(await r.text())});
  page.on("console",msg=>{if(msg.type()==="error") console.error(msg.text().slice(0,160))});
  page.on("response",r=>{if(!r.ok()) console.error(r.status(),r.url())});
  await page.goto((process.argv[2] || "http://127.0.0.1:3002")+"/voice");
  const lang=process.argv[3]||"hi";
  const language={te:"Telugu",en:"English",hi:"Hindi"}[lang];
  await page.getByRole("button",{name:language,exact:true}).click();
  // Feed generated speech through real Web Audio, MediaRecorder and the live route.
  await page.evaluate(()=>{
    const ctx = new AudioContext();
    navigator.mediaDevices.getUserMedia=async()=>{
      await ctx.resume();
      window.input=ctx.createMediaStreamDestination();
      return window.input.stream;
    };
    window.feed=async data=>{
      const player=ctx.createBufferSource();
      player.buffer=await ctx.decodeAudioData(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer);
      player.connect(window.input);
      player.start();
    };
  });
  const start=()=>page.getByRole('button',{name:/Start talking|New conversation/}).click();
  const ready=()=>page.getByRole("heading",{name:"I’m listening…"}).waitFor();
  await start();
  console.log("Conversation started");
  for(const id of ["excuse","pain","tired","stop",...(lang==="te"?["mixed"]:[])]){
    await ready();
    // Wait for the microphone track before playing the recorded test phrase.
    await page.waitForFunction(()=>window.input.stream.getAudioTracks()[0]?.enabled);
    await page.waitForTimeout(350);
    await page.evaluate(data=>window.feed(data),(await readFile(".test-voice/"+(lang==="hi"?"":lang+"/")+id+".mp3")).toString("base64"));
    await page.locator("output").filter({hasText:new RegExp("^"+(id==="mixed"?"pain":id)+" ")}).waitFor({timeout:20000});
    console.log(await page.locator("output").innerText());
    assert(await page.evaluate(()=>!window.input.stream.getAudioTracks()[0].enabled));
    if(id==="excuse")continue;
    await page.getByRole("heading",{name:id==="tired"?"Take a break":"Stopped"}).waitFor();
    assert(await page.evaluate(()=>window.input.stream.getAudioTracks()[0].readyState==="ended"));
    await start();
  }
  await ready();
  await page.locator(".stop").click();
  assert(await page.evaluate(()=>window.input.stream.getAudioTracks()[0].readyState==="ended"));
  await page.route("**/api/voice",route=>route.abort());
  await start();
  await ready();
  await page.waitForTimeout(500);
  await page.getByText("Done speaking").click();
  await page.locator("main [role=alert]").waitFor();
  await page.getByRole("heading",{name:"Stopped"}).waitFor();
  console.log("Local stop and offline fallback passed");
} finally {
  await browser.close();
}
