import {isCurrentMember} from '../lib/membershipStatus.mjs';
import React, {useEffect, useMemo, useState} from 'react';
import {collection, doc, onSnapshot, query, where, runTransaction, serverTimestamp} from 'firebase/firestore';
import {sharedSnapshot} from '../lib/pactSharedSnapshot';
import {auth, db} from '../lib/pactFirebase';

const ACTIVITIES = {
  event: ['Provo Half Marathon', 'Provo Freedom Festival Parade', 'Hike & Light the Y'],
  interface: ['Quarterly Interface Meeting'],
  exercise: ['Provo Prepared Emergency Communications Exercise', 'Simulated Emergency Test (SET)'],
};
const ROLES = ['Participant', 'Field Operator', 'Net Control', 'EOC Operator', 'Exercise Support'];
const norm = v => String(v ?? '').trim().toUpperCase();
const nameOf = m => String(m.name || `${m.firstName || ''} ${m.lastName || ''}`).trim() || m.id;
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const field = {display:'block', width:'100%', padding:'0.55rem', boxSizing:'border-box'};
const panel = {border:'1px solid var(--ifm-color-emphasis-300)', borderRadius:12, padding:'1rem', margin:'1rem 0'};
const tokensOf = value => value
  .split(/[\r\n,;\t]+/)
  .map(v => norm(v.replace(/^\s*"|"\s*$/g, '')))
  .filter(v => v && !['CALLSIGN','CALL SIGN','CALL SIGNS','CALLSIGNS','PACT ID','MEMBERID','MEMBER ID','ID'].includes(v))
  .flatMap(v => v.split(/\s+/))
  .map(v => norm(v.replace(/^"|"$/g, '')))
  .filter(Boolean);

