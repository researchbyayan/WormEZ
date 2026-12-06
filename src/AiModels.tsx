import {useEffect,useState} from 'react';

/* Settings > AI Models. The larva finder, Petri dish finder and motion hints are built into the app and
   run on this computer (ONNX Runtime, driven from Rust). Nothing to install. WormEZ 1.3.4 downloaded a
   Python runtime for them; this page offers to delete that leftover folder. */
type ModelStatus={available:boolean;reason?:string};
type PackStatus={builtIn:boolean;ready:boolean;models:Record<'larva'|'dish'|'tapir',ModelStatus>;oldDownload:string|null};
type ModelsBridge={modelsStatus:()=>Promise<PackStatus>;removeOldModels:()=>Promise<PackStatus>};
const bridge=()=>(window as unknown as {wormezDesktop?:Partial<ModelsBridge>}).wormezDesktop?.modelsStatus?(window as unknown as {wormezDesktop:ModelsBridge}).wormezDesktop:null;
const FEATURES=[
  ['larva','fa-search-location','Find Larva','Places the first anchor on the larva for you.'],
  ['dish','fa-circle-notch','Petri dish detection','Finds the dish rim for millimetre calibration.'],
  ['tapir','fa-route','Motion hints','Helps Recover Gaps when the larva is hard to follow.']
] as const;

export function AiModelsSection(){
  const [status,setStatus]=useState<PackStatus|null>(null);
  const [busy,setBusy]=useState(false);
  useEffect(()=>{let live=true;bridge()?.modelsStatus().then(s=>{if(live)setStatus(s);});return()=>{live=false;};},[]);
  if(!bridge())return <><h2>AI models</h2><p className="ai-note">AI models need the WormEZ desktop app.</p></>;
  if(!status)return <><h2>AI models</h2></>;
  return <>
    <h2>AI models</h2>
    <div className="settings-row"><div><strong>Status</strong><small>{status.ready?'Built in. Everything runs on this computer, and videos are never uploaded.':'Some models are missing from this build.'}</small></div>
      <span className={`ai-pill ${status.ready?'ok':''}`}>{status.ready?'Ready':'Incomplete'}</span></div>
    <ul className="ai-features">{FEATURES.map(([key,icon,name,text])=>{const m=status.models[key];return <li key={key}><i className={`fas ${icon}`} aria-hidden="true" /><span><strong>{name}</strong><small>{m?.available?text:m?.reason||'Unavailable'}</small></span></li>;})}</ul>
    {status.oldDownload&&<div className="settings-row"><div><strong>Old AI models download</strong><small>WormEZ 1.3.4 downloaded about 1.7 GB for the models. They are built in now, so you can delete it.</small></div>
      <button type="button" className="btn" disabled={busy} onClick={async()=>{const b=bridge();if(!b)return;setBusy(true);try{setStatus(await b.removeOldModels());}finally{setBusy(false);}}}>Delete</button></div>}
  </>;
}
