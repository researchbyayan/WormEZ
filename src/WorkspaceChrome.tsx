import {helpFor} from './controlHelp';
import {createContext,useContext,useEffect,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {createPortal} from 'react-dom';

/* WormEZ 1.4.0 workspace: top bar with logo, ribbon tabs and Undo/Redo/Settings; Quick Tools on the
   left; the video in the middle; the Preview bar on the right; panel tabs below; status (left) and zoom (right)
   along the bottom.
   The controls are React. They never re-implement an action: each one clicks or sets the legacy element (by id)
   and mirrors its live state (disabled, pressed, hidden, text, value). The legacy elements stay in the page,
   hidden, so all handlers and enable rules in WormEZ.html keep working. Legacy panels are moved (not copied)
   into the panel tabs. */

type Snap={disabled:boolean;pressed:boolean;hidden:boolean;text:string;value:string;options:{value:string;label:string}[]};
const $=(id:string)=>document.getElementById(id);
function read(el:Element|null):Snap{
  const e=el as HTMLElement&{disabled?:boolean;value?:string}|null;
  if(!e)return {disabled:true,pressed:false,hidden:true,text:'',value:'',options:[]};
  const sel=e instanceof HTMLSelectElement?[...e.options].map(o=>({value:o.value,label:o.textContent||o.value})):[];
  return {disabled:!!e.disabled,pressed:e.getAttribute('aria-pressed')==='true'||e.classList.contains('pointer-mode'),hidden:e.hidden,text:(e.textContent||'').trim(),value:e.value??'',options:sel};
}
const editSel=(k:string)=>`button[data-edit="${k}"]`;
const IDS=['toggleHct','toggleOutline','toggleMask','fitFrame','autoZoom','pathwayBtn','zoomOut','zoomIn','zoomLevel','zoomReadout',
  'pointerPlaceAnchor','pointerConfirm','pointerCancel','pointerHint','findLarva','previousTimelineAnchor','nextTimelineAnchor','headBtn','centerBtn','tailBtn','approveHead','rejectHead',
  'scalePreset','scaleValue','scaleUnit','scaleMeasure','fpsIn','detectDish','confirmDish','rejectDish','undoRimPoint','markScale','selectReferenceArea','scaleValueLabel',
  'editSelectedAnchor','unavailableSelectedAnchor','deleteSelectedAnchor','selectedAnchorTitle','selectedAnchorMeta','selectedAnchorCard',
  'anchorReview','anchorReviewCount','anchorReviewText','acceptReviewAnchor','adjustReviewAnchor','unavailableReviewAnchor','previousReviewAnchor','nextReviewAnchor','finishAnchorReview','returnReviewAnchor',
  'markUnavailableStart','rescanClip','modelActivity','resetBtn','undoBtn','redoBtn','loadBtn','cameraBtn','liveBtn',
  'runBtn','pauseBtn','recoverGaps','connectGaps','reviewNextIssue','exportXlsx','exportPdf','exportPoints','exportBodyCsv',
  'videoQueue','prevVideo','nextVideo','videoPosition','runVideoBatch','stopVideoBatch','reviewNextVideo','exportVideoBatch',
  'analysisResults','bodyAnalysisResults','frameNum','frameTotal','fileLabel','viewNote','workspaceNotice','seedHint','calibHint','kfHint'];
type View={gaps:number;c:Record<string,Snap>;edit:Record<string,Snap>;pointer:string;pending:boolean;landmark:string|null;loaded:boolean;stage:string;hint:string};
function snapshot():View{
  const c:Record<string,Snap>={};for(const id of IDS)c[id]=read($(id));
  const edit:Record<string,Snap>={};for(const k of ['trim','split','crop','rotate','flip'])edit[k]=read(document.querySelector(editSel(k)));
  const s=(window.__wormez?.state||{}) as {pointerMode?:string;pendingAnchor?:unknown;landmarkMode?:string|null;loaded?:boolean;workspaceStage?:string};
  const hint=[...document.querySelectorAll('.hint-banner')].find(b=>!b.classList.contains('hide'))?.textContent?.trim()||'';
  return {gaps:gapCount(),c,edit,pointer:s.pointerMode||'navigate',pending:!!s.pendingAnchor,landmark:s.landmarkMode||null,loaded:!!s.loaded,stage:s.workspaceStage||'videos',hint};
}
function useLegacy():View{
  const [v,setV]=useState(snapshot);
  useEffect(()=>{let last='';const tick=()=>{const n=snapshot(),k=JSON.stringify(n);if(k!==last){last=k;setV(n);}};tick();const t=window.setInterval(tick,120);return()=>clearInterval(t);},[]);
  return v;
}
const click=(id:string)=>($(id) as HTMLButtonElement|null)?.click();
function setValue(id:string,value:string,events:string[]=['input','change']){const e=$(id) as HTMLInputElement|HTMLSelectElement|null;if(!e)return;e.value=value;for(const ev of events)e.dispatchEvent(new Event(ev,{bubbles:true}));}

function Btn({id,icon,label,v,onClick,big=false,title,keep,className=''}:{id:string;icon:string;label:string;v:View;onClick?:()=>void;big?:boolean;title?:string;keep?:string;className?:string}){
  const s=v.c[id];if(!s)return null;
  // keep: stays visible (disabled, with this reason) while the legacy control is hidden, so the ribbon never jumps.
  if(s.hidden&&!keep)return null;
  const off=s.hidden||s.disabled;
  return <button type="button" className={'rb'+(big?' rb-big':'')+(s.pressed&&!off?' on':'')+(className?' '+className:'')} disabled={off} aria-pressed={s.pressed||undefined} title={s.hidden?keep:(title||label)} onClick={onClick||(()=>click(id))}>{icon.startsWith('box:')?<b className="rb-letter" aria-hidden="true">{icon.slice(4)}</b>:<i className={'fas '+icon} aria-hidden="true"/>}<span>{label}</span></button>;
}
/* Word-style fitting: at full width every group shows in full. When the ribbon runs out of room, buttons first
   drop their labels (icons only, label in the tooltip), then groups fold from the right into one button that
   opens the group's contents. Maximizing the window brings everything back. */
const FitCtx=createContext<{folded:Set<string>}>({folded:new Set()});
/* File › History: every edit from opening the video to now, like Photoshop's History panel. Click a row to go back or forward to it. */
type Hist={undo:string[];redo:string[]};
const histApi=()=>(window as unknown as {__wormez?:{historyList?:()=>Hist;historyGo?:(n:number)=>void}}).__wormez;
const cap=(t:string)=>t.charAt(0).toUpperCase()+t.slice(1);
function HistoryButton({v}:{v:View}){
  const [open,setOpen]=useState(false),ref=useRef<HTMLDivElement>(null),h=open?histApi()?.historyList?.():null;
  useEffect(()=>{if(!open)return;const off=(e:MouseEvent)=>{if(!ref.current?.contains(e.target as Node))setOpen(false);};const key=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false);};document.addEventListener('mousedown',off);document.addEventListener('keydown',key);return()=>{document.removeEventListener('mousedown',off);document.removeEventListener('keydown',key);};},[open]);
  const go=(n:number)=>{if(n)histApi()?.historyGo?.(n);};
  return <div ref={ref} className="rb-history">
    <button type="button" className={'rb rb-big'+(open?' on':'')} aria-expanded={open} disabled={!v.loaded} title={v.loaded?'Show every edit since the video was opened':'Load a video first'} onClick={()=>setOpen(o=>!o)}><i className="fas fa-history" aria-hidden="true"/><span>History</span></button>
    {open&&h&&<div className="rb-pop rb-history-pop" role="dialog" aria-label="History"><h3>History</h3><ol>
      <li><button type="button" className={h.undo.length?'':'current'} onClick={()=>go(-h.undo.length)}><i className="fas fa-file-video" aria-hidden="true"/>Opened {v.c.fileLabel?.text||'video'}</button></li>
      {h.undo.map((l,i)=><li key={'u'+i}><button type="button" className={i===h.undo.length-1?'current':''} onClick={()=>go(i+1-h.undo.length)}>{cap(l)}</button></li>)}
      {h.redo.map((l,i)=><li key={'r'+i}><button type="button" className="undone" onClick={()=>go(i+1)}>{cap(l)}</button></li>)}
    </ol>{!h.undo.length&&!h.redo.length&&<p>No edits yet.</p>}</div>}
  </div>;
}
function Group({label,children}:{label:string;children:ReactNode}){
  const {folded}=useContext(FitCtx),[open,setOpen]=useState(false),ref=useRef<HTMLDivElement>(null),pop=useRef<HTMLDivElement>(null);
  // Keep the dropdown on screen: if it would run past the window's right edge, anchor it to the button's right side.
  useLayoutEffect(()=>{const el=pop.current;if(!open||!el)return;el.style.left='0';el.style.right='auto';if(el.getBoundingClientRect().right>window.innerWidth-8){el.style.left='auto';el.style.right='0';}},[open]);
  useEffect(()=>{if(!open)return;const off=(e:MouseEvent)=>{if(!ref.current?.contains(e.target as Node))setOpen(false);};const key=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false);};document.addEventListener('mousedown',off);document.addEventListener('keydown',key);return()=>{document.removeEventListener('mousedown',off);document.removeEventListener('keydown',key);};},[open]);
  if(folded.has(label))return <div ref={ref} className="rb-group rb-folded" role="group" aria-label={label} data-group={label}>
    <div className="rb-items"><button type="button" className={'rb'+(open?' on':'')} aria-expanded={open} onClick={()=>setOpen(o=>!o)}><i className="fas fa-chevron-down" aria-hidden="true"/><span>{label}</span></button></div><div className="rb-label">{label}</div>
    {open&&<div ref={pop} className="rb-pop" role="dialog" aria-label={label} onClick={e=>{if((e.target as HTMLElement).closest('button'))setOpen(false);}}><div className="rb-items">{children}</div></div>}</div>;
  return <div className="rb-group" role="group" aria-label={label} data-group={label}><div className="rb-items">{children}</div><div className="rb-label">{label}</div></div>;
}