export default function GroupAttendanceManager({notify = () => {}}) {
  // PACT attendance workspace v1
  // PACT attendance accessibility v1
  // PACT activity attendance cleanup v1
  const [view,setView]=useState('record');
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [kind, setKind] = useState('event');
  const [eventName, setEventName] = useState('');
  const [date, setDate] = useState('');
  const [role, setRole] = useState('Participant');
  const [raw, setRaw] = useState('');
  const [selected, setSelected] = useState([]);
  const [report, setReport] = useState(null);
  const [historySelection,setHistorySelection]=useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    return sharedSnapshot(collection(db,'members'),s=>{setMembers(s.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>a.id.localeCompare(b.id,undefined,{numeric:true})));setLoading(false);},e=>{setMembers([]);setError(e.message||'Could not load member roster.');setLoading(false);});
  }, []);
  const index = useMemo(() => {
    const map = new Map();
    for (const m of members.filter(isCurrentMember)) for (const key of new Set([norm(m.id),norm(m.callSign)].filter(Boolean))) {
      map.set(key,[...(map.get(key)||[]),m.id]);
    }
    return map;
  },[members]);
  const parsed = useMemo(() => {
    const ids = new Set(selected); const unknown = []; const ambiguous = [];
    for(const token of new Set(tokensOf(raw))) {
      const found = index.get(token) || [];
      if(found.length===1) ids.add(found[0]); else if(found.length>1) ambiguous.push(token); else unknown.push(token);
    }
    return {matches:members.filter(m=>isCurrentMember(m)&&ids.has(m.id)),unknown,ambiguous};
  },[raw,selected,index,members]);
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date) && date <= today() && !Number.isNaN(new Date(`${date}T12:00:00`).getTime());
  const ready = !loading && !busy && ACTIVITIES[kind]?.includes(eventName) && validDate && parsed.matches.length>0 && !parsed.unknown.length && !parsed.ambiguous.length;
  async function save(e) {
    e.preventDefault(); if(!ready || !auth?.currentUser) return;
    const uid = auth.currentUser.uid;
    if(!window.confirm(`Record verified attendance for ${parsed.matches.length} members at ${eventName} on ${date}?`)) return;
    setBusy(true);setReport(null);setError('');
    const result = {created:0,existing:0,failed:[]};
    for(const m of parsed.matches){
      const id = `group_${kind}_${eventName}_${date}_${m.id}`;
      const ref=doc(db,'participationClaims',id);
      try {
        const created=await runTransaction(db,async tx=>{
          const existing=await tx.get(ref);
          if(existing.exists()) return false;
          tx.set(ref,{memberId:m.id,submittedBy:uid,kind,eventName,eventDate:date,role:kind==='exercise'?role:'Participant',status:'verified',createdAt:serverTimestamp(),reviewedBy:uid,reviewedAt:serverTimestamp(),source:'groupAttendance'});
          return true;
        });
        if(created)result.created++; else result.existing++;
      } catch(err){result.failed.push(`${m.id}: ${err.message || 'Unable to record'}`);}
    }
    setReport(result);setBusy(false);
    if(result.created || result.existing)setHistorySelection(JSON.stringify([date,kind,eventName]));
  }
  return <div className="pact-attendance-workspace">
  <div className="pact-attendance-views" role="group" aria-label="Attendance view">
        <button type="button" aria-pressed={view==='record'} disabled={busy} onClick={()=>setView('record')}>Record Attendance</button>
        <button type="button" aria-pressed={view==='history'} disabled={busy} onClick={()=>setView('history')}>Attendance History</button>
      </div>
  <section style={panel} hidden={view!=='record'}>
    <h2>Record Activity Attendance</h2>
    <p className="pact-attendance-help">Record confirmed attendance by entering call signs or selecting members from the roster.</p>
    {error && <p role="alert">{error}</p>}
    <form onSubmit={save} style={{display:'grid',gap:'0.85rem'}}>
      <fieldset disabled={busy || loading} style={{border:0,padding:0,margin:0,minWidth:0,display:'grid',gap:'0.85rem'}}>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:'0.75rem'}}>
          <label>Category<select style={field} value={kind} onChange={e=>{setKind(e.target.value);setEventName('');setRole('Participant');setReport(null);}}><option value="event">Events</option><option value="interface">Meetings (Interface)</option><option value="exercise">Exercises</option></select></label>
          <label>Activity<select required style={field} value={eventName} onChange={e=>{setEventName(e.target.value);setReport(null);}}><option value="">Select activity</option>{ACTIVITIES[kind].map(a=><option key={a}>{a}</option>)}</select></label>
          <label>Date attended<input required type="date" max={today()} style={field} value={date} onChange={e=>{setDate(e.target.value);setReport(null);}}/></label>
          {kind==='exercise' && <label>Role for this group<select style={field} value={role} onChange={e=>setRole(e.target.value)}>{ROLES.map(r=><option key={r}>{r}</option>)}</select></label>}
        </div>
        <label>Call signs<textarea style={{...field, fontFamily: 'monospace'}} rows={7} value={raw} onChange={e=>{setRaw(e.target.value.toUpperCase());setReport(null);}} placeholder={'One call sign per line, or separate with commas or spaces\nK3BYU\nK7ABC\nKI7XYZ'}/></label>
        <details><summary>Choose current members from roster ({selected.filter(id=>members.some(m=>m.id===id&&isCurrentMember(m))).length} selected)</summary><div style={{maxHeight:270,overflowY:'auto',padding:'0.5rem'}}>{members.filter(isCurrentMember).map(m=><label key={m.id} style={{display:'block',padding:'0.25rem'}}><input type="checkbox" checked={selected.includes(m.id)} onChange={e=>{setSelected(prev=>e.target.checked?[...prev,m.id]:prev.filter(id=>id!==m.id));setReport(null);}}/> {nameOf(m)} · {m.callSign || m.id}</label>)}</div></details>
        <div className="pact-attendance-totals" aria-live="polite">
          {[[parsed.matches.length+parsed.unknown.length+parsed.ambiguous.length,'Entered'],[parsed.matches.length,'Members ready'],[parsed.unknown.length+parsed.ambiguous.length,'Needs review']].map(([count,label])=><div key={label}><strong>{count}</strong><small>{label}</small></div>)}
        </div>
        {(parsed.matches.length>0 || parsed.unknown.length>0 || parsed.ambiguous.length>0) && <div style={{overflowX:'auto'}}>
          <table style={{width:'100%'}}>
            <thead><tr><th>Call sign</th><th>Member</th><th>Role</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {parsed.matches.map(m=><tr key={'member-'+m.id}>
                <td><strong>{m.callSign || '—'}</strong></td><td>{nameOf(m)}</td><td>{kind==='exercise'?role:'Participant'}</td>
                <td><span className="pact-attendance-status is-ready">Member — ready</span></td>
                <td><button type="button" className="button button--sm button--secondary" aria-label={`Remove ${m.callSign || nameOf(m)}`} title={`Remove ${m.callSign || nameOf(m)}`} disabled={busy} onClick={()=>{setSelected(prev=>prev.filter(id=>id!==m.id));setRaw(prev=>tokensOf(prev).filter(token=>{const found=index.get(token)||[];return !(found.length===1 && found[0]===m.id);}).join('\n'));setReport(null);}}>×</button></td>
              </tr>)}
              {[...parsed.unknown.map(call=>({call,status:'Unmatched'})),...parsed.ambiguous.map(call=>({call,status:'Ambiguous'}))].map(item=><tr key={item.status+'-'+item.call}>
                <td><strong>{item.call}</strong></td><td>—</td><td>—</td><td><span className="pact-attendance-status needs-review">{item.status}</span></td>
                <td><button type="button" className="button button--sm button--secondary" aria-label={`Remove ${item.call}`} title={`Remove ${item.call}`} disabled={busy} onClick={()=>{setRaw(prev=>tokensOf(prev).filter(token=>token!==item.call).join('\n'));setReport(null);}}>×</button></td>
              </tr>)}
            </tbody>
          </table>
        </div>}
        {parsed.unknown.length>0 && <p role="alert">Correct or remove unmatched call signs before recording.</p>}
        {parsed.ambiguous.length>0 && <p role="alert">Remove ambiguous call signs and choose the correct members from the roster.</p>}
      </fieldset>
      <button type="submit" className="button button--primary" disabled={!ready}>{busy?'Recording attendance…':`Record verified attendance (${parsed.matches.length})`}</button>
    </form>
    {report && <div role="status" style={panel}><strong>{report.created} recorded · {report.existing} already recorded · {report.failed.length} failed</strong>{report.failed.length>0&&<ul>{report.failed.map((f,i)=><li key={i}>{f}</li>)}</ul>}</div>}
  </section>
  <div hidden={view!=='history'}><RecordedGroupAttendance members={members} selection={historySelection} onSelection={setHistorySelection}/></div>
  </div>;
}


