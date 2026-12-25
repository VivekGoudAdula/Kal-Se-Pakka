import {chromium} from "playwright-core";
import assert from "node:assert/strict";
const browser=await chromium.launch({channel:"chrome",args:["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"]});
try {
  const page=await browser.newPage({viewport:{width:390,height:844}});
  await page.goto((process.argv[2] || "http://127.0.0.1:3002")+"/voice");
  await page.waitForFunction(()=>document.querySelector("canvas")?.getContext("2d").getImageData(340,350,1,1).data[3]);
  const lips=()=>page.evaluate(()=>document.querySelector("canvas").getContext("2d").getImageData(330,350,16,24).data.reduce((a,b)=>a+b,0));
  const pose=async name=>{
    const canvas=page.locator('canvas[data-pose="'+name+'"]');
    await canvas.waitFor();
    await page.waitForTimeout(460);
    await canvas.screenshot({path:".next/"+name+".png"});
  };
  await pose("idle");
  const replies=["excuse","pain"];
  await page.route("**/api/voice",route=>route.fulfill({json:{intent:replies.shift(),transcript:"test"}}));
  await page.getByText("Start talking",{exact:false}).click();
  await page.getByText("Mummy’s talking").waitFor();
  const frames=new Set();
  for(let i=0;i<12;i++){
    await page.waitForTimeout(65);
    frames.add(await lips());
    if(i===5)await page.screenshot({path:".next/mummy-check.png"});
  }
  assert(frames.size>3);
  await pose("listen");
  await page.getByText("Done speaking").click();
  await pose("tease");
  await pose("listen");
  await page.getByText("Done speaking").click();
  await pose("care");
  await page.locator(".stop").click();
  await page.getByRole("heading",{name:"Stopped"}).waitFor();
  console.log(frames.size,"distinct mouth samples. All five poses and Stop passed.");
} finally {await browser.close()}
