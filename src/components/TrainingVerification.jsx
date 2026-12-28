import {sharedSnapshot as onSnapshot} from '../lib/pactSharedSnapshot';
import React, {useEffect, useState} from 'react';
import {
  addDoc,
  getDocsFromServer,
  setDoc,
  collection,
  doc,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {auth, db} from '../lib/pactFirebase';
import {LEVELS} from '../lib/requirements';
import {calculateNetProgress} from '../lib/netProgress';
import {calculateParticipationProgress} from '../lib/participationProgress';

const MANUAL_TYPES = new Set(['equipment', 'course', 'visit']);
export const isMemberSubmittable = item => item.id === '1.2' || MANUAL_TYPES.has(item.type);
const REQUIREMENTS = LEVELS.flatMap(level =>
  level.items.map(item => ({...item, level: level.level, levelName: level.name}))
);

const LABELS = {
  pending: 'Pending verification',
  verified: 'Verified',
  rejected: 'Not approved',
};

function formatDate(date) {
  if (!date) return '';
  const [year, month, day] = date.split('-');
  return `${month}/${day}/${year}`;
}

/**
 * Across-level requirement summary.
 * Previously awarded levels count as covered by their awards, NOT as
 * independently verified documentation. Other levels count only verified
 * equipment/course claims. Optional items are excluded from the denominator.
 */
export function TrainingProgress({memberId, currentLevel = 0}) {
  const [claims, setClaims] = useState([]);
  const [nets, setNets] = useState([]);
  const [participationClaims, setParticipationClaims] = useState([]);
  const [participationLoaded, setParticipationLoaded] = useState(false);
  const [claimsLoaded, setClaimsLoaded] = useState(false);
  const [netsLoaded, setNetsLoaded] = useState(false);
  const [error, setError] = useState('');
  const level = Math.min(4, Math.max(0, Number(currentLevel) || 0));

  useEffect(() => {
    if (!db || !memberId) return;
    setClaims([]);
    setClaimsLoaded(false);
    setError('');
    return onSnapshot(
      query(collection(db, 'trainingClaims'), where('memberId', '==', memberId)),
      snapshot => {
        setClaims(snapshot.docs.map(item => item.data()));
        setClaimsLoaded(true);
      },
      e => {
        setError(`Training claims: ${e.message || 'Unable to load.'}`);
        setClaimsLoaded(true);
      },
    );
  }, [memberId]);

  useEffect(() => {
    if (!db || !memberId) return;
    setNets([]);
    setNetsLoaded(false);
    return onSnapshot(
      query(collection(db, 'netAttendance'), where('memberId', '==', memberId)),
      snapshot => {
        setNets(snapshot.docs.map(item => item.data()));
        setNetsLoaded(true);
      },
      e => {
        setError(`Net attendance: ${e.message || 'Unable to load.'}`);
        setNetsLoaded(true);
      },
    );
  }, [memberId]);

  useEffect(() => {
    if (!db || !memberId) return;
    setParticipationLoaded(false);
    return onSnapshot(
      query(collection(db, 'participationClaims'), where('memberId', '==', memberId)),
      snapshot => {
        setParticipationClaims(snapshot.docs.map(item => item.data()));
        setParticipationLoaded(true);
      },
      e => {
        setError(`Participation claims: ${e.message || 'Unable to load.'}`);
        setParticipationLoaded(true);
      },
    );
  }, [memberId]);

  const loading = !claimsLoaded || !netsLoaded || !participationLoaded;
  const verifiedIds = new Set(
    claims.filter(item => item.status === 'verified').map(item => item.requirementId)
  );
  const latestClaims = new Map();
  for (const claim of claims) {
    const prior = latestClaims.get(claim.requirementId);
    if (!prior || (claim.createdAt?.toMillis?.() || 0) >= (prior.createdAt?.toMillis?.() || 0)) latestClaims.set(claim.requirementId, claim);
  }
  const pendingIds = new Set(claims.filter(claim=>claim.status==='pending').map(claim=>claim.requirementId));
  const netProgress = calculateNetProgress(nets, level);
  const participationProgress = calculateParticipationProgress(participationClaims, level);
  const totalsByLevel = LEVELS.map(group => {
    const items = group.items.filter(item => !item.optional);
    const awarded = group.level <= level;
    const isDone = item => awarded || (item.id === '1.1' && Boolean(memberId)) ||
      (item.type === 'prerequisite' && Number.isInteger(item.prerequisiteLevel) && item.prerequisiteLevel > 0 && level >= item.prerequisiteLevel) ||
      (isMemberSubmittable(item) && verifiedIds.has(item.id)) ||
      (netProgress[item.id] && netProgress[item.id].done >= netProgress[item.id].required) ||
      (participationProgress[item.id] && participationProgress[item.id].done >= participationProgress[item.id].required);
    const done = items.filter(isDone).length;
    const pending = items.filter(item => !isDone(item) && isMemberSubmittable(item) && pendingIds.has(item.id)).length;
    const total = items.length;
    return {
      level: group.level,
      name: group.name,
      done,
      pending,
      total,
      percentage: total ? Math.round((done / total) * 100) : 0,
    };
  });
  const completed = totalsByLevel.reduce((sum, item) => sum + item.done, 0);
  const pending = totalsByLevel.reduce((sum,item)=>sum+item.pending,0);
  const width = (count,total) => `${!loading && total ? count/total*100 : 0}%`;
  const total = totalsByLevel.reduce((sum, item) => sum + item.total, 0);
  const percentage = total ? Math.round((completed / total) * 100) : 0;

  return (
    <div style={{
      margin: '1.2rem 0 1.5rem',
      padding: '1.2rem',
      border: '1px solid var(--ifm-color-emphasis-300)',
      borderRadius: '10px',
    }}>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '0.5rem'}}>
        <h2 style={{margin: 0}}>Overall Certification Progress</h2>
        <strong>{loading ? 'Loading…' : `${completed} / ${total} · ${percentage}%${pending ? ` · ${pending} pending` : ""}`}</strong>
      </div>
      <div
        role="progressbar"
        aria-label="Overall PACT certification progress"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={loading ? 0 : completed}
        aria-valuetext={loading ? "Loading" : `${completed} verified, ${pending} pending, ${total} required`}
        style={{height: 13, background: 'var(--ifm-color-emphasis-200)', borderRadius: 99, overflow: 'hidden', margin: '0.8rem 0 1.2rem'}}
      >
        <div style={{display:'flex',height:'100%'}}><div style={{width:width(completed,total),background:'#b02d3b'}}/><div style={{width:width(pending,total),background:'#e9a0a8'}}/></div>
      </div>
      <div className="pact-training-level-progress">
        {totalsByLevel.map(item => (
          <div key={item.level}>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '0.35rem'}}>
              <strong>Level {item.level} — {item.name}</strong>
              <span style={{fontSize: '0.9rem'}}>{loading ? 'Loading…' : `${item.done} / ${item.total} · ${item.percentage}%${item.pending ? ` · ${item.pending} pending` : ""}`}</span>
              {!loading&&!error&&item.level===level+1&&item.total>0&&item.done===item.total&&<span className="pact-request-status pact-request-status--verified">Tracked requirements complete — pending certification award</span>}
            </div>
            <div
              role="progressbar"
              aria-label={`Level ${item.level} certification requirements covered`}
              aria-valuemin={0}
              aria-valuemax={item.total}
              aria-valuenow={loading ? 0 : item.done}
              aria-valuetext={loading ? "Loading" : `${item.done} verified, ${item.pending} pending, ${item.total} required`}
              style={{height: 9, background: 'var(--ifm-color-emphasis-200)', borderRadius: 99, marginTop: '0.4rem', overflow: 'hidden'}}
            >
              <div style={{display:'flex',height:'100%'}}><div style={{width:width(item.done,item.total),background:'var(--ifm-color-primary)'}}/><div style={{width:width(item.pending,item.total),background:'#8bbce8'}}/></div>
            </div>
          </div>
        ))}
      </div>
      {error && <p role="alert" style={{color: 'var(--ifm-color-danger-dark)'}}>{error}</p>}
    </div>
  );
}

