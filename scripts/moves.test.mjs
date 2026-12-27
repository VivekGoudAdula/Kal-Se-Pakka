import {test} from "node:test";
import assert from "node:assert/strict";
import {motion,MotionCounter} from "../lib/moves.ts";
const fixtures={
 "Push-ups":[[11,13,15,23,25,27],[[18,30],[18,45],[18,60],[43,40],[63,48],[83,56]],[[18,46],[33,46],[33,60],[43,50],[63,53],[83,56]]],
 "Arm curls":[[11,13,15,23],[[40,25],[40,40],[40,55],[40,55]],[[40,25],[40,40],[50,29],[40,55]]],
 "Knee lifts":[[11,23,25,27],[[40,20],[40,50],[40,70],[40,90]],[[40,20],[40,50],[60,50],[60,70]]],
 "Lateral raises":[[11,13,15,23],[[40,35],[40,50],[40,65],[40,65]],[[40,35],[25,35],[10,35],[40,65]]],
 "Overhead reaches":[[11,13,15,23],[[40,35],[40,50],[40,65],[40,65]],[[40,35],[40,20],[40,5],[40,65]]]
};
for(const [move,[ids,start,end]] of Object.entries(fixtures))test(move,()=>{
 const c=new MotionCounter(move);
 let t=0;
 function pose(xy){
   const p=[];
   ids.forEach((id,i)=>{
     const [x,y]=xy[i];
     p[id]={x:x/100,y:y/100,visibility:1};
     const [a,b]=move==="Knee lifts"?start[i]:xy[i];
     p[id+1]={x:1-a/100,y:b/100,visibility:1};
   });
   return motion(move,p,100,100);
 }
 const rest=pose(start),peak=pose(end);
 assert.ok(rest?.rest);assert.ok(peak?.peak);
 function hold(s){for(let i=0;i<10;i++)c.update(s,t+=50)}
 hold(rest);hold(peak);hold(null);hold(rest);assert.equal(c.full,0);
 hold(peak);hold(peak);assert.equal(c.full,0);hold(rest);hold(rest);assert.equal(c.full,1);
 hold({...peak,peak:false});hold(rest);assert.equal(c.half,1);assert.equal(c.full,1);
});
