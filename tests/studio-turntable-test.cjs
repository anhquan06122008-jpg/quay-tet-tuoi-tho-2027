const assert=require('node:assert/strict');
const turn=require('../js/studio-turntable.js');
const maid=require('../js/studio-maid.js');
const wardrobe=require('../js/studio-wardrobe.js');
assert.equal(turn.wrap(360),0);assert.equal(turn.wrap(-90),270);
for(const a of [0,90,180,270,360]){
  const p=turn.projection(a,.7,40);
  assert.ok(Number.isFinite(p)&&Math.abs(p)<=40.001);
  assert.ok(Number.isFinite(turn.visibleStart(a)));
  const start=turn.visibleStart(a);
  assert.ok(Math.abs(turn.projection(a,start,40)+turn.projection(a,start+Math.PI,40))<1e-8,
    'Projected edges remain centered at '+a);
}
const css=require('node:fs').readFileSync('css/studio-theme.css','utf8');
assert.match(css,/body #stageWrap #turnCanvas\s*\{[^}]*position:absolute/,
  'Turn canvas overlays the front canvas instead of taking flex space');
assert.ok(Math.abs(turn.projection(0,.7,40)-turn.projection(360,.7,40))<1e-8);
const calls=[];
function context(){
  return new Proxy({}, {get(o,k){
    if(k in o) return o[k];
    if(k==='getImageData') return (x,y,w,h)=>{
      const data=new Uint8ClampedArray(w*h*4);
      for(let i=0;i<w*h;i++) data[i*4+3]=255;
      return {data};
    };
    return (...args)=>calls.push([k,...args]);
  },set(o,k,v){o[k]=v;return true;}});
}
function element(canvas=false){
  const events={},ctx=context();
  return {width:380,height:475,style:{},events,
    getContext:()=>ctx,addEventListener:(k,f)=>events[k]=f,
    setAttribute(){},setPointerCapture(){}};
}
const elements=Object.fromEntries(['turnAngle','turnValue','autoTurn','stageWrap'].map(k=>[k,element()]));
const view=element();
global.document={createElement:()=>element(true),getElementById:k=>elements[k],querySelectorAll:()=>[view]};
view.dataset={view:'180'};
const source=element(true),overlay=element(true);
const rig=turn.bind(source,overlay,()=>({shirt:'maid',gender:'female',shirtColor:'#24212B',
  maidTrimColor:'#FFFFFF',acc:{crown:true}}),()=>({cx:190,headY:120,headR:40,shoulderY:170,
  hipY:250,groundY:400,shoulderW:60,waistW:50}));
assert.equal(rig.isActive(),false);
view.events.click();assert.equal(rig.getAngle(),180);assert.equal(rig.isActive(),true);
rig.render(1000);assert.ok(calls.some(c=>c[0]==='drawImage'));
elements.turnAngle.value=0;elements.turnAngle.events.input();
assert.equal(rig.getAngle(),0);
assert.equal(rig.isActive(),false);
for(const gender of ['male','female']){
  const s={gender,outer:'longCoat',outfitAccessory:'wrap'};
  wardrobe.applyPreset(s,'maid');assert.ok(wardrobe.onePiece(s));
  assert.equal(s.outer,'none');assert.equal(s.outfitAccessory,'none');
  maid.outfit(context(),0,0,{shoulderW:58,waistW:54,torsoH:86,legLen:102},s);
  maid.head(context(),50,{...s,acc:{crown:true}});
}
console.log('PASS: turntable projection, controls and complete maid sets');
