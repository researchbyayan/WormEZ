import {useEffect,useRef,useState} from 'react';
import {useDialogFocus} from './useDialogFocus';

/* Optional AI models: Find Larva, Petri dish detection and motion hints. The app asks once on first
   launch, again whenever a feature needs them, and from Settings > AI Models. Installing downloads a
   private Python runtime and the model weights; nothing leaves the computer afterwards. */
type Progress={step:string;stepIndex?:number;steps?:number;detail?:string;fraction?:number;error?:string};
type PackStatus={installed:boolean;runtime:string|null;folder:string;estimatedBytes:number;installing:Progress|null;supported:boolean;postProcessor:boolean};
type ModelsBridge={modelsStatus:()=>Promise<PackStatus>;installModels:()=>Promise<{started:boolean;reason?:string}>;cancelModelsInstall:()=>Promise<boolean>;removeModels:()=>Promise<PackStatus>;onModelsProgress:(fn:(p:Progress)=>void)=>()=>void};
const bridge=()=>(window as unknown as {wormezDesktop?:Partial<ModelsBridge>}).wormezDesktop?.modelsStatus?(window as unknown as {wormezDesktop:ModelsBridge}).wormezDesktop:null;
const PROMPT_KEY='wormez.aiModelsPrompt';
const FEATURES=[
  ['fa-search-location','Find Larva','Places the first anchor on the larva for you.'],
  ['fa-circle-notch','Petri dish detection','Finds the dish rim for millimetre calibration.'],
  ['fa-route','Motion hints','Helps Recover Gaps when the larva is hard to follow.']
] as const;
const gb=(b:number)=>`${(b/1e9).toFixed(1)} GB`;

function useModels(){
  const [status,setStatus]=useState<PackStatus|null>(null);
  const [progress,setProgress]=useState<Progress|null>(null);
  useEffect(()=>{const b=bridge();if(!b)return;let live=true;
    b.modelsStatus().then(s=>{if(live){setStatus(s);if(s.installing)setProgress(s.installing);}});
    // Install progress counts as activity so the screensaver doesn't start the moment the dialog closes.
    const off=b.onModelsProgress(p=>{setProgress(p);window.dispatchEvent(new Event('pointermove'));if(p.step==='done'||p.step==='failed')b.modelsStatus().then(s=>{setStatus(s);if(p.step==='done')window.dispatchEvent(new Event('wormez:models-ready'));});});
    return()=>{live=false;off();};},[]);
  const busy=!!progress&&progress.step!=='done'&&progress.step!=='failed';
  return {status,setStatus,progress,setProgress,busy,
    install:async()=>{const b=bridge();if(!b)return;setProgress({step:'starting',stepIndex:0,steps:4,fraction:0});const r=await b.installModels();if(!r.started)setProgress({step:'failed',error:r.reason||'Could not start'});},
    cancel:()=>bridge()?.cancelModelsInstall(),
    remove:async()=>{const b=bridge();if(!b)return;setStatus(await b.removeModels());setProgress(null);}};
}

function InstallProgress({progress,onCancel}:{progress:Progress;onCancel:()=>void}){
  const overall=progress.steps?Math.min(1,((progress.stepIndex||1)-1+(progress.fraction||0))/progress.steps):0;
  return <div className="ai-progress" role="status" aria-live="polite">
    <div className="ai-progress-head"><strong>{progress.step==='starting'?'Preparing':progress.step}</strong><span>Step {Math.max(1,progress.stepIndex||1)} of {progress.steps||4}</span></div>
    <div className="ai-bar"><span style={{width:`${Math.round(overall*100)}%`}} /></div>
    <small>{progress.detail||' '}</small>
    <button type="button" className="btn" onClick={onCancel}>Cancel</button>
  </div>;
}

function FeatureList(){
  return <ul className="ai-features">{FEATURES.map(([icon,name,text])=><li key={name}><i className={`fas ${icon}`} aria-hidden="true" /><span><strong>{name}</strong><small>{text}</small></span></li>)}</ul>;
}