// Read-only history uses the parent checklist's existing live snapshot.
export function RequirementRequestHistory({claims, ready, error}) {
  const ordered = [...claims].sort((a, b) =>
    (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0)
  );
  return (
    <details className="pact-training-request-column pact-requirement-history">
      <summary className="pact-training-summary pact-history-summary">
        <span className="pact-history-chevron" aria-hidden="true" />
        <span className="pact-history-heading">
          <strong>Requirement Request History</strong>
          <small>Previous submissions, verification results, and leadership feedback</small>
        </span>
        {ready && <span className="pact-history-count">{claims.length} {claims.length === 1 ? 'record' : 'records'}</span>}
      </summary>
      <div className="pact-training-details">
        {error ? <p role="alert">Unable to load requirement history: {error}</p> : !ready ? <p>Loading requests...</p> : ordered.length === 0 ? <p>No requirement verification records yet.</p> : (
          <div className="pact-request-list">
            {ordered.map(claim => (
              <div key={claim.id} className="pact-request-item pact-history-item">
                <div>
                  <strong>{claim.requirementId} &mdash; {REQUIREMENTS.find(item => item.id === claim.requirementId)?.title || 'Requirement'}</strong>
                  {claim.completionDate && <small>Completed: {formatDate(claim.completionDate)}</small>}
                  {claim.source === 'leadershipDirect' && <small>Recorded directly by leadership</small>}
                  {claim.notes && <p><small>Submission notes: {claim.notes}</small></p>}
                  {claim.reviewNote && <p><small>Leadership feedback: {claim.reviewNote}</small></p>}
                </div>
                <span className={`pact-request-status pact-request-status--${['pending','verified','rejected'].includes(claim.status) ? claim.status : 'unverified'}`}>
                  {LABELS[claim.status] || claim.status || 'Unknown'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </details>
  );
}

export function TrainingReview({role = 'leader', onPendingCount}) {
  const [claims, setClaims] = useState([]);
  const [memberProfiles, setMemberProfiles] = useState({});
  const [memberLookupError, setMemberLookupError] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');
  const [notes, setNotes] = useState({});

  useEffect(() => {
    if (!db) return;
    onPendingCount?.(null);
    const q = query(collection(db, 'trainingClaims'), where('status', '==', 'pending'));
    return onSnapshot(q, snapshot => {
      setClaims(snapshot.docs.map(item => ({id: item.id, ...item.data()})));
      onPendingCount?.(snapshot.size);
    }, e => {onPendingCount?.('error'); setError(e.message || 'Could not load training review queue.');});
  }, [onPendingCount]);

  // Leadership can read the roster; use it to display names and call signs
  // instead of relying on PACT IDs in the verification queue.
  useEffect(() => {
    if (!db) return;
    return onSnapshot(collection(db, 'members'), snapshot => {
      const profiles = {};
      snapshot.forEach(item => {
        profiles[item.id] = item.data();
      });
      setMemberProfiles(profiles);
      setMemberLookupError('');
    }, e => {
      setMemberLookupError(e.message || 'Unable to load member names.');
    });
  }, []);

  async function review(claim, status) {
    setError('');
    setNotice('');
    const user = auth?.currentUser;
    if (!user) return setError('Sign in again to review requests.');
    if (claim.submittedBy === user.uid && role !== 'admin') return setError('Only an administrator may review their own request.');
    setBusyId(claim.id);
    try {
      await updateDoc(doc(db, 'trainingClaims', claim.id), {
        status,
        reviewedBy: user.uid,
        reviewedAt: serverTimestamp(),
        reviewNote: (notes[claim.id] || '').trim(),
      });
      setNotice(`Requirement ${claim.requirementId} marked ${status}.`);
    } catch (e) {
      setError(claim.requirementId === '1.4' && status === 'verified' && e.code === 'permission-denied' ? 'Unable to verify requirement 1.4. Ask the member to confirm currently published/issued resources in their Resources Dashboard, then try again. Check your review permissions if the issue persists.' : e.message || 'Review failed.');
    } finally {
      setBusyId('');
    }
  }

  return (
    <section className="pact-requirement-verification">
      <div className="pact-approval-heading">
  <h2>Pending Training Verifications</h2>
  <span className="pact-approval-count" aria-label={`${claims.length} pending requests`}>{claims.length}</span>
</div>
      <p>Confirm documentation or equipment directly before verifying. Requests do not automatically award certification levels.</p>
      {error && <p role="alert" style={{color: 'var(--ifm-color-danger-dark)'}}>{error}</p>}
      {memberLookupError && <p role="alert" style={{color: 'var(--ifm-color-danger-dark)'}}>Member name lookup: {memberLookupError}</p>}
      {notice && <p role="status">{notice}</p>}
      {claims.length === 0 ? <p>No pending training verification requests.</p> : (
        <div style={{display: 'grid', gap: '1rem'}}>
          {claims.map(claim => {
            const requirement = REQUIREMENTS.find(item => item.id === claim.requirementId);
            const own = claim.submittedBy === auth?.currentUser?.uid;
            const profile = memberProfiles[claim.memberId];
            const memberName = profile?.name?.trim() ||
              [profile?.firstName, profile?.lastName].filter(Boolean).join(' ').trim() ||
              claim.memberId;
            const callSign = profile?.callSign?.trim();
            return (
              <div key={claim.id} style={{border: '1px solid var(--ifm-color-emphasis-300)', padding: '1rem', borderRadius: '8px'}}>
                <div><strong>{memberName}{callSign ? ` · ${callSign}` : ''}</strong></div>
                <div><strong>{claim.requirementId} — {requirement?.title || 'Requirement'}</strong></div>
                <small>PACT ID: {claim.memberId}</small>
                <p style={{margin: '0.5rem 0'}}>Completed: {formatDate(claim.completionDate)}{claim.notes ? ` · Member notes: ${claim.notes}` : ''}</p>
                {own && role !== 'admin' ? <p><small>Another authorized leader or administrator must review your request.</small></p> : <>
                  {own && role === 'admin' && <p><small>Admin self-review: your identity and review date are recorded.</small></p>}
                  <label>Review note (optional)
                    <input value={notes[claim.id] || ''} maxLength={500} onChange={e => setNotes(prev => ({...prev, [claim.id]: e.target.value}))} style={{display: 'block', width: '100%', padding: '0.5rem'}} />
                  </label>
                  <div style={{display: 'flex', gap: '0.5rem', marginTop: '0.75rem', flexWrap: 'wrap'}}>
                    <button type="button" className="button button--primary" disabled={busyId === claim.id} onClick={() => review(claim, 'verified')}>Verify</button>
                    <button type="button" className="button button--secondary" disabled={busyId === claim.id} onClick={() => review(claim, 'rejected')}>Reject</button>
                  </div>
                </>}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

// Both member entry points share the existing trainingClaims schema.
const todayLocal = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
async function freshClaims(memberId) {
  const snap = await getDocsFromServer(query(collection(db,'trainingClaims'),where('memberId','==',memberId)));
  return snap.docs.map(d=>({id:d.id,...d.data()}));
}
function checkDate(value) {
  const date = new Date(value+'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0,10)!==value || value>todayLocal()) throw new Error('Enter a valid completion date that is not in the future.');
}
async function submitMemberRequirement(memberId, requirement, completedOn, notes) {
  const user=auth.currentUser;
  if(!user || !isMemberSubmittable(requirement)) throw new Error('Select an eligible requirement.');
  checkDate(completedOn);
  if(notes.trim().length>1000) throw new Error('Notes cannot exceed 1,000 characters.');
  const claims=await freshClaims(memberId);
  if(claims.some(c=>c.requirementId===requirement.id && ['verified','pending'].includes(c.status))) throw new Error('This requirement is already pending or verified.');
  await addDoc(collection(db,'trainingClaims'),{memberId,requirementId:requirement.id,kind:requirement.type,completionDate:completedOn,notes:notes.trim(),submittedBy:user.uid,status:'pending',createdAt:serverTimestamp()});
}
const formStyle={display:'grid',gap:'.65rem',padding:'.8rem',border:'1px solid var(--ifm-color-emphasis-300)',borderRadius:8,marginTop:'.65rem'};
const fieldStyle={display:'block',width:'100%',maxWidth:'100%',padding:'.5rem',boxSizing:'border-box'};
export function InlineRequirementRequest({memberId,item,onClose}) {
  const [date,setDate]=useState(''),[notes,setNotes]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[done,setDone]=useState(false);
  async function submit(e){e.preventDefault();if(busy||done)return;setBusy(true);setError('');try{await submitMemberRequirement(memberId,item,date,notes);setDone(true);}catch(e){setError(e.message||'Submission failed.');}finally{setBusy(false);}}
  if(done)return <p role="status">Requirement submitted for leadership verification.</p>;
  return <form onSubmit={submit} style={formStyle}>
    <label>Date completed<input type="date" required max={todayLocal()} value={date} onChange={e=>setDate(e.target.value)} disabled={busy} style={fieldStyle}/></label>
    <label>Notes (optional)<textarea rows={2} maxLength={1000} value={notes} onChange={e=>setNotes(e.target.value)} disabled={busy} style={fieldStyle}/></label>
    {error&&<p role="alert">{error}</p>}
    <div style={{display:'flex',gap:'.5rem',flexWrap:'wrap'}}><button className="button button--primary button--sm" type="submit" disabled={busy}>{busy?'Submitting…':'Submit Request'}</button><button type="button" disabled={busy} onClick={onClose}>Cancel</button></div>
  </form>;
}
export function DirectRequirementVerification({member,role,ownMemberId}) {
  const [open,setOpen]=useState(false),[claims,setClaims]=useState(null),[id,setId]=useState(''),[date,setDate]=useState(''),[notes,setNotes]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
  const memberId=member.id;
  const level=Number(member.certificationLevel||0);
  const eligible=REQUIREMENTS.filter(i=>isMemberSubmittable(i)&&i.level>level);
  const verified=i=>claims?.some(c=>c.requirementId===i.id&&c.status==='verified');
  const pending=claims?.find(c=>c.requirementId===id&&c.status==='pending');
  async function load(){setOpen(true);setBusy(true);setError('');setNotice('');try{setClaims(await freshClaims(memberId));}catch(e){setError(e.message);}finally{setBusy(false);}}
  async function record(e){e.preventDefault();if(busy)return;setBusy(true);setError('');setNotice('');try{
    const user=auth.currentUser, item=eligible.find(i=>i.id===id);
    if(!user||!item||!notes.trim()||notes.trim().length>500)throw new Error('Select a requirement and enter verification notes (maximum 500 characters).');
    if(!['admin','leader'].includes(role)||(role!=='admin'&&ownMemberId===memberId))throw new Error('Another leader must verify your requirement.');
    const fresh=await freshClaims(memberId), matches=fresh.filter(c=>c.requirementId===id);
    if(matches.some(c=>c.status==='verified'))throw new Error('This requirement is already verified.');
    const awaiting=matches.filter(c=>c.status==='pending');
    if(awaiting.length){
      if(awaiting.length>1)throw new Error('Multiple pending requests exist. Resolve them in Pending Training Verifications.');
      if(!pending||pending.id!==awaiting[0].id){setClaims(fresh);throw new Error('A pending request was found. Review its completion date and approve it instead.');}
      await updateDoc(doc(db,'trainingClaims',awaiting[0].id),{status:'verified',reviewedBy:user.uid,reviewedAt:serverTimestamp(),reviewNote:notes.trim()});
    }else{
      if(pending)throw new Error('The pending request changed. Close and reopen to refresh.');
      checkDate(date);
      await setDoc(doc(db,'trainingClaims',`direct_${memberId}_${item.id}`),{memberId,requirementId:item.id,kind:item.type,completionDate:date,notes:'',submittedBy:user.uid,status:'verified',createdAt:serverTimestamp(),reviewedBy:user.uid,reviewedAt:serverTimestamp(),reviewNote:notes.trim(),source:'leadershipDirect'});
    }
    setClaims(fresh.filter(c=>c.requirementId!==id).concat([{requirementId:id,status:'verified'}]));setId('');setDate('');setNotes('');setNotice('Requirement verified. Certification level is unchanged.');
  }catch(e){setError(id==='1.4'&&e.code==='permission-denied'?'Unable to verify requirement 1.4. Ask the member to confirm currently published/issued resources and check your review permissions.':e.message||'Verification failed.');}finally{setBusy(false);}}
  if(!['admin','leader'].includes(role)||(role!=='admin'&&ownMemberId===memberId)||!eligible.length)return null;
  return <div className={`pact-direct-verification${open ? ' pact-direct-verification--open' : ''}`}>
    {!open?<button type="button" onClick={load}>Verify Requirement</button>:<form onSubmit={record} style={formStyle}>
      <h4>Record Requirement Verification</h4>
      {claims===null?<p>{busy?'Loading requirements…':'Unable to load requirements.'}</p>:<>
        <label>Requirement<select required style={fieldStyle} disabled={busy} value={id} onChange={e=>{setId(e.target.value);setDate('');setNotes('');setNotice('');}}><option value="">Select a requirement</option>{eligible.map(i=><option key={i.id} value={i.id} disabled={verified(i)}>{i.id} — {i.title}{verified(i)?' — Verified':claims.some(c=>c.requirementId===i.id&&c.status==='pending')?' — Pending request':''}</option>)}</select></label>
        {pending?<p>Existing request · Completed {formatDate(pending.completionDate)}{pending.notes?' · '+pending.notes:''}. This action approves the existing request.</p>:<label>Date completed<input required type="date" max={todayLocal()} style={fieldStyle} value={date} disabled={busy} onChange={e=>setDate(e.target.value)}/></label>}
        <label>Verification notes (required)<textarea required maxLength={500} rows={3} style={fieldStyle} value={notes} disabled={busy} onChange={e=>setNotes(e.target.value)}/></label>
        <button type="submit" className="button button--primary button--sm" disabled={busy||!id||!notes.trim()}>{busy?'Saving…':pending?'Approve Existing Request':'Record Verification'}</button>
      </>}
      {error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}
      <button type="button" disabled={busy} onClick={()=>{setOpen(false);setClaims(null);setId('');setDate('');setNotes('');setError('');setNotice('');}}>Close Verification</button>
    </form>}
  </div>;
}
