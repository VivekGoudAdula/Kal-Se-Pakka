import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyHistory,record,rival,remember,streak,localDay} from '../lib/habit.ts';

test('rival stays ahead until eight and changes only after passing',()=>{
  assert.deepEqual(Array.from({length:10},(_,i)=>rival(i).score),[3,4,5,6,7,8,8,8,8,12]);
  assert.equal(rival(8).name,"Sharma ji ka beta");
  assert.equal(rival(9).name,"Verma ji ki beti");
  assert.equal(rival(12).score,12);
});
test('rival milestones move the goalposts predictably',()=>{
  assert.equal(rival(0).name,"Sharma ji ka beta");
  assert.equal(rival(8).score,8);
  assert.equal(rival(9).name,"Verma ji ki beti");
  assert.equal(rival(9).score,12);
  assert.equal(rival(12).score,12);
});
test('same-day repeats preserve best, zero reps do not count',()=>{
  assert.equal(record(emptyHistory,0,100),emptyHistory);
  const h=record(record(emptyHistory,12,100),4,100);
  assert.deepEqual(h,{day:100,days:1,best:12,last:4});
  assert.match(remember(h,101),/Kal 4/);
  assert.equal(record(h,0,101),h);
  assert.equal(record(h,7,101).days,2);
  assert.equal(streak(h,102),0);
  assert.equal(record(h,6,103).days,1);
  assert.match(remember(h,107),/darshan/);
});
test('local day crosses month and year boundaries',()=>{
  const a=localDay(new Date(2026,11,31,23,59));
  const b=localDay(new Date(2027,0,1,0,1));
  assert.equal(b,a+1);
});
