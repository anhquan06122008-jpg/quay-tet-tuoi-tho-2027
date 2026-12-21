const assert=require('node:assert/strict');
const hair=require('../js/studio-hair.js');
const calls=[];
const ctx=new Proxy({}, {
  get:(o,k)=>k in o ? o[k] : k==='createLinearGradient'
    ? ()=>({addColorStop(){}}) : (...args)=>calls.push([k,...args]),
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
const silhouettes=new Set();
for (const style of ['sidepart','layer','mullet','ivy']) {
  calls.length=0;hair.back(ctx,50,style,'#fff');hair.front(ctx,50,style);
  assert.ok(calls.some(c=>c[0]==='bezierCurveTo'),style+' has a shaped fringe');
  assert.ok(calls.some(c=>c[0]==='clip'),style+' has clipped strand highlights');
  silhouettes.add(JSON.stringify(calls.filter(c=>['moveTo','lineTo','quadraticCurveTo'].includes(c[0]))));
}
assert.equal(silhouettes.size,4,'Male cuts have distinct silhouettes');
let reads=0;
global.document={createElement:()=>({getContext:()=>({
  drawImage(){},getImageData(){
    reads++;
    const data=new Uint8ClampedArray(256*256*4);
    for(let y=32;y<224;y++) for(let x=64;x<192;x++) data[(y*256+x)*4+3]=255;
    return {data};
  }
})})};
const image={naturalWidth:512,naturalHeight:512};
assert.deepEqual(hair.alphaBounds(image),{left:.25,top:.125,right:.75,bottom:.875});
hair.alphaBounds(image);
assert.equal(reads,1,'Cutout bounds are cached');
let drawn=false;hair.onFace(ctx,50,image,100,()=>{drawn=true;});
assert.ok(drawn,'Hair is positioned from the cutout');
console.log('PASS: short, single braid, double braid and fringe');
