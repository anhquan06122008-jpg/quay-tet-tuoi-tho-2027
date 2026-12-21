// Hair is drawn behind the face and in front of the forehead on the studio rig.
(function(root) {
  'use strict';
  const styles = ['sidepart', 'layer', 'mullet', 'ivy', 'braid', 'pigtails', 'loose'];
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
  function back(ctx, r, style, ribbon) {
    if (style === 'short' || (maleStyles.includes(style) && style !== 'mullet')) return;
    if (style === 'mullet') {
      ctx.save();ctx.scale(r,r);ctx.fillStyle='#38251e';
      // Short nape locks stay outside the jaw and never cross the chin.
      for (const side of [-1,1]) {
        ctx.save();ctx.scale(side,1);ctx.beginPath();ctx.moveTo(.88,-.36);
        ctx.bezierCurveTo(1.10,.05,.92,.65,1.03,1.06);
        ctx.quadraticCurveTo(.83,1.01,.77,.79);
        ctx.quadraticCurveTo(.90,.31,.72,-.12);
        ctx.closePath();ctx.fill();ctx.restore();
      }
      ctx.restore();return;
    }
    ctx.save();
    ctx.scale(r, r);
    ctx.fillStyle = '#513426';
    // The center below the jaw stays clear so hair never forms a beard.
    for (const side of [-1, 1]) {
      ctx.save(); ctx.scale(side, 1);
      ctx.beginPath();
      ctx.moveTo(.02, -1.02);
      ctx.bezierCurveTo(.82,-1.18,1.12,-.63,1.01,.08);
      ctx.bezierCurveTo(1.02,.30,.99,.43,.94,.52);
      ctx.bezierCurveTo(.87,.35,.70,.23,.72,-.12);
      ctx.quadraticCurveTo(.42,-.73,.02,-1.02);
      ctx.fill(); ctx.restore();
    }
    function braid(side) {
      ctx.save(); ctx.scale(side, 1);
      const x = 1.06;
      ctx.fillStyle = '#513426';
      ctx.beginPath(); ctx.ellipse(x,.53,.20,.28,0,0,Math.PI*2); ctx.fill();
      // Alternating overlapping locks form a plait.
      for (let i=0;i<5;i++) {
        const y=.72+i*.21, dir=i%2 ? -1 : 1;
        ctx.save(); ctx.translate(x + i*.025, y); ctx.rotate(dir*.52);
        ctx.fillStyle = i%2 ? '#754a32' : '#68402c';
        ctx.beginPath(); ctx.ellipse(0,0,.17,.25,0,0,Math.PI*2); ctx.fill();
        ctx.strokeStyle='#9a6745'; ctx.lineWidth=.025;
        ctx.beginPath(); ctx.moveTo(-.07,-.13); ctx.quadraticCurveTo(0,-.05,.07,.05); ctx.stroke();
        ctx.restore();
      }
      const endX=x+.1, endY=1.68;
      ctx.fillStyle=ribbon;
      ctx.beginPath(); ctx.ellipse(endX,endY,.16,.07,0,0,Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(endX-.10,endY+.05);
      ctx.quadraticCurveTo(endX-.15,endY+.25,endX+.02,endY+.34);
      ctx.quadraticCurveTo(endX+.18,endY+.23,endX+.10,endY+.05);
      ctx.closePath(); ctx.fillStyle='#68402c'; ctx.fill(); ctx.restore();
    }
    if (style === 'braid') braid(1);
    if (style === 'pigtails') { braid(-1); braid(1); }
    if (style === 'loose') {
      for (const side of [-1,1]) {
        ctx.save(); ctx.scale(side,1); ctx.fillStyle='#68402c';
        ctx.beginPath(); ctx.moveTo(.75,-.45);
        ctx.bezierCurveTo(1.10,-.05,1.0,.72,1.10,1.28);
        ctx.quadraticCurveTo(.75,1.18,.77,.76);
        ctx.quadraticCurveTo(.87,.12,.75,-.45); ctx.fill(); ctx.restore();
      }
    }
    ctx.restore();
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
    ctx.fillStyle='#68402c';
    if (maleStyles.includes(style)) {
      maleFront(ctx,style);ctx.restore();return;
    }
    // Swept fringe above the eyes, with a small part at the right.
    ctx.beginPath(); ctx.moveTo(-.96,-.37);
    ctx.bezierCurveTo(-.93,-.94,-.47,-1.10,.12,-1.03);
    ctx.bezierCurveTo(.65,-1.03,.96,-.76,.96,-.38);
    ctx.quadraticCurveTo(.69,-.54,.48,-.76);
    ctx.quadraticCurveTo(.06,-.46,-.39,-.45);
    ctx.lineTo(-.27,-.59);
    ctx.quadraticCurveTo(-.65,-.39,-.96,-.37);
    ctx.fill();
    ctx.strokeStyle='#a16b47'; ctx.lineWidth=.035; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(-.65,-.76);
    ctx.quadraticCurveTo(-.34,-.94,.03,-.91); ctx.stroke();
    ctx.restore();
  }
  const api={styles,back,front,alphaBounds,onFace};
  root.TetHair=api;
  if (typeof module !== 'undefined' && module.exports) module.exports=api;
})(globalThis);
