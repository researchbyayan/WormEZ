// AI models. The larva finder is built in: an ONNX model that ships with the app and runs inside the
// Rust `wormez-post` binary (no Python). The Petri dish finder and motion hints are optional.
// The app works without them. When the user opts in, this downloads a private Python 3.11 runtime,
// installs the pinned packages from tapir-helper/requirements-models.txt and fetches the model weights
// into <userData>/AI Models. Python only runs the neural networks; ranking detections and fitting the
// dish rim run in the Rust `wormez-post` binary (native/model-post), which ships inside the app.
const path=require('path');
const fsp=require('fs/promises');
const fs=require('fs');
const crypto=require('crypto');
const {spawn}=require('child_process');
const {Readable,Transform}=require('stream');
const {pipeline}=require('stream/promises');

const PACK_VERSION=1;
const HELPER_URL='http://127.0.0.1:8765';
const PYTHON={
  tag:'20261201',version:'3.11.18',
  builds:{
    'darwin-arm64':{triple:'aarch64-apple-darwin',sha256:'653584400c79b3c1049634c07c37cf84c4068667aa9557f3e9cf3c045cd19bce',size:27139283},
    'darwin-x64':{triple:'x86_64-apple-darwin',sha256:'245f057a5bca4900f6b169d06a22f7a740aa7eed1740ed1c04020ac0c4b87a39',size:27045409},
    'win32-x64':{triple:'x86_64-pc-windows-msvc',sha256:'d43c7fd5ee3382cc92cdc4f7de18d075f9d8354565a7d47b2ca8d83ae0750e0d',size:49086960}
  }
};
// Model weights the pack downloads. The dish model (17 MB) and the larva finder (ONNX) ship inside the app.
const LARVA_ONNX='larva-rfdetr-small.onnx';
const WEIGHTS=[
  {name:'tapir_checkpoint_panning.pt',label:'motion model',size:124348474,sha256:'628611c656b3bd65d4a70fbf5526b62afe82d1b085ce6044685287fb78509daa',
    url:'https://huggingface.co/google/tapnet/resolve/main/tapir_checkpoint_panning.pt'}
];
const ESTIMATED_BYTES=1.6e9; // runtime + packages + weights on disk

