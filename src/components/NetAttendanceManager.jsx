import {isCurrentMember} from '../lib/membershipStatus.mjs';
import {sharedSnapshot as onSnapshot} from '../lib/pactSharedSnapshot';
import React, {useEffect, useMemo, useState} from 'react';
import {
  collection,
  doc,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {auth, db} from '../lib/pactFirebase';

function todayLocal() {
  const date = new Date();
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0')].join('-');
}

function normalize(value) {
  return String(value || '').trim().toUpperCase();
}

function parseCalls(text) {
  return [...new Set(
    text.split(/[\s,;]+/).map(normalize).filter(Boolean),
  )];
}

const CALL_PATTERN = /^[A-Z0-9/]{2,24}$/;
const panel = {
  border: '1px solid var(--ifm-color-emphasis-300)',
  borderRadius: 10,
  padding: '1.25rem',
  marginBottom: '1.5rem',
};
const field = {display: 'block', width: '100%', padding: '0.55rem'};

export default function NetAttendanceManager({notify, active = true}) {
  const [date, setDate] = useState(todayLocal);
  const [rawCalls, setRawCalls] = useState('');
  const [netControlCall, setNetControlCall] = useState('');
  const [roster, setRoster] = useState([]);
  const [entries, setEntries] = useState([]);
  const [rosterLoading, setRosterLoading] = useState(true);
  const [entriesLoading, setEntriesLoading] = useState(true);
  const [rosterError, setRosterError] = useState('');
  const [entriesError, setEntriesError] = useState('');
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState(null);

  // Only the non-private members collection is loaded. Contact information
  // in memberPrivate is never fetched or displayed by this component.
  useEffect(() => {
    if (!active) { setRosterLoading(true); return; }
    setRosterLoading(true);
    if (!db) {
      setRosterError('Firebase is unavailable.');
      setRosterLoading(false);
      return;
    }
    return onSnapshot(
      collection(db, 'members'),
      snapshot => {
        setRoster(snapshot.docs.map(item => ({id: item.id, ...item.data()})));
        setRosterError('');
        setRosterLoading(false);
      },
      error => {
        setRosterError(error.message || 'Cannot load membership roster.');
        setRosterLoading(false);
      },
    );
  }, [active]);

  useEffect(() => {
    if (!active) { setEntriesLoading(true); return; }
    if (!db || !date) return undefined;
    setEntriesLoading(true);
    setEntriesError('');
    return onSnapshot(
      query(collection(db, 'netAttendance'), where('sessionId', '==', `training-${date}`)),
      snapshot => {
        setEntries(snapshot.docs.map(item => ({id: item.id, ...item.data()}))
          .sort((a, b) => (a.callSign || '').localeCompare(b.callSign || '')));
        setEntriesLoading(false);
      },
      error => {
        setEntriesError(error.message || 'Cannot load check-ins.');
        setEntriesLoading(false);
      },
    );
  }, [date, active]);

  const calls = useMemo(() => parseCalls(rawCalls), [rawCalls]);
  const chosenController = normalize(netControlCall);

  const rosterIndex = useMemo(() => {
    const index = new Map();
    for (const member of roster) {
      if (!isCurrentMember(member)) continue;
      const call = normalize(member.callSign);
      if (!call) continue;
      const candidates = index.get(call) || [];
      candidates.push(member);
      index.set(call, candidates);
    }
    return index;
  }, [roster]);

  const recordedMemberIds = useMemo(() => new Set(entries.filter(entry => entry.memberId).map(entry => entry.memberId)), [entries]);
  const recordedCallSigns = useMemo(() => new Set(entries.map(entry => normalize(entry.callSign))), [entries]);
  const preview = useMemo(() => calls.map(call => {
    if (!CALL_PATTERN.test(call)) return {call, status: 'invalid'};
    const matches = rosterIndex.get(call) || [];
    if (matches.length > 1) return {call, status: 'ambiguous'};
    // Do not allow a guest entry and a member entry for the same call sign
    // on the same night, even if the roster changed since it was recorded.
    if (recordedCallSigns.has(call)) return {
      call, member: matches[0] || null, status: 'already recorded',
    };
    if (matches.length === 1) {
      const member = matches[0];
      if (recordedMemberIds.has(member.id)) return {call, member, status: 'already recorded'};
      return {call, member, status: 'member ready'};
    }
    // Firestore guest IDs are built from call signs. A slash would be
    // interpreted as a document path separator, so flag portable suffixes
    // for review rather than silently altering the operator's call sign.
    if (call.includes('/')) return {call, status: 'guest suffix unsupported'};
    return {call, status: 'guest ready'};
  }), [calls, rosterIndex, recordedMemberIds, recordedCallSigns]);

  const ready = preview.filter(item =>
    item.status === 'member ready' || item.status === 'guest ready');
  const memberReadyCount = ready.filter(item => item.status === 'member ready').length;
  const guestReadyCount = ready.filter(item => item.status === 'guest ready').length;
  const controllerRows = preview.filter(item => item.call === chosenController);
  const controllerValid = !chosenController || (
    controllerRows.length === 1 &&
    ['member ready', 'guest ready', 'already recorded'].includes(controllerRows[0].status)
  );
  const dateValid = /^\d{4}-\d{2}-\d{2}$/.test(date) && date <= todayLocal();

  async function recordAll(event) {
    event.preventDefault();
    if (busy || rosterLoading || entriesLoading || rosterError || entriesError || !dateValid) return;
    if (!controllerValid) {
      setResults({saved: [], skipped: [], failed: [], error: 'The Net Control call sign must appear in the list and cannot be ambiguous or invalid.'});
      return;
    }
    if (ready.length === 0) return;
    if (!auth?.currentUser) {
      setResults({saved: [], skipped: [], failed: [], error: 'Sign in before recording attendance.'});
      return;
    }

    setBusy(true);
    setResults(null);
    const saved = [];
    const failed = [];
    const skipped = preview.filter(item => item.status !== 'ready')
      .map(item => `${item.call}: ${item.status}`);

    // Intentionally process individual documents, not an all-or-nothing batch.
    // This preserves valid check-ins if another operator has recorded a duplicate.
    // Firestore rules allow create only; overwriting an existing entry is denied.
    for (const item of ready) {
      const sessionId = `training-${date}`;
      const guest = item.status === 'guest ready';
      const entryId = guest
        ? `${sessionId}_guest_${item.call}`
        : `${sessionId}_${item.member.id}`;
      const payload = {
        sessionId,
        callSign: item.call,
        date,
        role: item.call === chosenController ? 'netControl' : 'checkIn',
        verified: true,
        enteredBy: auth.currentUser.uid,
        enteredAt: serverTimestamp(),
        ...(guest
          ? {attendeeType: 'guest'}
          : {memberId: item.member.id}),
      };
      try {
        await setDoc(doc(db, 'netAttendance', entryId), payload);
        saved.push(item.call);
      } catch (error) {
        // Firestore can deny an existing document as an update. Such records
        // should be reported for review, never silently overwritten.
        failed.push(`${item.call}: ${error?.message || 'Unable to write'}`);
      }
    }
    setBusy(false);
    setResults({saved, skipped, failed});
    if (saved.length) {
      notify?.(`${saved.length} training net check-in${saved.length === 1 ? '' : 's'} recorded.`);
      const savedSet = new Set(saved);
      setRawCalls(previous => parseCalls(previous).filter(call => !savedSet.has(call)).join('\n'));
      if (savedSet.has(chosenController)) setNetControlCall('');
    }
  }

  return (
    <section>
      <div style={panel}>
        <h2>Weekly Training Net Attendance</h2>
        <p>Paste or type call signs and record matched PACT members and nonmember guests together. Member IDs are matched behind the scenes and never shown.</p>
        <form onSubmit={recordAll} style={{display: 'grid', gap: '1rem'}}>
          <label>Net date
            <input type="date" required max={todayLocal()} value={date}
              onChange={event => {setDate(event.target.value); setResults(null);}} style={field} />
          </label>
          <label>Call signs
            <textarea rows={7} value={rawCalls} placeholder={'One call sign per line, or separate with commas or spaces\nK3BYU\nK7ABC\nKI7XYZ'}
              onChange={event => {setRawCalls(event.target.value); setResults(null);}}
              style={{...field, fontFamily: 'monospace'}} />
          </label>
          <label>Net Control call sign (optional; must be in the list)
            <input type="text" value={netControlCall} placeholder="Call sign from the list"
              onChange={event => {setNetControlCall(event.target.value); setResults(null);}} style={field} />
          </label>
          <p style={{margin: 0}}>{calls.length} unique call sign{calls.length === 1 ? '' : 's'} entered. {ready.length} ready ({memberReadyCount} PACT members, {guestReadyCount} guests).</p>

          {rosterLoading && <p>Loading membership roster…</p>}
          {entriesLoading && <p>Checking existing attendance…</p>}
          {rosterError && <p role="alert" style={{color: 'var(--ifm-color-danger)'}}>Roster: {rosterError}</p>}
          {entriesError && <p role="alert" style={{color: 'var(--ifm-color-danger)'}}>Attendance: {entriesError}</p>}
          {!controllerValid && <p role="alert" style={{color: 'var(--ifm-color-danger)'}}>Net Control call sign must be in the list and cannot be ambiguous or invalid.</p>}
          {!dateValid && <p role="alert" style={{color: 'var(--ifm-color-danger)'}}>Choose a valid net date that is not in the future.</p>}

          {preview.length > 0 && (
            <div style={{overflowX: 'auto'}}>
              <table style={{width: '100%'}}>
                <thead><tr><th>Call sign</th><th>Member</th><th>Role</th><th>Status</th><th></th></tr></thead>
                <tbody>{preview.map(item => (
                  <tr key={item.call}>
                    <td><strong>{item.call}</strong></td>
                    <td>{item.member?.name || (item.status === 'ambiguous' ? 'Multiple matches' : item.status === 'guest ready' ? 'Guest operator' : '—')}</td>
                    <td>{item.call === chosenController ? 'Net Control' : 'Check-in'}</td>
                    <td>{item.status === 'member ready' ? 'PACT member — ready' : item.status === 'guest ready' ? 'Guest — ready' : item.status}</td>
                    <td><button type="button" className="button button--sm button--secondary"
                      onClick={() => {setRawCalls(preview.filter(row => row.call !== item.call).map(row => row.call).join('\n')); if (chosenController === item.call) setNetControlCall('');}}
                      aria-label={`Remove ${item.call}`}>Remove</button></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}

          <button type="submit" className="button button--primary"
            disabled={busy || rosterLoading || entriesLoading || !!rosterError || !!entriesError || !dateValid || !controllerValid || ready.length === 0}>
            {busy ? 'Recording check-ins…' : `Record ${ready.length} check-in${ready.length === 1 ? '' : 's'}`}
          </button>
        </form>

        {results && <div role="status" style={{marginTop: '1rem'}}>
          {results.error && <p>{results.error}</p>}
          <p>{results.saved.length} recorded; {results.skipped.length} skipped; {results.failed.length} failed.</p>
          {results.skipped.length > 0 && <p>Skipped: {results.skipped.join('; ')}</p>}
          {results.failed.length > 0 && <p style={{color: 'var(--ifm-color-danger)'}}>Failed: {results.failed.join('; ')}</p>}
        </div>}
      </div>

      <div style={panel}>
        <h2>Recorded Check-ins — {date}</h2>
        <p>{entries.filter(item => item.attendeeType !== 'guest').length} PACT members · {entries.filter(item => item.attendeeType === 'guest').length} guests · {entries.length} total</p>
        {entriesLoading ? <p>Loading…</p> : entriesError ? <p role="alert">{entriesError}</p> : entries.length === 0
          ? <p>No check-ins recorded for this net.</p>
          : <div style={{overflowX: 'auto'}}>
            <table style={{width: '100%'}}>
              <thead><tr><th>Call sign</th><th>Attendee</th><th>Role</th></tr></thead>
              <tbody>{entries.map(item => (
                <tr key={item.id}><td>{roster.find(m=>m.id===item.memberId)?.callSign || item.callSign}{item.memberId && roster.find(m=>m.id===item.memberId)?.callSign && normalize(roster.find(m=>m.id===item.memberId).callSign)!==normalize(item.callSign) && <div><small>Recorded as {item.callSign}</small></div>}</td><td>{item.attendeeType === 'guest' ? 'Guest' : 'PACT member'}</td>
                  <td>{item.role === 'netControl' ? 'Net Control' : 'Checked in'}</td></tr>
              ))}</tbody>
            </table>
          </div>}
      </div>
    </section>
  );
}
