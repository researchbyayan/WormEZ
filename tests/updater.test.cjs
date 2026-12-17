const test=require('node:test');const assert=require('node:assert');
const os=require('node:os');const path=require('node:path');const fs=require('node:fs');
const {createUpdater,WEEK}=require('../electron/updater.cjs');
function setup(updates,{packaged=true,shownAt=0}={}){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'wormez-upd-'));
  if(shownAt)fs.writeFileSync(path.join(dir,'update-prompt.json'),JSON.stringify({at:shownAt}));
  const sent=[];
  const app={isPackaged:packaged,getPath:()=>dir};
  const u=createUpdater({app,shell:{},releaseInfo:{updates},send:v=>sent.push(v)});
  return {u,sent};
}
const platform=Object.getOwnPropertyDescriptor(process,'platform');
test.before(()=>Object.defineProperty(process,'platform',{value:'darwin'}));
test.after(()=>Object.defineProperty(process,'platform',platform));

test('manual check reports up to date when no release is newer',async()=>{
  const {u,sent}=setup(async()=>({status:'current'}));
  assert.deepStrictEqual(await u.checkNow(),{status:'current'});
  assert.strictEqual(sent.length,0);
});
test('manual check skips the weekly wait and shows the update card',async()=>{
  const {u,sent}=setup(async()=>({status:'available',version:'9.9.9',url:'https://x/a.dmg',size:1}),{shownAt:Date.now()});
  await u.check();assert.strictEqual(sent.length,0,'weekly check stays quiet');
  assert.deepStrictEqual(await u.checkNow(),{status:'available',version:'9.9.9'});
  assert.deepStrictEqual(sent.at(-1),{state:'available',version:'9.9.9'});
});
test('manual check reports an error when the release lookup fails',async()=>{
  const {u}=setup(async()=>{throw new Error('offline');});
  assert.deepStrictEqual(await u.checkNow(),{status:'error'});
});
test('manual check is unavailable in a development build',async()=>{
  const {u}=setup(async()=>({status:'current'}),{packaged:false});
  assert.deepStrictEqual(await u.checkNow(),{status:'unavailable'});
});
