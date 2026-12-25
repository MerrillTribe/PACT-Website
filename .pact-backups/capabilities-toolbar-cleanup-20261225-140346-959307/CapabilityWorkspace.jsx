import React,{useMemo,useState} from 'react';
import {equipmentName,suggestedCapabilities} from './equipmentModel.mjs';
import {capabilityInventory,missingNewLinks} from './capabilityInventory.mjs';
import {ReviewStatus,reviewDate} from './ReadinessDisplay';

function LinkManager({capId,linked,allRows,options,disabled,onChange}){
 const [choice,setChoice]=useState('');
 const ids=new Set(linked.map(r=>r.id));
 const remaining=allRows.filter(r=>!ids.has(r.id));
 const suggested=remaining.filter(r=>suggestedCapabilities(r,options).some(([id])=>id===capId));
 const common=new Set(suggested.map(r=>r.id));
 const other=remaining.filter(r=>!common.has(r.id));
 const selected=remaining.find(r=>r.id===choice);
 return <div className="pact-capability-link-manager">
  {linked.map(r=><div key={r.id} className="pact-capability-linked-row"><span>{equipmentName(r)}<small>{r.type} · Qty {r.quantity}</small></span><span className={'pact-equipment-availability'+(r.available===true?' pact-equipment-available':'')}>{r.available===true?'Available':'Not available'}</span><button type="button" className="button button--secondary button--sm" disabled={disabled} onClick={()=>onChange(r,capId,false)}>Unlink</button></div>)}
  {remaining.length>0?<div className="pact-capability-link-controls"><label><span className="pact-capability-label">Link specific equipment</span><select value={selected?choice:''} disabled={disabled} onChange={e=>setChoice(e.target.value)}><option value="">Select equipment</option>{suggested.length>0&&<optgroup label="Suggested by equipment type">{suggested.map(r=><option key={r.id} value={r.id}>{equipmentName(r)}</option>)}</optgroup>}{other.length>0&&<optgroup label="Other equipment">{other.map(r=><option key={r.id} value={r.id}>{equipmentName(r)}</option>)}</optgroup>}</select></label><button type="button" className="button button--primary button--sm" disabled={disabled||!selected} onClick={()=>{if(selected)onChange(selected,capId,true);}}>Link Equipment</button></div>:<small className="pact-equipment-muted">{allRows.length?'All equipment is already linked.':'Add equipment to your inventory first.'}</small>}
 </div>;
}
export default function CapabilityWorkspace({memberId,groups,options,equipment,systems,selected,confirmed,review,formatReview,dirty,busy,linkBusy,capabilityMutation,loading,error,message,linkMessage,onSelect,onSave,onReset,onLink,onEquipment}){
 const [filter,setFilter]=useState('all'),[manager,setManager]=useState(null);
 const inventory=useMemo(()=>capabilityInventory(equipment.rows,systems.rows,memberId,options),[equipment.rows,systems.rows,memberId,options]);
 const selectedSet=new Set(selected),locked=busy||capabilityMutation||linkBusy;
 const allRows=equipment.rows.filter(r=>r.memberId===memberId);
 const missing=selected.filter(id=>!inventory.get(id)?.equipment.length);
 const newMissing=missingNewLinks(selected,confirmed,inventory);
 const linkedCount=options.filter(([id])=>inventory.get(id)?.equipment.length).length;
 const filtered=groups.map(([title,items])=>[title,items.filter(([id])=>filter==='all'||filter==='reported'&&selectedSet.has(id)||filter==='linked'&&inventory.get(id)?.equipment.length||filter==='missing'&&selectedSet.has(id)&&!inventory.get(id)?.equipment.length)]).filter(([,items])=>items.length);
 if(loading)return <p>Loading capabilities…</p>;
 if(error)return <p role="alert">Unable to load capabilities: {error}</p>;
 return <div className="pact-capability-workspace">
  <div className="pact-capability-toolbar">
   <div className="pact-equipment-totals pact-member-compact-totals">
    <div><strong>{selected.length}</strong><small>Reported capabilities{dirty?' (draft)':''}</small></div>
    <div><strong>{equipment.ready?linkedCount:'—'}</strong><small>Equipment-linked capabilities</small></div>
    <div><strong>{equipment.ready?missing.length:'—'}</strong><small>Reported without equipment</small></div>
   </div>
   <div className="pact-capability-review"><div><small>Last capability review</small><strong>{formatReview(review)}</strong></div><ReviewStatus date={reviewDate(review)}/></div>
  </div>
  <div className="pact-capability-tools"><p><small>Link equipment that supports a capability, then confirm that you can operate it. Equipment ownership is not authorization or proficiency verification.</small></p><button type="button" className="button button--secondary button--sm" onClick={onEquipment}>Equipment inventory</button></div>
  {equipment.error?<p role="alert">Equipment links unavailable: {equipment.error}</p>:!equipment.ready?<p role="status">Loading linked equipment…</p>:null}
  {systems.error&&<p role="alert">Linked systems unavailable: {systems.error}</p>}
  <div className="pact-equipment-view-toggle pact-capability-filter" role="group" aria-label="Filter communications capabilities">{[['all','All'],['reported','Reported'],['linked','Equipment linked'],['missing','Needs link']].map(([key,label])=><button type="button" key={key} aria-pressed={filter===key} disabled={(key==='linked'||key==='missing')&&!equipment.ready} onClick={()=>{setFilter(key);setManager(null);}}>{label}</button>)}</div>
  {filtered.length===0&&<p>No capabilities match this view.</p>}
  {filtered.map(([title,items])=>{const active=items.filter(([id])=>selectedSet.has(id));return <details key={title+'-'+filter} className="pact-capability-group" open={filter!=='all'||undefined}>
   <summary><strong>{title}</strong><small>{active.length} reported · {equipment.ready?items.filter(([id])=>inventory.get(id)?.equipment.length).length:'—'} linked</small><span aria-hidden="true" className="pact-capability-chevron"/></summary>
   {items.map(([id,label])=>{const data=inventory.get(id),linked=data?.equipment||[],linkedSystems=data?.systems||[],reported=selectedSet.has(id);return <div className="pact-capability-item" key={id}>
    <div className="pact-capability-item-heading"><label className="pact-equipment-check"><input type="checkbox" checked={reported} disabled={locked||(!reported&&(!equipment.ready||!linked.length))} onChange={e=>onSelect(id,e.target.checked)}/><span><strong>{label}</strong><small>{reported?(!equipment.ready?'Reported':linked.length?'Reported · equipment linked':'Reported · needs equipment link'):linked.length?'Equipment linked · not reported':'Not reported'}</small></span></label><button type="button" className="button button--secondary button--sm" disabled={!equipment.ready||locked} aria-expanded={manager===id} onClick={()=>setManager(old=>old===id?null:id)}>{manager===id?'Done':linked.length?'Manage links':'+ Link equipment'}</button></div>
    {equipment.ready&&linked.length>0&&<div className="pact-capability-linked-chips">{linked.map(r=><span key={r.id} className="pact-capability-equipment-chip"><i className={r.available===true?'pact-capability-dot pact-capability-dot-available':'pact-capability-dot'} aria-hidden="true"/>{equipmentName(r)}<small>{r.available===true?'Available':'Not available'}</small></span>)}</div>}
    {systems.ready&&linkedSystems.length>0&&<small className="pact-capability-system-links">Linked systems: {linkedSystems.map(s=>s.name||'Unnamed system').join(', ')}</small>}
    {equipment.ready&&reported&&!linked.length&&<small className="pact-capability-missing">Link equipment to complete this reported capability.</small>}
    {manager===id&&<LinkManager key={id} capId={id} linked={linked} allRows={allRows} options={options} disabled={locked} onChange={onLink}/>}
    {linkMessage?.capId===id&&<p className="pact-capability-feedback" role={linkMessage.error?'alert':'status'}>{linkMessage.text}</p>}
   </div>;})}
  </details>;})}

  {newMissing.length>0&&equipment.ready&&<p role="alert">Newly reported capabilities need at least one equipment link before saving.</p>}
  <div className="pact-capability-save"><small>{dirty?'Unsaved capability selections':'Confirm your reported capabilities are current.'}</small><div className="pact-member-toolbar-actions">{dirty&&<button type="button" className="button button--secondary button--sm" disabled={locked} onClick={onReset}>Discard changes</button>}<button type="button" className="button button--primary button--sm" disabled={locked||!equipment.ready||newMissing.length>0} onClick={onSave}>{busy?'Saving…':dirty?'Save Capabilities':'Confirm Capabilities'}</button></div></div>
  {message&&<p role={message.startsWith('Unable to save')?'alert':'status'}>{message}</p>}
 </div>;
}
