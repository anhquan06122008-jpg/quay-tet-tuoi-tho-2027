(function(root){
  'use strict';
  const shirts={
    male:['tank','vest','aodai','hoodie','tshirt','maid'],
    female:['tank','aodai','hoodie','tshirt','maid','dress']
  };
  const bottoms={male:['shorts','long','tet'],female:['shorts','long','tet','skirt']};
  const genderOf=s=>s.gender==='female'?'female':'male';
  function normalize(s){
    const g=genderOf(s);
    if(!shirts[g].includes(s.shirt)) s.shirt='tank';
    if(!bottoms[g].includes(s.pants)) s.pants='shorts';
    return s;
  }
  const api={shirts,bottoms,genderOf,normalize};
  root.TetWardrobe=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
