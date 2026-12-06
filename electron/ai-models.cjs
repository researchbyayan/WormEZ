// Built-in AI models: larva finder (RF-DETR Small, 8-bit), Petri dish finder (DeepLabV3+) and motion
// hints (TAPIR). All three ship inside the app as ONNX files and run in the Rust `wormez-post` binary
// (native/model-post) through ONNX Runtime, which also ships with the app. No Python, no download.
// `wormez-post` is a persistent JSON-lines child: decoding frames, running the networks, ranking larva
// detections and fitting the dish rim all happen there.
const path=require('path');
const fsp=require('fs/promises');
const fs=require('fs');
const {spawn}=require('child_process');

const MODEL_FILES={larva:'larva-rfdetr-small-int8.onnx',dish:'petri-dish.onnx',tapir:'tapir-panning.onnx'};
const ORT_LIB={darwin:'libonnxruntime.dylib',win32:'onnxruntime.dll'};

function createAiModels({app}){
  const win=process.platform==='win32';
  const exists=p=>{try{fs.accessSync(p);return true;}catch{return false;}};
  // Folder left behind by WormEZ 1.3.4, which downloaded a Python runtime for the models (~1.7 GB).
  const oldPackDir=path.join(app.getPath('userData'),'AI Models');

  function postBinary(){
    const exe=win?'wormez-post.exe':'wormez-post';
    const c=app.isPackaged?[path.join(process.resourcesPath,'bin',exe)]
      :[path.join(__dirname,'..','native','model-post','target','release',exe),path.join(__dirname,win?'bin-win':'bin',exe)];
    return c.find(exists)||null;
  }
  function runtimeLib(){
    const lib=ORT_LIB[process.platform];if(!lib)return null;
    const c=app.isPackaged?[path.join(process.resourcesPath,'ort',lib)]:[path.join(__dirname,win?'ort-win':'ort-mac',lib)];
    return c.find(exists)||null;
  }
  function modelPath(kind){
    const c=app.isPackaged?[path.join(process.resourcesPath,'models',MODEL_FILES[kind])]:[path.join(__dirname,'models',MODEL_FILES[kind])];
    return c.find(exists)||null;
  }
  function status(kind){
    if(!postBinary())return {available:false,reason:'The model engine (wormez-post) is missing from this build'};
    if(!runtimeLib())return {available:false,reason:'ONNX Runtime is missing from this build'};
    if(!modelPath(kind))return {available:false,reason:`The ${kind==='dish'?'Petri dish':kind==='tapir'?'motion':'larva'} model is missing from this build`};
    return {available:true,backend:'Built in (ONNX Runtime, Rust)'};
  }

  // ---- wormez-post (persistent JSON-lines child) ----
  let post=null;
  function postCall(req){
    if(!post||post.child.exitCode!==null){
      const bin=postBinary();if(!bin)return Promise.reject(new Error('The model engine (wormez-post) is missing from this build'));
      const env={...process.env};const lib=runtimeLib();if(lib)env.ORT_DYLIB_PATH=lib;
      const child=spawn(bin,[],{stdio:['pipe','pipe','ignore'],env,windowsHide:true});let buf='';const queue=[];
      child.stdout.on('data',d=>{buf+=d;let i;while((i=buf.indexOf('\n'))>=0){const line=buf.slice(0,i);buf=buf.slice(i+1);const q=queue.shift();if(q){try{const v=JSON.parse(line);v.error?q.reject(new Error(v.error)):q.resolve(v);}catch(e){q.reject(e);}}}});
      const fail=e=>{for(const q of queue.splice(0))q.reject(e instanceof Error?e:new Error('The model engine stopped'));post=null;};
      child.on('error',fail);child.on('exit',()=>fail());
      post={child,queue};
    }
    return new Promise((resolve,reject)=>{post.queue.push({resolve,reject});post.child.stdin.write(JSON.stringify(req)+'\n');});
  }
  const need=kind=>{const st=status(kind);if(!st.available)throw new Error(st.reason);return modelPath(kind);};

  // Load the larva and dish models in the background so the first click doesn't wait for loading.
  // TAPIR (125 MB) loads on first use, since only Recover Gaps needs it.
  function warm(){for(const k of ['larva','dish'])if(status(k).available)postCall({op:'warm',model:modelPath(k)}).catch(()=>{});}

  async function larvaDetect(body){
    const model=need('larva');
    if(typeof body?.image!=='string'||!body.image)throw new Error('An image is required');
    const ctx=body?.context&&typeof body.context==='object'?body.context:{};
    const r=await postCall({op:'larva',image:body.image,model,context:ctx});
    return {best:r.best,ambiguous:r.ambiguous,considered:r.considered,candidates:r.candidates,ranker:'rust',backend:r.backend};
  }
  async function petriDetect(body){
    const model=need('dish');
    if(typeof body?.image!=='string'||!body.image)throw new Error('An image is required');
    return postCall({op:'dish_detect',image:body.image,model});
  }
  // The renderer sends the same JSON body the old local helper took: {frames:[256x256 JPEG base64], seeds:[[x,y]...]}.
  async function tapirTrack(body){
    try{
      const model=need('tapir');const p=typeof body==='string'?JSON.parse(body):body;
      return {ok:true,result:await postCall({op:'tapir',frames:p?.frames,seeds:p?.seeds,model})};
    }catch(e){return {ok:false,result:{error:e.message}};}
  }

  function packStatus(){
    const kinds=['larva','dish','tapir'];
    return {builtIn:true,ready:kinds.every(k=>status(k).available),models:Object.fromEntries(kinds.map(k=>[k,status(k)])),oldDownload:exists(oldPackDir)?oldPackDir:null};
  }
  async function removeOldDownload(){await fsp.rm(oldPackDir,{recursive:true,force:true});return packStatus();}
  function shutdown(){try{post?.child.kill();}catch{}}

  return {packStatus,status,larvaDetect,petriDetect,tapirTrack,warm,removeOldDownload,shutdown,postCall,oldPackDir};
}
module.exports={createAiModels,MODEL_FILES,ORT_LIB};
