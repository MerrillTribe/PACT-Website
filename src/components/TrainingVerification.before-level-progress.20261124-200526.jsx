import React, {useEffect, useMemo, useState} from 'react';
import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {auth, db} from '../lib/pactFirebase';
import {LEVELS} from '../lib/requirements';

const ELIGIBLE_TYPES = new Set(['equipment', 'course']);
const REQUIREMENTS = LEVELS.flatMap(level =>
  level.items
    .filter(item => ELIGIBLE_TYPES.has(item.type))
    .map(item => ({...item, level: level.level, levelName: level.name}))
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const level = Math.min(4, Math.max(0, Number(currentLevel) || 0));

  useEffect(() => {
    if (!db || !memberId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    const q = query(collection(db, 'trainingClaims'), where('memberId', '==', memberId));
    return onSnapshot(q, snapshot => {
      setClaims(snapshot.docs.map(item => item.data()));
      setLoading(false);
    }, e => {
      setError(e.message || 'Could not load training progress.');
      setLoading(false);
    });
  }, [memberId]);

  const required = LEVELS.flatMap(group =>
    group.items.filter(item => !item.optional).map(item => ({...item, level: group.level}))
  );
  const verifiedIds = new Set(
    claims.filter(item => item.status === 'verified').map(item => item.requirementId)
  );
  const coveredByAward = required.filter(item => item.level <= level).length;
  const separatelyVerified = required.filter(item =>
    item.level > level &&
    ELIGIBLE_TYPES.has(item.type) &&
    verifiedIds.has(item.id)
  ).length;
  const completed = coveredByAward + separatelyVerified;
  const total = required.length;
  const percentage = total ? Math.round(completed / total * 100) : 0;

  return (
    <div style={{
      margin: '1.2rem 0 1.5rem',
      padding: '1.2rem',
      border: '1px solid var(--ifm-color-emphasis-300)',
      borderRadius: '10px',
    }}>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '0.5rem'}}>
        <h2 style={{margin: 0}}>Overall Certification Progress</h2>
        <strong>{loading ? 'Loading…' : `${completed} / ${total} · ${percentage}%`}</strong>
      </div>
      <div role="progressbar" aria-label="Overall certification requirements covered" aria-valuemin={0} aria-valuemax={total} aria-valuenow={loading ? 0 : completed}
        style={{height: '15px', background: 'var(--ifm-color-emphasis-200)', borderRadius: '99px', margin: '1rem 0 0.7rem', overflow: 'hidden'}}>
        <div style={{height: '100%', width: `${loading ? 0 : percentage}%`, background: 'var(--ifm-color-primary)', borderRadius: '99px', transition: 'width 200ms ease'}} />
      </div>
      <p style={{marginBottom: '0.3rem'}}>
        {coveredByAward} covered by previously awarded certification
        {' · '}{separatelyVerified} individually verified toward higher levels.
      </p>
      <small>Counts required numbered items across Levels 1–4, excluding optional items. Previously awarded levels are credited without claiming that each historical item has separate evidence. Attendance and other participation outside awarded levels will count when their verification workflows are implemented.</small>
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
    const requirement = eligible.find(item => item.id === selectedId);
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
    <section style={{marginTop: '2rem'}}>
      <h2>Requirement Verification</h2>
      <p>Request verification for eligible equipment and courses across your available certification levels. Verified requests are retained even when you complete a later level. Certification awards are managed separately.</p>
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
              <option value="">Select equipment or course requirement</option>
              {LEVELS.filter(group => eligible.some(item => item.level === group.level)).map(group => (
                <optgroup key={group.level} label={`Level ${group.level} — ${group.name}`}>
                  {eligible.filter(item => item.level === group.level).map(item => {
                    const claim = newestByRequirement.get(item.id);
                    return (
                      <option key={item.id} value={item.id} disabled={claim?.status === 'pending' || claim?.status === 'verified'}>
                        {item.id} — {item.title}{item.optional ? ' (optional)' : ''}{claim ? ` — ${LABELS[claim.status] || claim.status}` : ''}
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
      <h3 style={{marginTop: '1.4rem'}}>My Requirement Requests</h3>
      {loading ? <p>Loading requests…</p> : claims.length === 0 ? <p>No requirement requests submitted yet.</p> : (
        <ul>
          {[...claims].sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0)).map(claim => (
            <li key={claim.id}>
              <strong>{claim.requirementId}</strong> — {REQUIREMENTS.find(item => item.id === claim.requirementId)?.title || 'Requirement'}
              {' · '}{LABELS[claim.status] || claim.status}
              {claim.completionDate ? ` · ${formatDate(claim.completionDate)}` : ''}
              {claim.reviewNote ? <div><small>Leadership note: {claim.reviewNote}</small></div> : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function TrainingReview() {
  const [claims, setClaims] = useState([]);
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

  async function review(claim, status) {
    setError('');
    setNotice('');
    const user = auth?.currentUser;
    if (!user) return setError('Sign in again to review requests.');
    if (claim.submittedBy === user.uid) return setError('You cannot verify your own request.');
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
    <section style={{marginTop: '2rem'}}>
      <h2>Pending Training Verifications ({claims.length})</h2>
      <p>Confirm documentation or equipment directly before verifying. Requests do not automatically award certification levels.</p>
      {error && <p role="alert" style={{color: 'var(--ifm-color-danger-dark)'}}>{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {claims.length === 0 ? <p>No pending training verification requests.</p> : (
        <div style={{display: 'grid', gap: '1rem'}}>
          {claims.map(claim => {
            const requirement = REQUIREMENTS.find(item => item.id === claim.requirementId);
            const own = claim.submittedBy === auth?.currentUser?.uid;
            return (
              <div key={claim.id} style={{border: '1px solid var(--ifm-color-emphasis-300)', padding: '1rem', borderRadius: '8px'}}>
                <strong>{claim.memberId} · {claim.requirementId} — {requirement?.title || 'Requirement'}</strong>
                <p style={{margin: '0.5rem 0'}}>Completed: {formatDate(claim.completionDate)}{claim.notes ? ` · Member notes: ${claim.notes}` : ''}</p>
                {own ? <p><small>Another authorized leader must review your request.</small></p> : <>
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
