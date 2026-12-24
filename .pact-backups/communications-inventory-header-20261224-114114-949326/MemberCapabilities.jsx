import {districtName, districtNumber, DISTRICT_NAMES, NEIGHBORHOODS} from '../lib/pactDistricts';
import React,{useEffect,useRef,useState} from 'react';
import {collection,doc,onSnapshot,serverTimestamp,runTransaction} from 'firebase/firestore';
import {auth,db} from '../lib/pactFirebase';
import MemberEquipment,{useEquipment,TeamEquipmentInventory} from './MemberEquipment';
import MemberSystems,{TeamSystems,useSystems} from './MemberSystems';
import InventoryReview from './InventoryReview';
import CapabilityWorkspace from './CapabilityWorkspace';
import {capabilityInventory,missingNewLinks,updateCapabilityAssociation} from './capabilityInventory.mjs';
export const capabilityGroups = [
 ['Analog Voice Communications',[['vhf','VHF amateur radio'],['uhf','UHF amateur radio'],['hf','HF amateur radio'],['gmrs','GMRS'],['murs','MURS'],['frs','FRS'],['cb','CB radio']]],
 ['Digital Voice Communications',[['dmr','DMR'],['dstar','D-STAR'],['fusion','System Fusion'],['p25','P25'],['nxdn','NXDN']]],
 ['Digital Data Communications',[['aprs','APRS'],['winlink','Winlink'],['packet','Packet radio'],['ft8js8','FT8 / JS8Call'],['meshtastic','Meshtastic'],['meshcore','MeshCore'],['aredn','AREDN'],['atak','ATAK / MANET'],['sstv','SSTV']]],
 ['Station Capabilities',[['handheld','Handheld station'],['mobile','Mobile station'],['portable','Portable field station'],['base','Home base station'],['crossband','Cross-band repeat'],['antenna','Portable antenna system']]],
 ['Emergency Power',[['battery','Portable battery power'],['solar','Solar charging'],['generator','Generator'],['vehicle','Vehicle power'],['backupbase','Emergency-powered base station'],['daypower','24-hour independent operation']]]
];
export const capabilityOptions=capabilityGroups.flatMap(([,items])=>items);
const allowed=new Set(capabilityOptions.map(([id])=>id));
const clean=v=>Array.isArray(v)?[...new Set(v.filter(x=>allowed.has(x)))]:[];
const panel={border:'1px solid var(--ifm-color-emphasis-300)',borderRadius:12,padding:'1rem',margin:'1.5rem 0'};
const control={width:'100%',padding:'0.55rem',maxWidth:'100%'};
const day=t=>t?.toDate?.()?.toLocaleDateString('en-US',{dateStyle:'long',timeZone:'America/Denver'})||'Not yet reviewed';
const sameValues=(a,b)=>JSON.stringify([...clean(a)].sort())===JSON.stringify([...clean(b)].sort());
const sameReview=(a,b)=>a==null&&b==null||a!=null&&b!=null&&a.isEqual?.(b)===true;

