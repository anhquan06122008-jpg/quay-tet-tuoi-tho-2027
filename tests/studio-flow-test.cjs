const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

class Element {
  constructor(tag) { this.tag=tag; this.children=[]; this.style={}; this.attrs={}; }
  append(...items) { this.children.push(...items); }
  prepend(...items) { this.children.unshift(...items); }
  setAttribute(k,v) { this.attrs[k]=v; }
  removeAttribute(k) { delete this[k]; }
  addEventListener(k,fn) { this[k]=fn; }
  getContext() { return {drawImage(){},clearRect(){}}; }
  toDataURL() { return 'data:image/png;base64,AA'; }
}
const body=new Element('body'), nodes=new Map(), storage=new Map(), events={};
const canvas=new Element('canvas'); canvas.width=380; canvas.height=475;
const context={
  document:{body,createElement:t=>new Element(t),querySelectorAll:()=>[],
    getElementById:id=>{if(!nodes.has(id))nodes.set(id,new Element(id));return nodes.get(id);}},
  window:{addEventListener:(k,fn)=>events[k]=fn},
  location:{search:'?return=game&mode=edit',href:''},
  localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
  state:{element:'fire',gender:'male',faceMode:'cartoon',anim:'idle',shirtColor:'red',
    hands:{left:{hasCustom:false},right:{hasCustom:false}}},
  canvas,appliedCanvases:{left:new Element('canvas'),right:new Element('canvas')},
  faceLoaded:false,faceImg:{},faceProcessing:false,faceRequest:0,sourceFaceFile:null,sourceFaceUrl:null,
  syncButtons(){},drawCharacter(){},structuredClone,URL,URLSearchParams,performance,
  Image:class {},confirm:()=>true
};
vm.createContext(context);
vm.runInContext(fs.readFileSync('js/studio-integration.js','utf8'),context);
assert.equal(body.children[0].className,'studio-top-back');
const bar=body.children[body.children.length-1];
assert.equal(bar.className,'studio-toolbar');
const buttons=bar.children.filter(x=>x.tag==='button');
const find=label=>buttons.find(x=>x.textContent===label);
const gender=bar.children.find(x=>x.tag==='div').children.filter(x=>x.tag==='button');
(async()=>{
  await events.load();
  gender[1].onclick(); context.state.shirtColor='gold';
  assert.equal(context.state.hairStyle,'curtain');
  await find('Nước').onclick();
  assert.equal(context.state.element,'water');
  assert.equal(context.state.gender,'female');
  gender[0].onclick(); context.state.shirtColor='blue';
  assert.equal(context.state.hairStyle,'sidepart');
  await find('Lửa').onclick();
  assert.equal(context.state.gender,'female');
  assert.equal(context.state.hairStyle,'curtain');
  assert.equal(context.state.shirtColor,'gold');
  await find('Nước').onclick();
  assert.equal(context.state.gender,'male');
  assert.equal(context.state.shirtColor,'blue');
  await find('Lưu và về sảnh').onclick();
  assert.equal(context.location.href,'lua-nuoc-ai.html?resume=1');
  assert.equal(JSON.parse(storage.get('tet-puzzle-fire')).config.gender,'female');
  assert.equal(JSON.parse(storage.get('tet-puzzle-water')).config.gender,'male');
  console.log('PASS: independent character drafts, gender, restoration and return to lobby');
})().catch(e=>{console.error(e);process.exitCode=1;});
