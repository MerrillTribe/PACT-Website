import {canAccessPortal} from '../lib/membershipStatus.mjs';
import {sharedSnapshot as onSnapshot} from '../lib/pactSharedSnapshot';
import React, {useEffect, useMemo, useState} from 'react';
import {collection, query, where} from 'firebase/firestore';
import {db} from '../lib/pactFirebase';

const normalize = value => String(value ?? '').trim();

// Leadership can review account claims. Only a trusted server-side process
// may write accountLinks: no client-side 'Approve' database operation here.
export default function AccountApprovals({role, onPendingCount}) {
  const [claims, setClaims] = useState([]);
  const [members, setMembers] = useState([]);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!['admin', 'leader'].includes(role)) return;
    onPendingCount?.(null);
    let pendingClaims = false;
    let pendingMembers = false;
    const finish = () => setLoading(!(pendingClaims && pendingMembers));
    const stopClaims = onSnapshot(
      query(collection(db, 'accountClaims'), where('status', '==', 'pending')),
      snap => {
        setClaims(snap.docs.map(d => ({uid: d.id, ...d.data()})));
        onPendingCount?.(snap.size);
        pendingClaims = true;
        finish();
      },
      err => {onPendingCount?.("error"); setError(`Claim queue: ${err.message}`); setLoading(false);}
    );
    const stopMembers = onSnapshot(
      collection(db, 'members'),
      snap => {
        setMembers(snap.docs.map(d => ({id: d.id, ...d.data()})));
        pendingMembers = true;
        finish();
      },
      err => {setError(`Member roster: ${err.message}`); setLoading(false);}
    );
    return () => {stopClaims(); stopMembers();};
  }, [role, onPendingCount]);

  const sortedMembers = useMemo(() => members.filter(canAccessPortal).sort((a, b) =>
    normalize(a.name || `${a.firstName} ${a.lastName}`).localeCompare(
      normalize(b.name || `${b.firstName} ${b.lastName}`)
    )), [members]);

  if (!['admin', 'leader'].includes(role)) return null;

  return (
    <section style={{marginBottom: '2rem'}} aria-label="Member account claims">
      <div className="pact-approval-heading">
  <h2>Account Claim Requests</h2>
  <span className="pact-approval-count" aria-label={`${claims.length} pending requests`}>{claims.length}</span>
</div>
      <p>
        Review each member's identity before linking an account. Select the correct PACT
        member ID below. The final approval must be completed securely on the Membership
        Coordinator's Mac; it cannot be performed from this browser.
      </p>
      {error && <p role="alert" style={{color: 'var(--ifm-color-danger)'}}>{error}</p>}
      {loading ? <p>Loading account requests...</p> : claims.length === 0 ? (
        <p>No pending account claims.</p>
      ) : claims.map(claim => {
        const selectedId = selected[claim.uid] || '';
        const matchedMember = sortedMembers.find(m => m.id === selectedId);
        const requestedCall = normalize(claim.callSign).toUpperCase();
        const suggestions = sortedMembers.filter(m =>
          (requestedCall && normalize(m.callSign).toUpperCase() === requestedCall) ||
          normalize(m.name).toLowerCase() === normalize(claim.name).toLowerCase()
        );
        return (
          <article key={claim.uid} style={{border: '1px solid var(--ifm-color-emphasis-300)', padding: '1rem', borderRadius: 8, marginBottom: '1rem'}}>
            <h3>{normalize(claim.name) || 'Unnamed claimant'}</h3>
            <p>
              <strong>Email:</strong> {normalize(claim.email)}
              {' · '}<strong>Call sign:</strong> {requestedCall || 'Not provided'}
            </p>
            {role === 'admin' && <p style={{overflowWrap: 'anywhere'}}><strong>Firebase UID:</strong> <code>{claim.uid}</code></p>}
            {suggestions.length > 0 && <p><strong>Possible matches:</strong> {suggestions.map(m => `${m.id} (${normalize(m.name)})`).join(', ')}</p>}
            <label style={{display: 'block', maxWidth: 550}}>
              Select existing PACT member (manual verification required)
              <select value={selectedId} style={{width: '100%', padding: '.5rem'}}
                onChange={e => setSelected(prev => ({...prev, [claim.uid]: e.target.value}))}>
                <option value="">Choose a member...</option>
                {sortedMembers.map(m => <option value={m.id} key={m.id}>
                  {m.id} — {normalize(m.name || `${m.firstName} ${m.lastName}`)} {normalize(m.callSign) ? `(${normalize(m.callSign)})` : ''}
                </option>)}
              </select>
            </label>
            {matchedMember && <p>Selected: <strong>{matchedMember.id}</strong> — {normalize(matchedMember.name)}. Confirm identity outside the portal before approval.</p>}
            {role === 'admin' && matchedMember && (
              <div>
                <p>After verifying identity, run this on the secure administrator Mac:</p>
                <pre style={{whiteSpace: 'pre-wrap', overflowWrap: 'anywhere'}}>{`cd ~/Documents/pact-firebase-import && python3 approve_claim.py --uid ${claim.uid} --member-id ${selectedId} --credentials service-account.json && python3 sync_portal_status.py --credentials service-account.json --apply`}</pre>
              </div>
            )}
            {role !== 'admin' && <p>Ask a PACT administrator to finish the secure account link.</p>}
          </article>
        );
      })}
    </section>
  );
}
