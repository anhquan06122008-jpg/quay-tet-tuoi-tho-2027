const assert=require('node:assert/strict');
const w=require('../js/studio-wardrobe.js');
for(const gender of ['male','female']){
  assert.ok(w.shirts[gender].includes('hoodie'));
  assert.ok(w.shirts[gender].includes('maid'));
}
assert.ok(w.shirts.male.includes('vest')&&!w.shirts.female.includes('vest'));
assert.ok(w.shirts.female.includes('dress')&&!w.shirts.male.includes('dress'));
assert.ok(w.bottoms.female.includes('skirt')&&!w.bottoms.male.includes('skirt'));
assert.deepEqual(w.normalize({gender:'male',shirt:'dress',pants:'skirt'}),
  {gender:'male',shirt:'tank',pants:'shorts'});
assert.deepEqual(w.normalize({gender:'female',shirt:'vest',pants:'long'}),
  {gender:'female',shirt:'tank',pants:'long'});
assert.equal(w.normalize({gender:'female',shirt:'maid',pants:'skirt'}).pants,'skirt');
console.log('PASS: gender-specific and shared wardrobe choices');