export default function MemberCapabilities({memberId}){
 const equipment=useEquipment(memberId);
 const systems=useSystems(memberId);
 const [capabilityMutation,setCapabilityMutation]=useState(false);
 const [equipmentView,setEquipmentView]=useState('equipment');
 const [selected,setSelected]=useState([]),[confirmed,setConfirmed]=useState([]),[review,setReview]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const [linkBusy,setLinkBusy]=useState(false),[linkMessage,setLinkMessage]=useState(null);
 const lock=useRef(false),dirtyRef=useRef(false),baseline=useRef(null);
 const dirty=!sameValues(selected,confirmed);
 const canConfirm=!loading&&!error&&!dirty&&!busy&&!capabilityMutation&&!linkBusy;
 useEffect(()=>{
  setSelected([]);setConfirmed([]);setReview(null);setError('');setMessage('');setLinkMessage(null);dirtyRef.current=false;baseline.current=null;
  if(!db||!memberId){setLoading(false);return;}
  setLoading(true);
  return onSnapshot(doc(db,'memberCapabilities',memberId),{includeMetadataChanges:true},snap=>{
   if(snap.metadata.fromCache||snap.metadata.hasPendingWrites)return;
   const v=snap.data(),next=clean(v?.capabilities),date=v?.reviewedAt||null;
   const previous=baseline.current;
   const unchanged=previous&&previous.exists===snap.exists()&&sameValues(previous.ids,next)&&sameReview(previous.review,date);
   // Preserve local changes when a capability write arrives from another tool.
   if(!dirtyRef.current||!previous){setSelected(next);dirtyRef.current=false;}
   else if(!unchanged){
    setSelected(old=>{
     const additions=old.filter(id=>!previous.ids.includes(id)),removals=previous.ids.filter(id=>!old.includes(id));
     const merged=[...new Set([...next.filter(id=>!removals.includes(id)),...additions])];
     dirtyRef.current=!sameValues(merged,next);return merged;
    });
   }
   setConfirmed(next);setReview(date);baseline.current={exists:snap.exists(),ids:next,review:date};
   setLoading(false);setError('');
  },e=>{setError(e.message);setLoading(false);});
 },[memberId]);
 function select(id,value){
  if(busy||capabilityMutation||linkBusy||!allowed.has(id))return;
  if(value&&(!equipment.ready||!equipment.rows.some(r=>r.memberId===memberId&&r.capabilities?.includes(id))))return;
  setSelected(old=>{const next=value?[...new Set([...old,id])]:old.filter(x=>x!==id);dirtyRef.current=!sameValues(next,confirmed);return next;});setMessage('');
 }
 function reset(){setSelected(confirmed);dirtyRef.current=false;setMessage('');}
 async function save(){
  if(!memberId||lock.current||busy||loading||error||capabilityMutation||linkBusy||!equipment.ready||!baseline.current)return;
  const index=capabilityInventory(equipment.rows,systems.rows,memberId,capabilityOptions);
  if(missingNewLinks(selected,confirmed,index).length){setMessage('Link equipment to each newly reported capability before saving.');return;}
  lock.current=true;setBusy(true);setMessage('');
  const base=baseline.current,desired=clean(selected);
  try{
   const uid=auth.currentUser?.uid;if(!uid)throw Error('Sign in again.');
   const ref=doc(db,'memberCapabilities',memberId);
   await runTransaction(db,async tx=>{
    const snap=await tx.get(ref),current=snap.data();
    if(auth.currentUser?.uid!==uid||snap.exists()!==base.exists||!sameValues(current?.capabilities,base.ids)||!sameReview(current?.reviewedAt||null,base.review))throw Error('Your capability profile changed. Reopen the capabilities view and try again.');
    // Associations were confirmed by the server-backed inventory listener.
    // Avoid cross-inventory transaction reads: the capability profile is a self-report.
    if(auth.currentUser?.uid!==uid)throw Error('Account changed.');
    tx.set(ref,{capabilities:desired,reviewedAt:serverTimestamp()});
   });
   dirtyRef.current=false;setMessage('Communications capabilities saved.');
  }catch(e){setMessage('Unable to save: '+(e.message||'Unknown error'));}finally{lock.current=false;setBusy(false);}
 }
 async function changeEquipmentLink(row,id,linked){
  if(!memberId||!equipment.ready||lock.current||busy||capabilityMutation||linkBusy||!allowed.has(id)||row.memberId!==memberId)return;
  lock.current=true;setLinkBusy(true);setLinkMessage(null);
  try{
   const uid=auth.currentUser?.uid;if(!uid)throw Error('Sign in again.');
   const ref=doc(db,'memberEquipment',row.id);
   await runTransaction(db,async tx=>{
    const snap=await tx.get(ref),current=snap.data();
    if(auth.currentUser?.uid!==uid||!snap.exists()||current.memberId!==memberId||!row.updatedAt?.isEqual?.(current.updatedAt))throw Error('Equipment changed. Reopen the links and try again.');
    const next=updateCapabilityAssociation(current.capabilities,id,linked,capabilityOptions);
    tx.update(ref,{capabilities:next,updatedAt:serverTimestamp()});
   });
   setLinkMessage({capId:id,text:linked?'Equipment linked. Confirm your capability separately.':'Equipment unlinked. Any existing reported capability is preserved.',error:false});
  }catch(e){setLinkMessage({capId:id,text:e.message||'Unable to update equipment link.',error:true});}finally{lock.current=false;setLinkBusy(false);}
 }
 if(!memberId)return <section className="pact-equipment-panel"><h2>My Equipment & Capabilities</h2><p>A linked membership account is required.</p></section>;
 const navigation=<div className="pact-equipment-view-toggle pact-communications-tabs pact-workspace-primary-tabs" role="group" aria-label="My equipment and capabilities views">
    {[['equipment','Equipment'],['systems','Systems'],['capabilities','Capabilities']].map(([view,label])=><button key={view} type="button" aria-pressed={equipmentView===view} aria-controls={'pact-equipment-view-'+view} onClick={()=>setEquipmentView(view)}>{label}</button>)}
   </div>;
 return <section className="pact-equipment-panel" aria-label="My Equipment & Capabilities">
   <div className="pact-equipment-header pact-equipment-workspace-header pact-workspace-masthead"><h2>My Equipment &amp; Capabilities</h2>
    {navigation}
    <InventoryReview key={memberId} memberId={memberId} equipment={equipment} systems={systems} compact/>
   </div>
   <div id="pact-equipment-view-equipment" hidden={equipmentView!=='equipment'}><MemberEquipment embedded key={memberId} memberId={memberId} state={equipment} groups={capabilityGroups} options={capabilityOptions} selected={confirmed} canConfirm={canConfirm} onCapabilityMutation={setCapabilityMutation}/></div>
   <div id="pact-equipment-view-systems" hidden={equipmentView!=='systems'}><MemberSystems embedded key={'systems-'+memberId} memberId={memberId} equipment={equipment} state={systems} groups={capabilityGroups} options={capabilityOptions} selected={confirmed} canConfirm={canConfirm} onCapabilityMutation={setCapabilityMutation}/></div>
   <div id="pact-equipment-view-capabilities" hidden={equipmentView!=='capabilities'}><CapabilityWorkspace key={'capabilities-'+memberId} memberId={memberId} groups={capabilityGroups} options={capabilityOptions} equipment={equipment} systems={systems} selected={selected} confirmed={confirmed} review={review} formatReview={day} dirty={dirty} busy={busy} linkBusy={linkBusy} capabilityMutation={capabilityMutation} loading={loading} error={error} message={message} linkMessage={linkMessage} onSelect={select} onSave={save} onReset={reset} onLink={changeEquipmentLink} onEquipment={()=>setEquipmentView('equipment')}/></div>
 </section>;
}

