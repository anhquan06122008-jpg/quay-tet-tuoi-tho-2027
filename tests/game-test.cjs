const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const elements=new Map(),events=new Map();
const ctx2d=new Proxy({}, {get:(o,k)=>k==='createLinearGradient'?()=>({addColorStop(){}}):()=>{}});
function element(id){
  if(!elements.has(id))elements.set(id,{textContent:'',classList:{add(){},remove(){}},addEventListener(){},getContext(){return ctx2d;},replaceChildren(){},showModal(){},close(){}});
  return elements.get(id);
}
const window={addEventListener:(n,fn)=>events.set(n,fn),dispatchEvent:e=>events.get(e.type)?.(e)};
const sandbox={window,document:{getElementById:element,querySelectorAll:()=>[]},localStorage:{getItem:()=>null},Image:class{},requestAnimationFrame(){},console,Set,Math};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync('js/levels.js','utf8'),sandbox);
let src=fs.readFileSync('js/game-engine.js','utf8');
src=src.replace('resetLevel();requestAnimationFrame(frame);',`
  window.test={begin,update,swap,action,get:()=>({level,players,mode,time,score,cooldown}),levels:TET_LEVELS};
  resetLevel();requestAnimationFrame(frame);`);
vm.runInContext(src,sandbox);
const t=window.test;
t.begin();assert.equal(t.get().mode,'playing');
t.action('d',true);for(let i=0;i<10;i++)t.update(.01);
assert(t.get().players[0].x>75);
t.swap();assert.equal(t.get().cooldown,1.5);
t.swap();assert.equal(t.get().cooldown,1.5);
t.begin();
// Follow each character across both levels, jumping before forbidden ground.
for(let level=0;level<2;level++){
  for(let n=0;n<20000&&t.get().mode==='playing';n++){
    const s=t.get(),p=s.players.find(p=>!p.done&&Math.abs(p.x-s.players[0].x)<.001);
    const active=s.players.find(p=>!p.done&&p.x===Math.max(...s.players.filter(q=>!q.done).map(q=>q.x)));
    const L=t.levels[level];
    // The engine starts with fire and automatically selects water at the goal.
    const current=s.players[0].done?s.players[1]:s.players[0];
    const obstacles=[...L.gaps.map(([a,b])=>({x:a,w:b-a})),...L.hazards.filter(h=>h.kind==='mud'||h.kind!==current.type)];
    t.action('d',true);
    if(current.ground&&obstacles.some(h=>h.x-current.x>0&&h.x-current.x<68))t.action('w',true);
    t.update(.01);t.action('w',false);
  }
  if(t.get().mode==='lost')console.log('Failure',element('overlayText').textContent,t.get().players.map(p=>({x:p.x,y:p.y,done:p.done})));
  assert.equal(t.get().mode,level===0?'next':'won','Level '+(level+1)+' must be traversable');
  if(level===0)element('start').onclick();
}
console.log('PASS: movement, swap cooldown, both levels, victory; score',t.get().score);
