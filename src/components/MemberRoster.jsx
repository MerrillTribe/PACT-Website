import {isCurrentMember,membershipStatus} from '../lib/membershipStatus.mjs';
import {MembershipStatusPanel,MembershipStatusTag,MembershipArchiveBox} from './MembershipStatus';
import {sharedSnapshot as onSnapshot} from '../lib/pactSharedSnapshot';
import {districtName, districtNumber, DISTRICT_NAMES, NEIGHBORHOODS} from '../lib/pactDistricts';
import React, {useEffect, useMemo, useState} from 'react';
import './MemberRosterDetails.css';
import {createPortal} from 'react-dom';
import {
  collection,
  doc,
  getDocs,
  query,
  where,
  runTransaction,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import {auth, db} from '../lib/pactFirebase';
import {useTeamCapabilities, TeamCapabilities, CapabilityFilter, CapabilityDetails, matchesCapability} from './MemberCapabilities';
import MemberEngagement, {useMemberEngagement, EngagementDetails, statuses, EngagementTag} from './MemberEngagement';
import CertificationHistory,{loadCertificationDates,writeCertificationDate} from './CertificationHistory';
import {certificationDay,validAwardDate,awardDateError} from '../lib/certificationDates.mjs';

const LEVELS = {0: 'Not Certified', 1: 'Participant', 2: 'Support', 3: 'Independent', 4: 'Leader'};
const fields = ['firstName', 'lastName', 'callSign', 'gmrsCallSign', 'district', 'neighborhood', 'licenseType'];
const text = value => String(value ?? '').trim();
const certifiedLevel = member => {
  const n = Number(member.certificationLevel ?? 0);
  return Number.isInteger(n) && n >= 0 && n <= 4 ? n : 0;
};
const fullName = m => text(m.name) || `${text(m.firstName)} ${text(m.lastName)}`.trim() || 'Unnamed member';
const sortByPactId = (a, b) =>
  String(a.id || a.memberId || '').localeCompare(
    String(b.id || b.memberId || ''), undefined, {numeric: true, sensitivity: 'base'}
  );
const control = {width: '100%', padding: '0.55rem', maxWidth: '100%'};
const cell = {padding: '0.4rem 0.35rem', verticalAlign: 'top', whiteSpace: 'normal', overflowWrap: 'anywhere', fontSize: '0.88rem'};

export default function MemberRoster({newMemberFormTarget = null, ownMemberId = null, 
  role = 'member',
  onEditLocation = () => {},
  mapContent = null,
}) {
  const canEdit = role === 'admin' || role === 'leader';
  const canAward = role === 'admin';
  const [allMembers, setMembers] = useState([]);
  const members = useMemo(()=>allMembers.filter(isCurrentMember),[allMembers]);
  const leaveMembers = useMemo(()=>allMembers.filter(m=>membershipStatus(m)==='leave').sort(sortByPactId),[allMembers]);
  const archivedMembers = useMemo(()=>allMembers.filter(m=>membershipStatus(m)==='archived').sort(sortByPactId),[allMembers]);
  const [contacts,setContacts]=useState(null);
  const [contactError,setContactError]=useState('');
  useEffect(()=>{
    setContacts(null);setContactError('');
    if(!['admin','leader'].includes(role)||!db)return;
    return onSnapshot(collection(db,'memberPrivate'),snap=>{
      setContacts(Object.fromEntries(snap.docs.map(d=>[d.id,d.data()])));setContactError('');
    },err=>{setContacts(null);setContactError(err.message||'Contact information unavailable');});
  },[role]);
  function contactCell(id,key){
    if(!['admin','leader'].includes(role))return '—';
    if(contactError)return 'Unavailable';
    if(contacts===null)return 'Loading…';
    const c=contacts[id]||{};
    return (key==='address'?[text(c.address),text(c.city)].filter(Boolean).join(', '):text(c[key]))||'—';
  }
  const capabilities = useTeamCapabilities(role);
  const [capabilityFilter, setCapabilityFilter] = useState('all');
  const engagement = useMemberEngagement(allMembers, role);
  const [engagementFilter, setEngagementFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [district, setDistrict] = useState('all');
  const [level, setLevel] = useState('all');
  const [expandedId, setExpandedId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState({});
  const [reason, setReason] = useState('');
  const [awardHistory,setAwardHistory]=useState(null);
  const [awardDateDraft,setAwardDateDraft]=useState({});
  useEffect(()=>{
    if(!canAward||!editingId)return;
    let live=true;setAwardHistory({memberId:editingId,loading:true});
    loadCertificationDates(editingId).then(result=>{if(live)setAwardHistory({memberId:editingId,...result});},e=>{if(live)setAwardHistory({memberId:editingId,error:e.message||'Unable to load award dates.'});});
    return ()=>{live=false;};
  },[canAward,editingId]);
  const dateForLevel=n=>awardDateDraft[n]??(awardHistory?.byLevel?.[n]?.awardedOn||certificationDay());
  const [saving, setSaving] = useState(false);

  // PACT call sign history
  const [callHistory,setCallHistory]=useState(null);
  const [historyError,setHistoryError]=useState('');
  useEffect(()=>{setCallHistory(null);setHistoryError('');},[expandedId]);
  async function loadCallHistory(m) {
    setHistoryError('');
    try {
      const snap=await getDocs(query(collection(db,'callSignChanges'),where('memberId','==',m.id)));
      setCallHistory({id:m.id,rows:snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.changedAt?.seconds||0)-(a.changedAt?.seconds||0))});
    } catch(e){setHistoryError(e.message||'Unable to load history.');}
  }
  async function importGuestAttendance(m, selectedCall = m.callSign) {
    if (!canAward || saving) return;
    setSaving(true); setError(''); setNotice('');
    try {
      const call = text(selectedCall).toUpperCase();
      const guests = await findGuestAttendance(call);
      if (!guests.length) { setNotice('No matching verified guest check-ins found.'); return; }
      // Confirm each dated record: former call signs can be reassigned.
      const selected = guests.filter(g=>window.confirm(`Transfer guest check-in ${g.data().sessionId} for ${call} to ${m.id}? Confirm this person held the call sign on that date.`));
      if (!selected.length) return;
      const result = await reconcileGuestAttendance(m.id, call, selected);
      setNotice(result);
    } catch (err) { setError(err.message || 'Unable to import guest attendance.'); }
    finally { setSaving(false); }
  }

  async function loadMembers() {
    setLoading(true);
    setError('');
    try {
      const snapshot = await getDocs(collection(db, 'members'));
      setMembers(snapshot.docs.map(d => ({...d.data(), id: d.id})));
    } catch (err) {
      setError(err?.message || 'Unable to load roster.');
      setMembers([]);
    } finally {
      setLoading(false);
    }
  }

  // Share the live roster with the map and approval panels. Manual refresh
  // remains available; ordinary writes already update this listener.
  useEffect(() => {
    if (!db || !canEdit) return;
    setLoading(true);
    return onSnapshot(collection(db, 'members'), snapshot => {
      setMembers(snapshot.docs.map(d => ({...d.data(), id: d.id})));
      setLoading(false);
    }, err => {
      setMembers([]);
      setError(err.message || 'Unable to load roster.');
      setLoading(false);
    });
  }, [canEdit]);

  const districts = DISTRICT_NAMES;

  const filtered = useMemo(() => {
    const term = search.toLowerCase().trim();
    return members.filter(m => {
      const haystack = [m.id, m.memberId, m.name, m.firstName, m.lastName, m.callSign, m.gmrsCallSign]
        .map(text).join(' ').toLowerCase();
      return (!term || haystack.includes(term)) &&
        matchesCapability(capabilities, m.id, capabilityFilter) &&
        (district === 'all' || districtName(m.district) === district) &&
        (level === 'all' || certifiedLevel(m) === Number(level)) &&
        (!engagement.ready || engagementFilter === 'all' || engagement.byId[m.id]?.status === engagementFilter);
    }).sort(sortByPactId);
  }, [members, search, district, level, engagement, engagementFilter, capabilities, capabilityFilter]);

  const withCallSign = useMemo(() => filtered.filter(m => Boolean(text(m.callSign))), [filtered]);
  const withoutCallSign = useMemo(() => filtered.filter(m => !text(m.callSign)), [filtered]);

  function beginEdit(m) {
    setNotice('');
    setError('');
    setExpandedId(m.id);
    setEditingId(m.id);
    setDraft(Object.fromEntries(fields.map(k => [k, text(m[k])]).concat([['certificationLevel', certifiedLevel(m)]])));
    setAwardHistory(null);setAwardDateDraft({});
    setReason('');
  }

  async function save(m) {
    if (!canEdit || saving || editingId !== m.id) return;
    setError('');
    setNotice('');
    const data = Object.fromEntries(fields.map(k => [k, text(draft[k])]));
    data.callSign = data.callSign.toUpperCase();
    data.gmrsCallSign = data.gmrsCallSign.toUpperCase();
    if (!data.firstName || !data.lastName) {
      setError('First and last names are required.');
      return;
    }
    for (const k of fields) {
      if (data[k].length > 120) {
        setError('Profile fields must be 120 characters or fewer.');
        return;
      }
    }
    const callChanged = text(m.callSign).toUpperCase() !== data.callSign;
    if (callChanged && data.callSign && !/^[A-Z0-9]{2,24}$/.test(data.callSign)) {
      setError('Enter a valid amateur call sign without spaces or punctuation.'); return;
    }
    const newLevel = Number(draft.certificationLevel);
    const oldLevel = certifiedLevel(m);
    const levelChanged = newLevel !== oldLevel;
    if (levelChanged && !canAward) {
      setError('Only administrators can change certifications.');
      return;
    }
    if (!Number.isInteger(newLevel) || newLevel < 0 || newLevel > 4) {
      setError('Select a valid certification level.');
      return;
    }
    if (levelChanged && text(reason).length < 8) {
      setError('Enter a certification reason (at least 8 characters).');
      return;
    }
    const advancing = newLevel > oldLevel;
    const awardOn = advancing ? dateForLevel(newLevel) : '';
    if(advancing){
      if(awardHistory?.memberId!==m.id||!awardHistory.byLevel){setError('Award dates must load before recording a certification advancement.');return;}
      if(!validAwardDate(awardOn)){setError('Enter a valid certification award date that is not in the future.');return;}
      const known=Object.fromEntries(Object.entries(awardHistory.byLevel).map(([n,a])=>[n,a.awardedOn]));
      const problem=awardDateError({...known,[newLevel]:awardOn});
      if(problem){setError(problem);return;}
    }
    const changed = fields.some(k => text(m[k]) !== data[k]) || levelChanged;
    if (!changed) {
      setEditingId(null);
      setNotice('No changes to save.');
      return;
    }
    data.name = `${data.firstName} ${data.lastName}`;
    data.updatedAt = serverTimestamp();
    data.updatedBy = auth.currentUser?.uid || '';
    setSaving(true);
    try {
      if (callChanged && data.callSign) {
        const fresh = await getDocs(collection(db,'members'));
        if (fresh.docs.some(d=>d.id!==m.id && text(d.data().callSign).toUpperCase()===data.callSign)) throw new Error('This call sign is already assigned to another member.');
      }
      if (levelChanged || callChanged) {
        // Compare the award date audit before saving; preserve an existing date unless explicitly changed.
        let priorAward=null;
        if(advancing){
          const freshDates=await loadCertificationDates(m.id);
          priorAward=freshDates.byLevel[newLevel];
          if((priorAward?.id||'')!==(awardHistory.byLevel[newLevel]?.id||''))throw new Error('Award date changed since this form opened. Cancel and reopen before saving.');
          const problem=awardDateError({...Object.fromEntries(Object.entries(freshDates.byLevel).map(([n,a])=>[n,a.awardedOn])),[newLevel]:awardOn});
          if(problem)throw new Error(problem);
        }
        await runTransaction(db,async batch=>{
        const current=await batch.get(doc(db,'members',m.id));
        if(!current.exists()||certifiedLevel(current.data())!==oldLevel||text(current.data().callSign)!==text(m.callSign))throw new Error('Member certification or call sign changed. Reopen the profile and try again.');
        batch.update(doc(db, 'members', m.id), {...data, certificationLevel: newLevel});
        if (callChanged) batch.set(doc(collection(db,'callSignChanges')), {
          memberId:m.id, previousCallSign:text(m.callSign), newCallSign:data.callSign,
          changedBy:auth.currentUser.uid, changedAt:serverTimestamp(),
        });
        if (levelChanged)
        batch.set(doc(collection(db, 'certificationChanges')), {
          memberId: m.id,
          previousLevel: oldLevel,
          newLevel,
          reason: text(reason),
          changedBy: auth.currentUser.uid,
          changedAt: serverTimestamp(),
        });
        if(advancing&&priorAward?.awardedOn!==awardOn)writeCertificationDate(batch,{
          memberId:m.id,level:newLevel,previousLevel:priorAward?.previousLevel??oldLevel,awardedOn:awardOn,source:'award',
        });
        });
      } else {
        await updateDoc(doc(db, 'members', m.id), data);
      }
      setEditingId(null);
      setReason('');
      setCallHistory(null);
      setNotice(levelChanged ? 'Certification updated. Refresh All Statistics to publish recent awards.' : callChanged ? 'Call sign updated. Historical attendance preserved. Refresh All Statistics to update published rankings.' : '');
    } catch (err) {
      setError(`Unable to save: ${err?.message || 'Unknown error'}`);
    } finally {
      setSaving(false);
    }
  }

  function renderGroup(group,archive=false){return (
        <div key={group.label} style={{marginBottom: '1.5rem'}}>
          {!archive && <h3>{group.label} ({group.rows.length})</h3>}
          <div style={{overflowX: 'auto'}}><table className="table table--striped" style={{display:'table',width:'100%',tableLayout:'fixed',minWidth:'900px'}}>
        <colgroup>{[20,8,12,15,11,11,16,7].map((w,i)=><col key={i} style={{width:w+'%'}}/>)}</colgroup>
        <thead><tr><th style={cell}>Member</th><th style={cell}>Call sign</th><th style={cell}>District</th><th style={cell}>Certification</th><th style={cell} title="Verified participation records in the last 90 days">Recent Participation</th><th style={cell}>All Time Participation</th><th style={cell}>{archive ? 'Membership status' : 'Engagement'}</th><th style={cell}>Details</th></tr></thead>
        <tbody>{group.rows.map(m => <React.Fragment key={m.id}>
          <tr>
            <td style={cell}><strong>{fullName(m)}</strong><div><small>{m.id}</small></div></td>
            <td style={cell}>{text(m.callSign) || '—'}</td>
            
            
            
            <td style={cell}>{districtName(m.district) || '—'}</td>
            <td style={cell}>Level {certifiedLevel(m)} · {LEVELS[certifiedLevel(m)]}</td>
            <td style={cell}>{engagement.ready ? engagement.byId[m.id]?.total ?? 0 : "—"}</td>
            <td style={cell}>{engagement.ready ? engagement.byId[m.id]?.allTime ?? 0 : "—"}</td>
            <td style={cell}>{archive ? <MembershipStatusTag member={m}/> : engagement.ready ? <EngagementTag status={engagement.byId[m.id]?.status}/> : "—"}</td>
            <td style={cell}><button type="button" style={{whiteSpace:"nowrap",overflowWrap:"normal",wordBreak:"normal",minWidth:"max-content"}} aria-expanded={expandedId === m.id} onClick={() => {setExpandedId(expandedId === m.id ? null : m.id); setEditingId(null);}}>{expandedId === m.id ? 'Hide' : 'View'}</button></td>
          </tr>
          {expandedId === m.id && <tr><td colSpan={8} style={cell}>
            {editingId === m.id ? <div style={{maxWidth: 850}}>
              <h3>Edit {fullName(m)} ({m.id})</h3>
              <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.75rem'}}>
                {fields.map(k => <label key={k} style={{textTransform: 'none'}}>{({firstName:'First name',lastName:'Last name',callSign:'Amateur call sign',gmrsCallSign:'GMRS call sign',district:'District',neighborhood:'Neighborhood',licenseType:'License class'})[k]}
                  <input style={control} maxLength={120} value={draft[k] || ''} onChange={e => setDraft(s => ({...s, [k]: e.target.value}))}/>
                </label>)}
              </div>
              {canAward && <div style={{marginTop: '1rem', maxWidth: 430}}>
                <label>Verified certification level
                  <select style={control} value={draft.certificationLevel} onChange={e => setDraft(s => ({...s, certificationLevel: Number(e.target.value)}))}>
                    {Object.entries(LEVELS).map(([num, name]) => <option key={num} value={num}>Level {num} · {name}</option>)}
                  </select>
                </label>
                {Number(draft.certificationLevel)>certifiedLevel(m)&&<div style={{marginTop:'.7rem'}}>
                  {awardHistory?.error?<p role="alert">Award dates: {awardHistory.error}. Cancel and reopen to retry.</p>:awardHistory?.memberId!==m.id||!awardHistory?.byLevel?<p>Loading award dates…</p>:<label>Certification award date (required)
                    <input type="date" style={control} max={certificationDay()} value={dateForLevel(Number(draft.certificationLevel))} onChange={e=>setAwardDateDraft(old=>({...old,[Number(draft.certificationLevel)]:e.target.value}))}/>
                    <small>The official award date, not the date the final requirement was verified. Existing dates are preserved by default. For skipped levels, enter their original dates separately if known.</small>
                  </label>}
                </div>}
                {Number(draft.certificationLevel) !== certifiedLevel(m) && <label>Reason for certification change (required)
                  <textarea style={control} maxLength={500} rows={3} value={reason} onChange={e => setReason(e.target.value)} placeholder="Record the verified requirement, date, or correction."/>
                </label>}
              </div>}
              <div style={{display: 'flex', gap: '0.5rem', marginTop: '1rem'}}>
                <button type="button" disabled={saving} onClick={() => save(m)}>{saving ? 'Saving…' : 'Save changes'}</button>
                <button type="button" disabled={saving} onClick={() => setEditingId(null)}>Cancel</button>
              </div>
            </div> : <div className="pact-member-dashboard">
              {/* PACT expanded member dashboard */}
              <header className="pact-member-header">
                <div><span className="pact-member-muted">Member profile</span><h3>{fullName(m)}{text(m.callSign) && <span className="pact-member-header-call"> · {text(m.callSign)}</span>}</h3></div>
                <div className="pact-member-tags"><span className="pact-member-chip">{m.id}</span><span className="pact-member-chip">{districtName(m.district) || 'District not recorded'}</span><span className="pact-member-chip pact-member-cert">Level {certifiedLevel(m)} — {LEVELS[certifiedLevel(m)]}</span></div>
              </header>
              <div className="pact-member-grid">
                <section className="pact-member-card">
                  <h4>Contact Information</h4>
                  <div className="pact-member-kv"><span>Phone</span><strong>{contactCell(m.id,'phone')}</strong></div>
                  <div className="pact-member-kv"><span>Email</span><strong>{contactCell(m.id,'email')}</strong></div>
                  <div className="pact-member-kv"><span>Address</span><strong>{contactCell(m.id,'address')}</strong></div>
                  {canEdit && contacts !== null && !contactError && <ContactEditor key={m.id} memberId={m.id} contact={contacts[m.id]}/>}
                </section>
                <section className="pact-member-card">
                  <h4>Membership Details</h4>
                  <div className="pact-member-kv"><span>PACT ID</span><strong>{m.id}</strong></div>
                  <div className="pact-member-kv"><span>GMRS call sign</span><strong>{text(m.gmrsCallSign) || '—'}</strong></div>
                  <div className="pact-member-kv"><span>License</span><strong>{text(m.licenseType) || 'Not recorded'}</strong></div>
                  <div className="pact-member-kv"><span>District</span><strong>{districtName(m.district) || 'Not recorded'}</strong></div>
                  <div className="pact-member-kv"><span>Neighborhood</span><strong>{text(m.neighborhood) || 'Not recorded'}</strong></div>
                </section>
                <section className="pact-member-card">
                  <h4>Participation Summary</h4>
                  {engagement.ready && engagement.byId[m.id] ? <EngagementDetails data={engagement.byId[m.id]}/> : <p className="pact-member-muted">{engagement.error ? 'Participation data unavailable.' : engagement.ready ? 'No participation summary available.' : 'Loading participation…'}</p>}
                </section>
              <section className="pact-member-card pact-member-history">
                <h4>Call Sign History</h4>
                <div className="pact-member-kv"><span>Current call sign</span><strong>{text(m.callSign)||'Not recorded'}</strong></div>
                <button type="button" onClick={()=>loadCallHistory(m)}>Load call sign history</button>
                {historyError && <p role="alert">{historyError}</p>}
                {callHistory?.id===m.id && <div>
                  {!callHistory.rows.length && <p>No recorded changes.</p>}
                  {callHistory.rows.map(h=><div key={h.id} style={{padding:'.4rem 0',borderBottom:'1px solid var(--ifm-color-emphasis-200)'}}>
                    {h.previousCallSign||'Not recorded'} → {h.newCallSign||'Not recorded'} · {h.changedAt?.toDate?.().toLocaleDateString()||'Date unavailable'}
                    {canAward && h.previousCallSign && text(h.previousCallSign).toUpperCase()!==text(m.callSign).toUpperCase() && <button type="button" disabled={saving} onClick={()=>importGuestAttendance(m,h.previousCallSign)} style={{marginLeft:'.5rem'}}>Review former-call guest check-ins</button>}
                  </div>)}
                </div>}
              </section>
              </div>
              <CertificationHistory key={`${m.id}-${certifiedLevel(m)}`} member={m} role={role}/>
              <MembershipStatusPanel key={m.id+membershipStatus(m)} member={m} role={role} ownMemberId={ownMemberId} onChanged={()=>{setExpandedId(null);setEditingId(null);setNotice("Membership status updated. Refresh All Statistics to republish rankings.");}}/>
              <section className="pact-member-card"><CapabilityDetails state={capabilities} memberId={m.id}/></section>
              <section className="pact-member-card pact-member-actions">
                <h4>Member Actions</h4>
                <div className="pact-member-action-row">
                  {canEdit && <button type="button" className="button button--primary button--sm" onClick={() => beginEdit(m)}>Edit member</button>}
                  {role === 'admin' && isCurrentMember(m) && <button type="button" onClick={() => onEditLocation(m.id)}>Edit Location on Map</button>}
                  {canAward && text(m.callSign) && <button type="button" disabled={saving} onClick={() => importGuestAttendance(m)}>Import guest attendance</button>}
                </div>
                {!canAward && <p><small>Only administrators can change certification levels.</small></p>}
              </section>
            </div>}
          </td></tr>}
        </React.Fragment>)}</tbody>
          </table></div>
        </div>
  );}

  const licensed = members.filter(m => Boolean(text(m.callSign)) ||
    ['technician', 'general', 'extra', 'amateur extra'].includes(text(m.licenseType).toLowerCase())).length;

  return (
    <section aria-label="PACT leadership membership roster" style={{marginBottom: '2rem'}}>

      {!loading && !error && !filtered.length && <p>No matching members.</p>}
      {/* Membership Map */}
      {!loading && !error && <MemberEngagement members={members} historicalMembers={allMembers} engagement={engagement}/>}
      {mapContent}
      <h2>Membership Roster</h2>
      {role === "admin" && newMemberFormTarget && createPortal(<CreateMemberProfile members={allMembers} loading={loading || !!error} onCreated={() => {}}/>, newMemberFormTarget)}
      
      {error && <p role="alert" style={{color: 'var(--ifm-color-danger)'}}>{error}</p>}
      {notice && <p role="status">{notice}</p>}
      <div style={{display: 'flex', gap: '1.25rem', flexWrap: 'wrap', marginBottom: '1rem'}}>
        <div><strong style={{fontSize: "2rem", lineHeight: 1.2, display: "block", fontVariantNumeric: "tabular-nums", marginBottom: "0.25rem"}}>{members.length}</strong><div>Current members</div></div>
        <div><strong style={{fontSize: "2rem", lineHeight: 1.2, display: "block", fontVariantNumeric: "tabular-nums", marginBottom: "0.25rem"}}>{leaveMembers.length}</strong><div>On leave</div></div>
        <div><strong style={{fontSize: "2rem", lineHeight: 1.2, display: "block", fontVariantNumeric: "tabular-nums", marginBottom: "0.25rem"}}>{archivedMembers.length}</strong><div>Archived</div></div>
        <div><strong style={{fontSize: "2rem", lineHeight: 1.2, display: "block", fontVariantNumeric: "tabular-nums", marginBottom: "0.25rem"}}>{licensed}</strong><div>Amateur operators recorded</div></div>
        <div><strong style={{fontSize: "2rem", lineHeight: 1.2, display: "block", fontVariantNumeric: "tabular-nums", marginBottom: "0.25rem"}}>{members.filter(m => certifiedLevel(m) > 0).length}</strong><div>Certified members</div></div>
        <div><strong style={{fontSize: "2rem", lineHeight: 1.2, display: "block", fontVariantNumeric: "tabular-nums", marginBottom: "0.25rem"}}>{filtered.length}</strong><div>Matching filters</div></div>
      </div>
      <div style={{marginBottom: '1.25rem'}}>
        <h3>Certification Levels</h3>
        {Object.entries(LEVELS).map(([num, name]) => {
          const count = members.filter(m => certifiedLevel(m) === Number(num)).length;
          const percent = members.length ? count / members.length * 100 : 0;
          const colors = ['#8793a1', '#57966d', '#3f85b5', '#22845a', '#8067bb'];
          return <div key={num} style={{marginBottom: '0.65rem'}}>
            <div style={{display: 'flex', justifyContent: 'space-between', gap: '0.5rem', fontSize: '0.9rem'}}>
              <span>Level {num} · {name}</span>
              <span><strong>{count}</strong> ({percent.toFixed(1)}%)</span>
            </div>
            <div style={{height: 14, borderRadius: 4, background: 'var(--ifm-color-emphasis-200)', overflow: 'hidden'}}>
              <div style={{height: '100%', width: `${percent}%`, background: colors[Number(num)], borderRadius: 4}}/>
            </div>
          </div>;
        })}
      </div>
      <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.75rem', marginBottom: '1rem'}}>
        
        <label>District<select style={control} value={district} onChange={e => setDistrict(e.target.value)}>
          <option value="all">All districts</option>
          {districts.map(v => <option key={v} value={v}>{v}</option>)}
        </select></label>
        <label>Certification<select style={control} value={level} onChange={e => setLevel(e.target.value)}>
          <option value="all">All levels</option>
          {Object.entries(LEVELS).map(([num, name]) => <option key={num} value={num}>Level {num} · {name}</option>)}
        </select></label>
        <label>Engagement<select style={control} disabled={!engagement.ready} value={engagementFilter} onChange={e=>setEngagementFilter(e.target.value)}><option value="all">All engagement levels</option>{statuses.map(v=><option key={v}>{v}</option>)}</select></label>
        
      <CapabilityFilter value={capabilityFilter} onChange={setCapabilityFilter} disabled={!capabilities.ready}/>
      </div>
      <MembershipArchiveBox title="Members on Leave" rows={leaveMembers} renderGroup={renderGroup} loading={loading} error={error}/>
      <MembershipArchiveBox title="Membership Archive" rows={archivedMembers} renderGroup={renderGroup} loading={loading} error={error}/>
      <div style={{marginBottom:"1rem"}}><label>Search members<input style={control} type="search" placeholder="Name, call sign, PACT ID" value={search} onChange={e => setSearch(e.target.value)}/></label></div>
      <button type="button" disabled={loading || saving} onClick={loadMembers} style={{marginBottom: '1rem'}}>{loading ? 'Loading…' : 'Refresh roster'}</button>

      {!!filtered.length && [
        {label:'Members with Amateur Call Signs',rows:withCallSign},
        {label:'Members without Amateur Call Signs',rows:withoutCallSign},
      ].filter(group=>group.rows.length).map(group=>renderGroup(group))}


      {!loading && !error && <TeamCapabilities members={members} state={capabilities}/>}
    </section>
  );
}


// Historical guest attendance reconciliation (administrator only).
async function findGuestAttendance(callSign) {
  if (!/^[A-Z0-9]{2,24}$/.test(callSign)) return [];
  const snap = await getDocs(query(collection(db, 'netAttendance'), where('callSign', '==', callSign)));
  return snap.docs.filter(d => d.data().attendeeType === 'guest' && d.data().verified === true);
}

async function reconcileGuestAttendance(memberId, callSign, guests) {
  let transferred = 0, skipped = 0, failed = 0;
  for (const guest of guests) {
    try {
      const result = await runTransaction(db, async tx => {
        const source = await tx.get(guest.ref);
        if (!source.exists()) return false;
        const g = source.data();
        if (g.attendeeType !== 'guest' || g.callSign !== callSign || g.verified !== true) return false;
        const target = doc(db, 'netAttendance', g.sessionId + '_' + memberId);
        const audit = doc(db, 'guestAttendanceTransfers', guest.id);
        const existing = await tx.get(target);
        if (existing.exists()) return false;
        const {attendeeType, ...original} = g;
        tx.set(target, {...original, memberId});
        tx.set(audit, {memberId, transferredBy: auth.currentUser.uid, transferredAt: serverTimestamp()});
        tx.delete(guest.ref);
        return true;
      });
      if (result) transferred++; else skipped++;
    } catch (err) { failed++; console.error('Guest attendance transfer failed', guest.id, err); }
  }
  return `${transferred} historical check-ins transferred; ${skipped} skipped (already recorded or unavailable); ${failed} failed. ${failed ? 'Use Import guest attendance in the member details to retry.' : ''}`;
}

// Creation is additionally enforced by Firestore rules; transactions cannot overwrite a profile.
function CreateMemberProfile({members,loading,onCreated}) {
  const blank={firstName:'',lastName:'',callSign:'',gmrsCallSign:'',district:'',neighborhood:'',licenseType:'',phone:'',email:'',address:'',city:''};
  const [draft,setDraft]=useState(blank),[id,setId]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
  const highest=members.reduce((n,m)=>{const match=/^PACT-(\d+)$/.exec(m.id);return match?Math.max(n,Number(match[1])):n;},0);
  const suggested='PACT-'+String(highest+1).padStart(2,'0');
  const memberId=(id.trim()||suggested).toUpperCase();
  const labels={firstName:'First name',lastName:'Last name',callSign:'Amateur call sign',gmrsCallSign:'GMRS call sign',district:'District',neighborhood:'Neighborhood',licenseType:'Amateur license class'};
  async function create(event){
    event.preventDefault();setError('');setMessage('');
    if(busy||loading||!auth.currentUser)return;
    const data=Object.fromEntries(fields.map(k=>[k,text(draft[k])]));
    data.callSign=data.callSign.toUpperCase();data.gmrsCallSign=data.gmrsCallSign.toUpperCase();
    if(!/^PACT-[0-9]{2,8}$/.test(memberId)||!data.firstName||!data.lastName){setError('Enter a valid PACT ID and both names.');return;}
    if(!DISTRICT_NAMES.includes(data.district)||!(NEIGHBORHOODS[data.district]||[]).includes(data.neighborhood)){setError('Select a district and a valid neighborhood.');return;}
    if(members.some(m=>m.id===memberId||(data.callSign&&text(m.callSign).toUpperCase()===data.callSign))){setError('This PACT ID or amateur call sign already exists. Review the roster.');return;}
    if(!window.confirm('Create '+memberId+' for '+data.firstName+' '+data.lastName+' at certification Level 0?'))return;
    setBusy(true);
    try{
      const guests = await findGuestAttendance(data.callSign);
      const transfer = guests.length > 0 && window.confirm(`Found ${guests.length} verified guest check-ins for ${data.callSign}. Transfer them to ${memberId}?`);
      const ref=doc(db,'members',memberId);
      const privateRef=doc(db,'memberPrivate',memberId);
      const contact=Object.fromEntries(['phone','email','address','city'].map(k=>[k,text(draft[k])]));
      await runTransaction(db,async tx=>{
        const existing=await tx.get(ref);
        const existingPrivate=await tx.get(privateRef);
        if(existing.exists()||existingPrivate.exists())throw new Error('PACT ID already exists. Refresh the roster and choose another ID.');
        tx.set(ref,{...data,memberId,name:data.firstName+' '+data.lastName,certificationLevel:0,certificationSource:'new_member',createdAt:serverTimestamp(),createdBy:auth.currentUser.uid,updatedAt:serverTimestamp(),updatedBy:auth.currentUser.uid});
        tx.set(privateRef,{memberId,...contact,createdAt:serverTimestamp(),createdBy:auth.currentUser.uid});
      });
      const result = transfer ? await reconcileGuestAttendance(memberId, data.callSign, guests) : '';
      setDraft(blank);setId('');setMessage('Created '+memberId+'. '+result);await onCreated();
    }catch(err){setError(err.message||'Could not create profile.');}finally{setBusy(false);}
  }
  return <section style={{border:'1px solid var(--ifm-color-emphasis-300)',borderRadius:12,padding:'1rem',margin:'1rem 0'}}>
    <h2>Create New Member Profile</h2><p><small>Administrator only. Creates a Level 0 roster profile, not a login or an account link. Contact details are saved separately in leadership-only records.</small></p>
    <form onSubmit={create}><fieldset disabled={busy||loading} style={{border:0,padding:0,margin:0,minWidth:0}}>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(175px,1fr))',gap:'0.75rem'}}>
        <label>PACT ID<input style={control} value={id||suggested} onChange={ev=>setId(ev.target.value)} maxLength={13} required/></label>
        {fields.map(k=><label key={k}>{labels[k]}{k==='district'?<select required style={control} value={draft[k]} onChange={ev=>setDraft(old=>({...old,district:ev.target.value,neighborhood:""}))}><option value="">Select district</option>{DISTRICT_NAMES.map(n=><option key={n} value={n}>{n}</option>)}</select>:k==='neighborhood'?<select required style={control} value={draft.neighborhood} disabled={!draft.district} onChange={ev=>setDraft(old=>({...old,neighborhood:ev.target.value}))}><option value="">Select neighborhood</option>{(NEIGHBORHOODS[draft.district]||[]).map(n=><option key={n} value={n}>{n}</option>)}</select>:k==='licenseType'?<select style={control} value={draft[k]} onChange={ev=>setDraft(old=>({...old,[k]:ev.target.value}))}><option value="">Not recorded</option>{['Technician','General','Extra'].map(v=><option key={v}>{v}</option>)}</select>:<input style={control} maxLength={120} required={k==='firstName'||k==='lastName'} value={draft[k]} onChange={ev=>setDraft(old=>({...old,[k]:ev.target.value}))}/>}</label>)}
        {['phone','email','address','city'].map(k=><label key={k}>{{phone:'Phone number',email:'Email address',address:'Street address',city:'City'}[k]}<input style={control} type={k==='email'?'email':k==='phone'?'tel':'text'} maxLength={k==='email'?254:k==='address'?200:k==='city'?100:60} value={draft[k]} onChange={ev=>setDraft(old=>({...old,[k]:ev.target.value}))}/></label>)}
      </div><button type="submit" className="button button--primary" style={{marginTop:'1rem'}}>{busy?'Creating…':'Create Member Profile'}</button>
    </fieldset></form>{error&&<p role="alert">{error}</p>}{message&&<p role="status">{message}</p>}
  </section>;
}

