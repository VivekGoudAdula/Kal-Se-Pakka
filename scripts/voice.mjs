// Offline server-side build step. Only fixed scripts go to Bulbul.
import { mkdir, writeFile, stat, readFile } from 'node:fs/promises';
import hi from '../lib/lines.json' with { type: 'json' };
import te from '../lib/te.json' with { type: 'json' };
import en from '../lib/en.json' with { type: 'json' };
const lang=process.argv.find(s=>s.startsWith("--lang="))?.slice(7)??"hi";
if(!["hi","te","en","ta","kn","ml","bn","mr","gu","pa","od"].includes(lang))throw Error("Unsupported language");
const lines={hi,te,en}[lang];
const extra=lines?null:JSON.parse(await readFile('lib/voices/'+lang+'.json','utf8'));
const key = process.env.SARVAM_API_KEY;
if (!key) throw Error('Set SARVAM_API_KEY in .env');
const fixtures = process.argv.includes('--fixtures');
if(fixtures&&extra)throw Error("No test fixtures for "+lang);
const directory = (fixtures ? '.test-voice' : 'public/voice')+(lang==="hi"?"":"/"+lang);
await mkdir(directory,{recursive:true});
const texts = fixtures ? lang==="te"?{
  excuse:"అమ్మా, ఈ రోజు మూడ్ లేదు, రేపటి నుంచి చేస్తాను.",
  pain:"అమ్మా, నా మోకాలికి నొప్పిగా ఉంది.",
  tired:"అమ్మా, బాగా అలసిపోయాను, రెస్ట్ కావాలి.",
  stop:"అమ్మా, చాలు ఆపేయ్.",
  mixed:"అమ్మా, నా knee లో pain వస్తోంది."
}:lang==="en"?{
  excuse:"Mummy, I feel lazy. I'll start tomorrow.",
  pain:"Mummy, my knee hurts.",
  tired:"I'm tired. I need a break.",
  stop:"Please stop the workout."
}:{
  excuse:'मम्मी, आज मन नहीं कर रहा है। कल से पक्का।',
  tired:'मम्मी, मैं थक गया हूँ।',
  pain:'मम्मी, मेरे घुटने में दर्द हो रहा है।',
  stop:'मम्मी, बस हो गया।'
} : extra??Object.fromEntries(Object.entries(lines).map(([id,line])=>[id,line[1]]));
if(!fixtures){
  const jokes=JSON.parse(await readFile('lib/roasts.json','utf8'))[lang];
  jokes.forEach((text,i)=>texts['move'+i]=text);
}
for (const [id,text] of Object.entries(texts)) {
  const path = directory+'/'+id+'.mp3';
  if (!process.argv.includes('--refresh') && (await stat(path).catch(()=>null))?.size) continue;
  const start = performance.now();
  const res = await fetch('https://api.sarvam.ai/text-to-speech',{
    method:'POST',signal:AbortSignal.timeout(20000),
    headers:{'api-subscription-key':key,'Content-Type':'application/json'},
    body:JSON.stringify({text,model:'bulbul:v4-flash',language_code:lang+'-IN',
      speaker:fixtures?'aditya_hi_conversational':'roopa_hi_companion',output_audio_codec:'mp3'})
  });
  if (!res.ok) throw Error('Bulbul '+lang+'/'+id+' HTTP '+res.status);
  const data = Buffer.from((await res.json()).audios[0],'base64');
  if (data.length<500) throw Error('Empty audio');
  await writeFile(path,data);
  console.log('Bulbul',id,data.length,Math.round(performance.now()-start)+'ms');
}
