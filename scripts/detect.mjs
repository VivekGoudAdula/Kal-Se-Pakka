import {chromium} from "playwright-core";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const url=process.argv[2]||"http://127.0.0.1:3051";
const browser=await chromium.launch({channel:"chrome"});
try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  page.setDefaultTimeout(45000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.goto(url);
  await page.waitForFunction(()=>document.querySelector(".portrait canvas")?.getContext("2d").getImageData(340,350,1,1).data[3]);
  await page.evaluate(()=>{
    const ctx=new AudioContext();
    navigator.mediaDevices.getUserMedia=async()=>{
      await ctx.resume();
      window.input=ctx.createMediaStreamDestination();
      return window.input.stream;
    };
    window.feed=async data=>{
      const player=ctx.createBufferSource();
      player.buffer=await ctx.decodeAudioData(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer);
      player.connect(window.input);player.start();
    };
  });
  const detect=page.getByRole("button",{name:"Auto-detect"});
  const listening=page.getByRole("heading",{name:"Listening…"});
  const ended=()=>page.evaluate(()=>window.input.stream.getAudioTracks()[0].readyState==="ended");
  await detect.click();
  await listening.waitFor();
  await page.getByRole("button",{name:"Cancel",exact:true}).click();
  assert(await ended());
  for(const lang of process.argv.includes("--all")?["ta","bn","kn","mr","od","ml","gu","pa","te","en","hi"]:["ta"]){
    const file=await readFile("public/voice/"+(lang==="hi"?"":lang+"/")+"hello.mp3","base64");
    await detect.click();await listening.waitFor();await page.waitForTimeout(350);
    const result=page.waitForResponse(r=>r.url().endsWith("/api/voice"));
    await page.evaluate(data=>window.feed(data),file);
    const data=await (await result).json();
    await page.locator("dialog.detect").waitFor({state:"hidden"});
    assert(await ended());
    console.log(lang,data.detected,data.error??"",data.translation?"English gloss":"");
    assert.equal(data.detected,lang);
    assert.equal(await page.getByRole("combobox").inputValue(),lang);
    if(lang!=="en")assert(data.translation?.length);
    if(lang==="ta")await page.screenshot({path:".next/detection.png",fullPage:true});
  }
  const selected=await page.getByRole("combobox").inputValue();
  await page.evaluate(()=>{navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException("Denied","NotAllowedError")}});
  await detect.click();await page.getByText(/Mic blocked/).waitFor();
  assert.equal(await page.getByRole("combobox").inputValue(),selected);
  assert.deepEqual(errors,[]);
  console.log("Auto selection, cancellation, track cleanup and denied mic passed");
}finally{await browser.close()}
