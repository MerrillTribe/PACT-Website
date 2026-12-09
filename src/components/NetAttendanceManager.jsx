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

function recentNetDates() {
  const today = new Date(); today.setHours(12,0,0,0);
  const dates = [];
  for (let i=0;i<90;i++) {
    const d = new Date(today); d.setDate(d.getDate()-i);
    if (d.getDay()===3) dates.push([d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'));
  }
  return dates;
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

  const [history, setHistory] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [historyReady, setHistoryReady] = useState(false);
  const [statusesReady, setStatusesReady] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [statusError, setStatusError] = useState('');
  const [selectedStatus, setSelectedStatus] = useState(null);
  const [cancelBusy, setCancelBusy] = useState(false);
  const [cancelError, setCancelError] = useState('');
  const netDates = recentNetDates();
  const firstDate = netDates[netDates.length-1];
  const lastDate = netDates[0];
  useEffect(() => {
    setHistoryReady(false); setStatusesReady(false);
    if (!active || !db) return;
    setHistoryError(''); setStatusError('');
    const a = onSnapshot(query(collection(db,'netAttendance'),where('date','>=',firstDate),where('date','<=',lastDate)),
      snap=>{setHistory(snap.docs.map(d=>d.data()));setHistoryReady(true);setHistoryError('');},
      e=>{setHistoryReady(false);setHistoryError(e.message);});
    const b = onSnapshot(query(collection(db,'netSessionStatus'),where('date','>=',firstDate),where('date','<=',lastDate)),
      snap=>{setStatuses(snap.docs.map(d=>d.data()));setStatusesReady(true);setStatusError('');},
      e=>{setStatusesReady(false);setStatusError(e.message);});
    return ()=>{a();b();};
  },[active,firstDate,lastDate]);
  useEffect(()=>{
    setSelectedStatus(null); setCancelError('');
    if (!active || !db || !date) return;
    return onSnapshot(doc(db,'netSessionStatus',date),snap=>{
      setSelectedStatus({date,cancelled:snap.exists() && snap.data().cancelled===true,reason:snap.exists()?snap.data().reason:''});setCancelError('');
    },e=>{setSelectedStatus(null);setCancelError(e.message);});
  },[active,date]);
  const statusKnown=selectedStatus?.date===date;
  const cancelled=statusKnown && selectedStatus.cancelled;
  const rows=netDates.map(d=>{
    const records=history.filter(r=>r.date===d && r.verified===true);
    const guests=records.filter(r=>r.attendeeType==='guest').length;
    const cancellation=statuses.find(r=>r.date===d && r.cancelled===true);
    return {date:d,guests,members:records.length-guests,total:records.length,cancellation};
  });
  async function changeCancellation() {
    if (!statusKnown || busy || cancelBusy || entriesLoading || entriesError || !dateValid || !auth?.currentUser) return;
    if (!cancelled && entries.length) return;
    if (new Date(date+'T12:00:00').getDay()!==3) return;
    const reason=cancelled?'':window.prompt('Cancellation reason (optional):','');
    if (reason===null) return;
    if (!window.confirm(cancelled?'Undo cancellation for '+date+'?':'Mark '+date+' as cancelled?')) return;
    setCancelBusy(true);setCancelError('');
    try {
      await setDoc(doc(db,'netSessionStatus',date),{date,cancelled:!cancelled,reason:reason.trim().slice(0,300),updatedBy:auth.currentUser.uid,updatedAt:serverTimestamp()});
      notify?.(cancelled?'Cancellation removed.':'Net marked cancelled.');
    } catch(e) {setCancelError(e.message || 'Unable to update cancellation.');}
    finally {setCancelBusy(false);}
  }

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
    if (!statusKnown || cancelled || cancelBusy || busy || rosterLoading || entriesLoading || rosterError || entriesError || !dateValid) return;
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
              disabled={busy || cancelBusy} onChange={event => {setDate(event.target.value); setResults(null);}} style={field} />
          </label>
          {cancelled && <p role="status">This net is cancelled. Undo the cancellation before recording check-ins.</p>}
          {cancelError && <p role="alert">{cancelError}</p>}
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
            disabled={!statusKnown || cancelled || cancelBusy || busy || rosterLoading || entriesLoading || !!rosterError || !!entriesError || !dateValid || !controllerValid || ready.length === 0}>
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
        <h2>Recorded Participation</h2>
        <p>Weekly Training Nets — Last 90 Days</p>
        {historyError || statusError ? <p role="alert">Unable to load net history: {historyError || statusError}</p> : !historyReady || !statusesReady ? <p>Loading net history…</p> : <>
          <p><strong>{rows.length}</strong> scheduled · <strong>{rows.filter(r=>r.total && !r.cancellation).length}</strong> recorded · <strong>{rows.filter(r=>!r.total && !r.cancellation).length}</strong> not recorded · <strong>{rows.filter(r=>r.cancellation && !r.total).length}</strong> cancelled{rows.some(r=>r.total && r.cancellation) && <> · <strong>{rows.filter(r=>r.total && r.cancellation).length}</strong> need review</>}</p>
          <div style={{overflowX:'auto'}}><table style={{width:'100%'}}>
            <thead><tr><th>Net date</th><th>Members</th><th>Guests</th><th>Total</th><th>Status</th></tr></thead>
            <tbody>{rows.map(r=>{
              const conflict=r.cancellation && r.total;
              const label=conflict?'Needs review':r.cancellation?'Cancelled':r.total?'Recorded':'Not Recorded';
              const colors=conflict?['#fff0c2','#744b00']:r.cancellation?['#ebedf0','#56616d']:r.total?['#d5f4dd','#155f32']:['#f9d9dc','#98212d'];
              return <tr key={r.date}><td><button type="button" className="button button--sm button--secondary" disabled={busy || cancelBusy} aria-pressed={date===r.date} onClick={()=>{setDate(r.date);setResults(null);}}>{r.date}</button></td><td>{r.members}</td><td>{r.guests}</td><td>{r.total}</td><td><span style={{display:'inline-block',borderRadius:999,padding:'3px 9px',fontSize:'.8rem',fontWeight:600,background:colors[0],color:colors[1]}}>{label}</span>{r.cancellation?.reason && <div><small>{r.cancellation.reason}</small></div>}</td></tr>;
            })}</tbody>
          </table></div>
          <small>Select a net date to review its check-ins below. A cancelled net is not an unrecorded net.</small>
        </>}
      </div>
      <div style={panel}>
        <h2>Recorded Check-ins — {date}</h2>
        {statusKnown && cancelled && <p><strong>Cancelled</strong>{selectedStatus.reason ? ` — ${selectedStatus.reason}` : ''}</p>}
        {statusKnown && cancelled && entries.length>0 && !entriesLoading && <p role="alert">Attendance exists for this cancelled net. Undo cancellation to resolve the conflict.</p>}
        <button type="button" className="button button--sm button--secondary" style={{marginBottom:'.75rem'}} disabled={!statusKnown || busy || cancelBusy || entriesLoading || !!entriesError || !dateValid || new Date(date+'T12:00:00').getDay()!==3 || (!cancelled && entries.length>0)} onClick={changeCancellation}>{cancelled?'Undo cancellation':'Mark net as cancelled'}</button>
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
