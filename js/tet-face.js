// Local landmark detection only. The PNG is sampled directly from the source image.
(function(root){
  'use strict';
  const CONFIG={types:['image/jpeg','image/png','image/webp'],maxBytes:8*1024*1024,maxPixels:24e6};
  const OVAL=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109];
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  let detectorPromise=null,detector=null;
  async function getDetector(){
    if(!detectorPromise){
      detectorPromise=(async()=>{
        const {FaceLandmarker,FilesetResolver}=await import('../vendor/mediapipe/vision_bundle.mjs');
        const base=new URL('vendor/mediapipe/',document.baseURI);
        const files=await FilesetResolver.forVisionTasks(new URL('wasm',base).href);
        detector=await FaceLandmarker.createFromOptions(files,{
          baseOptions:{modelAssetPath:new URL('face_landmarker.task',base).href,delegate:'CPU'},
          runningMode:'IMAGE',numFaces:2
        });
        return detector;
      })().catch(e=>{detectorPromise=null;throw e;});
    }
    return detectorPromise;
  }
  function cropFace(img,points,manual={}){
    const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
    const out=document.createElement('canvas');
    let ctx;
    if(points){
      const a=points[33],b=points[263];
      const angle=Math.atan2((b.y-a.y)*h,(b.x-a.x)*w);
      const ox=(a.x+b.x)*w/2,oy=(a.y+b.y)*h/2;
      const cs=Math.cos(angle),sn=Math.sin(angle);
      const contour=OVAL.map(i=>{
        const p=points[i],x=p.x*w-ox,y=p.y*h-oy;
        return {x:cs*x+sn*y,y:-sn*x+cs*y};
      });
      const xs=contour.map(p=>p.x),ys=contour.map(p=>p.y);
      const left=Math.floor(Math.min(...xs))-2,top=Math.floor(Math.min(...ys))-2;
      out.width=Math.max(1,Math.ceil(Math.max(...xs))-left+2);
      out.height=Math.max(1,Math.ceil(Math.max(...ys))-top+2);
      ctx=out.getContext('2d');
      ctx.save();ctx.translate(-left,-top);ctx.rotate(-angle);ctx.translate(-ox,-oy);
      ctx.drawImage(img,0,0,w,h);ctx.restore();
      ctx.globalCompositeOperation='destination-in';ctx.beginPath();
      contour.forEach((p,i)=>i?ctx.lineTo(p.x-left,p.y-top):ctx.moveTo(p.x-left,p.y-top));
      ctx.closePath();ctx.fillStyle='#fff';ctx.fill();ctx.globalCompositeOperation='source-over';
    }else{
      // Manual oval is available only after an explicit user action.
      const zoom=clamp(Number(manual.zoom)||1,.5,2.5);
      const size=Math.max(1,Math.round(Math.min(w,h)/zoom));
      const cx=clamp(.5+(Number(manual.x)||0),0,1)*w;
      const cy=clamp(.5+(Number(manual.y)||0),0,1)*h;
      out.width=out.height=size;ctx=out.getContext('2d');
      ctx.beginPath();ctx.ellipse(size/2,size/2,size*.39,size*.48,0,0,Math.PI*2);ctx.clip();
      ctx.drawImage(img,Math.round(cx-size/2),Math.round(cy-size/2));
    }
    const data=out.toDataURL('image/png');out.width=out.height=0;return data;
  }
  async function prepare(file,options={}){
    if(!(file instanceof Blob)||!CONFIG.types.includes(file.type)) throw new Error('Chỉ nhận JPG, PNG hoặc WebP.');
    if(file.size>CONFIG.maxBytes) throw new Error('Ảnh tối đa 8 MB.');
    const url=URL.createObjectURL(file);let img;
    try{
      img=await new Promise((resolve,reject)=>{
        const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(new Error('Không đọc được ảnh.'));i.src=url;
      });
      const w=img.naturalWidth,h=img.naturalHeight;
      if(Math.min(w,h)<64||w*h>CONFIG.maxPixels) throw new Error('Kích thước ảnh không phù hợp.');
      if(options.manual) return {dataUrl:cropFace(img,null,options.crop||{}),detected:false,reason:'manual'};
      let points=null,reason='no-face';
      try{
        const model=await getDetector(),faces=model.detect(img).faceLandmarks||[];
        if(faces.length===1){points=faces[0];reason='mediapipe';}
        else if(faces.length>1) reason='multiple';
      }catch{reason='model-error';}
      return {dataUrl:points?cropFace(img,points):null,detected:!!points,reason};
    }finally{if(img)img.removeAttribute('src');URL.revokeObjectURL(url);}
  }
  root.addEventListener?.('pagehide',()=>{detector?.close();detector=null;detectorPromise=null;});
  root.TetFace={prepare,cropFace,CONFIG};
})(globalThis);
