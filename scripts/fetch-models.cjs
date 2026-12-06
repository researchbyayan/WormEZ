// Fetch the built-in larva model (ONNX, ~114 MB, too big for git) into electron/models before building.
// Skips the download when the file is already there with the right checksum.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const MODELS=[{
  name:'larva-rfdetr-small.onnx',size:114344668,
  sha256:'b744cde6424258905db75dcea3a5c479377f5bc32bf643b0f69dfeb002129715',
  url:'https://github.com/researchbyayan/WormEZ/releases/download/models-v1/larva-rfdetr-small.onnx'
}];
const dir=path.join(__dirname,'..','electron','models');
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
module.exports={MODELS};
if(require.main===module)(async()=>{
  fs.mkdirSync(dir,{recursive:true});
  for(const m of MODELS){
    const dest=path.join(dir,m.name);
    if(fs.existsSync(dest)&&sha(dest)===m.sha256){console.log(`${m.name}: ok`);continue;}
    console.log(`${m.name}: downloading ${(m.size/1e6).toFixed(0)} MB`);
    const r=await fetch(m.url);if(!r.ok)throw new Error(`${m.name}: HTTP ${r.status}`);
    const buf=Buffer.from(await r.arrayBuffer());
    const got=crypto.createHash('sha256').update(buf).digest('hex');
    if(got!==m.sha256)throw new Error(`${m.name}: checksum mismatch`);
    fs.writeFileSync(dest,buf);console.log(`${m.name}: saved`);
  }
})().catch(e=>{console.error(e.message);process.exit(1);});