// Live verified records; existing leadership-only read permissions remain unchanged.
function RecordedGroupAttendance({members,selection,onSelection}) {
  const [records,setRecords]=useState(null);
  const [error,setError]=useState('');
  useEffect(()=>{
    if(!db)return;
    return onSnapshot(query(collection(db,'participationClaims'),where('status','==','verified')), snapshot=>{
      setRecords(snapshot.docs.map(d=>({id:d.id,...d.data()})));setError('');
    },err=>{setRecords(null);setError(err.code==='permission-denied'?'Recorded participation history is restricted to leadership.':err.message);});
  },[]);
  const activities=useMemo(()=>{
    const groups=new Map();
    for(const row of records||[]){
      if(!['event','interface','exercise'].includes(row.kind)||!row.eventDate||!row.eventName||!row.memberId)continue;
      const key=JSON.stringify([row.eventDate,row.kind,row.eventName]);
      if(!groups.has(key))groups.set(key,{key,date:row.eventDate,kind:row.kind,name:row.eventName,rows:new Map()});
      const group=groups.get(key);
      const previous=group.rows.get(row.memberId);
      if(!previous||row.source==='groupAttendance')group.rows.set(row.memberId,row);
    }
    return [...groups.values()].sort((a,b)=>b.date.localeCompare(a.date)||a.name.localeCompare(b.name));
  },[records]);
  const active=activities.find(a=>a.key===selection)||activities[0];
  const roster=new Map(members.map(m=>[m.id,m]));
  const rows=active?[...active.rows.values()].sort((a,b)=>String(roster.get(a.memberId)?.callSign||a.memberId).localeCompare(String(roster.get(b.memberId)?.callSign||b.memberId))):[];
  return <section style={panel}>
    <h2>Activity Attendance History</h2>
    {error?<p role="alert">{error}</p>:records===null?<p>Loading recorded participation…</p>:!active?<p>No verified group attendance recorded.</p>:<>
      <label>Activity and date<select style={field} value={active.key} onChange={e=>onSelection(e.target.value)}>{activities.map(a=><option key={a.key} value={a.key}>{a.date} — {a.name}</option>)}</select></label>
      <p style={{marginTop:'0.75rem'}}><strong>{rows.length}</strong> {rows.length===1?'participant':'participants'} · Verified attendance</p>
      <div style={{overflowX:'auto'}}><table style={{width:'100%'}}><thead><tr><th>Call sign</th><th>Member</th><th>Role</th></tr></thead><tbody>{rows.map(row=>{const member=roster.get(row.memberId);return <tr key={row.memberId}><td>{member?.callSign||'—'}</td><td>{member?nameOf(member):row.memberId}</td><td>{row.role||'Participant'}</td></tr>;})}</tbody></table></div>
    </>}
  </section>;
}
