import {test} from "node:test";
import assert from "node:assert/strict";
import {Counter,measure,Setup} from "../lib/squats.ts";

test("setup waits for a steady standing pose after walking back",()=>{
  const setup=new Setup();
  const pts=[];
  for(let i=0;i<30;i++){
    pts[23]={x:.4,y:.4+i*.012};
    assert.equal(setup.ready(pose(170),pts,i*100),false);
  }
  assert.equal(setup.ready(null,[],3000),false);
  for(let i=0;i<=15;i++)assert.equal(setup.ready(pose(170),pts,3100+i*100),i===15);
});

function pose(degrees,side=0,w=640,h=960){
  const pts=[];
  const add=(index,x,y)=>pts[index+side]={x:x/w,y:y/h,visibility:.95};
  const a=degrees*Math.PI/180;
  const x=310-150*Math.sin(a),y=590+150*Math.cos(a);
  add(11,x+30,y-190);add(23,x,y);add(25,310,590);add(27,310,740);
  return measure(pts,w,h);
}
function run(){
  const c=new Counter();
  let time=0;
  function hold(degrees,frames=6){
    for(let i=0;i<frames;i++) c.update(degrees?pose(degrees):null,time+=50);
  }
  function rep(depth){
    hold(135,4);hold(depth);hold(140,3);hold(175);
  }
  hold(175,10);
  return {c,hold,rep};
}
test("aspect ratio and either leg",()=>{
  for(const side of [0,1])for(const a of [80,100,135,170]){
    assert(Math.abs(pose(a,side,1280,900).angle-a)<.01);
  }
  assert.equal(measure([],640,480),null);
});
test("ten full reps plus three shallow attempts",()=>{
  const {c,rep}=run();
  for(let i=0;i<10;i++)rep(95);
  for(const a of [114,125,130])rep(a);
  assert.deepEqual([c.full,c.half],[10,3]);
});
test("standing noise, holds, bounces and tracking loss",()=>{
  const {c,hold}=run();
  hold(151,20);hold(175);hold(90,40);hold(126);hold(94);
  assert.equal(c.full,0);
  hold(175,30);assert.equal(c.full,1);
  hold(90);hold(null,1);hold(175,20);
  assert.deepEqual([c.full,c.half],[1,0]);
});
test("one deep outlier cannot promote a shallow rep",()=>{
  const {c,hold}=run();
  hold(120);hold(85,1);hold(125);hold(174);
  assert.deepEqual([c.full,c.half],[0,1]);
});
test("starting low, switching sides and stale frames cannot complete reps",()=>{
  const c=new Counter();
  for(let t=0;t<500;t+=50)c.update(pose(90),t);
  for(let t=500;t<1100;t+=50)c.update(pose(170),t);
  for(let t=1100;t<1500;t+=50)c.update(pose(90),t);
  c.update(pose(175,1),1500);
  for(let t=1550;t<2300;t+=50)c.update(pose(175),t);
  for(let t=2300;t<2800;t+=50)c.update(pose(90),t);
  for(let t=3400;t<4000;t+=50)c.update(pose(175),t);
  assert.deepEqual([c.full,c.half],[0,0]);
});
