// Chrome integration test for the webpack production build. Substitute only
// camera landmarks in the test browser, leaving the app and its Counter intact.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const url=process.argv[2]||'http://127.0.0.1:3038';
const lang=process.argv.includes('--ta')?'ta':process.argv.includes('--te')?'te':process.argv.includes('--en')?'en':'hi';
const labels={hi:['Hindi','Sharma ji ka beta','Verma ji ki beti','Sharma ji ka beta peeche'],te:['Telugu','శర్మ గారి అబ్బాయి','వర్మ గారి అమ్మాయి','శర్మ గారి అబ్బాయిని'],en:['English','Sharma’s son','Verma’s daughter','You passed Sharma’s son!']}[lang];
const browser=await chromium.launch({channel:"chrome"});
try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 const errors=[];let summaries=0,patched=false;
 page.setDefaultTimeout(45000);
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*.js*',async route=>{
   const response=await route.fetch();
   const body=(await response.text()).replace(/\w+\.detectForVideo\(\w+,\w+\)\.landmarks\[0\]/g,()=>{
     patched=true;return 'window.demoPoints';
   });
   await route.fulfill({response,body});
 });
 page.on('request',r=>{if(r.url().endsWith('/api/summary')){
   summaries++;
   assert.equal(r.headers()['x-ksp-lang'],lang);
   assert.deepEqual(r.postDataJSON(),{full:12,half:0,days:1,previous:0,excuses:0});
 }});
 if(!process.argv.includes('--live-summary'))await page.route('**/api/summary',r=>r.fulfill({status:503,body:'{}'}));
 await page.route('**/api/voice',r=>r.fulfill({json:{transcript:"Mummy ghutne mein dard hai",intent:"pain"}}));
 await page.goto(url);
 await page.getByRole('combobox',{name:'Coach language'}).selectOption(lang);
 if(lang==='ta')await page.locator('.quote[lang=ta]').waitFor();
 await page.evaluate(()=>{
   const v=document.createElement('canvas');v.width=360;v.height=640;
   const g=v.getContext('2d');
   const audio=new AudioContext();
   navigator.mediaDevices.getUserMedia=async()=>{
     await audio.resume();
     const input=audio.createMediaStreamDestination();
     window.feed=async data=>{
       const source=audio.createBufferSource();
       source.buffer=await audio.decodeAudioData(Uint8Array.from(atob(data),s=>s.charCodeAt(0)).buffer);
       source.connect(input);source.start();
     };
     window.stream=new MediaStream([...v.captureStream(24).getTracks(),...input.stream.getTracks()]);
     return window.stream;
   };
   window.down=false;
   setInterval(()=>{
     g.fillStyle='#2d746c';g.fillRect(0,0,360,640);
     let pts=Array.from({length:33},()=>({visibility:0,x:.5,y:.5}));
     const down=window.down;
     const xy=down?[[170,265],[225,398],[116,398],[155,500]]:[[155,140],[155,280],[155,390],[155,500]];
     [11,23,25,27].forEach((id,i)=>pts[id]={x:xy[i][0]/360,y:xy[i][1]/640,visibility:1});
     window.demoPoints=pts;
   },40);
 });
 await page.getByText('Skip intro',{exact:true}).click();
 await page.getByRole('button',{name:'Squats',exact:true}).click();
 const toggle=page.getByRole('switch');
 await toggle.click();assert.equal(await toggle.getAttribute('aria-checked'),'false');await toggle.click();
 await page.locator('.go').click();
 const race=page.locator('.race');
 await race.waitFor({timeout:120000}).catch(async()=>{throw Error('pose patch '+patched+' '+await page.locator('main').innerText())});
 await page.getByRole('heading',{name:'Ready',exact:true}).waitFor();
 await race.click();assert.equal(await race.getAttribute('aria-pressed'),'false');await race.click();
 await page.waitForTimeout(1800);
 for(let i=1;i<=12;i++){
   // The real counter resets on a gap over 500 ms. Reacquire standing
   // after a dropped frame instead of treating it as a counted rep.
   for(let attempt=0;attempt<3;attempt++){
     await page.evaluate(()=>window.down=true);
     await page.waitForFunction(()=>document.querySelector('.coach h1')?.textContent==='Depth reached',null,{timeout:12000});
     await page.waitForTimeout(480);
     await page.evaluate(()=>window.down=false);
     try{
       await page.waitForFunction(i=>parseInt(document.querySelector('.score strong')?.textContent)===i,i,{timeout:4000});
       break;
     }catch(error){
       const actual=parseInt(await page.locator('.score strong').first().innerText());
       if(actual!==i-1||attempt===2)throw error;
       console.warn('Reacquiring after missed motion',i);
       await page.getByRole('heading',{name:'Ready',exact:true}).waitFor();
     }
   }
   if(i===8)assert((await race.innerText()).includes((labels?.[1]??'Sharma’s son')+' 8'));
   if(i===9){
     assert((await race.innerText()).includes((labels?.[2]??'Verma’s daughter')+' 12'));
     await page.locator('.coach p').filter({hasText:labels?.[3]??'ஷர்மா'}).waitFor();
     await page.screenshot({path:'.next/rival.png'});
     if(process.argv.includes('--pain')){
       await page.evaluate(data=>window.feed(data),await readFile('.test-voice/pain.mp3','base64'));
       await page.getByText('COUNT PAUSED').waitFor();
       assert.equal(await race.count(),0);
       await page.getByRole('heading',{name:'Set stopped'}).waitFor();
       await page.locator('.lobby').waitFor();
       assert.equal(await page.locator('.race,.report,.rivals,.memory').count(),0);
       assert.equal(summaries,0);
       assert.equal(await page.evaluate(()=>window.stream.getTracks().every(t=>t.readyState==='ended')),true);
       assert.deepEqual(errors,[]);
       console.log('Pain interrupted the rivalry and released both tracks without a report');
       break;
     }
   }
   await page.waitForTimeout(200);
 }
 if(!process.argv.includes('--pain')){
 await page.locator('.exports').waitFor();
 console.log(await page.locator('.report').innerText());
 assert.equal(summaries,1);
 assert.equal(await page.evaluate(()=>window.stream.getTracks().every(t=>t.readyState==='ended')),true);
 assert.match(await page.locator('.report').innerText(),process.argv.includes('--live-summary')?/Written with Sarvam 105B/:/Summary unavailable/);
 if(lang==='ta'&&process.argv.includes('--live-summary'))assert.match(await page.locator('.report').innerText(),/[\u0b80-\u0bff]/);
 const download=page.waitForEvent('download');
 await page.getByText('Save PNG ↓').click();await (await download).saveAs('.next/share.png');
 await page.screenshot({path:'.next/report.png',fullPage:true});
 for(const width of [320,390,800,1440]){
   await page.setViewportSize({width,height:844});
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 await toggle.click();
 await page.reload();
 await page.getByText('Skip intro',{exact:true}).click();
 await page.getByRole('button',{name:'Squats',exact:true}).click();

 await page.getByText('1 day streak').waitFor();
 assert.equal(await toggle.getAttribute('aria-checked'),'false');
 assert.match(await page.locator('.quote').innerText(),/12/);
 assert.deepEqual(errors,[]);
 console.log('Passed challenge, report, export, reload and layout checks');
 }
}finally{await browser.close()}
