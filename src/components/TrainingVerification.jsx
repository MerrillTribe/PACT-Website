import {sharedSnapshot as onSnapshot} from '../lib/pactSharedSnapshot';
import React, {useEffect, useMemo, useState} from 'react';
import {
  addDoc,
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
const isMemberSubmittable = item => item.id === '1.2' || MANUAL_TYPES.has(item.type);
const REQUIREMENTS = LEVELS.flatMap(level =>
  level.items.map(item => ({...item, level: level.level, levelName: level.name}))
);

function requirementAction(item) {
  if (item.id === '1.1') return 'Verified automatically from PACT membership';
  if (item.type === 'prerequisite') return 'Based on previously awarded certification or leadership review';
  if (item.type === 'net' || item.type === 'netcontrol') return 'Recorded automatically by Net Control';
  if (item.type === 'interface' || item.type === 'exercise') return 'Use My Participation Requests';
  return 'Request verification';
}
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
  const pendingIds = new Set([...latestClaims].filter(([,claim])=>claim.status==='pending').map(([id])=>id));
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

export function TrainingVerification({memberId, currentLevel = 0}) {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [selectedId, setSelectedId] = useState('');
  const [completedOn, setCompletedOn] = useState('');
  const [notes, setNotes] = useState('');

  const level = Math.min(4, Math.max(0, Number(currentLevel) || 0));
  const eligible = useMemo(() => {
    const minimumLevel = level <= 1 ? 1 : level + 1;
    return REQUIREMENTS.filter(item => item.level >= minimumLevel);
  }, [level]);

  useEffect(() => {
    setSelectedId('');
    setNotes('');
    setCompletedOn('');
  }, [memberId, level]);

  useEffect(() => {
    if (!db || !memberId) return;
    setLoading(true);
    setError('');
    const q = query(
      collection(db, 'trainingClaims'),
      where('memberId', '==', memberId)
    );
    return onSnapshot(q, snapshot => {
      setClaims(snapshot.docs.map(item => ({id: item.id, ...item.data()})));
      setLoading(false);
    }, e => {
      setError(e.message || 'Could not load training requests.');
      setLoading(false);
    });
  }, [memberId]);

  const newestByRequirement = useMemo(() => {
    const result = new Map();
    for (const claim of claims) {
      const old = result.get(claim.requirementId);
      const time = claim.createdAt?.toMillis?.() || 0;
      const oldTime = old?.createdAt?.toMillis?.() || 0;
      if (!old || time >= oldTime) result.set(claim.requirementId, claim);
    }
    return result;
  }, [claims]);

  async function submit(event) {
    event.preventDefault();
    setNotice('');
    setError('');
    const requirement = eligible.find(item => item.id === selectedId && isMemberSubmittable(item));
    const prior = newestByRequirement.get(selectedId);
    const user = auth?.currentUser;
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    if (!requirement || !user) return setError('Sign in and select a valid requirement.');
    if (prior?.status === 'pending' || prior?.status === 'verified') {
      return setError('This requirement is already pending or verified.');
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(completedOn) || completedOn > today) {
      return setError('Enter a valid completion date that is not in the future.');
    }
    if (notes.trim().length > 1000) return setError('Notes cannot exceed 1,000 characters.');
    setBusy(true);
    try {
      await addDoc(collection(db, 'trainingClaims'), {
        memberId,
        requirementId: requirement.id,
        kind: requirement.type,
        completionDate: completedOn,
        notes: notes.trim(),
        submittedBy: user.uid,
        status: 'pending',
        createdAt: serverTimestamp(),
      });
      setSelectedId('');
      setCompletedOn('');
      setNotes('');
      setNotice('Requirement submitted for leadership verification.');
    } catch (e) {
      setError(e.message || 'Submission failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="pact-requirement-verification">
      <h2>My Requirement Requests</h2>
      <p>All numbered requirements are listed. Telegram group membership, equipment, courses, and EOC visits can be submitted here. Net check-ins are recorded by Net Control. Participation in events, meetings, and exercises is reported in My Participation Requests.</p>
      {error && <p role="alert" style={{color: 'var(--ifm-color-danger-dark)'}}>{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {eligible.length === 0 ? (
        <p>You have reached Level 4. No additional certification levels are available.</p>
      ) : (
        <form onSubmit={submit} style={{display: 'grid', gap: '0.8rem', padding: '1rem', border: '1px solid var(--ifm-color-emphasis-300)', borderRadius: '8px'}}>
          <h3>Request requirement verification</h3>
          <label>
            Requirement
            <select required value={selectedId} onChange={e => setSelectedId(e.target.value)} style={{display: 'block', width: '100%', padding: '0.6rem'}}>
              <option value="">Select a requirement</option>
              {LEVELS.filter(group => eligible.some(item => item.level === group.level)).map(group => (
                <optgroup key={group.level} label={`Level ${group.level} — ${group.name}`}>
                  {eligible.filter(item => item.level === group.level).map(item => {
                    const claim = newestByRequirement.get(item.id);
                    return (
                      <option key={item.id} value={item.id} disabled={!isMemberSubmittable(item) || claim?.status === 'pending' || claim?.status === 'verified'}>
                        {item.id} — {item.title}{item.optional ? ' (optional)' : ''}{!isMemberSubmittable(item) ? ` — ${requirementAction(item)}` : ''}{claim ? ` — ${LABELS[claim.status] || claim.status}` : ''}
                      </option>
                    );
                  })}
                </optgroup>
              ))}
            </select>
          </label>
          <label>
            Date completed or obtained
            <input type="date" required value={completedOn} max={(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })()} onChange={e => setCompletedOn(e.target.value)} style={{display: 'block', padding: '0.6rem'}} />
          </label>
          <label>
            Notes or certificate details (do not include sensitive information)
            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3} maxLength={1000} placeholder="e.g., course completion date, certificate reference, or equipment details" style={{display: 'block', width: '100%', padding: '0.6rem'}} />
          </label>
          <button type="submit" disabled={busy || !selectedId} className="button button--primary">
            {busy ? 'Submitting…' : 'Request Verification'}
          </button>
        </form>
      )}
      <h3 style={{marginTop: '1.4rem'}}>Pending Requirement Verification</h3>
      {loading ? <p>Loading requests…</p> : !claims.some(claim => claim.status === 'pending') ? <p>No requirement requests awaiting verification.</p> : (
        <ul>
          {claims.filter(claim => claim.status === 'pending').sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0)).map(claim => (
            <li key={claim.id}>
              <strong>{claim.requirementId}</strong> — {REQUIREMENTS.find(item => item.id === claim.requirementId)?.title || 'Requirement'}
              {' '}<span className={`pact-request-status pact-request-status--${['pending','verified','rejected'].includes(claim.status) ? claim.status : 'pending'}`}>{LABELS[claim.status] || claim.status}</span>
              {claim.completionDate ? ` · ${formatDate(claim.completionDate)}` : ''}
              {claim.reviewNote ? <div><small>Leadership note: {claim.reviewNote}</small></div> : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function TrainingReview({role = 'leader'}) {
  const [claims, setClaims] = useState([]);
  const [memberProfiles, setMemberProfiles] = useState({});
  const [memberLookupError, setMemberLookupError] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');
  const [notes, setNotes] = useState({});

  useEffect(() => {
    if (!db) return;
    const q = query(collection(db, 'trainingClaims'), where('status', '==', 'pending'));
    return onSnapshot(q, snapshot => {
      setClaims(snapshot.docs.map(item => ({id: item.id, ...item.data()})));
    }, e => setError(e.message || 'Could not load training review queue.'));
  }, []);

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
      setError(e.message || 'Review failed.');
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
