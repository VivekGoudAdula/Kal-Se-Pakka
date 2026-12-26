import {chromium} from "playwright-core";
import assert from "node:assert/strict";
import {readFile,stat} from "node:fs/promises";
const url=process.argv[2]||"http://127.0.0.1:3041";
const docs=process.argv.includes("--docs");
const live=process.argv.includes("--personal");
const hi=JSON.parse(await readFile("lib/lines.json","utf8"));
const browser=await chromium.launch({channel:"chrome"});
try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 const errors=[],calls=[];
 page.on("pageerror",e=>errors.push(e.message));
 page.on("request",r=>{if(r.url().endsWith("/api/welcome"))calls.push(r.postDataJSON().lang)});
 await page.goto(url);
 const button=name=>page.getByRole("button",{name,exact:true});
 for(const [lang,name,coach] of [["te","Telugu","Amma"],["en","English","Mummy"],["hi","Hindi","Mummy"]]){
   const lines=lang==="hi"?hi:JSON.parse(await readFile("lib/"+lang+".json","utf8"));
   assert.deepEqual(Object.keys(lines).sort(),Object.keys(hi).sort());
   for(const id in lines)assert((await stat("public/voice/"+(lang==="hi"?"":lang+"/")+id+".mp3")).size>500);
   await button(name).click();
   await page.getByText(lines.hello[0],{exact:true}).waitFor();
   await page.reload();
   await page.locator('.languages [aria-pressed=true]').filter({hasText:name}).waitFor();
   await page.evaluate(()=>document.fonts.ready);
   await page.waitForFunction(()=>document.querySelector(".portrait canvas")?.getContext("2d").getImageData(340,350,1,1).data[3]);
   for(const width of [320,390,768,1440]){
     await page.setViewportSize({width,height:width===1440?910:844});
     assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
     if(docs&&lang==="te"&&width===390)await page.screenshot({path:"docs/telugu.jpg",fullPage:true,quality:92});
     if(docs&&lang==="hi"&&width===1440)await page.screenshot({path:"docs/home.jpg",fullPage:true,quality:92});
     if(docs&&lang==="hi"&&width===390)await page.screenshot({path:"docs/mobile.jpg",fullPage:true,quality:92});
   }
   await page.setViewportSize({width:390,height:844});
   if(live)await page.getByPlaceholder("Your first name").fill("Vivek");
   await button("Hear "+coach).click();
   await button("Stop audio").waitFor({timeout:14000}).catch(async()=>{throw Error(await page.locator("main").innerText())});
   if(live)assert((await page.locator(".quote").innerText()).includes("Vivek"));
   await button("Stop audio").click();
   await page.getByText("Voice practice",{exact:true}).click();
   await page.locator(".bubble").filter({hasText:lines.hello[0]}).waitFor();
   await page.getByRole("link",{name:/Live workout/}).click();
   await page.waitForURL("**/squats");
   await page.locator('.lobby .languages [aria-pressed=true]').filter({hasText:name}).waitFor();
   console.log(name,"ready");
 }
 assert.deepEqual(calls,live?["te","en","hi"]:[]);
 assert.deepEqual(errors,[]);
} finally { await browser.close() }
