(function(root){
  'use strict';
  const wrap=a=>((a%360)+360)%360;
  function bind(){
    const input=document.getElementById('turnAngle'),label=document.getElementById('turnValue');
    const auto=document.getElementById('autoTurn'),stage=document.getElementById('stageWrap');
    let angle=0,phase=0,spinning=false,last=0,drag=null;
    function set(a){
      angle=wrap(Math.round(a));input.value=angle;label.textContent=angle+'°';
      // All views are drawn on the same canvas at the same pivot.
    }
    function spin(on){
      spinning=on;phase=angle;last=0;
      auto.setAttribute('aria-pressed',String(on));auto.textContent=on?'Dừng xoay':'Tự xoay';
    }
    input.addEventListener('input',()=>{spin(false);set(Number(input.value));});
    document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>{spin(false);set(Number(b.dataset.view));}));
    auto.addEventListener('click',()=>spin(!spinning));
    stage.addEventListener('pointerdown',e=>{
      if(e.button!==0) return;
      spin(false);drag={x:e.clientX,angle};stage.setPointerCapture(e.pointerId);stage.style.cursor='grabbing';
    });
    stage.addEventListener('pointermove',e=>{if(drag) set(drag.angle+(e.clientX-drag.x)*.8);});
    function end(){drag=null;stage.style.cursor='grab';}
    stage.addEventListener('pointerup',end);stage.addEventListener('pointercancel',end);
    function render(time){
      if(!spinning) return;
      if(last){phase+=Math.min(time-last,80)*.045;set(phase);}
      last=time;
    }
    set(0);return {render,getAngle:()=>angle,isActive:()=>spinning||angle!==0||!!drag};
  }
  const api={wrap,bind};root.TetTurntable=api;
  if(typeof module!=='undefined'&&module.exports) module.exports=api;
})(globalThis);
