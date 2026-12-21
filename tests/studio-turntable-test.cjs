const assert=require('node:assert/strict');
const fs=require('node:fs');
const turn=require('../js/studio-turntable.js');
const chibi=require('../js/studio-chibi.js');
assert.equal(turn.wrap(360),0);assert.equal(turn.wrap(-90),270);
function element(){
  const events={};
  return {style:{},events,addEventListener:(k,f)=>events[k]=f,setAttribute(){},setPointerCapture(){}};
}
const elements=Object.fromEntries(['turnAngle','turnValue','autoTurn','stageWrap'].map(k=>[k,element()]));
const view=element();view.dataset={view:'180'};
global.document={getElementById:k=>elements[k],querySelectorAll:()=>[view]};
const rig=turn.bind();
view.events.click();assert.equal(rig.getAngle(),180);
elements.autoTurn.events.click();rig.render(100);rig.render(116);assert.ok(rig.isActive());
elements.turnAngle.value=0;elements.turnAngle.events.input();assert.equal(rig.isActive(),false);
const calls=[];
const ctx=new Proxy({}, {get(o,k){
  if(k in o)return o[k];
  if(k==='createLinearGradient'||k==='createRadialGradient') return ()=>({addColorStop(){}});
  return (...a)=>calls.push([k,...a]);
},set(o,k,v){o[k]=v;return true;}});
const spec={headR:52,shoulderW:64,waistW:48,torsoH:72,armW:14,armLen:62,legW:17,legLen:68};
const state={gender:'male',skin:'#F7C191',shirtColor:'#C8232C',pantsColor:'#452A39',hairStyle:'sidepart'};
for(const size of [32,64,128,512]){
  calls.length=0;
  ctx.save();ctx.scale(size/200,size/200);
  chibi.face(ctx,spec.headR,state.skin);chibi.torso(ctx,0,0,spec,state.shirtColor);
  chibi.limb(ctx,spec.armW,spec.armLen,state.skin);chibi.hand(ctx,1,spec.armW,spec.armLen,state.skin);
  chibi.element(ctx,spec.headR,1,false);chibi.rear(ctx,0,0,60,132,spec,state,1,1);
  ctx.restore();
  assert.ok(calls.some(c=>c[0]==='bezierCurveTo'));
  assert.ok(calls.every(c=>c.slice(1).every(v=>typeof v!=='number'||Number.isFinite(v))));
}
assert.equal(chibi.tint('#FFFFFF',-.5),'rgb(128,128,128)');
const html=fs.readFileSync('studio.html','utf8');
assert.match(html,/TetChibi\.rear/);assert.doesNotMatch(html,/makeBack\(/);
console.log('PASS: fixed-pivot controls and chibi drawing at four display scales');
