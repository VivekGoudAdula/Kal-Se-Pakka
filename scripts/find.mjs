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
  await page.getByRole("combobox",{name:"Coach language"}).selectOption("en");
  await page.getByText("Skip intro").click();
  await page.locator(".finder summary").click();
  const click=name=>page.locator(".finder").getByRole("button",{name,exact:true}).click();
  const field=page.getByLabel("Movement description");
  await click("Speak");
  await page.getByText("Listening…",{exact:true}).waitFor();
  await click("Cancel");
  assert(await page.evaluate(()=>window.input.stream.getAudioTracks()[0].readyState==="ended"));
  await click("Speak");
  await page.getByText("Listening…",{exact:true}).waitFor();
  await page.waitForTimeout(300);
  await page.evaluate(data=>window.feed(data),await readFile("public/voice/en/move0.mp3","base64"));
  await page.locator(".finder button").first().filter({hasText:"Speak"}).waitFor();
  console.log("Dictate",await field.inputValue(),await page.locator(".finder div").innerText());
  assert.match(await field.inputValue(),/push/i);
  assert(await page.evaluate(()=>window.input.stream.getAudioTracks()[0].readyState==="ended"));
  await click("Find moves");
  const first=page.locator(".finder section button").first();
  await first.waitFor();
  assert.match(await first.innerText(),/^Push-ups/);
  await field.fill("Lift both arms out sideways to shoulder height");
  await click("Find moves");
  await first.waitFor();
  console.log(await first.innerText());
  assert.match(await first.innerText(),/^Lateral raises/);
  await first.click();
  await page.getByRole("button",{name:/Start workout/}).waitFor();
  assert.match(await page.locator(".intro h1").innerText(),/Lateral raises/);
  console.log("Dictate, cancellation, editing, Token Factory match and selection passed");
}finally{await browser.close()}