function createAiModels({app,send}){
  const root=app.isPackaged?path.join(process.resourcesPath,'app'):path.join(__dirname,'..');
  const helperDir=path.join(root,'tapir-helper');
  const packDir=path.join(app.getPath('userData'),'AI Models');
  const manifestPath=path.join(packDir,'installed.json');
  const win=process.platform==='win32';
  const packPython=path.join(packDir,'python',win?'python.exe':path.join('bin','python3'));
  const exists=p=>{try{fs.accessSync(p);return true;}catch{return false;}};
  const readManifest=()=>{try{return JSON.parse(fs.readFileSync(manifestPath,'utf8'));}catch{return null;}};

  // Which runtime to use: the installed pack, otherwise (source checkouts only) a developer venv.
  function runtime(){
    const m=readManifest();
    if(m?.version===PACK_VERSION&&exists(packPython))return {python:packPython,modelDir:path.join(packDir,'models'),source:'pack'};
    if(!app.isPackaged&&!process.env.WORMEZ_NO_DEV_MODELS)for(const v of ['.venv-models','.venv-larva']){const p=path.join(helperDir,v,win?'Scripts/python.exe':'bin/python');if(exists(p))return {python:p,modelDir:null,source:'dev:'+v};}
    return null;
  }
  function postBinary(){
    const exe=win?'wormez-post.exe':'wormez-post';
    const c=app.isPackaged?[path.join(process.resourcesPath,'bin',exe)]:[path.join(root,'native','model-post','target','release',exe),path.join(__dirname,win?'bin-win':'bin',exe)];
    return c.find(exists)||null;
  }

  function larvaModel(){
    const c=app.isPackaged?[path.join(process.resourcesPath,'models',LARVA_ONNX)]:[path.join(__dirname,'models',LARVA_ONNX)];
    return c.find(exists)||null;
  }

  // ---- Rust post-processor (persistent JSON-lines child) ----
  let post=null;
  function postCall(req){
    if(!post||post.child.exitCode!==null){
      const bin=postBinary();if(!bin)return Promise.reject(new Error('The model post-processor (wormez-post) is missing from this build'));
      const child=spawn(bin,[],{stdio:['pipe','pipe','ignore']});let buf='';const queue=[];
      child.stdout.on('data',d=>{buf+=d;let i;while((i=buf.indexOf('\n'))>=0){const line=buf.slice(0,i);buf=buf.slice(i+1);const q=queue.shift();if(q){try{const v=JSON.parse(line);v.error?q.reject(new Error(v.error)):q.resolve(v);}catch(e){q.reject(e);}}}});
      const fail=e=>{for(const q of queue.splice(0))q.reject(e instanceof Error?e:new Error('wormez-post stopped'));post=null;};
      child.on('error',fail);child.on('exit',()=>fail());
      post={child,queue};
    }
    return new Promise((resolve,reject)=>{post.queue.push({resolve,reject});post.child.stdin.write(JSON.stringify(req)+'\n');});
  }

  // ---- Python inference helper ----
  let child=null,starting=null;
  async function helperGet(p){const r=await fetch(HELPER_URL+p);if(!r.ok)throw new Error('helper status '+r.status);return r.json();}
  async function ensureHelper(){
    try{return await helperGet('/tapir/status');}catch{}
    if(!starting)starting=(async()=>{
      const rt=runtime();
      if(!rt)return {available:false,notInstalled:true,reason:'AI models are not installed'};
      const env={...process.env,PYTHONNOUSERSITE:'1',HF_HUB_OFFLINE:'1',TRANSFORMERS_OFFLINE:'1',PYTHONDONTWRITEBYTECODE:'1'};
      if(rt.modelDir)env.WORMEZ_MODEL_DIR=rt.modelDir;
      child=spawn(rt.python,[path.join(helperDir,'server.py')],{cwd:helperDir,env,stdio:['ignore','ignore','pipe'],windowsHide:true});
      let err='';child.stderr.on('data',d=>{err=(err+d).slice(-4000);});
      child.on('exit',()=>{child=null;starting=null;});
      for(let i=0;i<300;i++){
        await new Promise(r=>setTimeout(r,200));
        try{return await helperGet('/tapir/status');}catch{}
        if(!child)return {available:false,reason:'AI model helper stopped: '+(err.trim().split('\n').pop()||'unknown error')};
      }
      return {available:false,reason:'AI model helper did not start'};
    })();
    const s=await starting;if(!s.available&&!child)starting=null;return s;
  }
  async function helperPost(p,body){
    const st=await ensureHelper();if(st.notInstalled){const e=new Error('AI models are not installed');e.notInstalled=true;throw e;}
    const r=await fetch(HELPER_URL+p,{method:'POST',headers:{'Content-Type':'application/json'},body:typeof body==='string'?body:JSON.stringify(body)});
    const v=await r.json();if(!r.ok)throw new Error(v.error||'Local model request failed');return v;
  }
  async function modelStatus(p){
    try{const st=await ensureHelper();if(st.notInstalled)return {available:false,notInstalled:true,reason:st.reason};return await helperGet(p);}
    catch(e){return {available:false,reason:e.message};}
  }

  // Built-in larva finder: decode, run and rank all happen in Rust.
  function larvaStatus(){
    if(!larvaModel())return {available:false,reason:'The larva model is missing from this build'};
    if(!postBinary())return {available:false,reason:'The model post-processor (wormez-post) is missing from this build'};
    return {available:true,backend:'RF-DETR Small, built in (Rust)'};
  }
  // Load the larva model in the background so the first Find Larva click doesn't wait ~13 s.
  function warmLarva(){if(larvaStatus().available)postCall({op:'larva_load',model:larvaModel()}).catch(()=>{});}
  async function larvaDetect(body){
    const st=larvaStatus();if(!st.available)throw new Error(st.reason);
    if(typeof body?.image!=='string'||!body.image)throw new Error('An image is required');
    const ctx=body?.context&&typeof body.context==='object'?body.context:{};
    const r=await postCall({op:'larva',image:body.image,model:larvaModel(),context:ctx});
    return {best:r.best,ambiguous:r.ambiguous,considered:r.considered,candidates:r.candidates,ranker:'rust',backend:r.backend};
  }
  async function petriDetect(body){
    const m=await helperPost('/petri/detect',{image:body?.image,raw:true});
    return postCall({op:'dish',...m});
  }
  async function tapirTrack(body){
    const st=await ensureHelper();if(st.notInstalled)return {ok:false,result:{error:'AI models are not installed'}};
    const r=await fetch(HELPER_URL+'/tapir/track',{method:'POST',headers:{'Content-Type':'application/json'},body});
    return {ok:r.ok,result:await r.json()};
  }

  // ---- Install / remove ----
  let job=null;
  const progress=p=>{job&&Object.assign(job.state,p);send(job?{...job.state}:p);};
  function packStatus(){
    const m=readManifest(),rt=runtime();
    return {installed:!!(m?.version===PACK_VERSION&&exists(packPython)),runtime:rt?.source||null,folder:packDir,installedAt:m?.installedAt||null,
      estimatedBytes:ESTIMATED_BYTES,installing:job?{...job.state}:null,supported:!!PYTHON.builds[`${process.platform}-${process.arch}`],postProcessor:!!postBinary()};
  }
  async function download(url,dest,{size,sha256,label}){
    const tmp=dest+'.part';
    const res=await fetch(url,{signal:job.abort.signal,redirect:'follow'});
    if(!res.ok)throw new Error(`Could not download the ${label} (HTTP ${res.status})`);
    const total=Number(res.headers.get('content-length'))||size||0;let got=0;const hash=crypto.createHash('sha256');
    let shown=0;
    const meter=new Transform({transform(c,_e,cb){got+=c.length;hash.update(c);if(total&&(got-shown>2e6||got===total)){shown=got;progress({detail:`${label}: ${(got/1e6).toFixed(0)} of ${(total/1e6).toFixed(0)} MB`,fraction:got/total});}cb(null,c);}});
    await pipeline(Readable.fromWeb(res.body),meter,fs.createWriteStream(tmp));
    const digest=hash.digest('hex');
    if(sha256&&!/_SHA256$/.test(sha256)&&digest!==sha256){await fsp.rm(tmp,{force:true});throw new Error(`The ${label} download was damaged (checksum mismatch). Try again.`);}
    await fsp.rename(tmp,dest);
  }
  async function sha256File(p){const h=crypto.createHash('sha256');await pipeline(fs.createReadStream(p),h);return h.digest('hex');}
  function run(cmd,args,{onLine,env}={}){
    return new Promise((resolve,reject)=>{
      const c=spawn(cmd,args,{env:{...process.env,PYTHONNOUSERSITE:'1',...env},windowsHide:true});job.proc=c;let tail='';
      const feed=d=>{tail=(tail+d).slice(-6000);if(onLine)for(const l of String(d).split(/\r?\n/))if(l.trim())onLine(l.trim());};
      c.stdout.on('data',feed);c.stderr.on('data',feed);
      c.on('error',reject);c.on('close',code=>{job.proc=null;code===0?resolve(tail):reject(new Error(job.abort.signal.aborted?'Cancelled':tail.trim().split('\n').slice(-3).join(' ')||`${path.basename(cmd)} failed (${code})`));});
    });
  }
  async function install(){
    if(job)return {started:false,reason:'Already installing'};
    const build=PYTHON.builds[`${process.platform}-${process.arch}`];
    if(!build)return {started:false,reason:`AI models are not available for ${process.platform} ${process.arch}`};
    job={abort:new AbortController(),proc:null,state:{step:'starting',stepIndex:0,steps:4,detail:'',fraction:0}};
    (async()=>{
      try{
        await stopHelper();
        await fsp.mkdir(path.join(packDir,'models'),{recursive:true});
        await fsp.rm(manifestPath,{force:true});
        // 1. Python runtime
        progress({step:'Downloading the Python runtime',stepIndex:1,fraction:0,detail:''});
        if(!exists(packPython)){
          const name=`cpython-${PYTHON.version}+${PYTHON.tag}-${build.triple}-install_only.tar.gz`;
          const tgz=path.join(packDir,name);
          await download(`https://github.com/astral-sh/python-build-standalone/releases/download/${PYTHON.tag}/${encodeURIComponent(name)}`,tgz,{...build,label:'Python runtime'});
          await fsp.rm(path.join(packDir,'python'),{recursive:true,force:true});
          progress({detail:'Unpacking',fraction:1});
          await run('tar',['-xzf',tgz,'-C',packDir]);
          await fsp.rm(tgz,{force:true});
        }
        // 2. Packages
        progress({step:'Installing PyTorch and the model libraries',stepIndex:2,fraction:0,detail:'Starting'});
        const req=path.join(helperDir,'requirements-models.txt');
        let seen=0;const expected=90;
        await run(packPython,['-m','pip','install','--disable-pip-version-check','--no-input','--prefer-binary','--no-warn-script-location','-r',req],{
          onLine:l=>{const m=/^(Collecting|Downloading|Installing collected packages|Successfully installed)\s*(\S*)/.exec(l);if(!m)return;
            if(m[1]==='Collecting')seen++;
            progress({detail:m[1]==='Installing collected packages'?'Installing packages (this can take a few minutes)':m[1]==='Successfully installed'?'Packages installed':`${m[1]} ${m[2].replace(/-[0-9].*$/,'')}`,fraction:Math.min(.95,seen/expected)});}});
        // 3. Weights (copied from a source checkout when present, otherwise downloaded)
        progress({step:'Downloading the models',stepIndex:3,fraction:0,detail:''});
        for(const w of WEIGHTS){
          const dest=path.join(packDir,'models',w.name);
          if(exists(dest)&&(await fsp.stat(dest)).size===w.size)continue;
          const local=[path.join(helperDir,'models',w.name),path.join(helperDir,w.name)].find(p=>exists(p)&&fs.statSync(p).size===w.size);
          if(local){progress({detail:`Copying the ${w.label}`});await fsp.copyFile(local,dest);}
          else await download(w.url,dest,w);
        }
        // 4. Check
        progress({step:'Checking the installation',stepIndex:4,fraction:.5,detail:'Loading libraries'});
        await run(packPython,['-c','import torch, torchvision, rfdetr, segmentation_models_pytorch, tree, einshape, cv2; print(torch.__version__)']);
        await fsp.writeFile(manifestPath,JSON.stringify({version:PACK_VERSION,python:PYTHON.version,installedAt:new Date().toISOString(),app:app.getVersion()},null,2));
        progress({step:'done',stepIndex:4,fraction:1,detail:'AI models are ready'});
      }catch(e){
        progress({step:'failed',error:job.abort.signal.aborted?'Installation cancelled':e.message});
      }finally{job=null;}
    })();
    return {started:true};
  }
  function cancel(){if(!job)return false;job.abort.abort();try{job.proc?.kill();}catch{}return true;}
  async function stopHelper(){if(child){child.kill();await new Promise(r=>setTimeout(r,400));}child=null;starting=null;}
  async function remove(){if(job)throw new Error('Wait for the installation to finish');await stopHelper();await fsp.rm(packDir,{recursive:true,force:true});return packStatus();}
  function shutdown(){try{child?.kill();}catch{}try{post?.child.kill();}catch{}}

  return {packStatus,install,cancel,remove,shutdown,ensureHelper,modelStatus,larvaStatus,larvaDetect,warmLarva,petriDetect,tapirTrack,postCall,sha256File};
}
module.exports={createAiModels,WEIGHTS,PYTHON,PACK_VERSION};
