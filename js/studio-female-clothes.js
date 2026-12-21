(function(root){
  'use strict';
  function setup(ctx,x,y,spec,draw){
    ctx.save();ctx.translate(x,y);ctx.scale(spec.shoulderW/2,spec.torsoH);
    draw(spec.legLen/spec.torsoH,spec.waistW/spec.shoulderW);ctx.restore();
  }
  function fill(ctx,color){ctx.fillStyle=color;ctx.fill();}
  function line(ctx,color,width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
  function fabric(ctx,color){
    fill(ctx,color);
    ctx.save();ctx.clip();
    const g=ctx.createLinearGradient(-1,0,1,0);
    g.addColorStop(0,'rgba(0,0,0,.20)');g.addColorStop(.35,'rgba(255,255,255,.13)');
    g.addColorStop(.70,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(0,0,0,.22)');
    ctx.fillStyle=g;ctx.fillRect(-2,-.3,4,4);ctx.restore();
  }
  function skirt(ctx,x,y,spec,s){
    setup(ctx,x,y,spec,(l,w)=>{
      const hem=1+l*(s.skirtStyle==='gownSkirt' ? .94 : s.skirtStyle==='pencil' ? .47 : .52);
      const end=s.skirtStyle==='gownSkirt' ? w*2 : s.skirtStyle==='pencil' ? w*.97 : w*1.55;
      ctx.beginPath();ctx.moveTo(-w, .89);ctx.lineTo(w,.89);
      ctx.quadraticCurveTo(w*1.14,1.10,end,hem);
      ctx.quadraticCurveTo(0,hem+.04,-end,hem);
      ctx.quadraticCurveTo(-w*1.14,1.10,-w,.89);ctx.closePath();
      fabric(ctx,s.pantsColor);
      ctx.save();ctx.clip();
      for(const d of [-.65,0,.65]){
        ctx.beginPath();ctx.moveTo(d*w,.96);ctx.lineTo(d*end,hem);
        line(ctx,'rgba(0,0,0,.13)',.018);
      }
      ctx.restore();
    });
  }
  function outfit(ctx,x,y,spec,s){
    setup(ctx,x,y,spec,(l,w)=>{
      const hem=1+l*.88;
      if(s.shirt==='aodai'){
        // Long front panel over independently colored silk trousers.
        ctx.beginPath();ctx.moveTo(-.94,.08);ctx.quadraticCurveTo(0,-.07,.94,.08);
        ctx.quadraticCurveTo(w,.55,w*.83,.93);
        ctx.lineTo(w*1.23,hem);ctx.quadraticCurveTo(0,hem+.04,-w*1.23,hem);
        ctx.lineTo(-w*.83,.93);ctx.quadraticCurveTo(-w,.55,-.94,.08);ctx.closePath();
        fabric(ctx,s.shirtColor);
        ctx.fillStyle=s.shirtColor;ctx.fillRect(-.31,-.10,.62,.18);
        ctx.beginPath();ctx.moveTo(.12,-.05);ctx.quadraticCurveTo(.62,.10,.83,.43);
        line(ctx,'rgba(255,220,140,.78)',.025);
        for(const [a,b] of [[-.36,1.31],[.15,1.62],[-.20,1.91]]){
          ctx.fillStyle='rgba(255,205,135,.38)';
          for(let i=0;i<5;i++){
            const t=i*Math.PI*2/5;
            ctx.beginPath();ctx.ellipse(a+Math.cos(t)*.07,b+Math.sin(t)*.045,.05,.026,t,0,Math.PI*2);ctx.fill();
          }
        }
      } else if(s.shirt==='eveningTop'){
        ctx.beginPath();ctx.moveTo(-.85,.26);
        ctx.bezierCurveTo(-.45,.12,-.22,.24,0,.22);
        ctx.bezierCurveTo(.22,.24,.45,.12,.85,.26);
        ctx.quadraticCurveTo(w*1.12,.65,w,1.02);
        ctx.lineTo(-w,1.02);ctx.quadraticCurveTo(-w*1.12,.65,-.85,.26);
        ctx.closePath();fabric(ctx,s.shirtColor);
      } else if(['dress','evening','qipao'].includes(s.shirt)){
        const q=s.shirt==='qipao', bottom=1+l*(q ? .83 : .96);
        ctx.beginPath();
        if(q){
          ctx.moveTo(-.32,-.07);ctx.lineTo(.32,-.07);
          ctx.quadraticCurveTo(.38,.02,.84,.12);
        } else {
          ctx.moveTo(-.85,.26);ctx.bezierCurveTo(-.45,.12,-.22,.24,0,.22);
          ctx.bezierCurveTo(.22,.24,.45,.12,.85,.26);
        }
        ctx.quadraticCurveTo(w*1.12,.65,w*.86,.99);
        const end=q?w*1.18:w*1.95;
        ctx.quadraticCurveTo(w*1.15,1.25,end,bottom);
        ctx.quadraticCurveTo(w*.72,bottom+.04,w*.20,bottom);
        if(!q) {ctx.lineTo(-w*.15,1.40);ctx.lineTo(-w*.42,bottom);}
        ctx.lineTo(-end,bottom);ctx.quadraticCurveTo(-w*1.15,1.25,-w*.86,.99);
          ctx.quadraticCurveTo(-w*1.12,.65,q ? -.84 : -.85,q ? .12 : .26);
        if(q) ctx.quadraticCurveTo(-.38,.02,-.32,-.07);
        ctx.closePath();fabric(ctx,s.shirtColor);
        ctx.save();ctx.clip();
        if(q){
          ctx.strokeStyle='rgba(228,181,99,.52)';ctx.lineWidth=.023;
          for(let yy=.36;yy<bottom;yy+=.26) for(let xx=-1.1;xx<1.2;xx+=.42){
            ctx.beginPath();ctx.ellipse(xx,yy,.12,.045,-.45,0,Math.PI*2);ctx.stroke();
          }
        } else {
          for(let i=0;i<5;i++){
            ctx.beginPath();ctx.moveTo(-w*.85,.70+i*.07);
            ctx.quadraticCurveTo(0,1.06+i*.08,w*.82,.85+i*.05);
            line(ctx,'rgba(255,255,255,.18)',.025);
          }
        }
        ctx.restore();
        if(q){
          ctx.fillStyle=s.shirtColor;ctx.fillRect(-.31,-.10,.62,.16);
          ctx.fillStyle=s.skin;ctx.beginPath();ctx.ellipse(0,.17,.10,.075,0,0,Math.PI*2);ctx.fill();
          ctx.beginPath();ctx.moveTo(.13,.02);ctx.quadraticCurveTo(.62,.08,.75,.36);
          line(ctx,'#d9aa65',.025);
        }
      } else if(s.shirt==='office' || s.shirt==='blouse'){
        ctx.fillStyle='#f4eee5';ctx.beginPath();ctx.moveTo(-.44,.02);
        ctx.lineTo(.44,.02);ctx.lineTo(0,.58);ctx.closePath();ctx.fill();
        if(s.shirt==='office'){
          for(const d of [-1,1]){
            ctx.beginPath();ctx.moveTo(d*.45,0);ctx.lineTo(d*.70,.24);
            ctx.lineTo(d*.48,.30);ctx.lineTo(0,.68);ctx.closePath();
            fill(ctx,'rgba(255,255,255,.23)');
          }
          ctx.beginPath();ctx.moveTo(0,.68);ctx.lineTo(0,1);
          line(ctx,'rgba(0,0,0,.28)',.025);
        }
      }
      if(s.outfitAccessory==='sash'){
        ctx.fillStyle=s.accessoryColor;ctx.fillRect(-w*.94,.84,w*1.88,.10);
      } else if(s.outfitAccessory==='lanyard'){
        ctx.beginPath();ctx.moveTo(-.34,.02);ctx.lineTo(0,.52);ctx.lineTo(.34,.02);
        line(ctx,s.accessoryColor,.045);
        ctx.fillStyle='#fff8e8';ctx.fillRect(-.17,.51,.34,.19);
      } else if(s.outfitAccessory==='brooch'){
        ctx.fillStyle=s.accessoryColor;ctx.beginPath();ctx.arc(.55,.24,.10,0,Math.PI*2);ctx.fill();
      } else if(s.outfitAccessory==='wrap'){
        ctx.beginPath();ctx.moveTo(-1.12,.46);
        ctx.bezierCurveTo(-.63,.49,-.42,.65,0,.65);
        ctx.bezierCurveTo(.42,.65,.63,.49,1.12,.46);
        ctx.lineTo(1.16,.67);ctx.quadraticCurveTo(0,1.02,-1.16,.67);
        ctx.closePath();fabric(ctx,s.accessoryColor);
      }
    });
  }
  const api={skirt,outfit};root.TetFemaleClothes=api;
  if(typeof module!=='undefined'&&module.exports) module.exports=api;
})(globalThis);
