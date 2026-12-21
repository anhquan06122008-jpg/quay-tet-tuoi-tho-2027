// Physics adapted from the ChatGPT module. Positions are top-left pixels.
(function(root){
  'use strict';
  const CONFIG={gravity:1600,speed:250,jump:590};
  const overlapX=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x;
  const overlapY=(a,b)=>a.y<b.y+b.h&&a.y+a.h>b.y;
  function moveX(b,d,solids){
    let dist=d;
    for(const s of solids)if(overlapY(b,s)){
      if(d>0&&b.x+b.w<=s.x&&b.x+b.w+d>s.x)dist=Math.min(dist,s.x-b.x-b.w);
      if(d<0&&b.x>=s.x+s.w&&b.x+d<s.x+s.w)dist=Math.max(dist,s.x+s.w-b.x);
    }
    b.x+=dist;return Math.abs(dist-d)>0.00001;
  }
  function moveY(b,d,solids){
    let dist=d;
    for(const s of solids)if(overlapX(b,s)){
      if(d>0&&b.y+b.h<=s.y&&b.y+b.h+d>s.y)dist=Math.min(dist,s.y-b.y-b.h);
      if(d<0&&b.y>=s.y+s.h&&b.y+d<s.y+s.h)dist=Math.max(dist,s.y+s.h-b.y);
    }
    b.y+=dist;return Math.abs(dist-d)>0.00001;
  }
  // dx and dy are velocities. The caller advances moving solids once per frame.
  function stepBody(b,input,solids,dt){
    if(!Number.isFinite(dt)||dt<0||dt>1/60+0.00001)throw new RangeError('dt must be <= 1/60');
    if(!dt)return b;
    const support=b.grounded&&solids.find(s=>overlapX(b,s)&&Math.abs(b.y+b.h-s.y)<1.5);
    const jumping=!!(input.jump&&b.grounded);
    b.crouching=!!(input.down&&b.grounded&&!jumping);
    b.vx=(Number(!!input.right)-Number(!!input.left))*CONFIG.speed*(b.crouching?0.55:1);
    if(jumping)b.vy=-CONFIG.jump;
    if(input.down&&!b.grounded&&b.vy>0)b.vy=Math.max(b.vy,520);
    b.vy+=CONFIG.gravity*dt;
    if(support&&!jumping){
      const others=solids.filter(s=>s!==support);
      moveX(b,(support.dx||0)*dt,others);
      moveY(b,(support.dy||0)*dt,others);
    }
    if(moveX(b,b.vx*dt,solids))b.vx=0;
    const falling=b.vy>0, hit=moveY(b,b.vy*dt,solids);
    b.grounded=hit&&falling;
    if(hit)b.vy=0;
    return b;
  }
  const api={CONFIG,stepBody,moveX,moveY,overlapX,overlapY};
  root.TetPhysics=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
