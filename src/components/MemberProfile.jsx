import React, {useEffect,useRef,useState} from 'react';
import {collection,doc,query,where,runTransaction,getDocsFromServer,serverTimestamp} from 'firebase/firestore';
import {auth,db} from '../lib/pactFirebase';
import {sharedSnapshot} from '../lib/pactSharedSnapshot';
import {DISTRICT_NAMES,NEIGHBORHOODS} from '../lib/pactDistricts';
import {membershipLabels,membershipStatus,canAccessPortal} from '../lib/membershipStatus.mjs';
import {capabilityOptions} from './MemberCapabilities';
import './MemberProfile.css';

const PUBLIC=['firstName','lastName','callSign','gmrsCallSign','district','neighborhood','licenseType'];
const PRIVATE=['phone','email','address','city'];
const FIELDS=[...PUBLIC,...PRIVATE];
const LABEL={firstName:'First name',lastName:'Last name',callSign:'Amateur call sign',gmrsCallSign:'GMRS call sign',district:'District',neighborhood:'Neighborhood',licenseType:'Amateur license class',phone:'Phone number',email:'Contact email',address:'Street address',city:'City'};
const LIMIT={firstName:120,lastName:120,callSign:24,gmrsCallSign:24,district:120,neighborhood:120,licenseType:120,phone:60,email:254,address:200,city:100};
const val=v=>typeof v==='string'?v:'';
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k);
const values=(member,contact)=>Object.fromEntries(FIELDS.map(k=>[k,val((PUBLIC.includes(k)?member:contact)?.[k])]));
const fieldValue=(s,k)=>val(s?.[k]);
const display=v=>v||'Not recorded';
const date=t=>t?.toDate?.()?.toLocaleString('en-US',{dateStyle:'medium',timeStyle:'short',timeZone:'America/Denver'})||'Awaiting server confirmation';
const statusLabel={pending:'Pending',approved:'Approved',partiallyApproved:'Partially approved',rejected:'Rejected'};
function changedValues(before,draft){
  const changes={},previous={};
  for(const k of FIELDS){
    if(draft[k]===before[k])continue;
    const v=draft[k].trim();
    const value=['callSign','gmrsCallSign'].includes(k)?v.toUpperCase():v;
    if(value!==before[k]){changes[k]=value;previous[k]=before[k];}
  }
  return {changes,previous};
}
function problem(changes,base){
  for(const [k,v] of Object.entries(changes)){
    if(!FIELDS.includes(k)||typeof v!=='string'||v.length>LIMIT[k])return 'Invalid '+(LABEL[k]||'field')+'.';
    if(['firstName','lastName'].includes(k)&&!v)return LABEL[k]+' is required.';
    if(['callSign','gmrsCallSign'].includes(k)&&v&&!/^[A-Z0-9]+$/.test(v))return 'Enter a valid call sign using letters and numbers.';
    if(k==='email'&&v&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))return 'Enter a valid contact email.';
    if(k==='licenseType'&&!['','Technician','General','Extra'].includes(v))return 'Select a valid amateur license class.';
  }
  if(own(changes,'district')||own(changes,'neighborhood')){
    const next={...base,...changes};
    if(!DISTRICT_NAMES.includes(next.district)||!NEIGHBORHOODS[next.district]?.includes(next.neighborhood))return 'Select a district and a neighborhood within that district.';
  }
  return '';
}
function useDocument(name,id){
  const [state,setState]=useState({ready:false,error:'',data:null});
  useEffect(()=>{
    setState({ready:false,error:'',data:null});
    if(!db||!id)return;
    return sharedSnapshot(doc(db,name,id),s=>{
      if(!s.metadata.fromCache&&!s.metadata.hasPendingWrites)setState({ready:true,error:'',data:s.exists()?s.data():null});
    },e=>setState({ready:false,error:e.message,data:null}));
  },[name,id]);
  return state;
}
function useRequests(memberId,pendingOnly=false,reviewed=false){
  const [state,setState]=useState({ready:false,error:'',rows:[]});
  useEffect(()=>{
    setState({ready:false,error:'',rows:[]});
    if(!db||(!memberId&&!pendingOnly&&!reviewed))return;
    const q=query(collection(db,'profileUpdateRequests'),pendingOnly?where('status','==','pending'):reviewed?where('status','in',['approved','partiallyApproved','rejected']):where('memberId','==',memberId));
    return sharedSnapshot(q,s=>{
      if(s.metadata.fromCache||s.metadata.hasPendingWrites)return;
      setState({ready:true,error:'',rows:s.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>(b.submittedAt?.toMillis?.()||0)-(a.submittedAt?.toMillis?.()||0))});
    },e=>setState({ready:false,error:e.message,rows:[]}));
  },[memberId,pendingOnly,reviewed]);
  return state;
}
function Status({status}){return <span className={'pact-profile-status pact-profile-status--'+status}>{statusLabel[status]||'Unknown'}</span>;}
function FieldList({items}){return <dl className="pact-profile-fields">{items.map(([label,v])=><div key={label}><dt>{label}</dt><dd>{display(v)}</dd></div>)}</dl>;}
function ChangesTable({request,selected,onSelect}){
  return <div className="pact-profile-table-scroll"><table className="pact-profile-table">
    <thead><tr>{onSelect&&<th scope="col">Approve</th>}<th scope="col">Field</th><th scope="col">Original value</th><th scope="col">Requested value</th>{!onSelect&&request.status!=='pending'&&<th scope="col">Decision</th>}</tr></thead>
    <tbody>{FIELDS.filter(k=>own(request.changes,k)).map(k=><tr key={k}>
      {onSelect&&<td><input type="checkbox" aria-label={'Approve '+LABEL[k]} checked={selected.includes(k)} onChange={e=>onSelect(k,e.target.checked)}/></td>}
      <th scope="row">{LABEL[k]}</th><td>{display(request.previous?.[k])}</td><td>{display(request.changes[k])}</td>
      {!onSelect&&request.status!=='pending'&&<td>{request.acceptedFields?.includes(k)?'Approved':'Declined'}</td>}
    </tr>)}</tbody>
  </table></div>;
}
function RequestHistory({state,leadership=false}){
  return <section className="pact-profile-panel"><h2>{leadership?'Reviewed Profile Updates':'Profile Update Requests'}</h2>
    {state.error?<p role="alert">Unable to load requests: {state.error}</p>:!state.ready?<p>Loading requests…</p>:!state.rows.length?<p>No profile update requests.</p>:state.rows.map(r=>
      <details key={r.id} className="pact-profile-history" open={r.status==='pending'?true:undefined}>
        <summary><span>{leadership?r.memberId+' · ':''}{date(r.submittedAt)} · {Object.keys(r.changes||{}).length} field(s)</span><Status status={r.status}/></summary>
        <ChangesTable request={r}/>{r.feedback&&<p><strong>Leadership feedback:</strong> {r.feedback}</p>}
        {r.reviewedAt&&<small>Reviewed {date(r.reviewedAt)}</small>}
      </details>)}
  </section>;
}
export default function MemberProfile({member,memberId,user,onBack,onCapabilities}){
  const contacts=useDocument('memberPrivate',memberId);
  const caps=useDocument('memberCapabilities',memberId);
  const requests=useRequests(memberId);
  const [form,setForm]=useState(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[error,setError]=useState('');
  const lock=useRef(false);
  const current=values(member,contacts.data);
  const pending=requests.rows.some(r=>r.status==='pending');
  const ready=contacts.ready&&requests.ready&&!pending;
  function edit(){setForm({before:current,draft:{...current}});setError('');setNotice('');}
  function change(k,v){setForm(f=>({...f,draft:{...f.draft,[k]:v,...(k==='district'?{neighborhood:''}:{})}}));setError('');}
  async function submit(e){
    e.preventDefault();
    if(!form||lock.current||!ready)return;
    const {changes,previous}=changedValues(form.before,form.draft);
    const issue=problem(changes,form.before);
    if(issue||!Object.keys(changes).length){setError(issue||'No changes to request.');return;}
    lock.current=true;setBusy(true);setError('');setNotice('');
    try{
      // The UI blocks duplicate submissions; the transaction verifies current values.
      // Concurrent independent sessions may still submit overlapping requests.
      if(auth.currentUser?.uid!==user.uid)throw new Error('Account changed. Please sign in again.');
      const ref=doc(collection(db,'profileUpdateRequests'));
      await runTransaction(db,async tx=>{
        const m=await tx.get(doc(db,'members',memberId));
        const p=await tx.get(doc(db,'memberPrivate',memberId));
        if(!m.exists()||!canAccessPortal(m.data()))throw new Error('Membership is unavailable.');
        const actual=values(m.data(),p.data());
        if(Object.keys(changes).some(k=>actual[k]!==previous[k]))throw new Error('Your profile changed. Cancel and reopen the form.');
        const check=problem(changes,actual);if(check)throw new Error(check);
        tx.set(ref,{memberId,submittedBy:user.uid,submittedAt:serverTimestamp(),status:'pending',changes,previous});
      });
      setForm(null);setNotice('Profile update request submitted for leadership review.');
    }catch(err){setError(err.message||'Unable to submit request.');}finally{lock.current=false;setBusy(false);}
  }
  return <section aria-label="My Profile">
    <div className="pact-profile-heading"><h1>My Profile</h1><button type="button" className="button button--secondary button--sm" onClick={onBack}>Back to dashboard</button></div>
    <section className="pact-profile-panel">
      <div className="pact-profile-heading"><h2>Membership Information</h2><span className={'pact-profile-status'+(membershipStatus(member)==='current'?' pact-profile-status--approved':'')}>{membershipLabels[membershipStatus(member)]||'Membership'}</span></div>
      <FieldList items={[[ 'Full name',member.name||[member.firstName,member.lastName].filter(Boolean).join(' ')],['Member ID',memberId],['Amateur call sign',current.callSign],['GMRS call sign',current.gmrsCallSign],['District',current.district],['Neighborhood',current.neighborhood],['Amateur license class',current.licenseType],['Certification level','Level '+(member.certificationLevel??0)]]}/>
      <hr/><h2>Contact Information</h2>
      {contacts.error?<p role="alert">Unable to load contact information: {contacts.error}</p>:!contacts.ready?<p>Loading contact information…</p>:<FieldList items={PRIVATE.map(k=>[LABEL[k],current[k]])}/>}
      <small>Sign-in email: {user.email}. Changing your contact email does not change your sign-in email.</small>
      {!form&&<div className="pact-profile-actions"><button type="button" className="button button--primary" onClick={edit} disabled={!ready||busy}>Request Profile Update</button>{pending&&<small>An update request is awaiting review.</small>}{requests.error&&<small role="alert">Requests unavailable; try again later.</small>}</div>}
      {notice&&<p role="status">{notice}</p>}
      {form&&<form className="pact-profile-form" onSubmit={submit}>
        <h3>Request Profile Update</h3><p>Only changed fields will be submitted to leadership.</p>
        <fieldset disabled={busy||!ready} className="pact-profile-form-grid">
          {FIELDS.map(k=><label key={k}>{LABEL[k]}
            {k==='district'?<select value={form.draft[k]} onChange={e=>change(k,e.target.value)}><option value="">Not recorded</option>{form.draft[k]&&!DISTRICT_NAMES.includes(form.draft[k])&&<option>{form.draft[k]}</option>}{DISTRICT_NAMES.map(v=><option key={v}>{v}</option>)}</select>
            :k==='neighborhood'?<select value={form.draft[k]} onChange={e=>change(k,e.target.value)}><option value="">Not recorded</option>{form.draft[k]&&!NEIGHBORHOODS[form.draft.district]?.includes(form.draft[k])&&<option>{form.draft[k]}</option>}{(NEIGHBORHOODS[form.draft.district]||[]).map(v=><option key={v}>{v}</option>)}</select>
            :k==='licenseType'?<select value={form.draft[k]} onChange={e=>change(k,e.target.value)}><option value="">Not recorded</option>{form.draft[k]&&!['Technician','General','Extra'].includes(form.draft[k])&&<option>{form.draft[k]}</option>}{['Technician','General','Extra'].map(v=><option key={v}>{v}</option>)}</select>
            :<input type={k==='email'?'email':k==='phone'?'tel':'text'} maxLength={LIMIT[k]} value={form.draft[k]} onChange={e=>change(k,e.target.value)} required={['firstName','lastName'].includes(k)}/>}
          </label>)}
        </fieldset>
        {error&&<p role="alert">{error}</p>}
        <div className="pact-profile-actions"><button className="button button--primary" disabled={busy||!ready} type="submit">{busy?'Submitting…':'Submit Request'}</button><button className="button button--secondary" disabled={busy} type="button" onClick={()=>{setForm(null);setError('');}}>Cancel</button></div>
      </form>}
    </section>
    <section className="pact-profile-panel"><h2>Communications Capabilities</h2>
      {caps.error?<p role="alert">Unable to load capabilities.</p>:!caps.ready?<p>Loading capabilities…</p>:<div className="pact-profile-chips">{capabilityOptions.filter(([k])=>caps.data?.capabilities?.includes(k)).map(([k,label])=><span key={k}>{label}</span>)}{!capabilityOptions.some(([k])=>caps.data?.capabilities?.includes(k))&&<p>None reported.</p>}</div>}
      <button type="button" className="button button--secondary button--sm" onClick={onCapabilities}>Edit in Readiness Dashboard</button>
    </section>
    <RequestHistory state={requests}/>
  </section>;
}

function ReviewRequest({request,role}){
  const member=useDocument('members',request.memberId),contact=useDocument('memberPrivate',request.memberId);
  const keys=FIELDS.filter(k=>own(request.changes,k));
  const [accepted,setAccepted]=useState(keys),[feedback,setFeedback]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const lock=useRef(false);
  const current=values(member.data,contact.data);
  const stale=keys.filter(k=>current[k]!==request.previous?.[k]);
  const self=request.submittedBy===auth?.currentUser?.uid;
  const enabled=member.ready&&contact.ready&&member.data&&canAccessPortal(member.data)&&(!self||role==='admin');
  const canReject=(!self||role==='admin');
  function toggle(k,checked){
    // Treat district/neighborhood as a pair when both were requested.
    const group=['district','neighborhood'].includes(k)?keys.filter(x=>['district','neighborhood'].includes(x)):[k];
    setAccepted(old=>checked?[...new Set([...old,...group])]:old.filter(x=>!group.includes(x)));
  }
  async function decide(rejectAll=false){
    if(lock.current||(!rejectAll&&!enabled)||(rejectAll&&!canReject))return;
    const selected=rejectAll?[]:keys.filter(k=>accepted.includes(k));
    if(selected.length!==keys.length&&!feedback.trim()){setError('Enter feedback for any declined fields.');return;}
    if(selected.some(k=>stale.includes(k))){setError('A selected field changed after submission. Decline it and ask the member to resubmit.');return;}
    const patch=Object.fromEntries(selected.map(k=>[k,request.changes[k]]));
    const issue=problem(patch,current);if(issue){setError(issue);return;}
    lock.current=true;setBusy(true);setError('');
    try{
      const uid=auth.currentUser?.uid;if(!uid)throw new Error('Sign in again.');
      if(patch.callSign){
        const all=await getDocsFromServer(collection(db,'members'));
        if(all.docs.some(d=>d.id!==request.memberId&&val(d.data().callSign).trim().toUpperCase()===patch.callSign))throw new Error('This amateur call sign is already assigned to another member.');
      }
      await runTransaction(db,async tx=>{
        const ref=doc(db,'profileUpdateRequests',request.id),r=await tx.get(ref);
        if(!r.exists()||r.data().status!=='pending')throw new Error('This request has already been reviewed.');
        const actualRequest=r.data();
        if(actualRequest.submittedBy===uid&&role!=='admin')throw new Error('Only administrators may review their own request.');
        if(actualRequest.memberId!==request.memberId||JSON.stringify(Object.entries(actualRequest.changes).sort())!==JSON.stringify(Object.entries(request.changes).sort()))throw new Error('Request changed. Reopen the review.');
        if(selected.length){
          const mRef=doc(db,'members',request.memberId),pRef=doc(db,'memberPrivate',request.memberId);
          const m=await tx.get(mRef),p=await tx.get(pRef);
          if(!m.exists()||!canAccessPortal(m.data()))throw new Error('Membership is unavailable. Decline the request instead.');
          const actual=values(m.data(),p.data());
          if(selected.some(k=>actual[k]!==actualRequest.previous[k]))throw new Error('Selected information changed since submission. Decline the affected fields.');
          const issue=problem(patch,actual);if(issue)throw new Error(issue);
          const next={...actual,...patch};
          const audit={updatedAt:serverTimestamp(),updatedBy:uid};
          if(selected.some(k=>PUBLIC.includes(k))){
            if(!next.firstName||!next.lastName)throw new Error('The member must have a complete name.');
            const publicPatch=Object.fromEntries(PUBLIC.map(k=>[k,next[k]]));
            tx.update(mRef,{...publicPatch,name:next.firstName+' '+next.lastName,...audit});
          }
          if(selected.some(k=>PRIVATE.includes(k))){
            const privatePatch={...Object.fromEntries(PRIVATE.map(k=>[k,next[k]])),...audit};
            if(p.exists())tx.update(pRef,privatePatch);
            else tx.set(pRef,{...privatePatch,memberId:request.memberId,createdAt:serverTimestamp(),createdBy:uid});
          }
          if(selected.includes('callSign'))tx.set(doc(collection(db,'callSignChanges')),{memberId:request.memberId,previousCallSign:actual.callSign,newCallSign:patch.callSign,changedBy:uid,changedAt:serverTimestamp()});
        }
        tx.update(ref,{status:selected.length===keys.length?'approved':selected.length?'partiallyApproved':'rejected',acceptedFields:selected,feedback:feedback.trim(),reviewedAt:serverTimestamp(),reviewedBy:uid});
      });
    }catch(err){setError(err.message||'Unable to review request.');}finally{lock.current=false;setBusy(false);}
  }
  return <article className="pact-profile-review-card">
    <h3>{member.data?.name||request.memberId}</h3><p><small>{request.memberId} · Submitted {date(request.submittedAt)}</small></p>
    {member.error||contact.error?<p role="alert">Cannot load current profile. Approval unavailable.</p>:!member.ready||!contact.ready?<p>Loading current profile…</p>:<>
      {stale.length>0&&<p role="alert">Changed since submission: {stale.map(k=>LABEL[k]+': '+display(current[k])).join('; ')}. Decline affected fields rather than overwriting newer information.</p>}
      {!canAccessPortal(member.data)&&<p>Membership is unavailable. Approval is disabled.</p>}
    </>}
    {self&&role!=='admin'&&<p>Only administrators may review their own requests.</p>}
    <fieldset disabled={!enabled||busy}><ChangesTable request={request} selected={accepted} onSelect={toggle}/></fieldset>
    <label className="pact-profile-feedback">Leadership feedback (required for declined fields)<textarea maxLength={500} rows={2} value={feedback} disabled={busy||!canReject} onChange={e=>setFeedback(e.target.value)}/></label>
    {error&&<p role="alert">{error}</p>}
    <div className="pact-profile-actions"><button type="button" className="button button--primary" onClick={()=>decide()} disabled={!enabled||busy||!accepted.length}>{busy?'Saving…':'Approve selected fields'}</button><button type="button" className="button button--secondary" onClick={()=>decide(true)} disabled={busy||!canReject}>Reject request</button></div>
    {own(request.changes,'callSign')&&<small>After approving an amateur call sign change, use Refresh All Statistics to republish rankings.</small>}
  </article>;
}
function ReviewedProfileHistory(){return <RequestHistory state={useRequests(null,false,true)} leadership/>;}
export function ProfileUpdateReview({role,onPendingCount}){
  const [showHistory,setShowHistory]=useState(false);
  const state=useRequests(null,['admin','leader'].includes(role));
  useEffect(()=>{onPendingCount?.(state.error?'error':state.ready?state.rows.length:null);},[state.ready,state.error,state.rows.length,onPendingCount]);
  return <section><div className="pact-approval-heading"><h2>Profile Update Requests</h2><span className="pact-approval-count">{state.ready?state.rows.length:'—'}</span></div>
    {state.error?<p role="alert">Unable to load profile requests: {state.error}</p>:!state.ready?<p>Loading requests…</p>:!state.rows.length?<p>No pending requests.</p>:state.rows.map(r=><ReviewRequest key={r.id} request={r} role={role}/>)}
    <button type="button" className="button button--secondary button--sm" aria-expanded={showHistory} onClick={()=>setShowHistory(v=>!v)}>{showHistory?'Hide reviewed requests':'View reviewed requests'}</button>
    {showHistory&&<ReviewedProfileHistory/>}
  </section>;
}
