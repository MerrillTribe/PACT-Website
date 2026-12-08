import React,{useState} from 'react';
import {collection,doc,getDocs,query,where,runTransaction,serverTimestamp} from 'firebase/firestore';
import {auth,db} from '../lib/pactFirebase';
import {membershipStatus,membershipLabels} from '../lib/membershipStatus.mjs';
import {localDay} from './leaderboardMath.mjs';
const field={display:'block',width:'100%',padding:'.5rem',marginBottom:'.6rem'};
const reasons=['Moved outside Provo','Voluntary withdrawal','Extended absence','Personal circumstances','Deceased','Returned to PACT','Administrative correction','Other'];
export function MembershipStatusTag({member}){
 const status=membershipStatus(member);
 return <span className={'pact-membership-tag pact-membership-tag--'+status}>{membershipLabels[status]||'Unknown status'}</span>;
}
export function MembershipStatusPanel({member,role,ownMemberId,onChanged}){
 const status=membershipStatus(member),[next,setNext]=useState(status),[reason,setReason]=useState(''),[date,setDate]=useState(localDay()),[notes,setNotes]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[history,setHistory]=useState(null),[historyBusy,setHistoryBusy]=useState(false);
 const editable=role==='admin' && !!ownMemberId && member.id!==ownMemberId;
 async function loadHistory(){setHistoryBusy(true);setMessage('');try{const snap=await getDocs(query(collection(db,'membershipStatusChanges'),where('memberId','==',member.id)));setHistory(snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.changedAt?.seconds||0)-(a.changedAt?.seconds||0)));}catch(e){setMessage(e.message);}finally{setHistoryBusy(false);}}
 async function save(e){e.preventDefault();if(!editable||busy||next===status||!reason||!date||date>localDay())return;
  if(!window.confirm(`Change ${member.name||member.id} to ${membershipLabels[next]}? ${next==='archived'?'Portal access and existing elevated roles will be revoked. ':''}Historical records will be retained. Published rankings will require a statistics refresh.`))return;
  setBusy(true);setMessage('');try{
   const uid=auth.currentUser?.uid;if(!uid)throw new Error('Sign in again.');
   const ref=doc(db,'members',member.id),audit=doc(collection(db,'membershipStatusChanges'));
   await runTransaction(db,async tx=>{
    const before=await tx.get(ref);if(!before.exists()||membershipStatus(before.data())!==status)throw new Error('Membership status changed. Reopen the profile and retry.');
    const link=await tx.get(doc(db,'accountLinks',uid));if(!link.exists()||link.data().memberId===member.id)throw new Error('You cannot change your own membership status.');
    const data={membershipStatus:next,membershipStatusChangedAt:serverTimestamp(),membershipStatusChangeId:audit.id};
    if(next==='archived')data.membershipAccessResetAt=serverTimestamp();
    tx.update(ref,data);
    tx.set(audit,{memberId:member.id,previousStatus:status,newStatus:next,reason,effectiveDate:date,notes:notes.trim(),changedBy:uid,changedAt:serverTimestamp()});
    // Invalidate the shared ranking snapshot until the next full statistics refresh.
    tx.set(doc(db,'leaderboardStats','current'),{boards:{},today:localDay(),version:1000000000,publishedAt:serverTimestamp()});
   });
   onChanged?.();
  }catch(e){setMessage('Unable to change status: '+e.message);}finally{setBusy(false);}
 }
 return <section className="pact-member-card pact-membership-management"><h4>Membership Status</h4><MembershipStatusTag member={member}/>
 {editable&&<details><summary>Change membership status</summary><form onSubmit={save} style={{marginTop:'.7rem'}}>
 <label>New status<select style={field} value={next} onChange={e=>setNext(e.target.value)}>{Object.entries(membershipLabels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
 <label>Reason<select required style={field} value={reason} onChange={e=>setReason(e.target.value)}><option value="">Select a reason</option>{reasons.map(r=><option key={r}>{r}</option>)}</select></label>
 <label>Effective date (record only; change applies immediately)<input required type="date" max={localDay()} style={field} value={date} onChange={e=>setDate(e.target.value)}/></label>
 <label>Administrative notes (optional)<textarea style={field} maxLength={500} rows={2} value={notes} onChange={e=>setNotes(e.target.value)}/></label>
 <small>{next==='archived'?'Portal access will be revoked. Restoring membership will not restore elevated roles.':next==='leave'?'Portal access is retained; excluded from current membership statistics.':'Included in current membership statistics.'}</small><div><button type="submit" className="button button--primary button--sm" disabled={busy||next===status||!reason||!date||date>localDay()}>{busy?'Saving…':'Save membership status'}</button></div></form></details>}
 {role==='admin'&&member.id===ownMemberId&&<p><small>Your own membership status is protected.</small></p>}
 <div><button type="button" disabled={historyBusy} onClick={loadHistory}>{historyBusy?'Loading…':'Load membership status history'}</button></div>
 {history&&(!history.length?<p>No recorded status changes.</p>:<div>{history.map(h=><div className="pact-membership-history-entry" key={h.id}><strong>{membershipLabels[h.previousStatus]} → {membershipLabels[h.newStatus]}</strong><div><small>Effective {h.effectiveDate} · {h.reason}</small></div>{h.notes&&<p>{h.notes}</p>}<small>Recorded {h.changedAt?.toDate?.().toLocaleString()||'—'} · Editor {h.changedBy}</small></div>)}</div>)}
 {message&&<p role="alert">{message}</p>}</section>;
}
export function MembershipArchiveBox({title,rows,renderGroup,loading,error}){
 const [open,setOpen]=useState(false),[search,setSearch]=useState('');
 const term=search.trim().toLowerCase();const visible=rows.filter(m=>[m.name,m.firstName,m.lastName,m.id,m.callSign,m.gmrsCallSign].join(' ').toLowerCase().includes(term));
 return <details className="pact-membership-archive" onToggle={e=>setOpen(e.currentTarget.open)}><summary><strong>{title}</strong><span>{loading||error?'—':rows.length} members</span></summary>{open&&<div className="pact-membership-archive-body">{error?<p role="alert">{error}</p>:loading?<p>Loading membership records…</p>:<><label>Search {title.toLowerCase()}<input style={field} type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Name, call sign, PACT ID"/></label>{visible.length?renderGroup({label:title,rows:visible},true):<p>No matching members.</p>}</>}</div>}</details>;
}
