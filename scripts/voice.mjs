// Offline server-side build step. Only fixed scripts go to Bulbul.
import { mkdir, writeFile, stat } from 'node:fs/promises';
import lines from '../lib/lines.json' with { type: 'json' };
const key = process.env.SARVAM_API_KEY;
if (!key) throw Error('Set SARVAM_API_KEY in .env');
const fixtures = process.argv.includes('--fixtures');
const directory = fixtures ? '.test-voice' : 'public/voice';
await mkdir(directory,{recursive:true});
const texts = fixtures ? {
  excuse:'मम्मी, आज मन नहीं कर रहा है। कल से पक्का।',
  tired:'मम्मी, मैं थक गया हूँ।',
  pain:'मम्मी, मेरे घुटने में दर्द हो रहा है।',
  stop:'मम्मी, बस हो गया।'
} : Object.fromEntries(Object.entries(lines).map(([id,line])=>[id,line[1]]));
for (const [id,text] of Object.entries(texts)) {
  const path = directory+'/'+id+'.mp3';
  if (!process.argv.includes('--refresh') && (await stat(path).catch(()=>null))?.size) continue;
  const start = performance.now();
  const res = await fetch('https://api.sarvam.ai/text-to-speech',{
    method:'POST',signal:AbortSignal.timeout(20000),
    headers:{'api-subscription-key':key,'Content-Type':'application/json'},
    body:JSON.stringify({text,model:'bulbul:v4-flash',language_code:'hi-IN',
      speaker:fixtures?'aditya_hi_conversational':'roopa_hi_companion',output_audio_codec:'mp3'})
  });
  if (!res.ok) throw Error('Bulbul HTTP '+res.status);
  const data = Buffer.from((await res.json()).audios[0],'base64');
  if (data.length<500) throw Error('Empty audio');
  await writeFile(path,data);
  console.log('Bulbul',id,data.length,Math.round(performance.now()-start)+'ms');
}
