(function(root){
  'use strict';
  function setup(ctx,x,y,spec,draw){
    ctx.save();ctx.translate(x,y);ctx.scale(spec.shoulderW/2,spec.torsoH);
    draw(spec.legLen/spec.torsoH,spec.waistW/spec.shoulderW);ctx.restore();
  }
  function fill(ctx,c){ctx.fillStyle=c;ctx.fill();}
  function stroke(ctx,c,w){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();}
  function back(ctx,x,y,spec,s){
    setup(ctx,x,y,spec,(l,w)=>{
      if(s.capeStyle!=='royal' && s.outer!=='longCoat') return;
      const end=1+l*.87, wide=s.capeStyle==='royal'?2.05:1.32;
      ctx.beginPath();ctx.moveTo(-.88,.07);ctx.lineTo(.88,.07);
      ctx.quadraticCurveTo(1.07,.92,wide,end);
      ctx.quadraticCurveTo(0,end+.12,-wide,end);
      ctx.quadraticCurveTo(-1.07,.92,-.88,.07);ctx.closePath();
      fill(ctx,s.capeStyle==='royal'?s.capeColor:s.outerColor);
      ctx.beginPath();ctx.moveTo(-.77,.21);ctx.lineTo(.77,.21);
      ctx.lineTo(wide*.88,end-.03);ctx.quadraticCurveTo(0,end+.05,-wide*.88,end-.03);
      ctx.closePath();fill(ctx,s.liningColor);
    });
  }
  function front(ctx,x,y,spec,s){
    setup(ctx,x,y,spec,(l,w)=>{
      if(s.shirt==='dressShirt' || s.shirt==='polo'){
        ctx.fillStyle=s.shirt==='polo'?'rgba(255,255,255,.35)':'#e7e4df';
        for(const d of [-1,1]){
          ctx.beginPath();ctx.moveTo(d*.12,-.02);ctx.lineTo(d*.48,.02);
          ctx.lineTo(d*.27,.26);ctx.lineTo(0,.12);ctx.closePath();ctx.fill();
        }
        ctx.beginPath();ctx.moveTo(0,.13);ctx.lineTo(0,s.shirt==='polo'?.43:.98);
        stroke(ctx,'rgba(0,0,0,.22)',.022);
        for(let i=0;i<(s.shirt==='polo'?2:5);i++){
          ctx.beginPath();ctx.arc(.035,.23+i*.15,.025,0,Math.PI*2);fill(ctx,'#d5b989');
        }
      }
      if(s.shirt==='goat'){
        ctx.save();ctx.beginPath();ctx.rect(-.91,.04,1.82,.95);ctx.clip();
        ctx.strokeStyle='rgba(255,255,255,.12)';ctx.lineWidth=.035;
        for(let i=0;i<9;i++) for(let j=0;j<4;j++){
          const a=-1+i*.24,b=j*.29;
          ctx.beginPath();ctx.moveTo(a,b);ctx.quadraticCurveTo(a+.20,b+.02,a+.10,b+.19);ctx.stroke();
        }
        ctx.restore();ctx.beginPath();ctx.moveTo(-.16,.20);ctx.lineTo(.16,.20);
        ctx.lineTo(.12,.35);ctx.lineTo(0,.43);ctx.lineTo(-.12,.35);ctx.closePath();fill(ctx,'#d9af64');
      }
      if(s.outer && s.outer!=='none'){
        const long=s.outer==='longCoat', royal=s.outer==='royalJacket';
        const end=long?1+l*.87:1.10;
        for(const d of [-1,1]){
          ctx.save();ctx.scale(d,1);
          ctx.beginPath();ctx.moveTo(.43,0);ctx.lineTo(.99,.09);
          ctx.quadraticCurveTo(1.04,.54,w,1);
          ctx.lineTo(long?w*1.36:w*.96,end);
          ctx.lineTo(long?w*.47:w*.10,end-.02);
          ctx.quadraticCurveTo(w*.49,.78,.05,.55);
          ctx.closePath();fill(ctx,s.outerColor);
          ctx.beginPath();ctx.moveTo(.43,0);ctx.lineTo(.68,.25);
          ctx.lineTo(.44,.33);ctx.lineTo(.05,.58);ctx.closePath();
          fill(ctx,'rgba(255,255,255,.17)');
          if(royal || long){
            ctx.beginPath();ctx.moveTo(.43,0);ctx.lineTo(.68,.25);
            ctx.lineTo(.44,.33);ctx.lineTo(.05,.58);
            stroke(ctx,royal?'#d9af64':s.liningColor,.024);
          }
          if(long){
            ctx.beginPath();ctx.moveTo(w*.47,1.02);ctx.lineTo(w*.47,end-.02);
            ctx.lineTo(w*.70,end-.02);ctx.closePath();fill(ctx,s.liningColor);
          }
          for(let i=0;i<2;i++){
            ctx.beginPath();ctx.arc(w*.38,.65+i*.19,.042,0,Math.PI*2);
            fill(ctx,royal?'#e2ba70':'#ac8a58');
          }
          if(royal){
            ctx.beginPath();ctx.ellipse(.83,.10,.23,.10,.25,0,Math.PI*2);fill(ctx,'#d9af64');
            ctx.beginPath();ctx.moveTo(.53,.19);ctx.quadraticCurveTo(.72,.54,.96,.23);
            stroke(ctx,'#d9af64',.028);
          }
          ctx.restore();
        }
      }
      if(s.neckwear==='tie'){
        ctx.beginPath();ctx.moveTo(-.12,.07);ctx.lineTo(.12,.07);ctx.lineTo(.07,.21);
        ctx.lineTo(.16,.53);ctx.lineTo(0,.61);ctx.lineTo(-.16,.53);ctx.lineTo(-.07,.21);
        ctx.closePath();fill(ctx,s.neckColor);
      } else if(s.neckwear==='royalPin'){
        ctx.beginPath();ctx.arc(0,.12,.10,0,Math.PI*2);fill(ctx,s.neckColor);
        ctx.beginPath();ctx.arc(0,.12,.045,0,Math.PI*2);fill(ctx,'#fff1bc');
      }
    });
  }
  const api={back,front};root.TetMaleClothes=api;
  if(typeof module!=='undefined'&&module.exports) module.exports=api;
})(globalThis);