const TABS=['File','View','Calibrate','Anchors','Analyze','Export'] as const;type Tab=typeof TABS[number];
const STAGE_TAB:Record<string,Tab>={videos:'File',setup:'Calibrate',fit:'Analyze',analyze:'Analyze',results:'Export'};

export type ChromeProps={brand:ReactNode;phrase:string;busy:boolean;stage:number;stageNames:string[];onStage:(index:number)=>void;onSettings:()=>void;onFolder:()=>void};


function TopBar({v,p}:{v:View;p:ChromeProps}){
  const [tab,setTab]=useState<Tab>(STAGE_TAB[v.stage]||'File');
  const body=useRef<HTMLDivElement>(null),[compact,setCompact]=useState(false),[folded,setFolded]=useState<Set<string>>(new Set()),[width,setWidth]=useState(0);
  useEffect(()=>{const el=body.current;if(!el)return;const ro=new ResizeObserver(()=>setWidth(el.clientWidth));ro.observe(el);return()=>ro.disconnect();},[]);
  // Start from the full ribbon whenever the width or tab changes, then step down until it fits.
  useLayoutEffect(()=>{setCompact(false);setFolded(new Set());},[width,tab]);
  useLayoutEffect(()=>{const el=body.current;if(!el||el.scrollWidth<=el.clientWidth+1)return;
    // Tuck whole groups (rightmost first) into dropdowns rather than squeezing labels into icons; the first group stays in full.
    const groups=[...el.querySelectorAll<HTMLElement>(':scope > .rb-group')].map(g=>g.dataset.group||'').filter(g=>g&&!folded.has(g));
    if(groups.length>1)setFolded(new Set([...folded,groups[groups.length-1]]));
  });
  // Follow the workflow only when a stage is reached for the first time (per video); afterwards the tab you
  // choose stays put.
  const seenStages=useRef(new Set<string>()),clipName=v.c.fileLabel?.text||'';
  useEffect(()=>{seenStages.current=new Set();},[clipName]);
  useEffect(()=>{if(seenStages.current.has(v.stage))return;seenStages.current.add(v.stage);setTab(STAGE_TAB[v.stage]||'File');},[v.stage,clipName]);
  const edit=(k:string)=>(document.querySelector(editSel(k)) as HTMLButtonElement|null)?.click();
  const EB=({k,icon,label}:{k:string;icon:string;label:string})=>{const s=v.edit[k];return <button type="button" className="rb" disabled={!s||s.disabled} onClick={()=>edit(k)} title={label}><i className={'fas '+icon} aria-hidden="true"/><span>{label}</span></button>;};
  const sel=(id:string,label:string)=>{const s=v.c[id];if(!s||s.hidden)return null;return <label className="rb-field"><span>{label}</span><select value={s.value} disabled={s.disabled} onChange={e=>setValue(id,e.target.value,['change','input'])}>{s.options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select></label>;};
  const num=(id:string,label:string,events?:string[])=>{const s=v.c[id];if(!s||s.hidden)return null;return <label className="rb-field"><span>{label}</span><input type="number" defaultValue={s.value} key={s.value} disabled={s.disabled} onBlur={e=>{if(e.target.value!==s.value)setValue(id,e.target.value,events);}} onKeyDown={e=>{if(e.key==='Enter')(e.target as HTMLInputElement).blur();}} /></label>;};
  const file=v.c.fileLabel?.text||'';
  const review=v.c.anchorReview&&!v.c.anchorReview.hidden;
  const selected=v.c.selectedAnchorCard&&!v.c.selectedAnchorCard.hidden;
  return <header className="rx-top">
    <div className="rx-title">{file&&file!=='No clip loaded'?file:'WormEZ'}</div>
    <div className="app-identity rx-brand">{p.brand}<span className="app-tagline">Larval motion analysis</span></div>
    <div className="rx-bar">
      <div className="rb-tabs" role="tablist">{TABS.map(t=><button key={t} type="button" role="tab" aria-selected={tab===t} className={tab===t?'sel':''} onClick={()=>setTab(t)}>{t}</button>)}</div>
      <div className="rx-actions">
        <button type="button" className="top-icon" aria-label="Undo" title={$('undoBtn')?.title||'Undo'} disabled={v.c.undoBtn?.disabled} onClick={()=>click('undoBtn')}><i className="fas fa-undo" aria-hidden="true"/></button>
        <button type="button" className="top-icon" aria-label="Redo" title={$('redoBtn')?.title||'Redo'} disabled={v.c.redoBtn?.disabled} onClick={()=>click('redoBtn')}><i className="fas fa-redo" aria-hidden="true"/></button>
        <button type="button" className="top-icon" aria-label="Settings" title="Settings" onClick={p.onSettings}><i className="fas fa-cog" aria-hidden="true"/></button>
      </div>
    </div>
    <FitCtx.Provider value={{folded}}><div ref={body} className={'ribbon rb-body'+(compact?' rb-compact':'')} role="tabpanel" aria-label={tab}>
      {tab==='File'&&<><Group label="Open"><button type="button" className="rb rb-big" onClick={()=>click('loadBtn')}><i className="fas fa-file-video" aria-hidden="true"/><span>Load Video</span></button><button type="button" className="rb rb-big" onClick={p.onFolder}><i className="fas fa-folder-open" aria-hidden="true"/><span>Load Folder</span></button><button type="button" className="rb rb-big" onClick={()=>click('cameraBtn')}><i className="fas fa-video" aria-hidden="true"/><span>Use Camera</span></button><button type="button" className="rb rb-big" onClick={()=>click('liveBtn')}><i className="fas fa-satellite-dish" aria-hidden="true"/><span>Live Tracking</span></button></Group>
        <Group label="Prepare Video"><EB k="trim" icon="fa-cut" label="Trim"/><EB k="split" icon="fa-columns" label="Split"/><EB k="crop" icon="fa-crop-alt" label="Crop"/><EB k="rotate" icon="fa-redo" label="Rotate"/><EB k="flip" icon="fa-arrows-alt-h" label="Flip"/></Group>
        <Group label="Clip"><Btn v={v} id="resetBtn" icon="fa-eraser" label="Reset Clip"/></Group><Group label="History"><HistoryButton v={v}/></Group>
        {!v.c.videoQueue?.hidden&&<Group label={'Folder'+(v.c.videoPosition?.text?' · '+v.c.videoPosition.text.split(' · ')[0]:'')}><Btn v={v} id="prevVideo" icon="fa-chevron-left" label="Previous Video"/><Btn v={v} id="nextVideo" icon="fa-chevron-right" label="Next Video"/><Btn v={v} id="reviewNextVideo" icon="fa-forward" label="Next to Review"/></Group>}
        {!v.c.videoQueue?.hidden&&<Group label="Batch"><Btn v={v} id="runVideoBatch" icon="fa-play" label="Run Batch"/><Btn v={v} id="stopVideoBatch" icon="fa-stop" label="Stop Batch"/></Group>}</>}
      {tab==='View'&&<><Group label="Overlays"><Btn v={v} id="toggleHct" icon="fa-dot-circle" label="H/C/T"/><Btn v={v} id="toggleOutline" icon="fa-bezier-curve" label="Outline"/><Btn v={v} id="toggleMask" icon="fa-adjust" label="Mask Preview"/></Group>
        <Group label="Framing"><Btn v={v} id="fitFrame" icon="fa-expand" label="Fit Frame"/><Btn v={v} id="autoZoom" icon="fa-magic" label="Auto-Zoom"/><Btn v={v} id="pathwayBtn" icon="fa-route" label="Pathway"/></Group><Group label="Anchor Check"><AnchorCheck v={v}/></Group></>}
      {tab==='Calibrate'&&<><Group label="Reference">{sel('scalePreset','Reference')}{num('scaleValue',v.c.scaleValueLabel?.text||'Known size')}{sel('scaleUnit','Unit')}{sel('scaleMeasure','Measure')}</Group>
        <Group label="Petri Dish"><Btn v={v} id="detectDish" icon="fa-search" label="Detect Dish" keep="Choose Petri dish as the reference first"/><Btn v={v} id="markScale" icon="fa-circle-notch" label={v.c.markScale?.hidden?'Mark Dish Rim':v.c.markScale?.text||'Mark Dish Rim'} keep="Choose Petri dish as the reference first"/>
          <Btn v={v} id="undoRimPoint" icon="fa-undo" label="Undo Point"/><Btn v={v} id="confirmDish" icon="fa-check" label="Confirm Rim"/><Btn v={v} id="rejectDish" icon="fa-times" label="Discard"/></Group>
        <Group label="Custom Shape"><Btn v={v} id="selectReferenceArea" icon="fa-draw-polygon" label="Reference Area" keep="Choose Custom shape as the reference first"/></Group>
        <Group label="Timing">{num('fpsIn','Frame rate (fps)',['change'])}</Group></>}
      {tab==='Anchors'&&<><Group label="Place"><Btn v={v} id="pointerPlaceAnchor" icon="fa-map-marker-alt" label="Place Anchor"/><Btn v={v} id="findLarva" icon="fa-crosshairs" label="Find Larva"/><Btn v={v} id="previousTimelineAnchor" icon="fa-chevron-left" label="Previous"/><Btn v={v} id="nextTimelineAnchor" icon="fa-chevron-right" label="Next"/></Group>
        <Group label="Selected Anchor"><Btn v={v} id="editSelectedAnchor" icon="fa-crosshairs" label="Fix Position" keep="Select an anchor first"/><Btn v={v} id="unavailableSelectedAnchor" icon="fa-eye-slash" label="Larva Not Found" keep="Select an anchor first"/><Btn v={v} id="deleteSelectedAnchor" icon="fa-trash-alt" label="Delete" keep={selected?'The first and last anchors cannot be deleted':'Select an anchor first'}/></Group>
        <Group label="Review Suggestions"><Btn v={v} id="previousReviewAnchor" icon="fa-arrow-left" label="Back" keep={review?undefined:'Shown while reviewing suggestions'}/><Btn v={v} id="nextReviewAnchor" icon="fa-arrow-right" label="Next" keep={review?undefined:'Shown while reviewing suggestions'}/><Btn v={v} id="returnReviewAnchor" icon="fa-location-arrow" label="Go to Suggestion"/><Btn v={v} id="finishAnchorReview" icon="fa-flag-checkered" label="Finish Review"/></Group>
        <Group label="Frames"><Btn v={v} id="markUnavailableStart" icon="fa-ban" label={v.c.markUnavailableStart?.text||'Mark Unavailable'}/><Btn v={v} id="rescanClip" icon="fa-sync" label="Rescan Clip" keep="Load a clip first"/></Group>
        <Group label="Body Points"><Btn v={v} id="headBtn" icon="box:H" label="Edit Head" className="hct-h"/><Btn v={v} id="centerBtn" icon="box:C" label="Edit Center" className="hct-c"/><Btn v={v} id="tailBtn" icon="box:T" label="Edit Tail" className="hct-t"/><Btn v={v} id="approveHead" icon="fa-check" label="Approve Head"/><Btn v={v} id="rejectHead" icon="fa-exchange-alt" label="Other End"/></Group></>}
      {tab==='Analyze'&&<><Group label="Run"><RunControls v={v}/></Group>
        <Group label={'Gaps'+(v.gaps?` · ${v.gaps}`:'')}><GapChoice v={v}/></Group>
        <Group label="Review"><Btn v={v} id="reviewNextIssue" icon="fa-flag" label="Next Issue" keep="Available when tracked frames need review"/></Group></>}
      {tab==='Export'&&<><Group label="Movement"><Btn v={v} id="exportXlsx" icon="fa-file-excel" label="Excel"/><Btn v={v} id="exportPdf" icon="fa-file-pdf" label="PDF Report"/><Btn v={v} id="exportPoints" icon="fa-file-csv" label="Points CSV"/></Group>
        <Group label="Body">{v.c.bodyAnalysisResults&&!v.c.bodyAnalysisResults.hidden?<Btn v={v} id="exportBodyCsv" icon="fa-file-csv" label="Body CSV"/>:<button type="button" className="rb" disabled title="Available after body analysis"><i className="fas fa-file-csv" aria-hidden="true"/><span>Body CSV</span></button>}</Group>
        {!v.c.videoQueue?.hidden&&<Group label="Batch"><Btn v={v} id="exportVideoBatch" icon="fa-file-archive" label="Results ZIP"/></Group>}</>}
    </div></FitCtx.Provider>
  </header>;
}

/* Quick Tools: shortcuts to the most-used ribbon buttons, plus the message box ("what to do now"). */
/* One source for "what to do now": the Quick Tools message box and View › Anchor Check show the same thing.
   labels=true gives ribbon-style buttons with words. */
function anchorMessage(v:View,labels:boolean){
  const B=(id:string,icon:string,label:string,primary=false,title=label)=>labels
    ?<button key={id} type="button" className={'rb'+(primary?' rb-primary':'')} disabled={v.c[id]?.disabled} title={title} onClick={()=>click(id)}><i className={'fas '+icon} aria-hidden="true"/><span>{label}</span></button>
    :<button key={id} type="button" className={'btn pill'+(primary?' primary':'')} disabled={v.c[id]?.disabled} aria-label={label} title={title} onClick={()=>click(id)}><i className={'fas '+icon} aria-hidden="true"/></button>;
  const review=v.c.anchorReview&&!v.c.anchorReview.hidden,selected=v.c.selectedAnchorCard&&!v.c.selectedAnchorCard.hidden,frame=v.c.frameNum?.text;
  let title='',text='',actions:ReactNode=null;
  if(v.pending){title='Pending Anchor';text=(frame?`Frame ${frame}. `:'')+'Save this position or cancel.';
    actions=<>{B('pointerConfirm','fa-check','Save',true,'Save (Enter)')}{B('pointerCancel','fa-times','Cancel',false,'Cancel (Esc)')}</>;}
  else if(review){title=v.c.anchorReviewCount?.text||'Review Suggestion';text=v.c.anchorReviewText?.text||'';
    actions=<>{B('acceptReviewAnchor','fa-check','Correct',true)}{B('adjustReviewAnchor','fa-crosshairs','Fix')}{B('unavailableReviewAnchor','fa-eye-slash','Unavailable',false,'Larva unavailable')}</>;}
  else if(selected){title=v.c.selectedAnchorTitle?.text||'Selected Anchor';text=v.c.selectedAnchorMeta?.text||'';}
  else{text=v.hint||(v.loaded?v.c.pointerHint?.text||'':'Load a video to begin.');}
  return {title,text,actions};
}
function AnchorCheck({v}:{v:View}){const {title,text,actions}=anchorMessage(v,true);
  return <><div className={'rb-message'+(actions?' needs':'')} role="status">{title&&<strong>{title}</strong>}<p>{text||'Nothing to review.'}</p></div>{actions}</>;}
/* Analyze › Run: round black buttons that follow the analysis state (start → stop + pause → stop + resume → re-analyze). */
function Disc({icon,label,onClick,disabled,title}:{icon:string;label:string;onClick:()=>void;disabled?:boolean;title?:string}){
  return <button type="button" className="rb rb-big rb-disc-btn" disabled={disabled} title={title||label} onClick={onClick}><span className="rb-disc"><i className={'fas '+icon} aria-hidden="true"/></span><span>{label}</span></button>;
}
function RunControls({v}:{v:View}){
  const run=v.c.runBtn,pause=v.c.pauseBtn,running=/^stop/i.test(run?.text||''),paused=/resume/i.test(pause?.text||'');
  if(!running)return <Disc icon="fa-play" label={/re-?analy/i.test(run?.text||'')?'Re-analyze':'Start Analysis'} disabled={run?.disabled} title={run?.disabled?'Load a clip and approve its first and last anchors':undefined} onClick={()=>click('runBtn')}/>;
  return <><Disc icon="fa-stop" label="Stop" disabled={run?.disabled} onClick={()=>click('runBtn')}/><Disc icon={paused?'fa-play':'fa-pause'} label={paused?'Resume':'Pause'} disabled={pause?.disabled} onClick={()=>click('pauseBtn')}/></>;
}
/* Analyze › Gaps: pick Recover or Connect, read what it does, then Apply. Nothing runs until Apply. */
const gapCount=()=>{try{const w=window as unknown as {__wormez?:{state:{track:unknown[]}};WormTracker?:{intervals:(t:unknown[])=>unknown[]}};return w.__wormez&&w.WormTracker?w.WormTracker.intervals(w.__wormez.state.track).length:0;}catch{return 0;}};
function GapChoice({v}:{v:View}){
  const [choice,setChoice]=useState<'recoverGaps'|'connectGaps'|null>(null),rec=v.c.recoverGaps,con=v.c.connectGaps,n=v.gaps;
  const opts=[{id:'recoverGaps' as const,icon:'fa-search',label:'Recover Gaps',s:rec,tip:'The motion model re-checks each gap and fills in only what it can verify.'},{id:'connectGaps' as const,icon:'fa-link',label:'Connect Gaps',s:con,tip:'Joins the remaining gaps with straight-line estimates. Estimates are excluded from verified totals.'}];
  const available=(s:Snap|undefined)=>n>0&&!!s&&!s.disabled&&!s.hidden;
  const sel=opts.find(o=>o.id===choice&&available(o.s));
  useEffect(()=>{if(choice&&!sel)setChoice(null);},[choice,sel]);
  return <><div className="rb-choice" role="radiogroup" aria-label="Gap handling">{opts.map(o=><button key={o.id} type="button" role="radio" aria-checked={choice===o.id} className={'rb'+(sel?.id===o.id?' on':'')} disabled={!available(o.s)} title={o.s?.disabled?(o.id==='recoverGaps'?'Available after analysis when gaps remain':'Gaps are already connected'):o.tip} onClick={()=>setChoice(o.id)}><i className={'fas '+o.icon} aria-hidden="true"/><span>{o.label}</span></button>)}</div>
    <div className="rb-message rb-gap-note">{sel?<><strong>{sel.label}{n?` · ${n} gap${n===1?'':'s'}`:''}</strong><p>{sel.tip}</p></>:<p>{n?`${n} gap${n===1?'':'s'} in the track. Choose how to handle them, then Apply.`:'No gaps to handle.'}</p>}</div>
    <Disc icon="fa-check" label="Apply" disabled={!sel} onClick={()=>{if(sel){click(sel.id);setChoice(null);}}}/></>;
}
function QuickTools({v}:{v:View}){
  const q=(id:string,icon:string|null,label:string)=>{const s=v.c[id];if(!s||s.hidden)return null;return <button key={id} type="button" className={'btn ghost qt'+(s.pressed&&!s.disabled?' on':'')} disabled={s.disabled} aria-pressed={s.pressed||undefined} onClick={()=>click(id)}>{icon&&<i className={'fas '+icon} aria-hidden="true"/>}<span>{label}</span></button>;};
  const {title,text,actions}=anchorMessage(v,false);
  return <nav className="rx-quick-inner" aria-label="Quick tools">
    <div className="qt-group qt-overlays"><h3>Overlays</h3>{q('toggleHct',null,'H/C/T')}{q('toggleOutline',null,'Outline')}{q('toggleMask',null,'Mask preview')}</div>
    <div className="qt-group"><h3>View</h3>{q('fitFrame','fa-expand','Fit frame')}{q('autoZoom','fa-magic','Auto-Zoom')}{q('pathwayBtn','fa-route','Pathway')}</div>
    <div className="qt-group"><h3>Anchors</h3>{(()=>{const s=v.c.pointerPlaceAnchor;return s&&!s.hidden?<button type="button" className={'btn ghost qt'+(s.pressed?' on':'')} disabled={s.disabled} aria-pressed={s.pressed||undefined} onClick={()=>click('pointerPlaceAnchor')}><span className="anchor-symbol" aria-hidden="true"/><span>Place anchor</span></button>:null;})()}{q('findLarva','fa-crosshairs','Find larva')}
      <div className="qt-pair"><button type="button" className="qt-chev" aria-label="Previous Anchor" title="Previous Anchor" disabled={v.c.previousTimelineAnchor?.disabled} onClick={()=>click('previousTimelineAnchor')}><i className="fas fa-chevron-left" aria-hidden="true"/></button><button type="button" className="qt-chev" aria-label="Next Anchor" title="Next Anchor" disabled={v.c.nextTimelineAnchor?.disabled} onClick={()=>click('nextTimelineAnchor')}><i className="fas fa-chevron-right" aria-hidden="true"/></button></div></div>
    <div className={'qt-message'+(actions?' needs':'')} role="status" aria-live="polite">{title&&<strong>{title}</strong>}<p>{text}</p>{actions&&<div className="qm-actions">{actions}</div>}</div>
  </nav>;
}

const STAGE_ICONS=['file-video','sliders-h','chart-line','file-export'];
function useHoverHelp(){
  const [h,setH]=useState<{label:string;what:string;how:string}|null>(null);
  useEffect(()=>{
    let t:number|undefined;
    const over=(e:MouseEvent)=>{
      const el=(e.target as HTMLElement)?.closest?.('button,[role="tab"],[role="radio"],label,select,input[type="range"]') as HTMLElement|null;
      if(!el||el.closest('.rx-preview')||el.closest('.settings-panel,.modal'))return;
      const raw=(el.getAttribute('aria-label')||el.querySelector('span:not(.rb-disc):not([aria-hidden])')?.textContent||el.textContent||'').trim().split('\n')[0].replace(/\s*[■▶❚]+\s*/g,' ').trim();
      if(!raw)return;
      const known=helpFor(raw),title=el.getAttribute('title')||'';
      const what=known?.[0]||(title&&title!==raw?title:''),how=known?.[1]||'';
      if(!what)return;
      clearTimeout(t);setH({label:raw,what,how});
    };
    const out=(e:MouseEvent)=>{if(!(e.relatedTarget as HTMLElement)?.closest?.('button,[role="tab"],[role="radio"],label,select,input'))t=window.setTimeout(()=>setH(null),900);};
    document.addEventListener('mouseover',over);document.addEventListener('mouseout',out);
    return()=>{document.removeEventListener('mouseover',over);document.removeEventListener('mouseout',out);clearTimeout(t);};
  },[]);
  return h;
}
function PreviewBar({p}:{p:ChromeProps}){
  const h=useHoverHelp();
  return <aside className="rx-preview-inner" aria-label="Preview">
    <h3 className="rx-preview-head">Workflow</h3>
    <ol className="stage-list rx-flow">{p.stageNames.map((name,i)=><li key={name} className={(i===p.stage?'active':i<p.stage?'complete':'')+(i===p.stage&&p.busy?' busy':'')}>
      <button className="stage-trigger" type="button" aria-label={name} aria-current={i===p.stage?'step':undefined} onClick={()=>p.onStage(i)}><span className="stage-symbol" aria-hidden="true"><i className={'fas fa-'+STAGE_ICONS[i]}/></span><span className="stage-name">{name}</span></button></li>)}</ol>
    <div className={'rx-help'+(h?' on':'')} aria-live="polite">{h?<><h4>{h.label}</h4><p>{h.what}</p>{h.how&&<p className="rx-help-how">{h.how}</p>}</>:<p className="rx-help-idle">Point at any control to see what it does and how to use it.</p>}</div>
    <div className="rx-detail-host" />
  </aside>;
}

/* Panels below the video, one tab at a time. Each legacy panel is moved into the panel area and tagged with its tab. */
const PANEL_TABS=[
  {key:'setup',label:'Setup',ids:['setupPanel','scalePane']},
  {key:'anchors',label:'Anchors',ids:['anchorsPane']},
  {key:'hct',label:'Head · Center · Tail',ids:['headPane']},
  {key:'verify',label:'Verification',ids:['verificationPane','measurementSetup']},
  {key:'results',label:'Results',ids:['analysisResults','displacementResult']},
  {key:'body',label:'Body',ids:['bodyAnalysisResults']},
  {key:'batch',label:'Batch',ids:['videoQueue']}
] as const;
const STAGE_PANEL:Record<string,string>={videos:'setup',setup:'setup',fit:'verify',analyze:'verify',results:'results'};
function PanelTabs({v}:{v:View}){
  const [tab,setTab]=useState(STAGE_PANEL[v.stage]||'setup');
  useEffect(()=>{setTab(STAGE_PANEL[v.stage]||'setup');},[v.stage]);
  useEffect(()=>{document.documentElement.dataset.panelTab=tab;},[tab]);
  const has=(k:string)=>k==='results'?!v.c.analysisResults?.hidden:k==='body'?!!v.c.bodyAnalysisResults&&!v.c.bodyAnalysisResults.hidden:k==='batch'?!v.c.videoQueue?.hidden:k==='setup'||v.loaded;
  return <div className="rb-tabs rx-tabs" role="tablist" aria-label="Panels">{PANEL_TABS.map(t=><button key={t.key} type="button" role="tab" aria-selected={tab===t.key} className={tab===t.key?'sel':''} disabled={!has(t.key)} onClick={()=>setTab(t.key)}>{t.label}</button>)}</div>;
}

function StatusBar({v,p}:{v:View;p:ChromeProps}){
  const notice=v.c.workspaceNotice?.text||v.c.viewNote?.text||'',model=p.busy?v.c.modelActivity?.text||'':'';
  const z=v.c.zoomLevel;
  return <footer className="status-bar rx-status">
    <div className="sb-msg rx-status-left" role="status" aria-live="polite"><span>{p.phrase||(v.loaded?'Ready.':'Load a video to begin.')}</span>{p.busy&&<span className="working-dots" aria-hidden="true"><i>.</i><i>.</i><i>.</i></span>}{model&&<b className="sb-model">{model}</b>}{notice&&<em className="sb-notice">{notice}</em>}</div>
    <div className="rb-zoom rx-zoom"><button type="button" className="rb-icon" aria-label="Zoom out" disabled={!v.loaded||v.c.zoomOut?.disabled} onClick={()=>click('zoomOut')}><i className="fas fa-minus" aria-hidden="true"/></button>
      <input type="range" min={1} max={16} step="any" aria-label="Zoom" value={z?.value||'1'} disabled={!v.loaded||z?.disabled} onChange={e=>setValue('zoomLevel',e.target.value,['input'])}/>
      <button type="button" className="rb-icon" aria-label="Zoom in" disabled={!v.loaded||v.c.zoomIn?.disabled} onClick={()=>click('zoomIn')}><i className="fas fa-plus" aria-hidden="true"/></button><output>{v.c.zoomReadout?.text||'100%'}</output></div>
  </footer>;
}

/* Build the shell once the legacy page and its runtime panels exist, then move the legacy pieces into it. */
type Mounts={top:HTMLElement;quick:HTMLElement;preview:HTMLElement;tabs:HTMLElement;status:HTMLElement};
function useMounts(){
  const [m,setM]=useState<Mounts|null>(null);
  useEffect(()=>{
    let t=0;const make=()=>{
      const workspace=document.querySelector('.workspace'),stage=document.querySelector('.panel.stage');
      if(!workspace||!stage||!$('measurementSetup')||!$('bodyAnalysisResults')||!$('videoQueue')||!document.querySelector('.video-edit-tools')){t=window.setTimeout(make,80);return;}
      const el=(cls:string)=>{const e=document.createElement('div');e.className=cls;return e;};
      const shell=el('rx-shell'),row=el('rx-row'),quick=el('rx-quick'),center=el('rx-center'),preview=el('rx-preview'),panels=el('rx-panels'),tabs=el('rx-tabs-host'),body=el('rx-panel-body');
      const top=el('rx-top-host'),status=el('rx-status-host');
      workspace.before(shell);shell.append(row,panels);row.append(quick,center,preview);center.append(stage);panels.append(tabs,body);
      document.body.prepend(top);document.body.append(status);
      for(const tb of PANEL_TABS)for(const id of tb.ids){const e=$(id);if(e){e.dataset.rxTab=tb.key;body.append(e);}}
      document.documentElement.classList.add('ribbon-ui');
      setM({top,quick,preview,tabs,status});
      // The magnified head/center/tail view lives in the Preview bar.
      requestAnimationFrame(()=>{const d=$('detailCanvas'),host=preview.querySelector('.rx-detail-host');if(d&&host)host.append(d);});
    };
    make();return()=>clearTimeout(t);
  },[]);
  return m;
}
export function WorkspaceChrome(p:ChromeProps){
  const v=useLegacy(),m=useMounts();
  if(!m)return null;
  return <>{createPortal(<TopBar v={v} p={p}/>,m.top)}{createPortal(<QuickTools v={v}/>,m.quick)}{createPortal(<PreviewBar p={p}/>,m.preview)}{createPortal(<PanelTabs v={v}/>,m.tabs)}{createPortal(<StatusBar v={v} p={p}/>,m.status)}</>;
}