export function useTeamCapabilities(role){
 const [state,setState]=useState({ready:false,error:'',byId:{}});
 useEffect(()=>{if(!db||!['admin','leader'].includes(role)){setState({ready:false,error:'',byId:{}});return;}setState({ready:false,error:'',byId:{}});return onSnapshot(collection(db,'memberCapabilities'),snap=>{const byId={};snap.forEach(d=>{const v=d.data();byId[d.id]={capabilities:clean(v.capabilities),reviewedAt:v.reviewedAt};});setState({ready:true,error:'',byId});},e=>setState({ready:false,error:e.message,byId:{}}));},[role]);return state;
}
const has=(data,id)=>data?.capabilities?.includes(id)===true;
export function CapabilityFilter({value,onChange,disabled}){return <label>Communications capability<select style={control} value={value} disabled={disabled} onChange={e=>onChange(e.target.value)}><option value="all">All capabilities</option><option value="missing">No submitted profile</option>{capabilityGroups.map(([group,items])=><optgroup key={group} label={group}>{items.map(([id,label])=><option key={id} value={id}>{label}</option>)}</optgroup>)}</select></label>;}
export function matchesCapability(state,id,filter){return filter==='all'||!state.ready||(filter==='missing'?!state.byId[id]:has(state.byId[id],filter));}
export function CapabilityDetails({state,memberId}){const v=state.byId[memberId];return <div className="pact-member-capabilities"><h4>Communications Capabilities</h4>{!state.ready?<p>{state.error?'Capability profiles unavailable.':'Loading capabilities…'}</p>:!v?<p>No submitted capability profile.</p>:<>{capabilityGroups.map(([title,items])=>{const list=items.filter(([id])=>has(v,id)).map(([,label])=>label);return list.length?<div className="pact-member-cap-group" key={title}><strong>{title}</strong><div className="pact-member-tags">{list.map(label=><span className="pact-member-chip pact-member-cap-chip" key={label}>{label}</span>)}</div></div>:null;})}{!v.capabilities.length&&<p>No capabilities selected.</p>}<small>Last reviewed: {day(v.reviewedAt)} · Self-reported</small></>}</div>;}
function Bar({label,n,total}){const percent=total?Math.round(100*n/total):0;return <div style={{marginBottom:10}}><div style={{display:'flex',justifyContent:'space-between',gap:8}}><span>{label}</span><strong>{n} / {total} ({total?percent+'%':'—'})</strong></div><div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} style={{height:9,borderRadius:8,background:'var(--ifm-color-emphasis-200)',overflow:'hidden'}}><div style={{height:'100%',width:percent+'%',background:'var(--ifm-color-primary)'}}/></div></div>;}
function TeamCapabilitiesSummary({members,state,embedded=false}){const [category,setCategory]=useState(0),[cap,setCap]=useState('vhf');const roster=members||[],submitted=roster.filter(m=>state.byId[m.id]);const districtOf=m=>districtNumber(m.district);return <section style={embedded?undefined:panel} className={embedded?"pact-team-inventory-content":undefined} aria-label="Team communications capabilities">{!embedded&&<h2>Team Communications Capabilities</h2>}{!state.ready?<p role={state.error?'alert':'status'}>{state.error?'Unable to load capability profiles: '+state.error:'Loading capability profiles…'}</p>:<><div style={{display:'flex',gap:'2rem',flexWrap:'wrap',marginBottom:16}}>{[[roster.length,'Total members'],[submitted.length,'Submitted profiles'],[roster.length?Math.round(100*submitted.length/roster.length)+'%':'—','Profile completion']].map(([v,label])=><div key={label}><strong style={{fontSize:'1.5rem'}}>{v}</strong><div>{label}</div></div>)}</div><p><small>Self-reported capability counts. Percentages use the full roster; missing profiles are unknown, not confirmation of missing capability.</small></p><label>Capability category<select style={control} value={category} onChange={e=>setCategory(Number(e.target.value))}>{capabilityGroups.map(([title],i)=><option key={title} value={i}>{title}</option>)}</select></label><div style={{marginTop:16}}>{capabilityGroups[category][1].map(([id,label])=><Bar key={id} label={label} n={submitted.filter(m=>has(state.byId[m.id],id)).length} total={roster.length}/>)}</div><hr/><h3>Communications Capabilities by District</h3><label>Capability<select style={control} value={cap} onChange={e=>setCap(e.target.value)}>{capabilityGroups.map(([title,items])=><optgroup key={title} label={title}>{items.map(([id,label])=><option key={id} value={id}>{label}</option>)}</optgroup>)}</select></label><div style={{marginTop:16}}>{[1,2,3,4,5].map(d=>{const group=roster.filter(m=>districtOf(m)===d);return <Bar key={d} label={districtName(d)} total={group.length} n={group.filter(m=>has(state.byId[m.id],cap)).length}/>;})}</div></>}</section>;}

