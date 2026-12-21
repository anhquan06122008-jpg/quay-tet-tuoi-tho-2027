// Connect the original character studio to the game without embedding a frame.
(function(){
  'use strict';
  const bar=document.createElement('section');
  bar.style.cssText='position:relative;margin:18px auto;padding:16px;max-width:900px;background:#fff8e8;color:#2a1d17;border:2px solid #aa6c28;border-radius:14px;display:flex;gap:10px;flex-wrap:wrap;align-items:center;z-index:10';
  const status=document.createElement('p');status.setAttribute('role','status');status.style.cssText='width:100%;margin:4px 0';
  const note=document.createElement('p');note.style.cssText='width:100%;margin:4px 0';note.textContent='Ảnh chỉ được xử lý trên thiết bị. Khi lưu, ảnh mặt đang dùng và hình nhân vật được lưu trong trình duyệt này.';
  function button(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='background:#a72a30;color:white;border:0;padding:10px 14px;border-radius:8px;font-weight:bold;cursor:pointer';b.onclick=fn;bar.append(b);}
  function snapshot(){
    const out=document.createElement('canvas');out.width=120;out.height=160;
    out.getContext('2d').drawImage(canvas,canvas.width*.15,canvas.height*.03,canvas.width*.70,canvas.height*.91,0,0,120,160);
    return out.toDataURL('image/png');
  }
  function store(){
    if(state.faceMode==='photo'&&!faceLoaded){status.textContent='Hãy tải và đợi ảnh hiển thị hoặc chọn mặt hoạt hình.';return false;}
    const anim=state.anim,frames={};
    try{
      for(const a of ['idle','run','jump','win']){state.anim=a;drawCharacter(performance.now()/1000);frames[a]=snapshot();}
      const props={};
      for(const hand of ['left','right'])if(state.hands[hand].hasCustom)props[hand]=appliedCanvases[hand].toDataURL('image/png');
      const data={config:structuredClone(state),frames,face:state.faceMode==='photo'?faceImg.src:null,props};
      localStorage.setItem('tet-puzzle-'+state.element,JSON.stringify(data));
      status.textContent='Đã lưu Bé '+(state.element==='fire'?'Lửa':'Nước')+' trên trình duyệt này.';return true;
    }catch(e){status.textContent='Không thể lưu. Bộ nhớ trình duyệt có thể đã đầy.';return false;}
    finally{state.anim=anim;drawCharacter(performance.now()/1000);}
  }
  async function restore(element){
    try{
      const raw=localStorage.getItem('tet-puzzle-'+element);
      if(!raw){status.textContent='Chưa có nhân vật đã lưu cho hệ này.';return;}
      const data=JSON.parse(raw);Object.assign(state,data.config);state.element=element;
      faceLoaded=false;
      if(data.face){
        let face=data.face;
        // Earlier saves used opaque JPEG crops. Reprocess them locally on load.
        if(face.startsWith('data:image/jpeg')){
          const blob=await (await fetch(face)).blob();
          const result=await TetFace.prepare(blob);face=result.dataUrl;
          status.textContent=result.detected?'Đã tách lại mặt cũ. Hãy lưu để cập nhật.':'Hãy tải lại ảnh gốc để tách mặt chính xác.';
        }
        await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>{faceImg=img;faceLoaded=true;resolve();};img.onerror=reject;img.src=face;});
      }
      for(const hand of ['left','right']){
        const c=appliedCanvases[hand],cx=c.getContext('2d');cx.clearRect(0,0,c.width,c.height);
        if(data.props?.[hand])await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>{cx.drawImage(img,0,0,c.width,c.height);resolve();};img.onerror=reject;img.src=data.props[hand];});
      }
      syncButtons();if(!status.textContent)status.textContent='Đã tải nhân vật đã lưu.';
    }catch(e){status.textContent='Không đọc được nhân vật đã lưu.';}
  }
  button('Lưu nhân vật',store);
  button('Lưu & bắt đầu chơi',()=>{if(store())location.href='lua-nuoc-ai.html';});
  button('Tải Bé Lửa',()=>restore('fire'));button('Tải Bé Nước',()=>restore('water'));
  button('Về game',()=>{location.href='lua-nuoc-ai.html';});
  for(const element of ['fire','water'])button('Xóa bản lưu '+(element==='fire'?'Lửa':'Nước'),()=>{
    if(!confirm('Xóa nhân vật và ảnh mặt đã lưu trên trình duyệt này?'))return;
    try{localStorage.removeItem('tet-puzzle-'+element);status.textContent='Đã xóa bản lưu.';}catch(e){status.textContent='Không thể xóa bản lưu.';}
  });
  if(parent!==window){
    for(const element of ['fire','water'])button('Dùng trong đường đua · '+(element==='fire'?'Lửa':'Nước'),()=>{
      state.element=element;syncButtons();drawCharacter(performance.now()/1000);
      parent.postMessage({type:'tet-character',element,image:canvas.toDataURL('image/png')},location.origin==='null'?'*':location.origin);
      status.textContent='Đã gửi hình vào đường đua.';
    });
  }
  bar.append(note,status);document.body.append(bar);
})();
