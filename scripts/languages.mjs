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
 const picker=page.getByRole("combobox",{name:"Coach language"});
 const options=await picker.locator("option").evaluateAll(opts=>opts.map(o=>o.value));
 assert.equal(options.length,11);
 const expected=[];
 for(const lang of [...options.slice(1),"hi"]){
   const personal=live&&["te","en","hi","ta"].includes(lang);
   const lines=lang==="hi"?hi:JSON.parse(await readFile("lib/"+(["te","en"].includes(lang)?"":"voices/")+lang+".json","utf8"));
   const hello=Array.isArray(lines.hello)?lines.hello[0]:lines.hello;
   assert.deepEqual(Object.keys(lines).sort(),Object.keys(hi).sort());
   for(const id in lines)assert((await stat("public/voice/"+(lang==="hi"?"":lang+"/")+id+".mp3")).size>500);
   await picker.selectOption(lang);
   await page.getByText(hello,{exact:true}).waitFor();
   await page.reload();
   await page.waitForFunction(id=>document.querySelector('.languages select')?.value===id,lang);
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
  await page.getByRole('button',{name:/^Meet /}).click();
  await page.getByText('Stop audio').waitFor();
  await page.getByText('Stop audio').click();
   if(personal)expected.push(lang);
   await page.getByPlaceholder("Your first name").fill(personal?"Vivek":"");
   await page.locator(".preview").click();
   await button("Stop audio").waitFor({timeout:14000}).catch(async()=>{throw Error(await page.locator("main").innerText())});
   if(personal)assert((await page.locator(".quote").innerText()).includes("Vivek"));
   await button("Stop audio").click();
   await page.getByRole('button',{name:/^Continue/}).click();
   await page.getByRole('button',{name:'Squats',exact:true}).click();
   await page.getByText("Voice practice" ,{exact:true}).click();
   await page.locator(".bubble").filter({hasText:hello}).waitFor();
   await page.getByRole("link",{name:/Live workout/}).click();
   await page.waitForURL("**/squats");
   await page.locator('.lobby .languages select').waitFor();
   assert.equal(await picker.inputValue(),lang);
   console.log(lang,"ready");
 }
 assert.deepEqual(calls,expected);
 assert.deepEqual(errors,[]);
} finally { await browser.close() }