function TeamInventoryWorkspace({members,state}){
 const [view,setView]=useState('equipment');
 const [expanded,setExpanded]=useState(true);
 return <details className="pact-equipment-panel pact-member-inventory" aria-label="Member communications inventory" open={expanded} onToggle={event=>{if(event.target===event.currentTarget)setExpanded(event.currentTarget.open);}}>
  <summary className="pact-member-inventory-summary"><h2>Member Communications Inventory</h2><span className="pact-member-inventory-chevron" aria-hidden="true"/></summary>
  <div className="pact-member-inventory-body">
   <div className="pact-team-inventory-navigation">
    <div className="pact-equipment-view-toggle pact-team-inventory-toggle" role="group" aria-label="Member inventory views">
     {[['equipment','Equipment'],['systems','Systems'],['capabilities','Capabilities']].map(([id,label])=><button key={id} type="button" aria-pressed={view===id} aria-controls={'pact-team-inventory-'+id} onClick={()=>setView(id)}>{label}</button>)}
    </div>
   </div>
   <div id="pact-team-inventory-equipment" className="pact-team-inventory-view" hidden={view!=='equipment'}><TeamEquipmentInventory embedded members={members||[]} capabilityState={state} options={capabilityOptions}/></div>
   <div id="pact-team-inventory-systems" className="pact-team-inventory-view" hidden={view!=='systems'}><TeamSystems embedded members={members||[]} capabilityState={state} options={capabilityOptions}/></div>
   <div id="pact-team-inventory-capabilities" className="pact-team-inventory-view" hidden={view!=='capabilities'}><TeamCapabilitiesSummary embedded members={members} state={state}/></div>
  </div>
 </details>;
}

export function TeamCapabilities({members,state}){return <TeamInventoryWorkspace members={members} state={state}/>;}
