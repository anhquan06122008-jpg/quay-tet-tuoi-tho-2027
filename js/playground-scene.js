// Canvas adapter for the visual framework exported by Google Playground.
// Source renderer and original assets are included in playground/.
(function(root){
  'use strict';
  const names=['lantern_cave_bg','indigo_brick_tile','gilded_lift','lotus_gate','goat_medallion',
    'apricot_blossom_branch','tet_lantern_idle','ember_spirit_idle','ember_spirit_run',
    'ember_spirit_jump','ripple_spirit_idle','ripple_spirit_run','ripple_spirit_jump',
    'crimson_gem_idle','cyan_gem_idle','crimson_exit_idle','cyan_exit_idle'];
  const images={};
  for(const name of names){
    const img=new Image();img.src='playground/assets/images/'+name+'.webp';images[name]=img;
  }
  const ready=name=>images[name]?.complete&&images[name].naturalWidth>0;
  const boxes={
    ember_spirit_idle:[167,40,185,390],ember_spirit_run:[109,40,276,414],ember_spirit_jump:[121,40,249,393],
    ripple_spirit_idle:[60,42,316,430],ripple_spirit_run:[46,47,338,425],ripple_spirit_jump:[45,41,363,431],
    crimson_gem_idle:[118,40,274,424],cyan_gem_idle:[63,40,407,428],
    crimson_exit_idle:[93,38,292,431],cyan_exit_idle:[140,38,200,431],tet_lantern_idle:[146,38,220,431]
  };
  function sprite(ctx,name,x,y,w,h,time,grounded=false,fps=8){
    if(!ready(name))return false;
    const img=images[name],box=boxes[name];
    if(!box){ctx.drawImage(img,x,y,w,h);return true;}
    const count=Math.max(1,Math.floor(img.naturalWidth/512));
    const frame=Math.floor(time*fps)%count;
    const [bx,by,bw,bh]=box,scale=Math.min(w/bw,h/bh),dw=bw*scale,dh=bh*scale;
    ctx.drawImage(img,frame*512+bx,by,bw,bh,x+(w-dw)/2,grounded?y+h-dh:y+(h-dh)/2,dw,dh);
    return true;
  }
  function background(ctx,w,h,t){
    if(!ready('lantern_cave_bg'))return false;
    ctx.drawImage(images.lantern_cave_bg,0,0,w,h);
    for(const [x,y,flip] of [[0,0,false],[w-128,0,true]]){
      if(!ready('apricot_blossom_branch'))break;
      ctx.save();ctx.translate(x+(flip?128:0),y);if(flip)ctx.scale(-1,1);
      ctx.drawImage(images.apricot_blossom_branch,0,0,128,90);ctx.restore();
    }
    for(const x of [110,432,840,1120]){
      ctx.save();ctx.translate(x,8);ctx.rotate(Math.sin(t*1.45+x)*.045);
      ctx.strokeStyle='#c78d43';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,22);ctx.stroke();
      sprite(ctx,'tet_lantern_idle',-18,18,36,70,t);ctx.restore();
    }
    if(ready('goat_medallion'))ctx.drawImage(images.goat_medallion,770,105,78,78);
    return true;
  }
  let tilePattern=null;
  function platform(ctx,p){
    if(!ready('indigo_brick_tile'))return false;
    if(!tilePattern){
      const tile=document.createElement('canvas');tile.width=tile.height=40;
      tile.getContext('2d').drawImage(images.indigo_brick_tile,0,0,40,40);
      tilePattern=ctx.createPattern(tile,'repeat');
    }
    if(!tilePattern)return false;
    ctx.save();ctx.translate(p.x,p.y);ctx.fillStyle=tilePattern;ctx.fillRect(0,0,p.w,p.h);
    ctx.fillStyle='#e6ae58';ctx.fillRect(0,0,p.w,3);ctx.restore();return true;
  }
  function actor(ctx,element,action,t){
    const name=(element==='fire'?'ember':'ripple')+'_spirit_'+action;
    return sprite(ctx,name,-23,-56,46,56,t,true,action==='idle'?8:16);
  }
  function gem(ctx,element,x,y,t){return sprite(ctx,element==='fire'?'crimson_gem_idle':'cyan_gem_idle',x-13,y-17,26,34,t);}
  function exit(ctx,element,x,y,t){return sprite(ctx,element==='fire'?'crimson_exit_idle':'cyan_exit_idle',x-25,y-88,50,88,t,true);}
  function lift(ctx,p){return sprite(ctx,'gilded_lift',p.x,p.y-3,p.w,p.h+6,0);}
  function gate(ctx,x,bottom){return sprite(ctx,'lotus_gate',x-18,bottom-125,52,125,0,true);}
  root.TetScene={background,platform,actor,gem,exit,lift,gate};
})(globalThis);
