// Hair is drawn behind the face and in front of the forehead on the studio rig.
(function(root) {
  'use strict';
  const styles = ['sidepart', 'layer', 'mullet', 'braid', 'pigtails', 'loose'];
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
    if (style === 'short' || style === 'sidepart' || style === 'layer') return;
    if (style === 'mullet') {
      ctx.save();ctx.scale(r,r);ctx.fillStyle='#513426';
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
  function front(ctx, r, style, photo=false) {
    if (style === 'short') return;
    ctx.save(); ctx.scale(r,r);
    if(photo) ctx.translate(0,-.22);
    ctx.fillStyle='#68402c';
    if (['sidepart','layer','mullet'].includes(style)) {
      ctx.beginPath();ctx.moveTo(-.97,-.42);
      ctx.bezierCurveTo(-.93,-.94,-.48,-1.13,.10,-1.05);
      ctx.bezierCurveTo(.63,-1.08,.97,-.80,.97,-.40);
      if (style === 'sidepart') {
        ctx.quadraticCurveTo(.74,-.54,.48,-.77);
        ctx.quadraticCurveTo(.12,-.49,-.42,-.43);
        ctx.lineTo(-.28,-.59);
      } else if (style === 'layer') {
        ctx.lineTo(.66,-.50);ctx.lineTo(.43,-.34);ctx.lineTo(.40,-.59);
        ctx.lineTo(.02,-.36);ctx.lineTo(.08,-.63);ctx.lineTo(-.42,-.44);
      } else {
        ctx.quadraticCurveTo(.72,-.47,.48,-.65);
        ctx.quadraticCurveTo(.02,-.43,-.50,-.46);
      }
      ctx.quadraticCurveTo(-.73,-.42,-.97,-.42);ctx.fill();
      ctx.strokeStyle='#a16b47';ctx.lineWidth=.035;ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(-.65,-.76);
      ctx.quadraticCurveTo(-.34,-.94,.03,-.91);ctx.stroke();
      ctx.restore();return;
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
