const {test}=require("node:test");
const assert=require("node:assert/strict");
const {changeBond}=require("../src/main/bond.cjs");
test("feeding recovers from a strike and affection caps at 100",()=>{
  assert.equal(changeBond(0,"feed"),5);
  assert.equal(changeBond(99,"pat"),100);
  assert.equal(changeBond(100,"toy"),100);
});
test("dizzy and trip are bounded, unknown gestures do not alter affection",()=>{
  assert.equal(changeBond(5,"dizzy"),0);
  assert.equal(changeBond(15,"trip"),10);
  assert.equal(changeBond(50,"toString"),50);
});
