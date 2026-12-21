const assert=require('node:assert/strict');
const hair=require('../js/studio-hair.js');
const calls=[];
const ctx=new Proxy({}, {
  get:(o,k)=>k in o ? o[k] : (...args)=>calls.push([k,...args]),
  set:(o,k,v)=>{o[k]=v;return true;}
});
hair.back(ctx,50,'short','#fff'); hair.front(ctx,50,'short');
assert.equal(calls.length,0,'Short hair has no back disk');
hair.back(ctx,50,'braid','#f00');
assert.ok(calls.filter(c=>c[0]==='rotate').length===5,'Single braid has five alternating locks');
assert.ok(calls.every(c=>c.slice(1).every(n=>typeof n!=='number'||Number.isFinite(n))));
calls.length=0;hair.back(ctx,50,'pigtails','#0ff');
assert.equal(calls.filter(c=>c[0]==='rotate').length,10,'Two braids');
calls.length=0;hair.front(ctx,50,'braid');
assert.ok(calls.some(c=>c[0]==='bezierCurveTo'),'Swept fringe');
console.log('PASS: short, single braid, double braid and fringe');
