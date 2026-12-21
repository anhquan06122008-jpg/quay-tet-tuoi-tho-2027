(function(root){
  'use strict';
  const shirts={
    male:['tank','vest','hoodie','tshirt','maid'],
    female:['tank','aodai','hoodie','tshirt','maid','dress','evening','qipao','office','blouse','eveningTop']
  };
  const bottoms={male:['shorts','long','tet'],female:['none','shorts','long','tet']};
  const skirts=['none','skirt','pencil','gownSkirt'];
  const onePiece=s=>['dress','evening','qipao'].includes(s.shirt);
  const accessories=['none','brooch','lanyard','sash','wrap'];
  const presets={
    aodai:{shirt:'aodai',pants:'tet',skirtStyle:'none',shirtColor:'#C8232C',pantsColor:'#FFFDF8',outfitAccessory:'none'},
    evening:{shirt:'evening',outfitAccessory:'none',shirtColor:'#24212B'},
    eveningTwo:{shirt:'eveningTop',pants:'none',skirtStyle:'gownSkirt',shirtColor:'#24212B',pantsColor:'#24212B',outfitAccessory:'none'},
    qipao:{shirt:'qipao',outfitAccessory:'wrap',shirtColor:'#24212B',accessoryColor:'#39313B'},
    office:{shirt:'office',pants:'none',skirtStyle:'pencil',shirtColor:'#24212B',pantsColor:'#24212B',outfitAccessory:'lanyard',accessoryColor:'#e5a910'}
  };
  const genderOf=s=>s.gender==='female'?'female':'male';
  function normalize(s){
    const g=genderOf(s);
    if(s.pants==='skirt') {s.pants='none';s.skirtStyle='skirt';}
    if(!shirts[g].includes(s.shirt)) s.shirt='tank';
    if(!bottoms[g].includes(s.pants)) s.pants='shorts';
    if(g==='male' || !skirts.includes(s.skirtStyle)) s.skirtStyle='none';
    if(s.skirtStyle!=='none') s.pants='none';
    if(!accessories.includes(s.outfitAccessory)) s.outfitAccessory='none';
    return s;
  }
  function setColor(s,slot,color){
    if(!['shirtColor','pantsColor','accessoryColor'].includes(slot)) return;
    s[slot]=color.toUpperCase();
    if(s.setColorLock && slot!=='accessoryColor') s[slot==='shirtColor'?'pantsColor':'shirtColor']=s[slot];
  }
  function applyPreset(s,id){
    if(genderOf(s)!=='female' || !presets[id]) return;
    Object.assign(s,presets[id]);
    if(s.setColorLock && !onePiece(s)) s.pantsColor=s.shirtColor;
    return normalize(s);
  }
  const api={shirts,bottoms,skirts,accessories,presets,onePiece,genderOf,normalize,setColor,applyPreset};
  root.TetWardrobe=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
