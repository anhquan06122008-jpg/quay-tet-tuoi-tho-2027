// Hair is drawn behind the face and in front of the forehead on the studio rig.
(function(root) {
  'use strict';
  const femaleStyles = ['curtain', 'ponytail', 'nezha', 'updo'];
  const styles = ['sidepart', 'layer', 'mullet', 'ivy', ...femaleStyles];
  const maleStyles = ['sidepart', 'layer', 'mullet', 'ivy'];
  const boundsCache = new WeakMap();
  // Measure the visible cutout once. The image can contain transparent padding.
  function alphaBounds(image) {
    if (boundsCache.has(image)) return boundsCache.get(image);
    const fallback = {left:0, top:0, right:1, bottom:1};
    let bounds = fallback;
    try {
      const c=document.createElement('canvas'); c.width=c.height=256;
      const ctx=c.getContext('2d', {willReadFrequently:true});
      ctx.drawImage(image,0,0,256,256);
      const data=ctx.getImageData(0,0,256,256).data;
      let l=256,t=256,r=-1,b=-1;
      for(let y=0;y<256;y++) for(let x=0;x<256;x++) {
        if(data[(y*256+x)*4+3]<64) continue;
        l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
      }
      if(r>l && b>t) bounds={left:l/256,top:t/256,right:(r+1)/256,bottom:(b+1)/256};
      c.width=c.height=0;
    } catch {}
    boundsCache.set(image,bounds); return bounds;
  }
  function onFace(ctx,r,image,drawHeight,draw) {
    const b=alphaBounds(image);
    const w=drawHeight*(image.naturalWidth||1)/(image.naturalHeight||1);
    const cx=((b.left+b.right)/2-.5)*w, cy=((b.top+b.bottom)/2-.5)*drawHeight;
    ctx.save();ctx.translate(cx,cy);
    ctx.scale(w*(b.right-b.left)/(2*r),drawHeight*(b.bottom-b.top)/(1.88*r));
    draw();ctx.restore();
  }
  function brownFill(ctx) {
    const g=ctx.createLinearGradient(-1,-1.4,1,1.5);
    g.addColorStop(0,'#805740');g.addColorStop(.34,'#523426');
    g.addColorStop(.68,'#68422e');g.addColorStop(1,'#382318');
    ctx.fillStyle=g;ctx.fill();
  }
  function bun(ctx,x,y,r) {
    ctx.save();ctx.translate(x,y);ctx.scale(r,r);
    ctx.beginPath();ctx.moveTo(-.93,.19);
    ctx.bezierCurveTo(-1.22,-.35,-.62,-1.05,.03,-.98);
    ctx.bezierCurveTo(.79,-1.10,1.17,-.44,.97,.20);
    ctx.bezierCurveTo(.86,.88,-.10,1.05,-.69,.68);
    ctx.quadraticCurveTo(-1.04,.49,-.93,.19);ctx.closePath();brownFill(ctx);
    ctx.save();ctx.clip();ctx.lineCap='round';
    for (let i=0;i<6;i++) {
      const d=i*.14;
      ctx.beginPath();ctx.moveTo(-.92+d*.35,.31+d*.25);
      ctx.bezierCurveTo(-.77+d,-.84+d*.13,.62,-.85+d,.78-d*.20,.27+d*.24);
      ctx.strokeStyle=i%2 ? '#9a6c4c' : '#392319';ctx.lineWidth=.055;ctx.stroke();
    }
    ctx.restore();ctx.restore();
  }
  function femaleBack(ctx,r,style) {
    ctx.save();ctx.scale(r,r);
    if (style==='curtain') {
      for (const side of [-1,1]) {
        ctx.save();ctx.scale(side,1);
        ctx.beginPath();ctx.moveTo(.25,-1.01);
        ctx.bezierCurveTo(1.08,-1.05,1.11,-.25,1.02,.29);
        ctx.bezierCurveTo(1.01,.75,1.40,1.13,1.08,1.70);
        ctx.quadraticCurveTo(.97,1.93,.72,1.98);
        ctx.bezierCurveTo(.96,1.52,.61,1.29,.74,.82);
        ctx.bezierCurveTo(.87,.39,.65,-.13,.25,-1.01);
        ctx.closePath();brownFill(ctx);
        ctx.save();ctx.clip();
        for(let i=0;i<4;i++) {
          const x=.74+i*.085;
          ctx.beginPath();ctx.moveTo(x,-.30);
          ctx.bezierCurveTo(x-.15,.44,x+.29,1.04,x-.02,1.79);
          ctx.strokeStyle=i%2 ? '#976547' : '#42291e';ctx.lineWidth=.025;ctx.stroke();
        }
        ctx.restore();ctx.restore();
      }
    } else if (style==='ponytail') {
      ctx.beginPath();ctx.moveTo(.38,-1.10);
      ctx.bezierCurveTo(.48,-1.67,1.24,-1.56,1.31,-.82);
      ctx.bezierCurveTo(1.21,-.06,1.57,.68,1.38,1.40);
      ctx.quadraticCurveTo(1.28,1.78,.98,1.96);
      ctx.bezierCurveTo(1.16,1.42,.84,1.12,.95,.51);
      ctx.bezierCurveTo(1.01,-.13,.73,-.55,.38,-1.10);
      ctx.closePath();brownFill(ctx);
      ctx.save();ctx.clip();
      for(let i=0;i<4;i++) {
        const x=.94+i*.085;
        ctx.beginPath();ctx.moveTo(x,-1.28);
        ctx.bezierCurveTo(x+.30,-.54,x-.14,.73,x+.07,1.66);
        ctx.strokeStyle=i%2 ? '#976547' : '#42291e';ctx.lineWidth=.03;ctx.stroke();
      }
      ctx.restore();
    } else if (style==='nezha') {
      bun(ctx,-.78,-1.11,.37);bun(ctx,.78,-1.11,.37);
    } else if (style==='updo') {
      bun(ctx,.12,-1.27,.47);
    }
    ctx.restore();
  }
  function back(ctx, r, style, ribbon) {
    if (femaleStyles.includes(style)) { femaleBack(ctx,r,style); return; }
    if (style !== 'mullet') return;
    ctx.save();ctx.scale(r,r);ctx.fillStyle='#38251e';
    for (const side of [-1,1]) {
      ctx.save();ctx.scale(side,1);ctx.beginPath();ctx.moveTo(.88,-.36);
      ctx.bezierCurveTo(1.10,.05,.92,.65,1.03,1.06);
      ctx.quadraticCurveTo(.83,1.01,.77,.79);
      ctx.quadraticCurveTo(.90,.31,.72,-.12);
      ctx.closePath();ctx.fill();ctx.restore();
    }
    ctx.restore();
  }
  function femaleFront(ctx,style) {
    ctx.beginPath();ctx.moveTo(-.98,-.22);
    ctx.bezierCurveTo(-1.08,-.80,-.65,-1.20,0,-1.13);
    ctx.bezierCurveTo(.65,-1.20,1.08,-.80,.98,-.22);
    ctx.quadraticCurveTo(.85,-.53,.70,-.65);
    ctx.quadraticCurveTo(.30,-.78,0,-.91);
    ctx.quadraticCurveTo(-.30,-.78,-.70,-.65);
    ctx.quadraticCurveTo(-.85,-.53,-.98,-.22);
    ctx.closePath();brownFill(ctx);
    ctx.save();ctx.clip();ctx.lineCap='round';
    for (const side of [-1,1]) {
      ctx.save();ctx.scale(side,1);
      for(let i=0;i<5;i++) {
        ctx.beginPath();ctx.moveTo(.025+i*.055,-1.13+i*.025);
        ctx.quadraticCurveTo(.54+i*.08,-1.05,.92,-.30-i*.09);
        ctx.strokeStyle=i%2 ? '#99694b' : '#44291e';ctx.lineWidth=.023;ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
    if (style==='ponytail' || style==='nezha') {
      // Wispy bangs leave gaps above the eyes.
      for (let i=0;i<9;i++) {
        const x=-.64+i*.16;
        ctx.beginPath();ctx.moveTo(x*.45,-.98);
        ctx.quadraticCurveTo(x,-.79,x-.045,-.43-Math.abs(x)*.10);
        ctx.quadraticCurveTo(x+.07,-.67,x*.45+.075,-.96);
        ctx.closePath();ctx.fillStyle=i%2 ? '#67412d' : '#513325';ctx.fill();
      }
    }
    for (const side of [-1,1]) {
      ctx.save();ctx.scale(side,1);
      ctx.beginPath();
      if (style==='curtain') {
        ctx.moveTo(.015,-1.03);
        ctx.bezierCurveTo(.64,-1.12,.68,-.49,1.04,-.32);
        ctx.quadraticCurveTo(.82,-.31,.64,-.47);
        ctx.bezierCurveTo(.39,-.63,.24,-.91,.015,-1.03);
      } else if (style==='updo') {
        ctx.moveTo(.015,-1.02);
        ctx.bezierCurveTo(.55,-1.05,.83,-.65,.87,-.20);
        ctx.bezierCurveTo(.91,.13,1.12,.35,.93,.72);
        ctx.bezierCurveTo(1.02,.27,.73,.12,.76,-.19);
        ctx.quadraticCurveTo(.52,-.74,.015,-1.02);
      } else {
        ctx.moveTo(.69,-.77);
        ctx.bezierCurveTo(1.02,-.56,.83,-.16,.99,.16);
        ctx.bezierCurveTo(1.15,.42,.95,.66,.88,.77);
        ctx.bezierCurveTo(1.02,.41,.75,.25,.77,-.05);
        ctx.quadraticCurveTo(.81,-.41,.69,-.77);
      }
      ctx.closePath();brownFill(ctx);ctx.restore();
    }
  }
  // Swept-back side part with a raised front, exposed forehead and short temples.
  function sidePartFront(ctx) {
    ctx.beginPath();ctx.moveTo(-.96,-.26);
    ctx.bezierCurveTo(-1.02,-.48,-1.02,-.83,-.83,-1.04);
    ctx.bezierCurveTo(-.65,-1.31,-.34,-1.43,.02,-1.38);
    ctx.bezierCurveTo(.34,-1.39,.66,-1.25,.82,-1.06);
    ctx.bezierCurveTo(1.02,-.89,1.03,-.55,.94,-.25);
    ctx.quadraticCurveTo(.85,-.39,.76,-.62);
    ctx.quadraticCurveTo(.66,-.79,.48,-.82);
    ctx.bezierCurveTo(.17,-.79,-.23,-.83,-.53,-.73);
    ctx.quadraticCurveTo(-.77,-.65,-.84,-.39);
    ctx.lineTo(-.89,-.24);ctx.closePath();
    const base=ctx.createLinearGradient(-.25,-1.4,.12,-.25);
    base.addColorStop(0,'#363238');base.addColorStop(.38,'#1e1c20');
    base.addColorStop(1,'#100f13');ctx.fillStyle=base;ctx.fill();
    ctx.save();ctx.clip();
    for (let i=0;i<9;i++) {
      const x=-.82+i*.145, y=-.68-Math.sin(i/8*Math.PI)*.12;
      const topX=x+.43, topY=-1.38+Math.abs(x+.03)*.20;
      ctx.beginPath();ctx.moveTo(x,y);
      ctx.bezierCurveTo(x-.02,y-.26,topX-.21,topY+.01,topX,topY);
      ctx.bezierCurveTo(topX-.20,topY+.10,x+.09,y-.20,x,y);
      ctx.fillStyle=i%2 ? '#2d292d' : '#383238';ctx.fill();
      ctx.beginPath();ctx.moveTo(x+.02,y-.04);
      ctx.bezierCurveTo(x+.03,y-.26,topX-.19,topY+.04,topX-.03,topY+.03);
      ctx.strokeStyle=i%3===0 ? '#62565a' : '#494047';
      ctx.lineWidth=.018;ctx.lineCap='round';ctx.stroke();
    }
    for (let i=0;i<5;i++) {
      const y=-.94+i*.092;
      ctx.beginPath();ctx.moveTo(.51+i*.034,y);
      ctx.quadraticCurveTo(.81,y+.03,.96,y+.25);
      ctx.strokeStyle=i%2 ? '#393237' : '#50434a';ctx.lineWidth=.018;ctx.stroke();
    }
    ctx.restore();
    // A single loose strand at the left temple.
    ctx.beginPath();ctx.moveTo(-.66,-.82);
    ctx.bezierCurveTo(-.77,-.69,-.76,-.51,-.68,-.40);
    ctx.strokeStyle='#201b20';ctx.lineWidth=.025;ctx.lineCap='round';ctx.stroke();
  }
  // Separate silhouettes keep the cuts recognizable at the small game scale.
  function maleFront(ctx, style) {
    if (style==='sidepart') { sidePartFront(ctx); return; }
    const shapes = {
      layer: () => {
        ctx.moveTo(-.97,-.31);
        ctx.bezierCurveTo(-1.04,-.63,-.93,-.91,-.68,-1.04);
        ctx.lineTo(-.73,-1.12);ctx.lineTo(-.39,-1.08);
        ctx.quadraticCurveTo(-.14,-1.24,.12,-1.12);
        ctx.lineTo(.32,-1.18);ctx.lineTo(.48,-1.07);
        ctx.quadraticCurveTo(.96,-1.03,.99,-.63);
        ctx.lineTo(.91,-.31);ctx.lineTo(.75,-.51);
        ctx.lineTo(.67,-.47);ctx.lineTo(.55,-.69);
        ctx.lineTo(.38,-.46);ctx.lineTo(.30,-.65);
        ctx.lineTo(.08,-.43);ctx.lineTo(-.02,-.62);
        ctx.lineTo(-.24,-.45);ctx.lineTo(-.30,-.64);
        ctx.lineTo(-.55,-.46);ctx.lineTo(-.57,-.62);
        ctx.quadraticCurveTo(-.78,-.49,-.83,-.30);
      },
      mullet: () => {
        ctx.moveTo(-.98,-.31);
        ctx.quadraticCurveTo(-1.05,-.70,-.83,-.94);
        ctx.lineTo(-.88,-1.04);ctx.lineTo(-.59,-1.02);
        ctx.lineTo(-.39,-1.17);ctx.lineTo(-.18,-1.11);
        ctx.quadraticCurveTo(.07,-1.25,.31,-1.13);
        ctx.lineTo(.52,-1.16);ctx.lineTo(.64,-1.03);
        ctx.quadraticCurveTo(1.03,-.90,.99,-.53);
        ctx.lineTo(.91,-.28);ctx.lineTo(.78,-.48);
        ctx.lineTo(.64,-.57);ctx.lineTo(.48,-.48);
        ctx.lineTo(.39,-.66);ctx.lineTo(.17,-.44);
        ctx.lineTo(.09,-.61);ctx.lineTo(-.17,-.43);
        ctx.lineTo(-.23,-.61);ctx.lineTo(-.53,-.44);
        ctx.lineTo(-.58,-.58);ctx.quadraticCurveTo(-.80,-.46,-.86,-.28);
      },
      ivy: () => {
        ctx.moveTo(-.94,-.25);
        ctx.quadraticCurveTo(-1.00,-.51,-.90,-.74);
        ctx.lineTo(-1.01,-.85);ctx.lineTo(-.75,-.91);
        ctx.lineTo(-.81,-1.05);ctx.lineTo(-.54,-1.03);
        ctx.lineTo(-.39,-1.19);ctx.lineTo(-.24,-1.11);
        ctx.lineTo(.02,-1.24);ctx.lineTo(.15,-1.13);
        ctx.lineTo(.43,-1.21);ctx.lineTo(.40,-1.08);
        ctx.lineTo(.75,-1.12);ctx.lineTo(.65,-.98);
        ctx.lineTo(.98,-.98);ctx.lineTo(.89,-.83);
        ctx.quadraticCurveTo(1.04,-.60,.94,-.27);
        ctx.quadraticCurveTo(.82,-.43,.74,-.64);
        ctx.quadraticCurveTo(.51,-.82,.28,-.81);
        ctx.quadraticCurveTo(-.12,-.87,-.49,-.72);
        ctx.quadraticCurveTo(-.74,-.61,-.81,-.30);
      }
    };
    if (!shapes[style]) return;
    ctx.beginPath();shapes[style]();ctx.closePath();
    const shade=ctx.createLinearGradient(0,-1.24,0,-.24);
    shade.addColorStop(0,'#543a2b');shade.addColorStop(.48,'#38251e');
    shade.addColorStop(1,'#241813');ctx.fillStyle=shade;ctx.fill();
    ctx.save();ctx.clip();ctx.lineCap='round';
    // Curved, tapered-looking highlights follow the direction of each cut.
    for (let i=0;i<12;i++) {
      const x=-.90+i*.155;
      const sweep=style==='ivy' ? -.27 : -.16;
      const startY=-1.12+Math.abs(x)*.19;
      const endY=style==='ivy' ? -.76 : -.49+(i%3)*.045;
      ctx.strokeStyle=i%3===0 ? '#866047' : '#644332';
      ctx.lineWidth=i%3===0 ? .034 : .022;
      ctx.beginPath();ctx.moveTo(x+.12,startY);
      ctx.bezierCurveTo(x+.18,startY+.08,x+sweep+.12,endY-.12,x+sweep,endY);
      ctx.stroke();
    }
    ctx.restore();
  }
  function front(ctx, r, style, photo=false) {
    if (style === 'short') return;
    ctx.save(); ctx.scale(r,r);
    if(photo) ctx.translate(0,-.22);
    if (femaleStyles.includes(style)) {
      femaleFront(ctx,style);ctx.restore();return;
    }
    ctx.fillStyle='#68402c';
    if (maleStyles.includes(style)) {
      maleFront(ctx,style);ctx.restore();return;
    }
    ctx.restore();
  }
  const api={styles,back,front,alphaBounds,onFace};
  root.TetHair=api;
  if (typeof module !== 'undefined' && module.exports) module.exports=api;
})(globalThis);
