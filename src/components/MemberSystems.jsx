import React,{useEffect,useMemo,useRef,useState} from 'react';
import {collection,doc,query,where,runTransaction,serverTimestamp} from 'firebase/firestore';
import {auth,db} from '../lib/pactFirebase';
import {sharedSnapshot} from '../lib/pactSharedSnapshot';
import {districtName,DISTRICT_NAMES} from '../lib/pactDistricts';
import {EquipmentForm, useEquipment} from './MemberEquipment';
import {blankEquipment,normalizeEquipment,equipmentError,equipmentName,mergeConfirmedCapabilities} from './equipmentModel.mjs';
import {blankSystem,systemTypes,portabilityOptions,MAX_COMPONENTS,normalizeSystem,systemError,evaluateSystems} from './systemsModel.mjs';
import './MemberSystems.css';

export function useSystems(memberId,team=false){
 const [state,setState]=useState({ready:false,error:'',rows:[]});
 useEffect(()=>{
  setState({ready:false,error:'',rows:[]});
  if(!db||(!memberId&&!team))return;
  const ref=collection(db,'memberSystems');
  return sharedSnapshot(team?ref:query(ref,where('memberId','==',memberId)),s=>{
   if(s.metadata.fromCache||s.metadata.hasPendingWrites)return;
   setState({ready:true,error:'',rows:s.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>String(a.name).localeCompare(String(b.name)))});
  },e=>setState({ready:false,error:e.message,rows:[]}));
 },[memberId,team]);
 return state;
}
function Status({s}){
 const label=!s.complete?'Incomplete':!s.componentAvailable?'Component unavailable':!s.available?'Not available':s.conflicts.length?'Shared equipment conflict':'Reported available';
 return <span className={'pact-equipment-availability'+(s.individuallyAvailable&&!s.conflicts.length?' pact-equipment-available':s.conflicts.length||!s.complete?' pact-system-warning':'')}>{label}</span>;
}
function CapabilityTags({ids,options,selected}){
 const shown=options.filter(([id])=>ids.includes(id));
 return shown.length?<div className="pact-equipment-chips">{shown.map(([id,label])=><span key={id}>{label}{selected&&!selected.includes(id)&&<small> · not selected</small>}</span>)}</div>:<small>No associated capabilities</small>;
}
function ComponentList({s}){
 return <div className="pact-system-components">{s.componentsResolved.map(c=><div key={c.id} className="pact-system-component"><div><strong>{c.equipment?equipmentName(c.equipment):'Missing or removed equipment'}</strong><small>{c.equipment?.type||'Update system to replace this component'}</small></div>
  <div><span>Qty {Number.isInteger(c.quantity)?c.quantity:'—'}</span>{c.equipment&&c.equipment.quantity<c.quantity&&<small className="pact-system-alert">Only {c.equipment.quantity} owned</small>}{c.equipment&&!c.equipment.available&&<small className="pact-system-alert">Not available</small>}{s.shared.includes(c.id)&&<small className={s.conflicts.includes(c.id)?'pact-system-alert':''}>{s.conflicts.includes(c.id)?'Insufficient shared quantity':'Shared with another system'}</small>}</div>
 </div>)}</div>;
}
const sameTimestamp=(a,b)=>a?.isEqual?.(b)===true;
export default function MemberSystems({memberId,equipment,groups,options,selected,embedded=false,state,canConfirm=false,onCapabilityMutation}){
 const [draft,setDraft]=useState(null),[staged,setStaged]=useState({}),[newGear,setNewGear]=useState(null),[gearError,setGearError]=useState(''),[pick,setPick]=useState(''),[pickerOpen,setPickerOpen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[deleting,setDeleting]=useState(null);
 const lock=useRef(false);
 const results=useMemo(()=>evaluateSystems(state.rows,equipment.rows),[state.rows,equipment.rows]);
 const editingRows=[...equipment.rows,...Object.entries(staged).map(([id,r])=>({...r,id,memberId}))];
 const canEdit=state.ready&&equipment.ready;
 function start(s){setDraft(s?{...s,setupMinutes:s.setupMinutes??'',components:{...s.components}}:blankSystem());setStaged({});setNewGear(null);setGearError('');setPick('');setPickerOpen(false);setError('');setNotice('');setDeleting(null);}
 function change(k,v){setDraft(d=>({...d,[k]:v}));setError('');}
 function quantity(id,q){setDraft(d=>({...d,components:{...d.components,[id]:q}}));}
 function add(id){
  if(!id||Object.keys(draft.components).length>=MAX_COMPONENTS)return;
  setDraft(d=>({...d,components:{...d.components,[id]:1}}));
 }
 function unlink(id){setDraft(d=>{const components={...d.components};delete components[id];return {...d,components};});setStaged(old=>{const next={...old};delete next[id];return next;});}
 function stage(e){
  e.preventDefault();
  if(!newGear||Object.keys(draft.components).length>=MAX_COMPONENTS)return;
  const data=normalizeEquipment(newGear,options),issue=equipmentError(data);
  if(issue){setGearError(issue);return;}
  if(newGear.confirmLinked===true&&!canConfirm&&data.capabilities.some(id=>!selected.includes(id))){setGearError('Finish capability edits or uncheck capability confirmation before adding this component.');return;}
  // Allocate a document ID locally. No database write until Save System.
  const id=doc(collection(db,'memberEquipment')).id;
  setStaged(old=>({...old,[id]:{...data,confirmLinked:newGear.confirmLinked===true}}));add(id);setNewGear(null);setGearError('');
 }
 async function save(e){
  e.preventDefault();if(!canEdit||!draft||newGear||lock.current)return;
  const data=normalizeSystem(draft),issue=systemError(data);
  if(issue){setError(issue);return;}
  const confirmIds=[...new Set(Object.entries(staged).filter(([id,g])=>Object.hasOwn(data.components,id)&&g.confirmLinked).flatMap(([,g])=>g.capabilities))];
  const confirm=confirmIds.some(id=>!selected.includes(id));
  if(confirm&&!canConfirm){setError('Save or finish capability edits before confirming newly linked capabilities.');return;}
  if(confirm)onCapabilityMutation?.(true);
  lock.current=true;setBusy(true);setError('');setNotice('');
  try{
   const uid=auth.currentUser?.uid;if(!uid)throw new Error('Sign in again.');
   const ref=draft.id?doc(db,'memberSystems',draft.id):doc(collection(db,'memberSystems'));
   await runTransaction(db,async tx=>{
    if(auth.currentUser?.uid!==uid)throw new Error('Account changed.');
    if(draft.id){const s=await tx.get(ref);if(!s.exists()||s.data().memberId!==memberId||!sameTimestamp(s.data().updatedAt,draft.updatedAt))throw new Error('System changed. Cancel and reopen it.');}
    // Validate existing components against current inventory, including owner
    // and quantities, before performing any writes.
    for(const [id,q] of Object.entries(data.components)){
     if(staged[id]){if(staged[id].quantity<q)throw new Error('A new component has insufficient quantity.');continue;}
     const s=await tx.get(doc(db,'memberEquipment',id));
     if(!s.exists()||s.data().memberId!==memberId||s.data().quantity<q)throw new Error('A linked component is missing or has insufficient quantity. Update the system.');
    }
    let capRef=null,confirmed=null;
    if(confirm){
     capRef=doc(db,'memberCapabilities',memberId);
     const snap=await tx.get(capRef);
     confirmed=mergeConfirmedCapabilities(snap.data()?.capabilities,selected,confirmIds,options);
    }
    for(const [id,g] of Object.entries(staged))if(Object.hasOwn(data.components,id)){
     const {confirmLinked,...record}=g;
     tx.set(doc(db,'memberEquipment',id),{...record,memberId,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
    }
    if(confirmed)tx.set(capRef,{capabilities:confirmed,reviewedAt:serverTimestamp()});
    if(draft.id)tx.update(ref,{...data,updatedAt:serverTimestamp()});
    else tx.set(ref,{...data,memberId,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
   });
   setDraft(null);setStaged({});setNotice(confirm?'System, equipment and confirmed capabilities saved.':'Communications system saved.');
  }catch(e){setError(e.message||'Unable to save system.');}finally{lock.current=false;setBusy(false);if(confirm)onCapabilityMutation?.(false);}
 }
 async function remove(s){
  if(lock.current||!canEdit)return;lock.current=true;setBusy(true);setError('');
  try{
   const uid=auth.currentUser?.uid;if(!uid)throw new Error('Sign in again.');
   const ref=doc(db,'memberSystems',s.id);
   await runTransaction(db,async tx=>{const r=await tx.get(ref);if(auth.currentUser?.uid!==uid||!r.exists()||r.data().memberId!==memberId||!sameTimestamp(r.data().updatedAt,s.updatedAt))throw new Error('System changed. Reopen it.');tx.delete(ref);});
   setDeleting(null);setNotice('System removed. Your equipment is unchanged.');
  }catch(e){setError(e.message||'Unable to remove system.');}finally{lock.current=false;setBusy(false);}
 }
 return <section className={embedded?"pact-equipment-embedded":"pact-equipment-panel"} aria-label="Communications systems">
  <div className={"pact-equipment-header"+(embedded?" pact-equipment-embedded-actions":"")}>{!embedded&&<h2>My Communications Systems</h2>}<button type="button" className="button button--primary button--sm" disabled={!canEdit||!!draft||!!deleting||busy} onClick={()=>start()}>Add System</button></div>
  {state.error||equipment.error?<p role="alert">Unable to load systems or equipment: {state.error||equipment.error}</p>:!canEdit?<p>Loading systems…</p>:<>
   <div className="pact-equipment-totals"><div><strong>{results.length}</strong><small>Systems</small></div><div><strong>{results.filter(s=>s.individuallyAvailable).length}</strong><small>Individually available</small></div><div><strong>{results.filter(s=>s.conflicts.length).length}</strong><small>Shared equipment conflicts</small></div></div>
   {draft&&<div className="pact-equipment-form">
    <h3>{draft.id?'Edit System':'Build a Communications Kit'}</h3>
    <form onSubmit={save}>
     <fieldset className="pact-equipment-fields" disabled={busy||!!newGear}>
      <label>System name<input required maxLength={120} placeholder="e.g., Portable Winlink Station" value={draft.name} onChange={e=>change('name',e.target.value)}/></label>
      <label>System type<select value={draft.type} onChange={e=>change('type',e.target.value)}>{systemTypes.map(t=><option key={t}>{t}</option>)}</select></label>
     </fieldset>
     <div className="pact-equipment-header pact-kit-heading"><h4>Kit Components</h4><small>{Object.keys(draft.components).length} equipment records</small></div>
     {Object.entries(draft.components).map(([id,q])=>{
      const r=editingRows.find(x=>x.id===id);
      return <div key={id} className="pact-system-edit-component"><div><strong>{r?equipmentName(r):'Missing or removed equipment'}</strong><small>{r?.type||'Remove or replace this component'}{r?' · '+r.quantity+' owned':''}{staged[id]?' · New':''}</small></div><label>Qty<input type="number" required min="1" max={r?.quantity||99} value={q} disabled={busy||!!newGear} onChange={e=>quantity(id,e.target.value)}/></label><button type="button" className="button button--secondary button--sm" disabled={busy||!!newGear} onClick={()=>unlink(id)}>Unlink</button></div>;
     })}
     {!Object.keys(draft.components).length&&<p className="pact-kit-empty">Add the equipment that makes up this kit: radio, antenna, power, interfaces or any other components.</p>}
     <div className="pact-equipment-actions">
      <button type="button" className="button button--secondary button--sm" disabled={busy||!!newGear||Object.keys(draft.components).length>=MAX_COMPONENTS} aria-expanded={pickerOpen} onClick={()=>setPickerOpen(v=>!v)}>{pickerOpen?'Hide Equipment':'+ Add Component'}</button>
      <button type="button" className="button button--secondary button--sm" disabled={busy||!!newGear||Object.keys(draft.components).length>=MAX_COMPONENTS} onClick={()=>{setNewGear(blankEquipment());setGearError('');}}>+ New Equipment</button>
     </div>
     {pickerOpen&&!newGear&&<div className="pact-kit-picker"><label>Find equipment<input type="search" value={pick} placeholder="Search your equipment…" onChange={e=>setPick(e.target.value)}/></label>
      <div className="pact-kit-picker-list">{equipment.rows.filter(r=>!Object.hasOwn(draft.components,r.id)&&[equipmentName(r),r.type,r.category].join(' ').toLowerCase().includes(pick.trim().toLowerCase())).map(r=><div className="pact-system-component" key={r.id}><div><strong>{equipmentName(r)}</strong><small>{r.type} · Qty {r.quantity}{r.available?'':' · Not available'}</small></div><button type="button" className="button button--secondary button--sm" disabled={busy||Object.keys(draft.components).length>=MAX_COMPONENTS} onClick={()=>add(r.id)}>Add</button></div>)}
      {!equipment.rows.some(r=>!Object.hasOwn(draft.components,r.id)&&[equipmentName(r),r.type,r.category].join(' ').toLowerCase().includes(pick.trim().toLowerCase()))&&<p>No matching unlinked equipment. Add new equipment if needed.</p>}</div>
     </div>}
     <details className="pact-equipment-advanced"><summary><strong>System Details</strong><small>Portability, setup time, power and notes</small></summary>
      <fieldset className="pact-equipment-fields" disabled={busy||!!newGear}>
       <label>Portability<select value={draft.portability} onChange={e=>change('portability',e.target.value)}>{portabilityOptions.map(t=><option key={t}>{t}</option>)}</select></label>
       <label>Setup time (minutes)<input type="number" min="0" max="1440" value={draft.setupMinutes} onChange={e=>change('setupMinutes',e.target.value)}/></label>
       <label className="pact-equipment-wide">Power requirements<input maxLength={300} value={draft.powerRequirements} onChange={e=>change('powerRequirements',e.target.value)}/></label>
       <label className="pact-equipment-wide">Notes (optional)<textarea maxLength={300} rows={2} value={draft.notes} onChange={e=>change('notes',e.target.value)}/></label>
      </fieldset>
     </details>
     <label className="pact-equipment-check pact-system-availability-check"><input type="checkbox" disabled={busy||!!newGear} checked={draft.available} onChange={e=>change('available',e.target.checked)}/>Available for deployment as a system</label>
     {error&&<p role="alert">{error}</p>}
     <div className="pact-equipment-actions"><button type="submit" className="button button--primary" disabled={busy||!!newGear}>{busy?'Saving…':'Save System'}</button><button type="button" className="button button--secondary" disabled={busy} onClick={()=>{setDraft(null);setNewGear(null);setStaged({});setError('');}}>Cancel</button></div>
    </form>
    {newGear&&<EquipmentForm draft={newGear} setDraft={setNewGear} groups={groups} selected={selected} canConfirm={canConfirm} busy={busy} error={gearError} onSave={stage} onCancel={()=>{setNewGear(null);setGearError('');}} saveLabel="Add Component"/>}
    <p><small>New components are added to your inventory only when you save the system.</small></p>
   </div>}
   {!results.length&&!draft&&<p>No communications systems reported.</p>}
   {results.map(s=><article key={s.id} className="pact-equipment-row">
    <div className="pact-equipment-header"><div><strong>{s.name}</strong><small className="pact-equipment-muted">{s.type} · {s.portability}{s.setupMinutes!=null?' · '+s.setupMinutes+' min setup':''}</small></div><Status s={s}/></div>
    {s.powerRequirements&&<p><small>Power: {s.powerRequirements}</small></p>}
    <ComponentList s={s}/><small>Associated capabilities</small><CapabilityTags ids={s.capabilities} options={options} selected={selected}/>
    {s.notes&&<p><small>{s.notes}</small></p>}
    <div className="pact-equipment-actions"><button className="button button--secondary button--sm" type="button" disabled={busy||!!draft||!!deleting} onClick={()=>start(s)}>Edit</button>{deleting?.id===s.id?<><span>Remove system? Equipment will be kept.</span><button type="button" className="button button--danger button--sm" disabled={busy} onClick={()=>remove(deleting)}>Remove</button><button type="button" className="button button--secondary button--sm" disabled={busy} onClick={()=>setDeleting(null)}>Cancel</button></>:<button type="button" className="button button--secondary button--sm" disabled={busy||!!draft||!!deleting} onClick={()=>{setDeleting(s);setError('');}}>Remove</button>}</div>
   </article>)}
   {!draft&&error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}
  </>}
  <p className="pact-equipment-note"><small><em>Systems and capabilities are self-reported. Shared equipment may prevent simultaneous deployment; assess actual readiness separately.</em></small></p>
 </section>;
}

export function TeamSystems({members,options,capabilityState}){
 const state=useSystems(null,true),equipment=useEquipment(null,true);
 const [search,setSearch]=useState(''),[type,setType]=useState('all'),[district,setDistrict]=useState('all'),[cap,setCap]=useState('all'),[availability,setAvailability]=useState('all');
 const rows=useMemo(()=>{
  const byId=new Map(members.map(m=>[m.id,m]));
  return evaluateSystems(state.rows.filter(s=>byId.has(s.memberId)),equipment.rows).map(s=>({...s,member:byId.get(s.memberId)}));
 },[members,state.rows,equipment.rows]);
 const visible=rows.filter(s=>{
  const d=districtName(s.member.district);
  const hay=[s.name,s.type,s.member.name,s.member.firstName,s.member.lastName,s.member.id,s.member.callSign,s.member.gmrsCallSign,...s.componentsResolved.map(c=>c.equipment?equipmentName(c.equipment):'')].join(' ').toLowerCase();
  return hay.includes(search.trim().toLowerCase())&&(type==='all'||type===s.type)&&(district==='all'||(district==='unassigned'?!DISTRICT_NAMES.includes(d):district===d))&&(cap==='all'||s.capabilities.includes(cap))&&(availability==='all'||availability==='available'&&s.individuallyAvailable||availability==='conflict'&&s.conflicts.length>0||availability==='unavailable'&&!s.individuallyAvailable);
 });
 return <section className="pact-equipment-panel" aria-label="Team communications systems"><h2>Team Communications Systems</h2>
 {state.error||equipment.error?<p role="alert">Unable to load systems or equipment: {state.error||equipment.error}</p>:!state.ready||!equipment.ready?<p>Loading systems…</p>:<>
  <div className="pact-equipment-totals"><div><strong>{rows.length}</strong><small>Reported systems</small></div><div><strong>{new Set(rows.map(s=>s.memberId)).size}</strong><small>Members reporting systems</small></div><div><strong>{rows.filter(s=>s.individuallyAvailable).length}</strong><small>Individually available</small></div><div><strong>{rows.filter(s=>s.conflicts.length).length}</strong><small>Shared equipment conflicts</small></div></div>
  <div className="pact-equipment-fields pact-equipment-filters"><label className="pact-equipment-wide">Search systems<input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Member, call sign, system, component…"/></label>
   <label>System type<select value={type} onChange={e=>setType(e.target.value)}><option value="all">All types</option>{systemTypes.map(t=><option key={t}>{t}</option>)}</select></label>
   <label>District<select value={district} onChange={e=>setDistrict(e.target.value)}><option value="all">All districts</option>{DISTRICT_NAMES.map(d=><option key={d}>{d}</option>)}<option value="unassigned">Unassigned</option></select></label>
   <label>Linked capability<select value={cap} onChange={e=>setCap(e.target.value)}><option value="all">All capabilities</option>{options.map(([id,label])=><option value={id} key={id}>{label}</option>)}</select></label>
   <label>Availability<select value={availability} onChange={e=>setAvailability(e.target.value)}><option value="all">All systems</option><option value="available">Individually available</option><option value="conflict">Shared equipment conflicts</option><option value="unavailable">Unavailable / incomplete</option></select></label>
  </div>
  <p><small>{visible.length} matching systems</small></p>
  {!visible.length?<p>No matching communications systems.</p>:visible.map(s=><details className="pact-equipment-row pact-system-team-row" key={s.id}><summary><div><strong>{s.name}</strong><small>{s.member.name||[s.member.firstName,s.member.lastName].filter(Boolean).join(' ')||s.memberId} · {s.member.callSign||s.memberId} · {districtName(s.member.district)||'Unassigned'}</small><small>{s.type} · {s.componentsResolved.length} component records</small></div><Status s={s}/></summary>
    <p><small>{s.portability}{s.setupMinutes!=null?' · '+s.setupMinutes+' min setup':''}{s.powerRequirements?' · Power: '+s.powerRequirements:''}</small></p><ComponentList s={s}/><small>Associated capabilities</small><CapabilityTags ids={s.capabilities} options={options} selected={capabilityState.ready?(capabilityState.byId[s.memberId]?.capabilities||[]):undefined}/>{s.notes&&<p><small>{s.notes}</small></p>}
  </details>)}
 </>}
 <p className="pact-equipment-note"><small><em>Current members only. Individually available systems are not necessarily simultaneously deployable. Confirm capability, readiness and availability with each member.</em></small></p>
 </section>;
}
