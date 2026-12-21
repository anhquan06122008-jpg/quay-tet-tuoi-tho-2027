(function(root){
  'use strict';
  const trim=s=>s.maidTrimColor||'#FFFFFF';
  const accent=s=>s.maidAccentColor||'#24212B';
  function fill(ctx,c){ctx.fillStyle=c;ctx.fill();}
  function outfit(ctx,x,y,spec,s){
    if(s.shirt!=='maid') return;
    ctx.save();ctx.translate(x,y);ctx.scale(spec.shoulderW/2,spec.torsoH);
    const w=spec.waistW/spec.shoulderW, l=spec.legLen/spec.torsoH;
    const hem=1+l*(s.gender==='female' ? .53 : .59), flare=w*(s.gender==='female' ? 1.65 : 1.30);
    ctx.beginPath();ctx.moveTo(-w,.88);ctx.lineTo(w,.88);
    ctx.quadraticCurveTo(w*1.1,1.13,flare,hem);
    ctx.quadraticCurveTo(0,hem+.06,-flare,hem);
    ctx.quadraticCurveTo(-w*1.1,1.13,-w,.88);ctx.closePath();fill(ctx,s.shirtColor);
    ctx.beginPath();ctx.moveTo(-flare,hem);ctx.quadraticCurveTo(0,hem+.06,flare,hem);
    ctx.strokeStyle=trim(s);ctx.lineWidth=.045;ctx.stroke();
    // White bib and apron sit over the dark garment.
    ctx.beginPath();ctx.moveTo(-.53,.02);ctx.lineTo(.53,.02);
    ctx.lineTo(.42,.46);ctx.lineTo(-.42,.46);ctx.closePath();fill(ctx,trim(s));
    for(const d of [-1,1]){
      ctx.beginPath();ctx.moveTo(d*.49,.01);
      for(let i=0;i<5;i++){
        const y=.03+i*.078;
        ctx.quadraticCurveTo(d*.78,y,d*(.65-i*.035),y+.075);
      }
      ctx.lineTo(d*.38,.43);ctx.closePath();fill(ctx,trim(s));
    }
    ctx.beginPath();ctx.moveTo(-w*.70,.88);ctx.lineTo(w*.70,.88);
    ctx.quadraticCurveTo(flare*.86,1.25,flare*.69,hem-.12);
    ctx.quadraticCurveTo(0,hem-.03,-flare*.69,hem-.12);
    ctx.quadraticCurveTo(-flare*.86,1.25,-w*.70,.88);ctx.closePath();fill(ctx,trim(s));
    ctx.strokeStyle=accent(s);ctx.lineWidth=.022;
    for(let i=0;i<3;i++){
      const y=.45+i*.13;
      ctx.beginPath();ctx.moveTo(-.27,y);ctx.lineTo(.27,y+.11);
      ctx.moveTo(.27,y);ctx.lineTo(-.27,y+.11);ctx.stroke();
    }
    ctx.fillStyle=trim(s);ctx.fillRect(-w,.86,w*2,.10);
    ctx.fillStyle=accent(s);ctx.beginPath();ctx.ellipse(0,.91,.13,.065,0,0,Math.PI*2);ctx.fill();
    for(const d of [-1,1]){
      ctx.beginPath();ctx.moveTo(0,.91);ctx.quadraticCurveTo(d*.34,.79,d*.36,.94);
      ctx.quadraticCurveTo(d*.20,1.01,0,.91);ctx.closePath();ctx.fill();
    }
    ctx.restore();
  }
  function head(ctx,r,s){
    ctx.save();ctx.scale(r,r);
    if(s.shirt==='maid'){
      ctx.beginPath();ctx.moveTo(-.83,-.93);
      for(let i=0;i<=8;i++){
        const x=-.83+i*.2075, y=-1.12-Math.sin(i/8*Math.PI)*.12;
        ctx.quadraticCurveTo(x-.08,y-.11,x,y);
      }
      ctx.lineTo(.83,-.93);ctx.quadraticCurveTo(0,-1.14,-.83,-.93);
      ctx.closePath();fill(ctx,trim(s));
    }
    if(s.gender==='female' && s.acc?.crown){
      ctx.beginPath();ctx.moveTo(-.56,-1.10);ctx.lineTo(-.65,-1.48);
      ctx.lineTo(-.29,-1.29);ctx.lineTo(0,-1.65);ctx.lineTo(.29,-1.29);
      ctx.lineTo(.65,-1.48);ctx.lineTo(.56,-1.10);
      ctx.quadraticCurveTo(0,-1.01,-.56,-1.10);ctx.closePath();
      fill(ctx,'#E5A910');ctx.strokeStyle='#8C5E22';ctx.lineWidth=.035;ctx.stroke();
      ctx.beginPath();ctx.ellipse(0,-1.28,.075,.10,0,0,Math.PI*2);fill(ctx,'#C8232C');
    }
    ctx.restore();
  }
  const api={outfit,head};root.TetMaid=api;
  if(typeof module!=='undefined'&&module.exports) module.exports=api;
})(globalThis);