// PACT contact editor — separate from membership and authentication records.
function ContactEditor({memberId, contact}) {
  const keys = ['phone','email','address','city'];
  const limits = {phone:60,email:254,address:200,city:100};
  const labels = {phone:'Phone number',email:'Email address',address:'Street address',city:'City'};
  const [draft,setDraft] = useState(null);
  const [original,setOriginal] = useState(null);
  const [saving,setSaving] = useState(false);
  const [message,setMessage] = useState('');
  function start() {
    const values = Object.fromEntries(keys.map(k=>[k,text(contact?.[k])]));
    setOriginal({exists:!!contact,values}); setDraft(values); setMessage('');
  }
  async function saveContact(e) {
    e.preventDefault();
    if (saving || !draft || !original) return;
    const values = Object.fromEntries(keys.map(k=>[k,text(draft[k])]));
    if (keys.some(k=>values[k].length>limits[k])) {setMessage('A contact field is too long.'); return;}
    setSaving(true); setMessage('');
    try {
      await runTransaction(db, async tx=>{
        const ref = doc(db,'memberPrivate',memberId);
        const snap = await tx.get(ref);
        if (snap.exists()!==original.exists || keys.some(k=>text(snap.data()?.[k])!==original.values[k])) throw new Error('Contact information changed. Cancel and reopen the editor.');
        const updated = {...values,updatedAt:serverTimestamp(),updatedBy:auth.currentUser.uid};
        if (snap.exists()) tx.update(ref,updated);
        else tx.set(ref,{...updated,memberId,createdAt:serverTimestamp(),createdBy:auth.currentUser.uid});
      });
      setDraft(null); setOriginal(null); setMessage('Contact information saved.');
    } catch(e) {setMessage(e.message||'Unable to save contact information.');}
    finally {setSaving(false);}
  }
  return <div style={{marginTop:'.6rem'}}>
    {!draft ? <button type="button" onClick={start}>Edit contact information</button> :
      <form onSubmit={saveContact} style={{maxWidth:700}}>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:'.65rem'}}>
          {keys.map(k=><label key={k}>{labels[k]}<input style={control} type={k==='email'?'email':k==='phone'?'tel':'text'} maxLength={limits[k]} disabled={saving} value={draft[k]} onChange={e=>setDraft(old=>({...old,[k]:e.target.value}))}/></label>)}
        </div>
        <div style={{display:'flex',gap:'.5rem',marginTop:'.65rem'}}>
          <button type="submit" disabled={saving}>{saving?'Saving…':'Save contact information'}</button>
          <button type="button" disabled={saving} onClick={()=>{setDraft(null);setOriginal(null);setMessage('');}}>Cancel</button>
        </div>
      </form>}
    {message && <p role="status">{message}</p>}
  </div>;
}
