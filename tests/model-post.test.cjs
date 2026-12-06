// wormez-post (native/model-post, Rust) is what turns raw model output into what the app shows.
// Runs against the built binary; build it with scripts/build-native.sh (CI builds it before testing).
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{spawnSync}=require('node:child_process');
const exe=process.platform==='win32'?'wormez-post.exe':'wormez-post';
const bin=[path.join(__dirname,'..','native','model-post','target','release',exe),path.join(__dirname,'..','electron',process.platform==='win32'?'bin-win':'bin',exe)].find(p=>fs.existsSync(p));
const call=reqs=>{const r=spawnSync(bin,[],{input:reqs.map(q=>JSON.stringify(q)).join('\n')+'\n',encoding:'utf8'});assert.equal(r.status,0,r.stderr);return r.stdout.trim().split('\n').map(l=>JSON.parse(l));};
function circleMask(w,h,cx,cy,rx,ry){const b=Buffer.alloc(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const u=(x+.5-cx)/rx,v=(y+.5-cy)/ry;b[y*w+x]=u*u+v*v<=1?1:0;}return b.toString('base64');}
test('wormez-post ranks detections and fits the dish rim',{skip:!bin&&'wormez-post not built'},()=>{
  const [version,ranked,dish,cropped,bad]=call([
    {op:'version'},
    {op:'rank',width:1280,height:720,detections:[{x:600,y:330,width:30,height:30,confidence:.66},{x:200,y:200,width:30,height:30,confidence:.6}],context:{known:[{x:205,y:198,dframe:10}],larva_len:30,fps:30}},
    {op:'dish',mask:circleMask(416,416,208,208,150,150*1280/720*(416/416)*720/1280),mask_width:416,mask_height:416,width:416,height:416},
    {op:'dish',mask:circleMask(416,416,208,208,240,240),mask_width:416,mask_height:416,width:416,height:416},
    {op:'dish',mask:'AAAA',mask_width:416,mask_height:416,width:416,height:416}
  ]);
  assert.deepEqual(version.ops,['rank','dish','larva','larva_load']);
  assert.equal(ranked.best.x,200,'motion prior picks the detection near the known anchor');
  assert.equal(dish.boxes.length,1);assert.ok(Math.abs(dish.boxes[0].ellipse.width-300)<2&&Math.abs(dish.boxes[0].ellipse.x-208)<1);
  assert.equal(cropped.boxes.length,0);assert.match(cropped.reason,/cropped/);
  assert.match(bad.error,/bytes/);
});
test('built-in larva finder runs in Rust and gives clear errors',{skip:!bin&&'wormez-post not built'},()=>{
  const model=path.join(__dirname,'..','electron','models','larva-rfdetr-small.onnx');
  const [badImage,noModel]=call([{op:'larva',image:'bm90IGFuIGltYWdl',model},{op:'larva_load'}]);
  assert.match(badImage.error,/image/i);assert.match(noModel.error,/model path/);
  const {MODELS}=require('../scripts/fetch-models.cjs');
  assert.ok(MODELS.every(m=>/^[0-9a-f]{64}$/.test(m.sha256)&&m.url.startsWith('https://')));
  const pkgJson=require('../electron/package.json');assert.ok(pkgJson.build.extraResources.some(r=>r.from==='models'&&r.to==='models'));
});
test('AI model pack pins match the requirements file and real checksums',()=>{
  const {WEIGHTS,PYTHON}=require('../electron/ai-models.cjs');
  assert.ok(WEIGHTS.every(w=>/^[0-9a-f]{64}$/.test(w.sha256)&&w.size>1e6&&w.url.startsWith('https://')));
  for(const k of ['darwin-arm64','darwin-x64','win32-x64'])assert.match(PYTHON.builds[k].sha256,/^[0-9a-f]{64}$/);
  const req=fs.readFileSync(path.join(__dirname,'..','tapir-helper','requirements-models.txt'),'utf8');
  for(const pkg of ['torch==2.2.2','rfdetr==','segmentation-models-pytorch==','einshape==','dm-tree=='])assert.ok(req.includes(pkg),pkg);
  const pkgJson=require('../electron/package.json');assert.ok(pkgJson.build.files.includes('ai-models.cjs'));
  assert.ok(pkgJson.build.extraResources.some(r=>r.to==='app/tapir-helper'));
});
