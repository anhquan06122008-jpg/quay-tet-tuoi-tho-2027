(() => {
  const $=id=>document.getElementById(id), canvas=$('gameCanvas'), c=canvas.getContext('2d');
  const W=1000,H=520,G=405, sprites={}, keys=new Set();
  let level=0, players, coins, active=0, time=90, score=0, bank=0, mode='ready', cooldown=0, jump=false, camera=0, last=0, elapsed=0;
  for(const type of ['fire','water']){
    try{const data=localStorage.getItem('tet-'+type);if(data){sprites[type]=new Image();sprites[type].src=data;}}catch(e){}
  }
  function resetLevel(){
    players=['fire','water'].map((type,i)=>({type,x:75-i*35,y:0,vy:0,dir:0,dirAge:1,ground:true,done:false,face:1}));
    coins=new Set();active=0;time=90;cooldown=0;camera=0;jump=false;keys.clear();
  }
  function overlay(title,detail,button){
    $('overlayTitle').textContent=title;$('overlayText').textContent=detail;$('start').textContent=button;$('overlay').classList.remove('hidden');
  }
  function begin(){level=0;score=0;bank=0;resetLevel();mode='playing';$('overlay').classList.add('hidden');}
  function resume(){mode='playing';last=0;$('overlay').classList.add('hidden');}
  function fail(msg){mode='lost';keys.clear();overlay('Thử lại nhé!',msg,'Chơi lại màn');}
  function swap(){if(mode==='playing'&&cooldown<=0){active=1-active;cooldown=1.5;keys.clear();jump=false;}}
  function action(key,down){
    if(key==='tab'&&down){swap();return;}
    if(key==='w'&&down&&!keys.has('w'))jump=true;
    if(down)keys.add(key);else keys.delete(key);
  }
  let aiHeld='';
  window.addEventListener('tet-pose',e=>{
    const cmd=e.detail;
    if(aiHeld&&aiHeld!=='tab'&&aiHeld!==cmd)action(aiHeld,false);
    if(mode==='playing'){
      if(cmd==='tab'&&cmd!==aiHeld)swap();
      else if(['a','d','w'].includes(cmd))action(cmd,true);
    }
    aiHeld=cmd||'';
  });
  function normalize(k){return ({ArrowLeft:'a',ArrowRight:'d',ArrowUp:'w',' ':'w',Tab:'tab'})[k]||k.toLowerCase();}
  window.addEventListener('keydown',e=>{
    if(/INPUT|TEXTAREA|BUTTON|A/.test(e.target.tagName)&&e.key==='Tab'&&mode!=='playing')return;
    if(e.target.closest('input,dialog')||mode!=='playing')return;
    const k=normalize(e.key);if(['a','d','w','tab'].includes(k)){e.preventDefault();if(!e.repeat||k!=='tab')action(k,true);}
  });
  window.addEventListener('keyup',e=>action(normalize(e.key),false));
  window.addEventListener('blur',()=>{keys.clear();jump=false;if(mode==='playing')pause();});
  document.querySelectorAll('[data-key]').forEach(b=>{
    b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);action(b.dataset.key,true);});
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>action(b.dataset.key,false));
  });
  function pause(){if(mode==='playing'){mode='paused';keys.clear();jump=false;overlay('Đã tạm dừng','Đường đua đang chờ bạn.','Tiếp tục');}}
  $('start').onclick=()=>{
    if(mode==='paused')resume();
    else if(mode==='next'){level++;resetLevel();bank=score;resume();}
    else if(mode==='lost'){score=bank;resetLevel();resume();}
    else begin();
  };
  $('pause').onclick=()=>mode==='paused'?resume():pause();
  $('restart').onclick=begin;$('swap').onclick=swap;
  function update(dt){
    if(mode!=='playing')return;
    const L=TET_LEVELS[level];time-=dt;cooldown=Math.max(0,cooldown-dt);
    if(time<=0){time=0;fail('Hết thời gian của màn này.');return;}
    players.forEach((p,i)=>{
      if(p.done)return;
      const dir=i===active?Number(keys.has('d'))-Number(keys.has('a')):0;
      if(dir){p.dir=dir;p.face=dir;p.dirAge=0;}else p.dirAge+=dt;
      if(i===active&&jump&&p.ground){p.vy=-565;p.ground=false;p.airDir=p.dirAge<.4?p.dir:0;}
      const move=dir||(!p.ground?p.airDir||0:0);
      p.x=Math.max(20,Math.min(L.width-32,p.x+move*285*dt));
      if(!p.ground||p.vy!==0){p.vy+=1200*dt;p.y+=p.vy*dt;}
      const gap=L.gaps.some(([a,b])=>p.x+12>a&&p.x-12<b);
      if(!gap&&p.y>=0&&p.vy>=0){p.y=0;p.vy=0;p.ground=true;}
      else if(gap&&p.ground){p.ground=false;p.airDir=move;p.vy=0;}
      if(p.y>130){fail('Nhân vật đã rơi xuống vực.');return;}
      if(p.y>-26&&L.hazards.some(h=>p.x+12>h.x&&p.x-12<h.x+h.w&&(h.kind==='mud'||h.kind!==p.type))){
        fail('Nhân vật đã chạm '+(L.hazards.some(h=>h.kind==='mud'&&p.x+12>h.x&&p.x-12<h.x+h.w)?'bùn.':'hồ sai hệ.'));return;
      }
      L.coins.forEach((x,n)=>{if(!coins.has(n)&&Math.abs(p.x-x)<32&&p.y<15&&p.y>-105){coins.add(n);score++;}});
      if(p.x>=L.width-90){p.done=true;p.y=0;if(active===i){active=1-i;keys.clear();}}
    });
    jump=false;
    if(mode!=='playing')return;
    if(players.every(p=>p.done)){
      if(level===0){mode='next';overlay('Qua màn 1!','Cả hai bạn đã đến cổng. Tiếp theo là Phố Hội.','Sang màn 2');}
      else{mode='won';overlay('Chiến thắng!','Hai bạn đã về đích với '+score+' bao lì xì.','Chơi lại');}
      keys.clear();
    }
    camera=Math.max(0,Math.min(L.width-W,players[active].x-W*.33));
  }
  function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function circle(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();}
  function path(points,color){c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();}
  function lantern(x,y,s){
    c.save();c.translate(x,y);c.scale(s,s);rect(-1,-38,2,22,'#7c4d2d');
    c.fillStyle='#c8232c';c.beginPath();c.ellipse(0,0,16,21,0,0,7);c.fill();
    c.strokeStyle='#e5a910';c.lineWidth=2;c.beginPath();c.ellipse(0,0,8,20,0,0,7);c.stroke();
    rect(-7,-22,14,4,'#e5a910');rect(-6,19,12,4,'#e5a910');rect(-1,23,2,12,'#c8232c');c.restore();
  }
  function gate(x){
    rect(x-55,G-150,15,150,'#a32128');rect(x+40,G-150,15,150,'#a32128');
    path([[x-76,G-148],[x-52,G-170],[x+52,G-170],[x+76,G-148]],'#8e2528');
    rect(x-55,G-148,110,20,'#e5a910');c.fillStyle='#482a18';c.font='bold 13px Arial';c.textAlign='center';c.fillText('CỔNG TẾT',x,G-133);
    lantern(x-62,G-110,.6);lantern(x+62,G-110,.6);
  }
  function character(p){
    const x=p.x,y=G+p.y,fire=p.type==='fire',img=sprites[p.type];
    c.save();c.translate(x,y);c.fillStyle='#2a1d1740';c.beginPath();c.ellipse(0,2,20,5,0,0,7);c.fill();
    if(active===players.indexOf(p)&&mode==='playing'){path([[-7,-102],[7,-102],[0,-94]],'#2a1d17');}
    c.scale(p.face,1);
    if(img&&img.complete&&img.naturalWidth){
      // Studio canvas includes transparent margins. Crop to the character area.
      const iw=img.naturalWidth,ih=img.naturalHeight;
      c.drawImage(img,iw*.17,ih*.05,iw*.66,ih*.87,-36,-96,72,99);
    }else{
      const bob=p.ground&&p.dirAge<.1?Math.sin(elapsed*15)*2:0;c.translate(0,bob);
      rect(-13,-22,10,20,'#2a1d17');rect(4,-22,10,20,'#2a1d17');
      rect(-17,-7,15,7,'#805034');rect(3,-7,17,7,'#805034');
      path([[-16,-47],[16,-47],[21,-18],[-21,-18]],fire?'#c8232c':'#147d73');
      circle(-19,-29,6,'#f7c191');circle(19,-29,6,'#f7c191');
      circle(0,-61,25,'#f7c191');
      if(fire)path([[-24,-70],[-26,-87],[-12,-79],[0,-99],[6,-85],[21,-90],[25,-69]],'#e44d22');
      else path([[-24,-70],[-20,-85],[0,-91],[18,-99],[14,-83],[25,-75],[23,-69]],'#29a8b3');
      circle(-9,-62,2.8,'#2a1d17');circle(9,-62,2.8,'#2a1d17');
      c.strokeStyle='#2a1d17';c.lineWidth=2;c.beginPath();c.arc(0,-55,6,0,Math.PI);c.stroke();
    }
    c.restore();
  }
  function render(){
    const L=TET_LEVELS[level];
    const sky=c.createLinearGradient(0,0,0,G);sky.addColorStop(0,'#f8d787');sky.addColorStop(.65,'#fff0c6');sky.addColorStop(1,'#f6dfad');rect(0,0,W,H,sky);
    circle(790-camera*.035,82,46,'#fff2bd');
    c.save();c.translate(-(camera*.18)%260,0);
    for(let x=-260;x<W+260;x+=260){
      path([[x,340],[x+70,240],[x+130,300],[x+195,221],[x+260,315],[x+260,G],[x,G]],'#d7bc80');
      rect(x+30,315,125,70,'#d9a765');path([[x+14,316],[x+48,285],[x+138,285],[x+172,316]],'#a75839');
      rect(x+76,335,24,50,'#aa704a');
    }c.restore();
    c.save();c.translate(-camera,0);
    for(let x=90;x<L.width;x+=240){lantern(x,112,.8);c.strokeStyle='#a56743';c.lineWidth=2;c.beginPath();c.moveTo(x,78);c.quadraticCurveTo(x+120,111,x+240,78);c.stroke();}
    let from=0;
    [...L.gaps,[L.width,L.width]].forEach(([a,b])=>{
      rect(from,G,a-from,115,'#895237');rect(from,G,a-from,12,'#5d8060');rect(from,G+13,a-from,5,'#d99c58');from=b;
    });
    L.gaps.forEach(([a,b])=>{rect(a,G,b-a,115,'#513d36');});
    L.hazards.forEach(h=>{
      const color={fire:'#d85025',water:'#238b9d',mud:'#70523a'}[h.kind];
      c.fillStyle=color;c.beginPath();c.ellipse(h.x+h.w/2,G+3,h.w/2,11,0,0,7);c.fill();
      c.fillStyle='#fff6df';c.textAlign='center';c.font='bold 12px Arial';c.fillText({fire:'LỬA',water:'NƯỚC',mud:'BÙN'}[h.kind],h.x+h.w/2,G+7);
    });
    L.coins.forEach((x,n)=>{if(coins.has(n))return;c.save();c.translate(x,G-48+Math.sin(elapsed*3+n)*5);c.rotate(-.13);rect(-10,-14,20,28,'#c8232c');path([[-10,-14],[10,-14],[0,-3]],'#e5a910');circle(0,-1,3,'#e5a910');c.restore();});
    gate(L.width-48);players.forEach(character);c.restore();
    rect(0,H-25,W,25,'#2a1d17');rect(0,H-25,W*Math.min(1,Math.min(...players.map(p=>p.x))/(L.width-90)),4,'#e5a910');
    c.fillStyle='#fffdf8';c.font='bold 13px Arial';c.textAlign='left';c.fillText(L.name,14,H-7);
    $('level').textContent='Màn '+(level+1)+' / 2';$('timer').textContent=Math.ceil(time)+' giây';
    $('score').textContent='Lì xì: '+score;$('active').textContent='Bé '+(active?'Nước':'Lửa')+(cooldown>0?' · '+cooldown.toFixed(1)+'s':'');
  }
  function frame(ts){const dt=last?Math.min((ts-last)/1000,.035):0;last=ts;elapsed+=dt;update(dt);render();requestAnimationFrame(frame);}
  const dialog=$('studio'),iframe=$('studioFrame');
  $('studioOpen').onclick=()=>{pause();if(!iframe.src)iframe.src='studio.html';dialog.showModal();};
  $('studioClose').onclick=()=>dialog.close();
  window.addEventListener('message',e=>{
    if(e.source!==iframe.contentWindow||e.origin!==location.origin||e.data?.type!=='tet-character'||!['fire','water'].includes(e.data.element)||!e.data.image?.startsWith('data:image/png'))return;
    const {element,image}=e.data;sprites[element]=new Image();sprites[element].src=image;
    try{localStorage.setItem('tet-'+element,image);}catch(err){console.warn('Không lưu được ảnh trên thiết bị',err);}
  });
  resetLevel();requestAnimationFrame(frame);
})();
