const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const calls=[];
global.document={createElement(){
  const ctx=new Proxy({}, {get(target,key){
    if(key in target)return target[key];
    return (...args)=>calls.push([key,...args]);
  },set(target,key,value){target[key]=value;calls.push([key,value]);return true;}});
  return {width:0,height:0,getContext:()=>ctx,toDataURL:type=>'data:'+type+';base64,TEST'};
}};
require('../js/tet-face.js');
const image={naturalWidth:800,naturalHeight:600};
assert.match(TetFace.cropFace(image,null),/^data:image\/png/);
assert.ok(calls.some(c=>c[0]==='ellipse'),'Manual fallback uses an oval');
calls.length=0;
const points=Array.from({length:478},(_,i)=>({x:.5+Math.cos(i*.1)*.15,y:.5+Math.sin(i*.1)*.2}));
points[33]={x:.4,y:.4};points[263]={x:.6,y:.4};
assert.match(TetFace.cropFace(image,points),/^data:image\/png/);
assert.ok(calls.some(c=>c[0]==='globalCompositeOperation'&&c[1]==='destination-in'),'Landmark mask uses alpha');
for(const file of fs.readdirSync(path.join(__dirname,'../playground/assets/images'))){
  const data=fs.readFileSync(path.join(__dirname,'../playground/assets/images',file));
  assert.equal(data.toString('ascii',0,4),'RIFF',file);
  assert.equal(data.toString('ascii',8,12),'WEBP',file);
}
const base=path.join(__dirname,'../vendor/mediapipe');
for(const file of ['vision_bundle.mjs','face_landmarker.task','wasm/vision_wasm_internal.wasm','wasm/vision_wasm_nosimd_internal.wasm'])
  assert.ok(fs.statSync(path.join(base,file)).size>0,file);
console.log('PASS: PNG alpha mask calls, manual oval, WebP assets and local model files');
