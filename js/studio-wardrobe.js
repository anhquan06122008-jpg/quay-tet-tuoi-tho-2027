(function(root){
  'use strict';
  const shirts={
    male:['tank','vest','hoodie','tshirt','maid','dressShirt','goat','polo'],
    female:['tank','aodai','hoodie','tshirt','maid','dress','evening','qipao','office','blouse','eveningTop']
  };
  const bottoms={male:['shorts','long','tet','sport'],female:['none','shorts','long','tet']};
  const skirts=['none','skirt','pencil','gownSkirt'];
  const onePiece=s=>['dress','evening','qipao','maid'].includes(s.shirt);
  const accessories=['none','brooch','lanyard','sash','wrap'];
  const presets={
    maid:{shirt:'maid',shirtColor:'#24212B',pants:'shorts',skirtStyle:'none',maidTrimColor:'#FFFFFF',maidAccentColor:'#24212B',outfitAccessory:'none'},
    aodai:{shirt:'aodai',pants:'tet',skirtStyle:'none',shirtColor:'#C8232C',pantsColor:'#FFFDF8',outfitAccessory:'none'},
    evening:{shirt:'evening',outfitAccessory:'none',shirtColor:'#24212B'},
    eveningTwo:{shirt:'eveningTop',pants:'none',skirtStyle:'gownSkirt',shirtColor:'#24212B',pantsColor:'#24212B',outfitAccessory:'none'},
    qipao:{shirt:'qipao',outfitAccessory:'wrap',shirtColor:'#24212B',accessoryColor:'#39313B'},
    office:{shirt:'office',pants:'none',skirtStyle:'pencil',shirtColor:'#24212B',pantsColor:'#24212B',outfitAccessory:'lanyard',accessoryColor:'#e5a910'}
  };
  const malePresets={
    maid:{shirt:'maid',shirtColor:'#24212B',pants:'shorts',skirtStyle:'none',maidTrimColor:'#FFFFFF',maidAccentColor:'#24212B',
      outer:'none',capeStyle:'none',neckwear:'none',socks:'none'},
    suit:{shirt:'dressShirt',shirtColor:'#FFFFFF',pants:'long',pantsColor:'#24212B',
      outer:'longCoat',outerColor:'#24212B',liningColor:'#C8232C',capeStyle:'none',neckwear:'tie',
      neckColor:'#24212B',socks:'none',shoes:'boots',shoeColor:'#24212B'},
    royal:{shirt:'dressShirt',shirtColor:'#24212B',pants:'long',pantsColor:'#24212B',
      outer:'royalJacket',outerColor:'#24212B',liningColor:'#B88A57',capeStyle:'royal',
      capeColor:'#24212B',neckwear:'royalPin',neckColor:'#D9AF64',socks:'none',shoes:'boots',shoeColor:'#24212B'},
    goat:{shirt:'goat',shirtColor:'#24212B',pants:'sport',pantsColor:'#24212B',
      outer:'none',capeStyle:'none',neckwear:'none',socks:'sport',socksColor:'#24212B',shoes:'sneakers',shoeColor:'#24212B'},
    polo:{shirt:'polo',shirtColor:'#3B82F6',pants:'long',pantsColor:'#24212B',
      outer:'none',capeStyle:'none',neckwear:'none',socks:'none',shoes:'sneakers',shoeColor:'#FFFFFF'}
  };
  const maleSlots={outer:['none','suitJacket','longCoat','royalJacket'],
    capeStyle:['none','royal'],neckwear:['none','tie','royalPin'],socks:['none','sport']};
  const genderOf=s=>s.gender==='female'?'female':'male';
  function normalize(s){
    const g=genderOf(s);
    if(s.pants==='skirt') {s.pants='none';s.skirtStyle='skirt';}
    if(!shirts[g].includes(s.shirt)) s.shirt='tank';
    if(!bottoms[g].includes(s.pants)) s.pants='shorts';
    if(g==='male' || !skirts.includes(s.skirtStyle)) s.skirtStyle='none';
    if(s.skirtStyle!=='none') s.pants='none';
    if(s.shirt==='maid') {
      s.pants='shorts';s.skirtStyle='none';s.outfitAccessory='none';
      s.outer=s.capeStyle=s.neckwear=s.socks='none';
    }
    if(!accessories.includes(s.outfitAccessory)) s.outfitAccessory='none';
    for(const [slot,values] of Object.entries(maleSlots)){
      if(g!=='male' || !values.includes(s[slot])) s[slot]='none';
    }
    return s;
  }
  function setColor(s,slot,color){
    if(!['shirtColor','pantsColor','accessoryColor','outerColor','capeColor','liningColor','neckColor','socksColor','maidTrimColor','maidAccentColor'].includes(slot)) return;
    s[slot]=color.toUpperCase();
    if(s.setColorLock && ['shirtColor','pantsColor'].includes(slot)) s[slot==='shirtColor'?'pantsColor':'shirtColor']=s[slot];
    if(s.outerColorLock && ['outerColor','pantsColor'].includes(slot)) s[slot==='outerColor'?'pantsColor':'outerColor']=s[slot];
  }
  function applyPreset(s,id){
    const male=genderOf(s)==='male', selected=(male?malePresets:presets)[id];
    if(!selected) return;
    Object.assign(s,selected);
    if(male && s.acc && ['suit','royal'].includes(id)) s.acc.chain=false;
    if(s.setColorLock && !onePiece(s) && !male) s.pantsColor=s.shirtColor;
    if(male && s.outerColorLock && s.outer!=='none') s.pantsColor=s.outerColor;
    return normalize(s);
  }
  const api={shirts,bottoms,skirts,accessories,presets,malePresets,maleSlots,onePiece,genderOf,normalize,setColor,applyPreset};
  root.TetWardrobe=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
