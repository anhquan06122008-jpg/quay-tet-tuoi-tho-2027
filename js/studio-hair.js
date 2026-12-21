// Hair is drawn behind the face and in front of the forehead on the studio rig.
(function(root) {
  'use strict';
  const styles = ['braid', 'pigtails', 'loose', 'short'];
  function back(ctx, r, style, ribbon) {
    if (style === 'short') return;
    ctx.save();
    ctx.scale(r, r);
    ctx.fillStyle = '#513426';
    // The center below the jaw stays clear so hair never forms a beard.
    for (const side of [-1, 1]) {
      ctx.save(); ctx.scale(side, 1);
      ctx.beginPath();
      ctx.moveTo(.02, -1.02);
      ctx.bezierCurveTo(.82,-1.18,1.12,-.63,1.01,.08);
      ctx.bezierCurveTo(1.02,.48,.96,.72,.79,.98);
      ctx.bezierCurveTo(.86,.49,.70,.23,.72,-.12);
      ctx.quadraticCurveTo(.42,-.73,.02,-1.02);
      ctx.fill(); ctx.restore();
    }
    function braid(side) {
      ctx.save(); ctx.scale(side, 1);
      const x = .88;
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
  function front(ctx, r, style) {
    if (style === 'short') return;
    ctx.save(); ctx.scale(r,r);
    ctx.fillStyle='#68402c';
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
  const api={styles,back,front};
  root.TetHair=api;
  if (typeof module !== 'undefined' && module.exports) module.exports=api;
})(globalThis);
