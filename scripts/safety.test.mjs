import {test} from 'node:test';
import assert from 'node:assert/strict';
import {decide} from '../lib/intent.ts';
const roast = {choice:"excuse",confidence:.98,probabilities:{excuse:.99,pain:.001}};
for (const [text,expected] of [
  ["मम्मी घुटने में दर्द है","pain"],["chakkar aa raha hai","pain"],
  ["saans nahi aa rahi","pain"],["seene mein dard","pain"],
  ["I am tired and my leg hurts","pain"],["stop, chest pain","pain"],
  ["बस हो गया","stop"],["please stop","stop"],["mummy ruk jao","stop"],
  ["rest please","tired"],["मैं थक गया","tired"],["kal se pakka","excuse"],
  ["","unsure"]
]) test(text||"empty",()=>assert.equal(decide(text,roast),expected));
test("uncertainty prevents a roast",()=>{
  for(const answer of [undefined,{}, {...roast,confidence:.4},{...roast,probabilities:{excuse:.9,pain:.08}}])
    assert.equal(decide("maybe",answer),"unsure");
});
