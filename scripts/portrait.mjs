import {chromium} from "playwright-core";
import assert from "node:assert/strict";
const browser=await chromium.launch({channel:"chrome",args:["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"]});
try {
  const page=await browser.newPage({viewport:{width:390,height:844}});
  await page.goto(process.argv[2] || "http://127.0.0.1:3002");
  await page.waitForFunction(()=>document.querySelector("canvas")?.getContext("2d").getImageData(340,350,1,1).data[3]);
  const lips=()=>page.evaluate(()=>document.querySelector("canvas").getContext("2d").getImageData(330,350,16,24).data.reduce((a,b)=>a+b,0));
  const idle=await lips();
  await page.getByText("Start talking",{exact:false}).click();
  await page.getByText("Mummy’s talking").waitFor();
  const frames=new Set();
  for(let i=0;i<12;i++){
    await page.waitForTimeout(65);
    frames.add(await lips());
    if(i===5)await page.screenshot({path:".next/mummy-check.png"});
  }
  await page.locator(".stop").click();
  await page.waitForTimeout(250);
  assert.equal(await lips(),idle);
  assert(frames.size>3);
  console.log(frames.size,"distinct mouth samples. Stop restored resting pose.");
} finally {await browser.close()}
