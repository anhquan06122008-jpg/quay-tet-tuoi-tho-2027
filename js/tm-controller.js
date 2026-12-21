(() => {
  const $=id=>document.getElementById(id);
  let webcam=null,model=null,running=false,generation=0;
  const scripts=new Map();
  function script(src){
    if(!scripts.has(src))scripts.set(src,new Promise((resolve,reject)=>{
      const s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=()=>{scripts.delete(src);s.remove();reject(new Error('Không tải được thư viện AI.'));};document.head.append(s);
    }));
    return scripts.get(src);
  }
  const labels={nen_trong:'',trai:'a',phai:'d',nhay:'w',doi_nguoi:'tab'};
  function normalize(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d').trim().replace(/[\s-]+/g,'_');}
  function emit(cmd){window.dispatchEvent(new CustomEvent('tet-pose',{detail:cmd}));}
  function stop(){
    running=false;generation++;if(webcam){webcam.stop();webcam=null;}model=null;
    $('cam').replaceChildren();$('cameraStart').disabled=false;$('cameraStop').disabled=true;
    $('prediction').textContent='Chưa nhận diện';$('confidence').value=0;emit('');
  }
  async function loop(g){
    if(!running||g!==generation)return;
    try{
      webcam.update();
      const {posenetOutput}=await model.estimatePose(webcam.canvas);
      const predictions=await model.predict(posenetOutput);
      if(!running||g!==generation)return;
      const best=predictions.reduce((a,b)=>a.probability>b.probability?a:b);
      const pct=Math.round(best.probability*100);
      $('confidence').value=pct;
      $('prediction').textContent=pct>=75?best.className+' · '+pct+'%':'Chưa chắc chắn · '+pct+'%';
      emit(pct>=75?(labels[normalize(best.className)]||''):'');
      requestAnimationFrame(()=>loop(g));
    }catch(e){stop();$('aiStatus').textContent='Lỗi nhận diện: '+e.message;}
  }
  $('cameraStart').onclick=async()=>{
    let url=$('modelUrl').value.trim();
    if(!url){$('aiStatus').textContent='Hãy nhập URL mô hình Pose đã xuất.';return;}
    try{
      const parsed=new URL(url);
      if(parsed.protocol!=='https:'||parsed.hostname!=='teachablemachine.withgoogle.com'||!/^\/models\/[\w-]+\/?$/.test(parsed.pathname))throw new Error('URL cần có dạng https://teachablemachine.withgoogle.com/models/ID/');
      url=parsed.origin+parsed.pathname.replace(/\/?$/,'/');
      const g=++generation;$('cameraStart').disabled=true;$('cameraStop').disabled=false;$('aiStatus').textContent='Đang tải mô hình…';
      await script('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@1.3.1/dist/tf.min.js');
      await script('https://cdn.jsdelivr.net/npm/@teachablemachine/pose@0.8.6/dist/teachablemachine-pose.min.js');
      const loaded=await tmPose.load(url+'model.json',url+'metadata.json');
      if(g!==generation)return;
      const cam=new tmPose.Webcam(240,180,true);
      await cam.setup();
      if(g!==generation){cam.stop();return;}
      webcam=cam;model=loaded;await cam.play();
      if(g!==generation){cam.stop();return;}
      $('cam').replaceChildren(cam.canvas);running=true;$('aiStatus').textContent='Webcam đang hoạt động. Giữ đủ phần thân trong khung.';loop(g);
    }catch(e){stop();$('aiStatus').textContent='Không thể kết nối: '+e.message;}
  };
  $('cameraStop').onclick=()=>{stop();$('aiStatus').textContent='Webcam đã tắt.';};
  window.addEventListener('pagehide',stop);
})();
