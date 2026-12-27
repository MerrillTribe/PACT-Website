import React,{useEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {collection,doc,query,where,runTransaction,serverTimestamp} from 'firebase/firestore';
import {auth,db} from '../lib/pactFirebase';
import {sharedSnapshot} from '../lib/pactSharedSnapshot';
import {districtName,DISTRICT_NAMES} from '../lib/pactDistricts';
import {categories,supportsRemoteHead,speakerMicTarget,blankEquipment,normalizeEquipment,equipmentError,equipmentName,linkedEquipment,suggestedCapabilities,mergeConfirmedCapabilities} from './equipmentModel.mjs';
import './MemberEquipment.css';
import './EquipmentEditorDialog.css';
import {syncEquipmentRadioParts} from './systemRemoteHeads.mjs';
import {useInventoryReviews,reviewLabel} from './InventoryReview';

export function useEquipment(memberId,team=false){
 const [state,setState]=useState({ready:false,error:'',rows:[]});
 useEffect(()=>{
  setState({ready:false,error:'',rows:[]});
  if(!db||(!memberId&&!team))return;
  const ref=collection(db,'memberEquipment');
  return sharedSnapshot(team?ref:query(ref,where('memberId','==',memberId)),s=>{
    if(s.metadata.fromCache||s.metadata.hasPendingWrites)return;
    setState({ready:true,error:'',rows:s.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>equipmentName(a).localeCompare(equipmentName(b)))});
  },err=>setState({ready:false,error:err.message,rows:[]}));
 },[memberId,team]);
 return state;
}
function LinkedLabels({ids,options,confirmed}){
 const names=options.filter(([id])=>ids?.includes(id));
 return names.length?<div className="pact-equipment-chips">{names.map(([id,label])=><span key={id} title={confirmed?.includes(id)?'Reported capability':'Equipment association only'}>{label}{confirmed&&!confirmed.includes(id)&&<small> · not selected</small>}</span>)}</div>:<span className="pact-equipment-muted">None linked</span>;
}
function Availability({value}){return <span className={'pact-equipment-availability'+(value?' pact-equipment-available':'')}>{value?'Available':'Not available'}</span>;}
export function EquipmentEditorDialog({title,busy,onClose,children}){
 const ref=useRef(null),hostRef=useRef(null),heading=React.useId();
 useEffect(()=>{
  const dialog=ref.current,host=hostRef.current,previous=document.activeElement;
  if(!dialog||!host)return;
  const overflow=document.body.style.overflow;
  document.body.style.overflow='hidden';
  try{
   if(typeof dialog.showModal!=='function')throw new Error('Modal API unavailable');
   dialog.showModal();
  }catch(_){
   // Fallback for browsers that cannot enter the native modal top layer.
   host.classList.add('pact-equipment-modal-fallback');
   dialog.setAttribute('open','');
   dialog.focus({preventScroll:true});
  }
  return ()=>{
   if(dialog.open&&typeof dialog.close==='function')dialog.close();
   document.body.style.overflow=overflow;
   if(previous?.isConnected)requestAnimationFrame(()=>{if(previous.isConnected)previous.focus?.({preventScroll:true});});
  };
 },[]);
 function keyDown(e){
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(!busy)onClose();return;}
  if(e.key!=='Tab')return;
  const items=[...ref.current.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,a[href],[tabindex="0"]')].filter(el=>!el.matches(':disabled')&&el.getClientRects().length);
  const first=items[0],last=items[items.length-1];
  if(!first){e.preventDefault();return;}
  if(e.shiftKey&&(document.activeElement===first||document.activeElement===ref.current)){e.preventDefault();last.focus();}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
 }
 if(typeof document==='undefined')return null;
 return createPortal(<div ref={hostRef} className="pact-equipment-modal-portal">
  <dialog ref={ref} className="pact-inventory-editor-dialog pact-inventory-editor-v2" aria-labelledby={heading} aria-modal="true" onKeyDown={keyDown} onCancel={e=>{e.preventDefault();if(!busy)onClose();}} tabIndex={-1}>
   <header className="pact-inventory-editor-heading"><h3 id={heading}>{title}</h3><button type="button" className="button button--secondary button--sm" aria-label="Close equipment editor" disabled={busy} onClick={onClose}>×</button></header>
   {children}
  </dialog>
 </div>,document.body);
}
// Read every affected document before any transaction writes. Do not replace
// whole system records or change ownership, inventory counts or unrelated links.
export async function planLinkedRadioUpdates(tx,systems,memberId,id,data,previousRow){
 if(!id||![data.hasRemoteHead,data.hasSpeakerMic,previousRow?.hasRemoteHead,previousRow?.hasSpeakerMic].some(v=>v===true))return {updates:[],skipped:0};
 if(!systems?.ready||systems.error)throw new Error('Wait for linked systems to load, then try again.');
 const updates=[];let skipped=0;
 for(const system of (systems.rows||[]).filter(s=>s.memberId===memberId&&Object.hasOwn(s.components||{},id))){
  const ref=doc(db,'memberSystems',system.id),snap=await tx.get(ref);
  if(!snap.exists())continue;
  const current=snap.data();
  if(current.memberId!==memberId)throw new Error('System ownership changed. Reopen the editor.');
  const result=syncEquipmentRadioParts(current,id,data,previousRow);
  if(result.issue)throw new Error((current.name||'Linked system')+': '+result.issue);
  if(result.skipped)skipped++;
  if(result.changed){
   const {remoteHeads,connections,diagramPositions}=result.system;
   updates.push({ref,data:{remoteHeads,connections,diagramPositions}});
  }
 }
 return {updates,skipped};
}
export function radioSyncNotice(plan){
 return (plan.updates.length?' Updated '+plan.updates.length+' linked system'+(plan.updates.length===1?'':'s')+'.':'')+
  (plan.skipped?' Accessories were not added to '+plan.skipped+' system'+(plan.skipped===1?'':'s')+' using more than one of this radio.':'');
}
export function EquipmentForm({draft,setDraft,groups,selected,busy,error,onSave,onCancel,saveLabel='Save Equipment',canConfirm=false}){
 const category=categories[draft.category];
 const options=groups.flatMap(([,items])=>items);
 const suggestions=suggestedCapabilities(draft,options);
 const linked=options.filter(([id])=>draft.capabilities.includes(id));
 const newLinks=linked.filter(([id])=>!selected.includes(id));
 function change(k,v){setDraft(old=>{const next={...old,[k]:v,...(k==='category'?{type:categories[v].types[0]}:{}),...(['category','type','capabilities'].includes(k)?{confirmLinked:false}:{})};if(!supportsRemoteHead(next.category,next.type))next.hasRemoteHead=false;if(next.category!=='radio')next.hasSpeakerMic=false;return next;});}
 function toggle(id){change('capabilities',draft.capabilities.includes(id)?draft.capabilities.filter(x=>x!==id):[...draft.capabilities,id]);}
 return <form onSubmit={onSave} className="pact-equipment-form">
  <h3>{draft.id?'Edit equipment':'Add equipment'}</h3>
  <fieldset disabled={busy} className="pact-equipment-fields">
   <label>Category<select value={draft.category} onChange={e=>change('category',e.target.value)}>{Object.entries(categories).map(([id,c])=><option key={id} value={id}>{c.label}</option>)}</select></label>
   <label>Equipment type<select value={draft.type} onChange={e=>change('type',e.target.value)}>{category.types.map(v=><option key={v}>{v}</option>)}</select></label>
   <label>Manufacturer<input maxLength={100} placeholder="e.g., Digirig" value={draft.manufacturer} onChange={e=>change('manufacturer',e.target.value)}/></label>
   <label>Model / equipment name<input maxLength={120} placeholder="e.g., Mobile" value={draft.model} onChange={e=>change('model',e.target.value)}/></label>
   <label>Quantity<input type="number" min="1" max="99" required value={draft.quantity} onChange={e=>change('quantity',e.target.value)}/></label>
   <label className="pact-equipment-check"><input type="checkbox" checked={draft.available} onChange={e=>change('available',e.target.checked)}/>Available for deployment</label>
  </fieldset>
  {/* Radio accessory defaults */}
  {draft.category==='radio'&&<fieldset disabled={busy} className="pact-equipment-fields">
   {supportsRemoteHead(draft.category,draft.type)&&<label className="pact-equipment-check"><input type="checkbox" checked={draft.hasRemoteHead===true} onChange={e=>change('hasRemoteHead',e.target.checked)}/>Remote control head</label>}
   <label className="pact-equipment-check"><input type="checkbox" checked={draft.hasSpeakerMic===true} onChange={e=>change('hasSpeakerMic',e.target.checked)}/>Speaker / microphone</label>
   {supportsRemoteHead(draft.category,draft.type)&&draft.hasRemoteHead===true&&draft.hasSpeakerMic===true&&<label className="pact-equipment-wide">Microphone connection<select value={speakerMicTarget(draft)} onChange={e=>change('speakerMicTarget',e.target.value)}><option value="head">Remote control head</option><option value="body">Radio body</option></select></label>}
   <small className="pact-equipment-wide">Saving adds selected accessories to linked systems. Changing the microphone connection moves its audio link. Clearing a previously selected accessory removes it and its connections.</small>
  </fieldset>}
  {suggestions.length>0&&<div className="pact-quick-suggestions"><strong>Suggested equipment capabilities</strong>
   <small>Select only the capabilities this equipment supports.</small>
   <div className="pact-equipment-chips">{suggestions.map(([id,label])=><button className="pact-suggestion-chip" key={id} type="button" disabled={busy} aria-pressed={draft.capabilities.includes(id)} onClick={()=>toggle(id)}>{draft.capabilities.includes(id)?'✓ ':''}{label}</button>)}</div>
  </div>}
  {linked.length>0&&<p className="pact-equipment-linked">Linked capabilities: {linked.map(([,label])=>label).join(', ')}</p>}
  <details className="pact-equipment-advanced"><summary><strong>Additional Details</strong><small>Specifications and notes</small></summary>
   <fieldset disabled={busy} className="pact-equipment-fields">
    <label className="pact-equipment-wide">Technical specifications<input maxLength={300} value={draft.specifications} placeholder={category.spec} onChange={e=>change('specifications',e.target.value)}/></label>
    <label className="pact-equipment-wide">Notes (optional)<textarea rows={2} maxLength={300} value={draft.notes} onChange={e=>change('notes',e.target.value)}/></label>
   </fieldset></details>
  <details className="pact-equipment-advanced"><summary><strong>Associated Communications Capabilities</strong><small>{linked.length} linked</small></summary>
  <fieldset disabled={busy} className="pact-equipment-link-fields">
    <p><small>Linking equipment does not itself confirm a capability.</small></p>
    {groups.map(([group,items])=><details key={group} open={items.some(([id])=>draft.capabilities.includes(id))||undefined}><summary>{group} · {items.filter(([id])=>draft.capabilities.includes(id)).length} linked</summary>
     <div className="pact-equipment-cap-grid">{items.map(([id,label])=><label key={id} className="pact-equipment-check"><input type="checkbox" checked={draft.capabilities.includes(id)} onChange={e=>change('capabilities',e.target.checked?[...draft.capabilities,id]:draft.capabilities.filter(x=>x!==id))}/><span>{label}{selected.includes(id)&&<small className="pact-equipment-muted"> · selected</small>}</span></label>)}</div>
    </details>)}
  </fieldset></details>
  {newLinks.length>0&&<div className="pact-quick-suggestions"><label className="pact-equipment-check"><input type="checkbox" disabled={busy||(!canConfirm&&draft.confirmLinked!==true)} checked={draft.confirmLinked===true} onChange={e=>change('confirmLinked',e.target.checked)}/><span>I can operate the newly linked capabilities and confirm my existing reported capabilities are still accurate.</span></label>
    <small>{canConfirm?'Check to report these capabilities when saving. You can also manage them in the Capabilities tab.':'Save or finish any edits in the Capabilities tab first.'}</small>
  </div>}
  {error&&<p role="alert">{error}</p>}
  <div className="pact-equipment-actions"><button className="button button--primary" type="submit" disabled={busy}>{busy?'Saving…':saveLabel}</button><button className="button button--secondary" type="button" disabled={busy} onClick={onCancel}>Cancel</button></div>
 </form>;
}
const sameTimestamp=(a,b)=>a?.isEqual?.(b)===true;
// Use the existing confirmed systems snapshot, not a new Firestore subscription.
function equipmentSystemLabels(systems,memberId,equipmentId){
 if(!systems||systems.error)return 'System links unavailable';
 if(!systems.ready)return 'Loading system links…';
 const names=[...new Set((systems.rows||[])
  .filter(system=>system.memberId===memberId&&system.components&&Object.prototype.hasOwnProperty.call(system.components,equipmentId))
  .map(system=>typeof system.name==='string'&&system.name.trim()?system.name.trim():'Unnamed system'))];
 return names.length?names.join(', '):'No system linked';
}
export default function MemberEquipment({memberId,state,systems,groups,options,selected,embedded=false,navigation,canConfirm=false,onCapabilityMutation,inventoryReview,inventoryReviewFooter}){
 const [draft,setDraft]=useState(null),[deleting,setDeleting]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const lock=useRef(false);
 function start(row){setDeleting(null);setError('');setNotice('');setDraft(row?{...row,capabilities:[...(row.capabilities||[])]}:blankEquipment());}
 async function save(e){
  e.preventDefault();if(!draft||lock.current||!state.ready)return;
  const data=normalizeEquipment(draft,options),issue=equipmentError(data);
  if(issue){setError(issue);return;}
  const confirm=draft.confirmLinked===true&&data.capabilities.some(id=>!selected.includes(id));
  if(confirm&&!canConfirm){setError('Save or finish capability edits before confirming linked capabilities.');return;}
  if(confirm)onCapabilityMutation?.(true);
  lock.current=true;setBusy(true);setError('');setNotice('');
  try{
   const uid=auth.currentUser?.uid;if(!uid)throw new Error('Sign in again.');
   const ref=draft.id?doc(db,'memberEquipment',draft.id):doc(collection(db,'memberEquipment'));
   const plan=await runTransaction(db,async tx=>{
    if(auth.currentUser?.uid!==uid)throw new Error('Account changed.');
    let confirmed=null,capRef=null;
    if(draft.id){
     const s=await tx.get(ref);
     if(!s.exists()||s.data().memberId!==memberId||!sameTimestamp(s.data().updatedAt,draft.updatedAt))throw new Error('Equipment changed. Cancel and reopen the editor.');
    }
    if(confirm){
     capRef=doc(db,'memberCapabilities',memberId);
     const snap=await tx.get(capRef);
     confirmed=mergeConfirmedCapabilities(snap.data()?.capabilities,selected,data.capabilities,options);
    }
    const plan=await planLinkedRadioUpdates(tx,systems,memberId,draft.id,data,draft);
    if(draft.id)tx.update(ref,{...data,updatedAt:serverTimestamp()});
    else tx.set(ref,{...data,memberId,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
    if(confirmed)tx.set(capRef,{capabilities:confirmed,reviewedAt:serverTimestamp()});
    for(const update of plan.updates)tx.update(update.ref,{...update.data,updatedAt:serverTimestamp()});
    return plan;
   });
   setDraft(null);setNotice((confirm?'Equipment and confirmed capabilities saved.':'Equipment saved.')+radioSyncNotice(plan));
  }catch(e){setError(e.code==='permission-denied'?'Firestore refused the equipment or linked-system update. Verify the integrated radio accessories rules are published in the correct Firebase project. No changes were saved.':e.message||'Unable to save equipment.');}finally{lock.current=false;setBusy(false);if(confirm)onCapabilityMutation?.(false);}
 }
 async function remove(row){
  if(lock.current||!state.ready)return;
  lock.current=true;setBusy(true);setError('');setNotice('');
  try{
   const ref=doc(db,'memberEquipment',row.id),uid=auth.currentUser?.uid;
   if(!uid)throw new Error('Sign in again.');
   await runTransaction(db,async tx=>{
    const s=await tx.get(ref);
    if(auth.currentUser?.uid!==uid||!s.exists()||s.data().memberId!==memberId||!sameTimestamp(s.data().updatedAt,row.updatedAt))throw new Error('Equipment changed. Reopen the inventory.');
    tx.delete(ref);
   });setDeleting(null);setNotice('Equipment removed.');
  }catch(e){setError(e.message||'Unable to remove equipment.');}finally{lock.current=false;setBusy(false);}
 }
 return <section className={embedded?"pact-equipment-embedded":"pact-equipment-panel"} aria-label="Individual equipment">
  {!embedded&&<h2>My Equipment & Capabilities</h2>}
  <div className={inventoryReview?"pact-workspace-viewbar pact-equipment-inventory-toolbar":"pact-workspace-viewbar"}>{navigation}<div className="pact-workspace-context-actions"><button type="button" className="button button--primary button--sm" disabled={!state.ready||!!state.error||busy||!!draft||!!deleting} onClick={()=>start()}>Add Equipment</button></div>{inventoryReview}</div>
  {state.error?<p role="alert">Equipment unavailable: {state.error}</p>:!state.ready?<p>Loading equipment…</p>:<>
    
    {draft&&<EquipmentEditorDialog title={draft.id?"Edit Equipment":"Add Equipment"} busy={busy} onClose={()=>{setDraft(null);setError('');}}><EquipmentForm draft={draft} setDraft={setDraft} groups={groups} selected={selected} canConfirm={canConfirm} busy={busy} error={error} onSave={save} onCancel={()=>{setDraft(null);setError('');}}/></EquipmentEditorDialog>}
    {!state.rows.length&&!draft?<p>No equipment reported.</p>:Object.entries(categories).map(([id,c])=>{
     const rows=state.rows.filter(r=>r.category===id);if(!rows.length)return null;
     return <details key={id} className="pact-equipment-category pact-equipment-category-fold" open={state.rows.length===1||undefined}><summary><span className="pact-member-category-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={({radio:'M4 9h16v11H4z M7 9V3 M7 13h6 M7 16h4 M16 13h1v3h-1z',antenna:'M12 3v18 M7 8l5 5 5-5 M7 21h10',power:'M13 2 4 13h7l-1 9 10-12h-7z',digital:'M4 8h16M16 4l4 4-4 4 M20 16H4m4-4-4 4 4 4',computing:'M4 4h16v12H4z M2 20h20',networking:'M9 3h6v5H9z M3 16h6v5H3z M15 16h6v5h-6z M12 8v4 M6 16v-4h12v4',accessories:'M6 3v6 M10 3v6 M4 9h8v4a4 4 0 0 1-8 0z M8 17v4h10',support:'M3 8h18v12H3z M8 8V4h8v4 M3 13h18',other:'M12 3l9 9-9 9-9-9z'})[id]||'M12 3l9 9-9 9-9-9z'}/></svg></span><strong>{c.label}</strong><small>{rows.reduce((sum,r)=>sum+r.quantity,0)} {rows.reduce((sum,r)=>sum+r.quantity,0)===1?"item":"items"}</small></summary>{rows.map(r=><article key={r.id} className="pact-equipment-row">
       <div className="pact-equipment-header"><div><strong>{equipmentName(r)}</strong><small className="pact-equipment-muted">{equipmentSystemLabels(systems,memberId,r.id)} · Qty {r.quantity}</small></div><Availability value={r.available}/></div>
       {r.specifications&&<p>{r.specifications}</p>}
       <LinkedLabels ids={r.capabilities} options={options} confirmed={selected}/>
       {r.notes&&<p className="pact-equipment-muted">{r.notes}</p>}
       <div className="pact-equipment-actions"><button type="button" className="button button--secondary button--sm" disabled={busy||!!draft||!!deleting} onClick={()=>start(r)}>Edit</button>
       {deleting?.id===r.id?<><span>Remove this equipment? Linked systems will need to be updated.</span><button type="button" className="button button--danger button--sm" disabled={busy} onClick={()=>remove(deleting)}>Remove</button><button type="button" className="button button--secondary button--sm" disabled={busy} onClick={()=>{setDeleting(null);setError('');}}>Cancel</button></>:<button type="button" className="button button--secondary button--sm" disabled={busy||!!draft||!!deleting} onClick={()=>{setDeleting(r);setError('');setNotice('');}}>Remove</button>}</div>
     </article>)}</details>;
    })}
    {!draft&&error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}
  </>}
  {inventoryReviewFooter}
 </section>;
}
export function CapabilityEquipmentLinks({rows,id,ready}){
 if(!ready)return null;
 const links=linkedEquipment(rows,id);
 return links.length?<small className="pact-equipment-linked">Equipment: {links.map(r=>equipmentName(r)+(r.available?'':' (not available)')).join(', ')}</small>:null;
}
export function TeamEquipmentInventory({members,capabilityState,options,embedded=false}){
 const state=useEquipment(null,true);
 const reviews=useInventoryReviews();
 const [search,setSearch]=useState(''),[category,setCategory]=useState('all'),[district,setDistrict]=useState('all'),[cap,setCap]=useState('all'),[available,setAvailable]=useState('all');
 const rows=useMemo(()=>{
  const membersById=new Map(members.map(m=>[m.id,m]));
  return state.rows.filter(r=>membersById.has(r.memberId)).map(r=>({...r,member:membersById.get(r.memberId)}));
 },[members,state.rows]);
 const visible=rows.filter(r=>{
  const m=r.member,name=m.name||[m.firstName,m.lastName].filter(Boolean).join(' ');
  const hay=[name,m.id,m.callSign,m.gmrsCallSign,r.manufacturer,r.model,r.type,r.specifications,...options.filter(([id])=>r.capabilities?.includes(id)).map(([,label])=>label)].join(' ').toLowerCase();
  const d=districtName(m.district);
  return (!search.trim()||hay.includes(search.trim().toLowerCase()))&&(category==='all'||category===r.category)&&(district==='all'||(district==='unassigned'?!DISTRICT_NAMES.includes(d):district===d))&&(cap==='all'||r.capabilities?.includes(cap))&&(available==='all'||r.available===(available==='available'));
 });
 const quantities=rows.reduce((a,r)=>({total:a.total+r.quantity,available:a.available+(r.available?r.quantity:0)}),{total:0,available:0});
 const content=<>
  {state.error?<p role="alert">Unable to load equipment: {state.error}</p>:!state.ready?<p>Loading equipment…</p>:<>
    <div className="pact-equipment-totals"><div><strong>{new Set(rows.map(r=>r.memberId)).size}</strong><small>Members reporting equipment</small></div><div><strong>{quantities.total}</strong><small>Equipment items</small></div><div><strong>{quantities.available}</strong><small>Available for deployment</small></div></div>
    <div className="pact-equipment-fields pact-equipment-filters">
     <label className="pact-equipment-wide">Search inventory<input type="search" placeholder="Member, call sign, model, equipment…" value={search} onChange={e=>setSearch(e.target.value)}/></label>
     <label>Category<select value={category} onChange={e=>setCategory(e.target.value)}><option value="all">All categories</option>{Object.entries(categories).map(([id,c])=><option key={id} value={id}>{c.label}</option>)}</select></label>
     <label>District<select value={district} onChange={e=>setDistrict(e.target.value)}><option value="all">All districts</option>{DISTRICT_NAMES.map(d=><option key={d}>{d}</option>)}<option value="unassigned">Unassigned</option></select></label>
     <label>Linked capability<select value={cap} onChange={e=>setCap(e.target.value)}><option value="all">All capabilities</option>{options.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
     <label>Availability<select value={available} onChange={e=>setAvailable(e.target.value)}><option value="all">All equipment</option><option value="available">Available for deployment</option><option value="unavailable">Not available</option></select></label>
    </div>
    <p><small>{visible.length} matching equipment records · {visible.reduce((sum,r)=>sum+r.quantity,0)} items</small></p>
    {!visible.length?<p>No matching equipment records.</p>:<div className="pact-equipment-table-scroll"><table className="pact-equipment-table pact-member-inventory-table"><colgroup>{[12,11,23,6,23,12,13].map((width,i)=><col key={i} style={{width:width+'%'}}/>)}</colgroup><thead><tr>{['Member','District','Equipment','Qty','Capabilities','Availability','Last confirmed'].map(t=><th key={t} scope="col">{t}</th>)}</tr></thead><tbody>{visible.map(r=><tr key={r.id}>
     <td><strong>{r.member.name||[r.member.firstName,r.member.lastName].filter(Boolean).join(' ')||r.memberId}</strong><small>{r.member.callSign||r.member.gmrsCallSign||r.memberId}</small></td><td>{districtName(r.member.district)||'Unassigned'}</td>
     <td><strong>{equipmentName(r)}</strong><small>{r.type}</small>{r.specifications&&<small>{r.specifications}</small>}{r.notes&&<small>{r.notes}</small>}</td><td>{r.quantity}</td>
     <td><LinkedLabels ids={r.capabilities} options={options} confirmed={capabilityState.ready?(capabilityState.byId[r.memberId]?.capabilities||[]):undefined}/></td><td><Availability value={r.available}/></td><td>{reviews.ready?reviewLabel(reviews.byId[r.memberId]?.reviewedAt):'—'}</td></tr>)}</tbody></table></div>}
   </>}
   {reviews.error&&<p role="alert">Inventory confirmation dates unavailable.</p>}<p className="pact-equipment-note"><small><em>Current members only. Availability and capability associations are self-reported; confirm with the member before deployment.</em></small></p>
 </>;
 if(embedded)return <section className="pact-team-inventory-content" aria-label="Member equipment">{content}</section>;
 return <details className="pact-equipment-panel pact-member-inventory" aria-label="Member equipment inventory">
  <summary className="pact-member-inventory-summary"><h2>Member Equipment Inventory</h2><span className="pact-member-inventory-chevron" aria-hidden="true"/></summary>
  <div className="pact-member-inventory-body">
    {content}
  </div>
 </details>;
}
