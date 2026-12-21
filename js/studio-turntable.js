(function(root){
  'use strict';
  const rad=Math.PI/180;
  const wrap=a=>((a%360)+360)%360;
  function projection(angle,theta,r,depth=.72){
    const a=angle*rad;
    return r*(Math.sin(theta)*Math.cos(a)+depth*Math.cos(theta)*Math.sin(a));
  }
  function visibleStart(angle,depth=.72){
    const a=angle*rad;
    return -Math.PI/2-Math.atan2(depth*Math.sin(a),Math.cos(a));
  }
  function makeBack(canvas,front,layout,s){
    const c=canvas.getContext('2d'), {cx,headY,headR,shoulderY,hipY,groundY,shoulderW,waistW}=layout;
    c.clearRect(0,0,canvas.width,canvas.height);c.drawImage(front,0,0);
    c.save();c.globalCompositeOperation='source-atop';
    function band(y,h,color,width=canvas.width){
      c.fillStyle=color||'#24212B';c.fillRect(cx-width/2,y,width,h);
    }
    const cloth=s.shirt==='maid'?'#24212B':s.outer&&s.outer!=='none'?s.outerColor:s.shirtColor;
    band(shoulderY,hipY-shoulderY+1,cloth,shoulderW*1.06);
    const lower=s.shirt==='maid'||['dress','evening','qipao','aodai'].includes(s.shirt)?s.shirtColor:s.pantsColor;
    const leg=groundY-hipY;
    const long=['long','tet'].includes(s.pants) || s.outer==='longCoat';
    let fraction=.25;
    if(s.pants==='sport') fraction=.37;
    if(s.skirtStyle&&s.skirtStyle!=='none') fraction=.52;
    if(s.shirt==='maid') fraction=.60;
    if(['dress','evening','qipao','aodai'].includes(s.shirt)) fraction=.87;
    if(long) fraction=1;
    band(hipY,leg*fraction,lower,waistW*(s.shirt==='maid'?1.65:1.35));
    if(s.shirt==='maid') band(hipY+leg*.60,leg*.40+3,s.maidTrimColor,waistW*.95);
    if(s.socks==='sport') band(hipY+leg*.46,leg*.54,s.socksColor,waistW*.95);
    band(groundY-3,15,s.shoeColor||'#2A1D17',waistW*1.3);
    band(headY-headR*1.13,headR*2.10,'#513426');
    c.strokeStyle='#79503A';c.lineWidth=Math.max(1,headR*.025);
    for(let i=-4;i<=4;i++){
      c.beginPath();c.moveTo(cx+i*headR*.12,headY-headR*1.07);
      c.quadraticCurveTo(cx+i*headR*.25,headY, cx+i*headR*.13,headY+headR*.88);c.stroke();
    }
    c.strokeStyle='rgba(0,0,0,.24)';c.lineWidth=Math.max(1,headR*.025);
    c.beginPath();c.moveTo(cx,shoulderY+3);c.lineTo(cx,hipY);c.stroke();
    if(s.shirt==='maid'){
      c.fillStyle=s.maidTrimColor||'#FFFFFF';
      c.beginPath();c.ellipse(cx,hipY-3,headR*.27,headR*.11,0,0,Math.PI*2);c.fill();
      for(const d of [-1,1]){
        c.beginPath();c.moveTo(cx,hipY-3);
        c.lineTo(cx+d*headR*.37,hipY+headR*.51);
        c.lineTo(cx+d*headR*.12,hipY+headR*.43);c.closePath();c.fill();
      }
    }
    c.restore();
  }
  function bind(source,overlay,getState,getLayout){
    const angleInput=document.getElementById('turnAngle'), value=document.getElementById('turnValue');
    const auto=document.getElementById('autoTurn'), stage=document.getElementById('stageWrap');
    const front=document.createElement('canvas'), back=document.createElement('canvas');
    let angle=0, spinAngle=0, spinning=false, lastTime=0, lastFrame=0, lastTexture=0, drag=null, radii=[];
    function set(a){
      angle=wrap(Math.round(a));angleInput.value=angle;value.textContent=angle+'°';
      overlay.style.display=angle===0?'none':'block';source.style.visibility=angle===0?'visible':'hidden';
      stage.style.cursor='grab';
    }
    function spin(on){spinning=on;spinAngle=angle;lastTime=0;auto.setAttribute('aria-pressed',String(on));auto.textContent=on?'Dừng xoay':'Tự xoay';}
    angleInput.addEventListener('input',()=>{spin(false);set(Number(angleInput.value));});
    document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>{spin(false);set(Number(b.dataset.view));}));
    auto.addEventListener('click',()=>spin(!spinning));
    stage.addEventListener('pointerdown',e=>{
      if(e.button!==0) return;spin(false);drag={x:e.clientX,angle};
      stage.setPointerCapture(e.pointerId);stage.style.cursor='grabbing';
    });
    stage.addEventListener('pointermove',e=>{if(drag) set(drag.angle+(e.clientX-drag.x)*.8);});
    function end(){drag=null;stage.style.cursor='grab';}
    stage.addEventListener('pointerup',end);stage.addEventListener('pointercancel',end);
    function render(time){
      if(spinning){
        if(lastTime) {spinAngle+=Math.min(time-lastTime,80)*.045;set(spinAngle);}
        lastTime=time;
      }
      if(angle===0 || time-lastFrame<32) return;
      const layout=getLayout();if(!layout) return;
      lastFrame=time;
      const scale=Math.min(1,400/source.width,600/source.height);
      const w=Math.max(1,Math.round(source.width*scale)),h=Math.max(1,Math.round(source.height*scale));
      const sx=w/source.width,sy=h/source.height;
      if(front.width!==w || front.height!==h || time-lastTexture>160){
        front.width=back.width=w;front.height=back.height=h;
        const f=front.getContext('2d',{willReadFrequently:true});f.drawImage(source,0,0,w,h);
        const l={};for(const [k,v] of Object.entries(layout)) l[k]=v*(['cx','shoulderW','waistW'].includes(k)?sx:sy);
        // The source and destination share the canvas midpoint as a fixed pivot.
        l.cx=w/2;
        const pixels=f.getImageData(0,0,w,h), data=pixels.data;
        for(let y=Math.max(0,Math.floor(l.groundY-12));y<h;y++) for(let x=0;x<w;x++){
          const i=(y*w+x)*4;if(data[i+3]<115) data[i+3]=0;
        }
        radii=[];
        for(let y=0;y<h;y+=6){
          const row=Math.min(h-1,y+3);let left=w,right=-1;
          for(let x=0;x<w;x++) if(data[(row*w+x)*4+3]>90){left=Math.min(left,x);right=Math.max(right,x);}
          radii.push(right<left?0:Math.max(l.cx-left,right-l.cx));
        }
        f.putImageData(pixels,0,0);makeBack(back,front,l,getState());lastTexture=time;
      }
      if(overlay.width!==source.width || overlay.height!==source.height){
        overlay.width=source.width;overlay.height=source.height;
      }
      const c=overlay.getContext('2d');c.clearRect(0,0,overlay.width,overlay.height);
      c.save();c.scale(source.width/w,source.height/h);
      const center=w/2, bottom=Math.min(h,Math.ceil((layout.groundY+12)*sy));
      const start=visibleStart(angle), n=32;
      for(let y=0;y<bottom;y+=6){
        const r=radii[Math.floor(y/6)]||0;if(r<1) continue;
        const height=Math.min(6,bottom-y);
        for(let i=0;i<n;i++){
          const a=start+i*Math.PI/n,b=start+(i+1)*Math.PI/n;
          const x1=center+Math.sin(a)*r,x2=center+Math.sin(b)*r;
          const p1=center+projection(angle,a,r),p2=center+projection(angle,b,r);
          if(Math.abs(x2-x1)<.02 || p2-p1<.02) continue;
          const tex=Math.cos((a+b)/2)>=0?front:back;
          c.save();
          if(x2<x1){c.translate(p1+p2,0);c.scale(-1,1);}
          c.drawImage(tex,Math.min(x1,x2),y,Math.abs(x2-x1),height,p1-.35,y,p2-p1+.7,height+.3);
          c.restore();
        }
      }
      c.restore();
    }
    set(0);return {render,getAngle:()=>angle,isActive:()=>spinning || angle!==0 || !!drag};
  }
  const api={wrap,projection,visibleStart,makeBack,bind};root.TetTurntable=api;
  if(typeof module!=='undefined'&&module.exports) module.exports=api;
})(globalThis);
