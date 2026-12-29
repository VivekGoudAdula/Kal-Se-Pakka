import {chromium} from "playwright-core";
import {readFile} from "node:fs/promises";
import assert from "node:assert/strict";
const browser=await chromium.launch({channel:"chrome"});
try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  page.on("pageerror",console.error);
  page.on("console",msg=>{if(msg.type()==="error")console.log(msg.text().slice(0,240))});
  await page.goto((process.argv[2]||"http://127.0.0.1:3002")+"/squats");
 await page.getByText('Skip intro',{exact:true}).click();
 await page.getByRole('button',{name:'Squats',exact:true}).click();

  await page.evaluate(async data=>{
    const photo=new Image();
    photo.src="data:image/jpeg;base64,"+data;
    await photo.decode();
    const canvas=document.createElement("canvas");
    canvas.width=photo.width;canvas.height=photo.height;
    window.camera=canvas.captureStream(15);
    setInterval(()=>canvas.getContext("2d").drawImage(photo,0,0),80);
    navigator.mediaDevices.getUserMedia=async options=>{
      if(options.audio)throw Error("Unexpected audio");
      window.constraints=options.video;
      return window.camera;
    };
  },(await readFile(process.argv[3]||".test-voice/pose.jpg")).toString("base64"));
  await page.getByText("Start camera",{exact:false}).click();
  await page.waitForFunction(()=>document.querySelector('main [role=alert]') || document.querySelector(".score div:last-child strong")?.textContent.includes("°"),null,{timeout:45000});
  console.log(await page.locator("main").innerText());
  assert.equal(await page.locator('main [role=alert]').count(),0);
  assert(await page.evaluate(()=>{
    const c=document.querySelector("canvas");
    return c.getContext("2d").getImageData(0,0,c.width,c.height).data.some(v=>v);
  }));
  assert(await page.evaluate(()=>{
    const video=document.querySelector(".view video"),canvas=document.querySelector(".view canvas");
    const fit=el=>getComputedStyle(el).objectFit==="contain";
    return !window.constraints.aspectRatio && window.constraints.resizeMode.ideal==="none" &&
      fit(video)&&fit(canvas)&&video.clientWidth===canvas.clientWidth&&video.clientHeight===canvas.clientHeight&&
      video.videoWidth===canvas.width&&video.videoHeight===canvas.height;
  }),"Preview and skeleton must show the same uncropped camera frame");
  await page.screenshot({path:".next/camera-check.png"});
  await page.locator(".stop").click();
  assert(await page.evaluate(()=>window.camera.getTracks().every(t=>t.readyState==="ended")));
  await page.evaluate(()=>{navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException("Denied","NotAllowedError")}});
  await page.getByText("Start camera only").click();
  await page.locator("main [role=alert]").waitFor();
  assert.match(await page.locator("main [role=alert]").innerText(),/blocked/);
  console.log("Inference, skeleton, camera cleanup and denied permission passed");
}finally{await browser.close()}
