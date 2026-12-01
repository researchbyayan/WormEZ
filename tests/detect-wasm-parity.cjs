// Rust/WebAssembly detection must return the same candidates as the OpenCV.js segmentCandidates.
// Usage: node tests/detect-wasm-parity.cjs [dir of <name>_<w>x<h>.rgba frames]  (synthetic frames if omitted)
const fs=require('fs'),path=require('path');
require('../lib/anatomy.js');const T=require('../lib/tracking.js'),A=globalThis.WormAnatomy;
const cv0=require('../lib/opencv-4.13.0.js');
function frames(dir){
  if(dir)return fs.readdirSync(dir).filter(f=>f.endsWith('.rgba')).map(f=>{const [w,h]=f.match(/_(\d+)x(\d+)\.rgba$/).slice(1).map(Number);return {name:f,w,h,data:new Uint8Array(fs.readFileSync(path.join(dir,f)))};});
  let s=11;const r=()=>{s=(s*1664525+1013904223)>>>0;return s/2**32;},out=[];
  for(let k=0;k<30;k++){const w=120+Math.floor(r()*400),h=100+Math.floor(r()*300),d=new Uint8Array(w*h*4),bg=40+r()*120;
    for(let i=0;i<w*h;i++){const v=bg+(r()-.5)*30;d[4*i]=v;d[4*i+1]=v*.95;d[4*i+2]=v*.9;d[4*i+3]=255;}
    for(let b=0;b<1+Math.floor(r()*5);b++){const cx=r()*w,cy=r()*h,L=6+r()*60,W=2+r()*12,a=r()*Math.PI,val=r()<.7?200+r()*55:r()*40;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){const u=(x-cx)*Math.cos(a)+(y-cy)*Math.sin(a),v=-(x-cx)*Math.sin(a)+(y-cy)*Math.cos(a);if((u/L)**2+(v/W)**2<1){const i=y*w+x;d[4*i]=val;d[4*i+1]=val*.92;d[4*i+2]=val*.8;}}}
    out.push({name:'synthetic'+k,w,h,data:d});}
  return out;
}
const run=cv=>{
  const refs=[null,{polarity:'bright',threshold:200,contrast:30,length:34,area:180,colour:[200,190,160]},{polarity:'dark',threshold:110,contrast:25,length:30,area:150,colour:[40,40,40]}];
  let cases=0,bad=0,cands=0,tJs=0,tRs=0;
  for(const f of frames(process.argv[2])){
    const mat=new cv.Mat(f.h,f.w,cv.CV_8UC4);mat.data.set(f.data);
    for(const ref of refs)for(const crop of [null,{x:f.w*.1,y:f.h*.1,w:f.w*.7,h:f.h*.7}]){
      let t=performance.now();const a=T.candidatesOpenCV(cv,mat,ref,crop);tJs+=performance.now()-t;
      t=performance.now();const b=T.candidates(cv,mat,ref,crop);tRs+=performance.now()-t;
      cases++;cands+=a.length;
      const same=a.length===b.length&&a.every((p,i)=>{const q=b[i];return Math.abs(p.x-q.x)<1e-9&&Math.abs(p.y-q.y)<1e-9&&p.area===q.area&&Math.abs(p.length-q.length)<1e-3&&Math.abs(p.width-q.width)<1e-3&&p.threshold===q.threshold&&Math.abs(p.contrast-q.contrast)<1e-9&&p.outline.length===q.outline.length&&p.outline.every((o,j)=>o.x===q.outline[j].x&&o.y===q.outline[j].y);});
      if(!same&&process.env.WHY){const diffs=[];if(a.length!==b.length)diffs.push('count '+a.length+' vs '+b.length);else a.forEach((p,i)=>{const q=b[i];for(const k of ['x','y','area','length','width','threshold','contrast'])if(Math.abs(p[k]-q[k])>(k==='length'||k==='width'?1e-3:1e-9))diffs.push(i+'.'+k+' '+p[k]+' vs '+q[k]);if(p.outline.length!==q.outline.length)diffs.push(i+'.outline '+p.outline.length+' vs '+q.outline.length);});if(bad<8)console.log('DIFF',f.name,!!ref,!!crop,diffs.slice(0,4).join(' | '));}
      if(!same){if(bad<3&&!process.env.WHY)console.log('MISMATCH',f.name,JSON.stringify(ref),!!crop,'\n opencv',JSON.stringify(a.map(p=>[p.x,p.y,p.area,p.length,p.width,p.outline.length])).slice(0,400),'\n rust  ',JSON.stringify(b.map(p=>[p.x,p.y,p.area,p.length,p.width,p.outline.length])).slice(0,400));bad++;}
    }
    mat.delete();
  }
  console.log(`${cases} cases, ${cands} candidates, ${bad} mismatches · OpenCV ${tJs.toFixed(0)} ms, Rust ${tRs.toFixed(0)} ms`);
  process.exit(bad?1:0);
};
if(cv0.Mat)run(cv0);else cv0.onRuntimeInitialized=()=>run(cv0);
