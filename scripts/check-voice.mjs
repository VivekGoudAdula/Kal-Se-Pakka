import {readFile} from 'node:fs/promises';
const base = process.argv[2] || 'http://127.0.0.1:3002';
for (const id of ['excuse','tired','pain','stop']) {
  const body = await readFile('.test-voice/'+id+'.mp3');
  const r = await fetch(base+'/api/voice',{method:'POST',headers:{'Content-Type':'audio/mpeg','x-ksp':'voice'},body});
  const data=await r.json();
  console.log(id,data);
  if (data.intent!==id) process.exitCode=1;
  if (r.status===502) break;
}
