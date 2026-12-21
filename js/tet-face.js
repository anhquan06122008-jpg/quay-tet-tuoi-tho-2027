// Face landmarks and transparent face crops. Images stay on the device.
(function(root){
  'use strict';
  const CONFIG={types:['image/jpeg','image/png','image/webp'],maxBytes:8*1024*1024,maxPixels:24e6,side:512};
  // Ordered outer face contour from MediaPipe's face mesh.
  const OVAL=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109];
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  let detectorPromise=null,detector=null;
  async function getDetector(){
    if(!detectorPromise){
      detectorPromise=(async()=>{
        const {FaceLandmarker,FilesetResolver}=await import('../vendor/mediapipe/vision_bundle.mjs');
        const base=new URL('../vendor/mediapipe/',document.currentScript?.src||new URL('js/tet-face.js',document.baseURI).href);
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
    const out=document.createElement('canvas');out.width=out.height=CONFIG.side;
    const ctx=out.getContext('2d'),side=CONFIG.side;
    const zoom=clamp(Number(manual.zoom)||1,.5,2.5);
    if(points){
      const eyeA=points[33],eyeB=points[263];
      const angle=Math.atan2((eyeB.y-eyeA.y)*h,(eyeB.x-eyeA.x)*w);
      const ox=(eyeA.x+eyeB.x)*w/2,oy=(eyeA.y+eyeB.y)*h/2;
      const cs=Math.cos(angle),sn=Math.sin(angle);
      const contour=OVAL.map(i=>{
        const p=points[i],x=p.x*w-ox,y=p.y*h-oy;
        return {x:cs*x+sn*y,y:-sn*x+cs*y};
      });
      const xs=contour.map(p=>p.x),ys=contour.map(p=>p.y);
      const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
      const size=Math.max(maxX-minX,maxY-minY)*1.04/zoom;
      const cx=(minX+maxX)/2+(Number(manual.x)||0)*size;
      const cy=(minY+maxY)/2+(Number(manual.y)||0)*size;
      const scale=side/size;
      const mask=document.createElement('canvas');mask.width=mask.height=side;
      const m=mask.getContext('2d');m.fillStyle='#fff';m.filter='blur(1.5px)';m.beginPath();
      contour.forEach((p,i)=>{
        const x=(p.x-cx)*scale*.97+side/2,y=(p.y-cy)*scale*.97+side/2;
        i?m.lineTo(x,y):m.moveTo(x,y);
      });
      m.closePath();m.fill();ctx.save();
      ctx.translate(side/2-cx*scale,side/2-cy*scale);ctx.scale(scale,scale);
      ctx.rotate(-angle);ctx.translate(-ox,-oy);ctx.drawImage(img,0,0,w,h);ctx.restore();
      ctx.globalCompositeOperation='destination-in';ctx.drawImage(mask,0,0);
      ctx.globalCompositeOperation='source-over';mask.width=mask.height=0;
    }else{
      // Manual fallback is an adjustable oval and can still contain background.
      const size=Math.min(w,h)/zoom,cx=clamp(.5+(Number(manual.x)||0),0,1)*w,cy=clamp(.5+(Number(manual.y)||0),0,1)*h;
      ctx.save();ctx.beginPath();ctx.ellipse(side/2,side/2,side*.39,side*.48,0,0,Math.PI*2);ctx.clip();
      ctx.drawImage(img,cx-size/2,cy-size/2,size,size,0,0,side,side);ctx.restore();
    }
    const dataUrl=out.toDataURL('image/png');out.width=out.height=0;return dataUrl;
  }
  async function prepare(file,options={}){
    if(!(file instanceof Blob)||!CONFIG.types.includes(file.type))throw new Error('Chỉ nhận JPG, PNG hoặc WebP.');
    if(file.size>CONFIG.maxBytes)throw new Error('Ảnh tối đa 8 MB.');
    const url=URL.createObjectURL(file);let img;
    try{
      img=await new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(new Error('Không đọc được ảnh.'));i.src=url;});
      const w=img.naturalWidth,h=img.naturalHeight;
      if(Math.min(w,h)<64||w*h>CONFIG.maxPixels)throw new Error('Kích thước ảnh không phù hợp.');
      let points=null,reason='manual';
      if(!options.manual){
        try{
          const model=await getDetector(),result=model.detect(img);
          const faces=result.faceLandmarks||[];
          if(faces.length===1){points=faces[0];reason='mediapipe';}
          else reason=faces.length>1?'multiple':'no-face';
        }catch(e){reason='model-error';}
      }
      return {dataUrl:cropFace(img,points,options.crop||{}),detected:!!points,reason};
    }finally{if(img)img.removeAttribute('src');URL.revokeObjectURL(url);}
  }
  root.addEventListener?.('pagehide',()=>{detector?.close();detector=null;detectorPromise=null;});
  root.TetFace={prepare,cropFace,CONFIG};
})(globalThis);
