import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import jokes from '../lib/roasts.json' with {type:'json'};
import lines from '../lib/lines.json' with {type:'json'};
import {moves} from '../lib/moves.ts';

test('partial reps use a shuffled exercise-specific deck and matching audio',()=>{
  const js=ts.transpile(readFileSync('lib/workout.ts','utf8'),{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022});
  const api={},saved=new Map();
  new Function('require','exports','localStorage','AudioContext',js)(
    id=>id==='./lines.json'?{default:lines}:{},api,
    {getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)},class {});
  for(const [n,move] of Object.keys(moves).entries()){
    const workout=new api.Workout({},'hi',move);
    workout.paused=false;
    const played=[];
    workout.play=key=>played.push(key);
    const size=n?3:7;
    for(let i=0;i<10;i++){
      for(let j=0;j<size;j++)workout.rep(0,true);
      const batch=played.slice(-size);
      assert.equal(new Set(batch).size,size);
      assert.notEqual(batch[0],played.at(-size-1));
      for(const line of batch){
        const index=api.roastIndex(move,line);
        assert.equal(n?Math.floor(index/3):-1,n-1);
      }
    }
    workout.paused=true;
    workout.rep(0,true);
    assert.equal(played.length,10*size);
  }
  for(const [lang,text] of Object.entries(jokes)){
    assert.equal(new Set(text).size,15);
    for(let i=0;i<15;i++){
      const audio=readFileSync('public/voice/'+(lang==='hi'?'':lang+'/')+'move'+i+'.mp3');
      assert.ok(audio.length>500 && (audio.toString('ascii',0,3)==='ID3'||audio[0]===255));
    }
  }
});
