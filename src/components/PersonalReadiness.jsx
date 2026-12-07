import React,{useEffect,useState} from 'react';
import {doc,onSnapshot,setDoc,serverTimestamp} from 'firebase/firestore';
import {db} from '../lib/pactFirebase';
import {ReviewStatus,ReadinessBar,reviewDate,formatReviewDate} from './ReadinessDisplay';
const groups=[
 ['Operational Qualifications', [['license','I have confirmed that my amateur radio license is current.']]],
 ['Communications Equipment', [['frequencies','PACT frequencies are programmed and tested.','/docs/operations/pact-frequencies'],['radio','Portable VHF/UHF radio is functional.'],['power','Batteries are charged and backup power is available.'],['antenna','Portable antenna and necessary accessories are ready.']]],
 ['Deployment Equipment', [['kit','Personal deployment kit is ready.'],['ppe','Suitable clothing and personal protective equipment are available.'],['forms','Printed N-0 reporting forms.']]],
 ['Operational Familiarity', [['activation','I have reviewed activation procedures and will not self-activate.','/docs/operations/activation'],['deployment','I have reviewed deployment procedures.','/docs/operations/deployment'],['district','I am familiar with my assigned district.'],['reporting','I am familiar with PACT reporting procedures.']]]
];
const keys=groups.flatMap(g=>g[1].map(x=>x[0]));
const blank=()=>Object.fromEntries(keys.map(k=>[k,false]));
const panel={border:'1px solid var(--ifm-color-emphasis-300)',borderRadius:12,padding:'1rem',margin:'1.5rem 0'};
export default function PersonalReadiness({memberId,member}){
 const [checks,setChecks]=useState(blank),[review,setReview]=useState(null),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[dirty,setDirty]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 useEffect(()=>{if(!db||!memberId){setLoading(false);return;}return onSnapshot(doc(db,'personalReadiness',memberId),snap=>{const data=snap.data();setChecks(Object.fromEntries(keys.map(k=>[k,data?.checks?.[k]===true])));setReview(data?.reviewedAt||null);setDirty(false);setLoading(false);setError('');},e=>{setError(e.message);setLoading(false);});},[memberId]);
 const certified=Number(member?.certificationLevel||0)>=1;
 const total=keys.length+1,done=keys.filter(k=>checks[k]).length+Number(certified);
 const date=reviewDate(review);
 const due=date?new Date(date.getTime()+90*86400000):null;
 const categories=groups.map(([title,items],i)=>({title,items,done:items.filter(([key])=>checks[key]).length+(i===0?Number(certified):0),total:items.length+(i===0?1:0)}));
 async function save(){if(busy||loading||!memberId||error)return;setBusy(true);setMessage('');try{await setDoc(doc(db,'personalReadiness',memberId),{checks,reviewedAt:serverTimestamp()});setMessage('Readiness review saved.');}catch(e){setMessage('Unable to save: '+e.message);}finally{setBusy(false);}}
 return <section style={panel} className="pact-ready-dashboard"><h2>My Deployment Readiness</h2><p>Prepare your equipment and review operational procedures before activation. This is a personal self-assessment, not deployment authorization or a declaration of availability.</p>
 {loading?<p>Loading readiness checklist…</p>:error?<p role="alert">Unable to load readiness checklist: {error}</p>:!memberId?<p>A linked membership account is required.</p>:<>
 <div className="pact-ready-overview"><svg viewBox="0 0 120 120" className="pact-ready-ring" role="img" aria-label={`${done} of ${total} readiness items completed`}><circle cx="60" cy="60" r="49" fill="none" stroke="var(--ifm-color-emphasis-200)" strokeWidth="9"/><circle cx="60" cy="60" r="49" fill="none" stroke="#b02d3b" strokeWidth="9" strokeLinecap="round" pathLength="100" strokeDasharray={`${100*done/total} 100`} transform="rotate(-90 60 60)" style={{visibility:done?'visible':'hidden'}}/><text x="60" y="57" textAnchor="middle" fontSize="25" fontWeight="700" fill="currentColor">{Math.round(done/total*100)}%</text><text x="60" y="75" textAnchor="middle" fontSize="11" fill="currentColor">{done} of {total} items</text></svg>
 <div className="pact-ready-bars">{categories.map(g=><ReadinessBar key={g.title} label={g.title} done={g.done} total={g.total}/>)}</div></div>
 <div className="pact-ready-review"><div><small>Last readiness review</small><strong>{formatReviewDate(date)}</strong></div><div><small>Next recommended review</small><strong>{due?formatReviewDate(due):'Review recommended now'}</strong></div><ReviewStatus date={date}/></div>
 <h3>Readiness Checklist</h3><fieldset disabled={busy} className="pact-ready-fieldset">{categories.map(({title,items,done,total},i)=><details key={title} className="pact-ready-group"><summary><span className="pact-ready-chevron" aria-hidden="true"/><span><strong>{title}</strong><small>{done} of {total} completed</small></span><span className={'pact-request-status pact-request-status--'+(done===total?'verified':'pending')}>{done===total?'✓ Complete':'Incomplete'}</span></summary><ReadinessBar label={title+' progress'} done={done} total={total}/><div className="pact-ready-items">{i===0&&<div><strong>{certified?'✓':'○'} PACT certification (Level 1 or higher)</strong> <small>— automatically calculated</small></div>}{items.map(([key,label,url])=><label key={key}><input type="checkbox" checked={checks[key]} onChange={e=>{setChecks(old=>({...old,[key]:e.target.checked}));setDirty(true);setMessage('');}}/><span>{label} {url&&<a href={url} target="_blank" rel="noopener noreferrer">Review resource</a>}</span></label>)}</div></details>)}</fieldset>
 {dirty&&<p><small>Unsaved changes</small></p>}<button type="button" className="button button--primary" disabled={busy} onClick={save}>{busy?'Saving…':'Confirm & Save Readiness Review'}</button>{message&&<p role="status">{message}</p>}</>}</section>;
}
