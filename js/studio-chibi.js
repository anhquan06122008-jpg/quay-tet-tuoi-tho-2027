(function(root){
  'use strict';
  function shade(hex,fallback='#e5a973'){
    const m=/^#([\da-f]{6})$/i.exec(hex||'');return m?parseInt(m[1],16):parseInt(fallback.slice(1),16);
  }
  function tint(hex,amount){
    const n=shade(hex), target=amount>0?255:0, k=Math.abs(amount);
    return 'rgb('+[16,8,0].map(b=>Math.round(((n>>b)&255)*(1-k)+target*k)).join(',')+')';
  }
  function paint(c,color,x1,y1,x2,y2){
    const g=c.createLinearGradient(x1,y1,x2,y2);
    g.addColorStop(0,tint(color,.19));g.addColorStop(.42,color);g.addColorStop(1,tint(color,-.24));
    c.fillStyle=g;c.fill();c.strokeStyle=tint(color,-.30);c.lineWidth=1.2;c.stroke();
  }
  function headPath(c,r){
    c.beginPath();c.moveTo(0,-r*.96);
    c.bezierCurveTo(r*.65,-r*.99,r*1.01,-r*.63,r*.98,-r*.04);
    c.bezierCurveTo(r*.97,r*.46,r*.55,r*.89,r*.14,r*.94);
    c.quadraticCurveTo(0,r*.99,-r*.14,r*.94);
    c.bezierCurveTo(-r*.55,r*.89,-r*.97,r*.46,-r*.98,-r*.04);
    c.bezierCurveTo(-r*1.01,-r*.63,-r*.65,-r*.99,0,-r*.96);c.closePath();
  }
  function face(c,r,skin){
    headPath(c,r);paint(c,skin,-r*.8,-r,r*.7,r);
    for(const d of [-1,1]){
      c.fillStyle='rgba(209,100,83,.22)';c.beginPath();
      c.ellipse(d*r*.58,r*.22,r*.19,r*.08,d*-.15,0,Math.PI*2);c.fill();
      const x=d*r*.32,y=-r*.04;
      c.fillStyle='#302027';c.beginPath();c.ellipse(x,y,r*.125,r*.17,0,0,Math.PI*2);c.fill();
      c.fillStyle='#fff5e5';c.beginPath();c.arc(x-r*.037,y-r*.065,r*.04,0,Math.PI*2);c.fill();
      c.strokeStyle=tint(skin,-.42);c.lineWidth=r*.045;c.lineCap='round';
      c.beginPath();c.moveTo(x-r*.13,-r*.27);
      c.quadraticCurveTo(x,-r*.34,x+r*.12,-r*.27);c.stroke();
    }
    c.strokeStyle='#a05d51';c.lineWidth=r*.035;c.beginPath();
    c.moveTo(-r*.06,r*.19);c.quadraticCurveTo(0,r*.24,r*.07,r*.19);c.stroke();
    c.strokeStyle='#85483e';c.lineWidth=r*.048;c.beginPath();
    c.moveTo(-r*.19,r*.43);c.quadraticCurveTo(0,r*.56,r*.19,r*.43);c.stroke();
  }
  function torso(c,x,y,s,color,element){
    const a=s.shoulderW/2,w=s.waistW/2,h=s.torsoH;
    c.beginPath();c.moveTo(x-a*.82,y+5);
    c.quadraticCurveTo(x,y-7,x+a*.82,y+5);
    c.quadraticCurveTo(x+a*1.02,y+12,x+a*.93,y+h*.32);
    c.quadraticCurveTo(x+w*.85,y+h*.65,x+w,y+h*.91);
    c.quadraticCurveTo(x+w*1.06,y+h,x+w*.78,y+h);
    c.quadraticCurveTo(x,y+h*1.025,x-w*.78,y+h);
    c.quadraticCurveTo(x-w*1.06,y+h,x-w,y+h*.91);
    c.quadraticCurveTo(x-w*.85,y+h*.65,x-a*.93,y+h*.32);
    c.quadraticCurveTo(x-a*1.02,y+12,x-a*.82,y+5);c.closePath();
    paint(c,color,x-a,y,x+a,y+h*.35);
    if(element){
      c.save();c.clip();
      const glow=c.createRadialGradient(x-a*.75,y,0,x-a*.75,y,a*1.7);
      glow.addColorStop(0,element==='fire'?'rgba(255,177,76,.24)':'rgba(90,219,235,.24)');
      glow.addColorStop(1,'rgba(255,170,90,0)');
      c.fillStyle=glow;c.fillRect(x-a*2,y-10,a*4,h+20);c.restore();
    }
  }
  function limb(c,w,h,color){
    c.beginPath();c.moveTo(-w*.42,2);
    c.quadraticCurveTo(-w*.50,-w*.35,0,-w*.36);
    c.quadraticCurveTo(w*.50,-w*.35,w*.42,2);
    c.quadraticCurveTo(w*.57,h*.45,w*.39,h*.85);
    c.quadraticCurveTo(w*.40,h,0,h);
    c.quadraticCurveTo(-w*.40,h,-w*.39,h*.85);
    c.quadraticCurveTo(-w*.57,h*.45,-w*.42,2);c.closePath();
    paint(c,color,-w/2,0,w/2,h*.15);
  }
  function hand(c,side,w,h,skin){
    c.beginPath();c.moveTo(-w*.36,h-w*.23);
    c.quadraticCurveTo(-w*.56,h+w*.25,-w*.34,h+w*.64);
    c.quadraticCurveTo(0,h+w*.87,w*.36,h+w*.57);
    c.quadraticCurveTo(w*.53,h+w*.21,w*.35,h-w*.23);c.closePath();
    paint(c,skin,-w/2,h,w/2,h+w*.6);
    c.fillStyle=skin;c.beginPath();c.ellipse(-side*w*.39,h+w*.19,w*.22,w*.34,side*.3,0,Math.PI*2);c.fill();
  }
  function hips(c,x,y,w,color){
    c.beginPath();c.moveTo(x-w*.45,y-12);
    c.quadraticCurveTo(x,y-16,x+w*.45,y-12);
    c.quadraticCurveTo(x+w*.56,y-1,x+w*.48,y+9);
    c.quadraticCurveTo(x,y+15,x-w*.48,y+9);
    c.quadraticCurveTo(x-w*.56,y-1,x-w*.45,y-12);c.closePath();
    paint(c,color,x-w/2,y-12,x+w/2,y+10);
  }
  function seams(c,x,y,s,color){
    const a=s.shoulderW/2,w=s.waistW/2,h=s.torsoH;
    c.save();c.strokeStyle=tint(color,-.19);c.lineWidth=1.4;c.lineCap='round';
    for(const d of [-1,1]){
      c.beginPath();c.moveTo(x+d*a*.45,y+5);
      c.quadraticCurveTo(x+d*a*.57,y+h*.24,x+d*a*.76,y+h*.28);c.stroke();
      c.beginPath();c.moveTo(x+d*w*.89,y+h*.69);
      c.quadraticCurveTo(x+d*w*.66,y+h*.75,x+d*w*.55,y+h*.81);c.stroke();
    }
    c.beginPath();c.moveTo(x-w*.78,y+h*.94);
    c.quadraticCurveTo(x,y+h*.98,x+w*.78,y+h*.94);c.stroke();c.restore();
  }
  function shoe(c,x,y,w,h,style,color){
    c.save();c.translate(x,y);
    c.beginPath();c.moveTo(-w*.43,-h*.32);
    c.quadraticCurveTo(-w*.24,-h*.58,0,-h*.29);
    c.quadraticCurveTo(w*.46,-h*.30,w*.49,h*.23);
    c.quadraticCurveTo(w*.45,h*.53,0,h*.49);
    c.quadraticCurveTo(-w*.52,h*.51,-w*.49,h*.22);
    c.quadraticCurveTo(-w*.52,-h*.02,-w*.43,-h*.32);c.closePath();
    paint(c,color,-w/2,-h/2,w/2,h/2);
    c.strokeStyle=tint(color,-.30);c.lineWidth=2;c.beginPath();
    c.moveTo(-w*.44,h*.28);c.quadraticCurveTo(0,h*.48,w*.44,h*.28);c.stroke();
    c.strokeStyle=style==='boots'?'#d9af64':tint(color,.45);c.lineWidth=2;c.lineCap='round';
    c.beginPath();c.moveTo(-w*.25,-h*.08);c.quadraticCurveTo(0,-h*.35,w*.25,-h*.08);c.stroke();
    if(style==='sneakers'){
      c.beginPath();c.moveTo(-w*.18,h*.03);c.lineTo(w*.18,h*.03);c.stroke();
    }
    c.restore();
  }
  function element(c,r,t,water){
    c.save();const y=-r*.77;
    const glow=c.createRadialGradient(0,y,0,0,y,r*1.30);
    glow.addColorStop(0,water?'rgba(95,226,240,.24)':'rgba(255,160,65,.28)');
    glow.addColorStop(1,'rgba(255,120,50,0)');
    c.fillStyle=glow;c.beginPath();c.arc(0,y,r*1.30,0,Math.PI*2);c.fill();
    const sway=Math.sin(t*2.8)*r*.07;
    if(water){
      c.fillStyle='#1596a7';c.beginPath();c.moveTo(-r*.77,y+r*.15);
      c.bezierCurveTo(-r*.78,y-r*.55,-r*.12,y-r*.90,r*.16+sway,y-r*.99);
      c.bezierCurveTo(r*.70,y-r*.72,r*.88,y-r*.22,r*.73,y+r*.15);c.closePath();c.fill();
    } else {
      const g=c.createLinearGradient(0,y-r,0,y+r*.2);
      g.addColorStop(0,'#f45b24');g.addColorStop(.55,'#ff8d28');g.addColorStop(1,'#ffcf61');
      c.fillStyle=g;c.beginPath();c.moveTo(-r*.77,y+r*.14);
      c.bezierCurveTo(-r*.84,y-r*.23,-r*.48,y-r*.46,-r*.47,y-r*.71);
      c.quadraticCurveTo(-r*.31,y-r*.59,-r*.26,y-r*.48);
      c.bezierCurveTo(-r*.12,y-r*.67,sway-r*.06,y-r*.88,sway,y-r*1.05);
      c.bezierCurveTo(r*.31,y-r*.86,r*.25,y-r*.55,r*.42,y-r*.50);
      c.quadraticCurveTo(r*.54,y-r*.59,r*.57,y-r*.69);
      c.quadraticCurveTo(r*.87,y-r*.21,r*.77,y+r*.14);c.closePath();c.fill();
      c.fillStyle='#ffd568';c.beginPath();c.moveTo(-r*.31,y+r*.12);
      c.quadraticCurveTo(-r*.26,y-r*.27,sway,y-r*.57);
      c.quadraticCurveTo(r*.28,y-r*.18,r*.32,y+r*.12);c.closePath();c.fill();
    }
    // A few slow rising motes follow the crest rather than a random cloud.
    for(let i=0;i<4;i++){
      const p=(t*.18+i*.25)%1,x=(i%2?1:-1)*r*(.34+.22*p)+Math.sin(t*2+i)*r*.04;
      c.globalAlpha=Math.sin(p*Math.PI)*.65;c.fillStyle=water?'#9be9ef':'#ffd174';
      c.beginPath();c.arc(x,y-r*(.42+p*.86),r*(.025+.018*(1-p)),0,Math.PI*2);c.fill();
    }
    c.restore();
  }
  function rear(c,x,headY,shoulderY,hipY,spec,s,t,side=0){
    const r=spec.headR, a=spec.shoulderW/2, w=spec.waistW/2, leg=spec.legLen;
    c.save();c.translate(x,0);
    if(s.gender==='male' && s.capeStyle==='royal'){
      c.beginPath();c.moveTo(-a,shoulderY+6);c.lineTo(a,shoulderY+6);
      c.quadraticCurveTo(a*1.2,hipY,a*1.8,hipY+leg*.83);
      c.quadraticCurveTo(0,hipY+leg*.94,-a*1.8,hipY+leg*.83);c.closePath();
      paint(c,s.capeColor,-a,shoulderY,a,hipY+leg);
    }
    for(const d of [-1,1]){
      c.save();c.translate(d*w*.48,hipY-2);
      limb(c,spec.legW,leg,s.skin);
      const covered=['long','tet'].includes(s.pants)?leg*.94:leg*.29;
      if(!['dress','evening','qipao','maid'].includes(s.shirt) && (!s.skirtStyle||s.skirtStyle==='none')){
        limb(c,spec.legW+2,covered,s.pantsColor||s.skin);
      }
      if(s.shirt==='maid'||s.socks==='sport'){
        c.save();c.translate(0,leg*.57);
        limb(c,spec.legW,leg*.42,s.shirt==='maid'?s.maidTrimColor:s.socksColor);c.restore();
      }
      c.fillStyle=s.shoeColor||'#2a1d17';c.beginPath();
      c.ellipse(0,leg+1,spec.legW*.8,7,0,0,Math.PI*2);c.fill();c.restore();
    }
    const cloth=s.outer&&s.outer!=='none'?s.outerColor:s.shirtColor;
    torso(c,0,shoulderY,spec,cloth,s.element);
    c.strokeStyle=tint(cloth,-.22);c.lineWidth=1.2;c.beginPath();
    c.moveTo(0,shoulderY+9);c.quadraticCurveTo(-2,(shoulderY+hipY)/2,0,hipY-2);c.stroke();
    if(s.shirt==='maid' || ['dress','evening','qipao','aodai'].includes(s.shirt) || s.skirtStyle&&s.skirtStyle!=='none'){
      const color=s.shirt==='maid'?s.shirtColor:s.pantsColor||cloth;
      c.beginPath();c.moveTo(-w,hipY-7);c.lineTo(w,hipY-7);
      c.quadraticCurveTo(w*1.1,hipY+leg*.23,w*1.5,hipY+leg*.57);
      c.quadraticCurveTo(0,hipY+leg*.63,-w*1.5,hipY+leg*.57);
      c.quadraticCurveTo(-w*1.1,hipY+leg*.23,-w,hipY-7);c.closePath();
      paint(c,color,-w,hipY,w,hipY+leg*.57);
    }
    for(const d of [-1,1]){
      c.save();c.translate(d*(a+3),shoulderY+12);c.rotate(-d*.18);
      limb(c,spec.armW,spec.armLen,s.skin);
      if(s.outer&&s.outer!=='none' || !['tank','evening','qipao','dress'].includes(s.shirt)){
        c.save();limb(c,spec.armW+3,spec.armLen*(s.shirt==='polo'||s.shirt==='goat'?.35:.78),cloth);c.restore();
      }
      hand(c,d,spec.armW,spec.armLen,s.skin);c.restore();
    }
    c.fillStyle=s.skin;c.beginPath();c.roundRect(-9,shoulderY-12,18,22,7);c.fill();
    c.save();c.translate(0,headY);element(c,r,t,s.element==='water');
    headPath(c,r);paint(c,s.hairStyle==='short'?s.skin:'#513426',-r,-r,r,r);
    if(s.hairStyle!=='short'){
      c.strokeStyle='rgba(190,132,91,.26)';c.lineWidth=2;c.lineCap='round';
      for(const d of [-1,1]){
        c.beginPath();c.moveTo(d*r*.12,-r*.80);
        c.quadraticCurveTo(d*r*.73,-r*.43,d*r*.39,r*.56);c.stroke();
      }
    }
    if(side && s.faceMode!=='photo'){
      // A small profile at the side view keeps the jaw and nose readable.
      c.save();c.scale(side,1);c.beginPath();c.moveTo(r*.17,-r*.59);
      c.quadraticCurveTo(r*.73,-r*.59,r*.73,-r*.15);
      c.lineTo(r*.91,r*.08);c.quadraticCurveTo(r*.85,r*.16,r*.73,r*.17);
      c.quadraticCurveTo(r*.70,r*.66,r*.30,r*.78);
      c.quadraticCurveTo(r*.02,r*.55,r*.17,-r*.59);c.closePath();
      paint(c,s.skin,0,-r*.6,r,r*.8);
      c.fillStyle='#302027';c.beginPath();c.ellipse(r*.58,-r*.08,r*.075,r*.12,0,0,Math.PI*2);c.fill();
      c.restore();
    }
    if(s.gender==='female' && s.acc?.crown) TetMaid.head(c,r,{...s,shirt:'none'});
    c.restore();c.restore();
  }
  const api={tint,headPath,face,torso,limb,hand,hips,seams,shoe,element,rear};
  root.TetChibi=api;if(typeof module!=='undefined'&&module.exports) module.exports=api;
})(globalThis);
