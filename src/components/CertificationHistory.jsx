import React,{useState} from 'react';
import {collection,doc,getDocsFromServer,query,where,writeBatch,serverTimestamp} from 'firebase/firestore';
import {auth,db} from '../lib/pactFirebase';
import {CERTIFICATION_DATE_COLLECTION,certificationDay,memberAwardRecords,awardDateError} from '../lib/certificationDates.mjs';
import {TrainingProgress} from './TrainingVerification';

const names=['Not Certified','Participant','Support','Independent','Leader'];
export async function loadCertificationDates(memberId) {
  const snapshot=await getDocsFromServer(query(collection(db,CERTIFICATION_DATE_COLLECTION),where('memberId','==',memberId)));
  const records=snapshot.docs.map(d=>({...d.data(),id:d.id}));
  return {records,byLevel:memberAwardRecords(records,memberId)};
}
export function writeCertificationDate(writer,{memberId,level,previousLevel,awardedOn,source}) {
  writer.set(doc(collection(db,CERTIFICATION_DATE_COLLECTION)),{
    memberId,level,previousLevel,awardedOn,source,changedBy:auth.currentUser.uid,changedAt:serverTimestamp(),
  });
}
const datesFrom = state => Object.fromEntries([1,2,3,4].map(n=>[n,state.byLevel[n]?.awardedOn||'']));
export default function CertificationHistory({member,role}) {
  const current=Math.min(4,Math.max(0,Number(member.certificationLevel)||0));
  const canEdit=role==='admin';
  const [state,setState]=useState(null),[draft,setDraft]=useState({}),[busy,setBusy]=useState(false);
  const [error,setError]=useState(''),[message,setMessage]=useState(''),[showProgress,setShowProgress]=useState(false),[showAudit,setShowAudit]=useState(false);
  async function load() {
    setBusy(true);setError('');setMessage('');
    try{const result=await loadCertificationDates(member.id);setState(result);setDraft(datesFrom(result));}
    catch(e){setError(e.message||'Unable to load certification history.');}finally{setBusy(false);}
  }
  async function save() {
    if(!canEdit||!state||busy)return;
    const before=datesFrom(state);
    const changed=[1,2,3,4].filter(n=>n<=current && (draft[n]||'')!==before[n]);
    if(!changed.length){setMessage('No date changes to save.');return;}
    const validation=awardDateError({...before,...draft});
    if(validation){setError(validation);return;}
    setBusy(true);setError('');setMessage('');
    try{
      // Detect another administrator's edit since this form was loaded.
      const latest=await loadCertificationDates(member.id);
      if(changed.some(n=>(latest.byLevel[n]?.id||'')!==(state.byLevel[n]?.id||'')))throw new Error('Another administrator changed these dates. Reload the history before editing.');
      const combined={...datesFrom(latest),...Object.fromEntries(changed.map(n=>[n,draft[n]||'']))};
      const conflict=awardDateError(combined);if(conflict)throw new Error(conflict);
      const batch=writeBatch(db);
      for(const n of changed)writeCertificationDate(batch,{memberId:member.id,level:n,previousLevel:latest.byLevel[n]?.previousLevel??(n-1),awardedOn:draft[n]||'',source:'history'});
      await batch.commit();
      const updated=await loadCertificationDates(member.id);setState(updated);setDraft(datesFrom(updated));
      setMessage('Award dates saved. Refresh All Statistics to update Recent Certification Advancements.');
    }catch(e){setError(e.message||'Unable to save certification dates.');}finally{setBusy(false);}
  }
  return <section className="pact-member-card">
    <h4>Certification History</h4>
    <p><small>Record the original award dates, not the date the information was entered. Leave unknown dates blank.</small></p>
    {!state?<button type="button" className="button button--secondary button--sm" disabled={busy} onClick={load}>{busy?'Loading…':'Load certification history'}</button>:<>
      {[1,2,3,4].map(n=><div className="pact-member-kv" key={n} style={{flexWrap:'wrap',gap:'.45rem'}}>
        <div><strong>Level {n} — {names[n]}</strong><div><small>{n<=current?'Awarded':state.byLevel[n]?.awardedOn?'Historical award — not current':'Not yet awarded'}</small></div></div>
        {n<=current&&canEdit?<input type="date" aria-label={`Level ${n} award date`} max={certificationDay()} value={draft[n]||''} disabled={busy} onChange={e=>setDraft(old=>({...old,[n]:e.target.value}))}/>:<span>{state.byLevel[n]?.awardedOn||'—'}</span>}
      </div>)}
      <div className="pact-member-action-row" style={{marginTop:'.8rem'}}>
        {canEdit&&current>0&&<button type="button" className="button button--primary button--sm" disabled={busy} onClick={save}>{busy?'Saving…':'Save certification dates'}</button>}
        <button type="button" className="button button--secondary button--sm" disabled={busy} onClick={load}>Reload dates</button>
        <button type="button" className="button button--secondary button--sm" onClick={()=>setShowAudit(v=>!v)}>{showAudit?'Hide':'View'} date changes</button>
      </div>
      {showAudit&&<div style={{marginTop:'.8rem'}}>{!state.records.length?<p>No date changes recorded.</p>:<ul>{[...state.records].sort((a,b)=>(b.changedAt?.toMillis?.()||0)-(a.changedAt?.toMillis?.()||0)).map(r=><li key={r.id}><small>Level {r.level}: {r.awardedOn||'Date cleared'} · entered {r.changedAt?.toDate?.().toLocaleDateString('en-US',{timeZone:'America/Denver'})||'—'} · {r.changedBy}</small></li>)}</ul>}</div>}
    </>}
    {error&&<p role="alert" style={{color:'var(--ifm-color-danger)'}}>{error}</p>}{message&&<p role="status">{message}</p>}
    <div style={{marginTop:'.8rem'}}><button type="button" className="button button--secondary button--sm" onClick={()=>setShowProgress(v=>!v)}>{showProgress?'Hide':'Review'} certification progress</button></div>
    {showProgress&&<>{current===0&&<p><small>PACT registration is verified automatically. Telegram participation still requires manual confirmation before awarding certification.</small></p>}<TrainingProgress memberId={member.id} currentLevel={current}/></>}
  </section>;
}
