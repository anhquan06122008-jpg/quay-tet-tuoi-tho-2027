const assert=require('node:assert/strict');
const w=require('../js/studio-wardrobe.js');
for(const gender of ['male','female']){
  assert.ok(w.shirts[gender].includes('hoodie'));
  assert.ok(w.shirts[gender].includes('maid'));
}
assert.ok(w.shirts.male.includes('vest')&&!w.shirts.female.includes('vest'));
assert.ok(w.shirts.female.includes('dress')&&!w.shirts.male.includes('dress'));
assert.ok(w.skirts.includes('pencil')&&!w.bottoms.male.includes('skirt'));
for(const id of ['aodai','evening','qipao','office','blouse','eveningTop']){
  assert.ok(w.shirts.female.includes(id)&&!w.shirts.male.includes(id));
}
assert.equal(w.normalize({gender:'male',shirt:'dress',pants:'skirt'}).shirt,'tank');
assert.equal(w.normalize({gender:'female',shirt:'vest',pants:'long'}).shirt,'tank');
const legacy=w.normalize({gender:'female',shirt:'maid',pants:'skirt'});
assert.equal(legacy.skirtStyle,'skirt');assert.equal(legacy.pants,'none');
const s={gender:'female',setColorLock:false};
w.applyPreset(s,'aodai');
assert.equal(s.shirt,'aodai');assert.equal(s.pants,'tet');
assert.notEqual(s.shirtColor,s.pantsColor);
w.setColor(s,'shirtColor','#123abc');assert.equal(s.pantsColor,'#FFFDF8');
s.setColorLock=true;w.setColor(s,'pantsColor','#abcdef');
assert.equal(s.shirtColor,'#ABCDEF');
w.setColor(s,'accessoryColor','#111111');assert.equal(s.shirtColor,'#ABCDEF');
for(const id of ['evening','qipao']){
  w.applyPreset(s,id);assert.ok(w.onePiece(s));
}
w.applyPreset(s,'office');assert.equal(s.skirtStyle,'pencil');assert.equal(s.pants,'none');
w.applyPreset(s,'eveningTwo');assert.equal(s.skirtStyle,'gownSkirt');assert.ok(!w.onePiece(s));
const clothes=require('../js/studio-female-clothes.js');
const ctx=new Proxy({}, {get:(o,k)=>k in o?o[k]:k==='createLinearGradient'
  ?()=>({addColorStop(){}}):()=>{},set:(o,k,v)=>{o[k]=v;return true;}});
const spec={shoulderW:58,waistW:54,torsoH:86,legLen:102};
for(const id of Object.keys(w.presets)){
  w.applyPreset(s,id);clothes.outfit(ctx,0,0,spec,s);
  if(s.skirtStyle!=='none') clothes.skirt(ctx,0,0,spec,s);
}
console.log('PASS: female presets, independent slots, color lock and garment rendering');