/* Modal: first launch (once) and whenever a feature needs the models. */
export function AiModelsPrompt(){
  const {status,progress,busy,install,cancel}=useModels();
  const [open,setOpen]=useState(false);
  const [feature,setFeature]=useState<string|null>(null);
  const panel=useRef<HTMLElement>(null);
  useDialogFocus(open,panel,()=>{if(!busy)close();});
  useEffect(()=>{const onNeed=(e:Event)=>{setFeature((e as CustomEvent).detail?.feature||null);setOpen(true);};window.addEventListener('wormez:models-needed',onNeed);return()=>window.removeEventListener('wormez:models-needed',onNeed);},[]);
  useEffect(()=>{if(!status||status.installed||!status.supported)return;let asked:string|null=null;try{asked=localStorage.getItem(PROMPT_KEY);}catch{}if(!asked&&!status.runtime){const t=setTimeout(()=>setOpen(true),1500);return()=>clearTimeout(t);}},[status]);
  useEffect(()=>{if(progress?.step==='done'&&open){const t=setTimeout(()=>setOpen(false),1600);return()=>clearTimeout(t);}},[progress,open]);
  function close(){try{localStorage.setItem(PROMPT_KEY,'asked');}catch{}setOpen(false);}
  if(!open||!status)return null;
  const done=progress?.step==='done',failed=progress?.step==='failed';
  return <div className="settings-scrim ai-scrim" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)close();}}>
    <section ref={panel} className="settings-modal ai-modal" role="dialog" aria-modal="true" aria-labelledby="aiModelsTitle">
      <header><strong id="aiModelsTitle">{done?'AI models are ready':feature?`${feature} needs the AI models`:'Turn on the AI helpers?'}</strong>{!busy&&<button type="button" className="settings-close" onClick={close} aria-label="Close"><i className="fas fa-times" aria-hidden="true" /></button>}</header>
      <div className="ai-body">
        {done?<p className="ai-done"><i className="fas fa-check-circle" aria-hidden="true" /> Installed. {feature?`Try ${feature} again.`:'Find Larva and dish detection are now available.'}</p>:<>
          <p>WormEZ works without them. Installing adds:</p>
          <FeatureList />
          {!status.supported?<p className="ai-note">AI models are not available for this computer.</p>:busy&&progress?<InstallProgress progress={progress} onCancel={cancel} />:<>
            {failed&&<p className="ai-error" role="alert"><i className="fas fa-exclamation-triangle" aria-hidden="true" /> {progress?.error}</p>}
            <p className="ai-note">One-time download of about {gb(status.estimatedBytes)}, which needs an internet connection and takes 5 to 15 minutes. After that everything runs on this computer, and videos are never uploaded.</p>
            <div className="ai-actions"><button type="button" className="btn" onClick={close}>Not now</button><button type="button" className="btn primary" onClick={install}><i className="fas fa-download" aria-hidden="true" /> {failed?'Try again':'Install AI models'}</button></div>
          </>}
        </>}
      </div>
    </section>
  </div>;
}

/* Settings > AI Models */
export function AiModelsSection(){
  const {status,progress,busy,install,cancel,remove}=useModels();
  if(!bridge())return <><h2>AI models</h2><p className="ai-note">AI models need the WormEZ desktop app.</p></>;
  if(!status)return <><h2>AI models</h2></>;
  const failed=progress?.step==='failed';
  return <>
    <h2>AI models</h2>
    <div className="settings-row"><div><strong>Status</strong><small>{status.installed?'Installed. Everything runs on this computer.':status.runtime?`Using the developer runtime (${status.runtime.replace('dev:','')}).`:'Not installed. WormEZ works without them.'}</small></div>
      <span className={`ai-pill ${status.installed||status.runtime?'ok':''}`}>{status.installed||status.runtime?'Ready':'Off'}</span></div>
    <FeatureList />
    {busy&&progress?<InstallProgress progress={progress} onCancel={cancel} />:<>
      {failed&&<p className="ai-error" role="alert"><i className="fas fa-exclamation-triangle" aria-hidden="true" /> {progress?.error}</p>}
      {status.installed?<div className="settings-row"><div><strong>Remove AI models</strong><small>Frees about {gb(status.estimatedBytes)}. You can install them again at any time.</small></div><button type="button" className="btn" onClick={remove}>Remove</button></div>
        :status.supported?<div className="settings-row"><div><strong>Install AI models</strong><small>One-time download of about {gb(status.estimatedBytes)}.</small></div><button type="button" className="btn primary" onClick={install}><i className="fas fa-download" aria-hidden="true" /> Install</button></div>
        :<p className="ai-note">AI models are not available for this computer.</p>}
    </>}
    {!status.postProcessor&&<p className="ai-error">This build is missing the model post-processor (wormez-post), so the models cannot be used.</p>}
  </>;
}
