// Local portrait processing adapted from Claude's TetFace design.
(function(root){
  'use strict';
  const CONFIG={types:['image/jpeg','image/png','image/webp'],maxBytes:8*1024*1024,maxPixels:24e6,side:512};
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,Number.isFinite(n)?n:a));
  async function prepare(file,options={}){
    if(!(file instanceof Blob)||!CONFIG.types.includes(file.type))throw new Error('Chỉ nhận JPG, PNG hoặc WebP.');
    if(file.size>CONFIG.maxBytes)throw new Error('Ảnh tối đa 8 MB.');
    const url=URL.createObjectURL(file);
    let canvas,probe,img;
    try{
      img=await new Promise((resolve,reject)=>{
        const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(new Error('Không đọc được ảnh.'));image.src=url;
      });
      const w=img.naturalWidth,h=img.naturalHeight;
      if(Math.min(w,h)<64||w*h>CONFIG.maxPixels)throw new Error('Kích thước ảnh không phù hợp.');
      let face=null;
      if(!options.crop&&typeof root.FaceDetector==='function'){
        const scale=Math.min(1,1024/Math.max(w,h));
        probe=document.createElement('canvas');probe.width=Math.round(w*scale);probe.height=Math.round(h*scale);
        probe.getContext('2d').drawImage(img,0,0,probe.width,probe.height);
        let timer;
        try{
          const found=await Promise.race([
            new root.FaceDetector({fastMode:true,maxDetectedFaces:1}).detect(probe),
            new Promise(resolve=>{timer=setTimeout(()=>resolve([]),3000);})
          ]);
          if(found[0]?.boundingBox)face=Object.fromEntries(['x','y','width','height'].map(k=>[k,found[0].boundingBox[k]/scale]));
        }catch(e){}finally{clearTimeout(timer);}
      }
      const crop=options.crop||{},size=Math.min(w,h,face?Math.max(face.width,face.height)*1.6:Math.min(w,h)*clamp(crop.zoom??1,.1,1));
      const cx=face?face.x+face.width/2:clamp(crop.cx??.5,0,1)*w;
      const cy=face?face.y+face.height/2:clamp(crop.cy??.5,0,1)*h;
      const x=clamp(cx-size/2,0,w-size),y=clamp(cy-size/2,0,h-size);
      canvas=document.createElement('canvas');canvas.width=canvas.height=CONFIG.side;
      const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,CONFIG.side,CONFIG.side);
      ctx.drawImage(img,x,y,size,size,0,0,CONFIG.side,CONFIG.side);
      return {dataUrl:canvas.toDataURL('image/jpeg',.9),detected:!!face};
    }finally{
      if(img){img.onload=null;img.onerror=null;img.removeAttribute('src');}
      URL.revokeObjectURL(url);
      for(const c of [canvas,probe])if(c)c.width=c.height=0;
    }
  }
  root.TetFace={prepare,CONFIG};
})(globalThis);
