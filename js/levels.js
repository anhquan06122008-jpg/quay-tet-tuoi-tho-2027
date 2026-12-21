// Coordinates are world pixels. Gaps are open intervals in the ground.
const TET_LEVELS = [
  {name:'Bếp Xuân',width:3000,gaps:[[690,795],[1580,1710],[2250,2370]],hazards:[{x:390,w:90,kind:'water'},{x:1030,w:95,kind:'fire'},{x:1280,w:90,kind:'mud'},{x:1830,w:100,kind:'water'},{x:2000,w:95,kind:'fire'},{x:2580,w:85,kind:'mud'}],coins:[310,580,870,1180,1390,1730,1950,2150,2480,2750]},
  {name:'Phố Hội',width:3700,gaps:[[560,680],[1180,1300],[1950,2090],[2760,2900]],hazards:[{x:320,w:75,kind:'water'},{x:810,w:90,kind:'fire'},{x:1010,w:90,kind:'mud'},{x:1440,w:95,kind:'water'},{x:1680,w:90,kind:'fire'},{x:2220,w:95,kind:'mud'},{x:2450,w:90,kind:'water'},{x:3040,w:90,kind:'fire'},{x:3280,w:80,kind:'mud'}],coins:[270,470,750,960,1120,1390,1600,1830,2170,2380,2650,2980,3210,3480]}
];
// Give the second course more room to land between successive hazards.
const second=TET_LEVELS[1], spacing=1.35;
second.width=Math.round(second.width*spacing);
second.gaps=second.gaps.map(([a,b])=>[Math.round(a*spacing),Math.round(a*spacing)+(b-a)]);
second.hazards=second.hazards.map(h=>({...h,x:Math.round(h.x*spacing)}));
second.coins=second.coins.map(x=>Math.round(x*spacing));
