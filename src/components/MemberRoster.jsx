import {isCurrentMember,membershipStatus} from '../lib/membershipStatus.mjs';
import {MembershipStatusPanel,MembershipStatusTag} from './MembershipStatus';
import {sharedSnapshot as onSnapshot} from '../lib/pactSharedSnapshot';
import {districtName, districtNumber, DISTRICT_NAMES, NEIGHBORHOODS} from '../lib/pactDistricts';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {User, UserCheck, HelpCircle} from 'lucide-react';
import './MemberRosterDetails.css';
import {DirectRequirementVerification} from './TrainingVerification';
import {createPortal} from 'react-dom';
import {
  collection,
  doc,
  getDocs,
  getDocFromServer,
  query,
  where,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import {auth, db} from '../lib/pactFirebase';
import {useTeamCapabilities, TeamCapabilities, CapabilityFilter, CapabilityDetails, matchesCapability} from './MemberCapabilities';
import MemberEngagement, {useMemberEngagement, EngagementDetails, statuses, EngagementTag} from './MemberEngagement';
import CertificationHistory,{loadCertificationDates,writeCertificationDate} from './CertificationHistory';
import {certificationDay,validAwardDate,awardDateError} from '../lib/certificationDates.mjs';

const LEVELS = {0: 'Not Certified', 1: 'Participant', 2: 'Support', 3: 'Independent', 4: 'Leader'};
const fields = ['firstName', 'lastName', 'callSign', 'gmrsCallSign', 'district', 'neighborhood', 'licenseType'];
const contactKeys = ['phone','email','address','city'];
const contactLimits = {phone:60,email:254,address:200,city:100};
const contactLabels = {phone:'Phone number',email:'Email address',address:'Street address',city:'City'};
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
const cell = {padding: '0.4rem 0.35rem', verticalAlign: 'middle', textAlign: 'center', whiteSpace: 'normal', overflowWrap: 'anywhere', fontSize: '0.88rem'};

// PACT compact roster table headers
// PACT sticky roster header: CSS follows the page on wide layouts.
const headerCell = {...cell, padding:'.55rem .4rem', verticalAlign:'middle',
  backgroundColor:'var(--ifm-color-emphasis-100)',
  boxShadow:'inset 0 -1px 0 var(--ifm-color-emphasis-300)',
  textAlign:'center', fontSize:'.83rem', lineHeight:1.25, fontWeight:650};
const centeredHeader = {...headerCell,textAlign:'center'};
const centeredCell = {...cell,textAlign:'center'};
// PACT roster participation breakdown
const rosterParticipationKinds = [['net','Nets'],['event','Events'],['interface','Meetings'],['exercise','Exercises']];
function RosterParticipation({data,ready,lifetime=false}){
  if(!ready || !data) return <span>—</span>;
  const counts=lifetime ? data.allTimeByKind : data;
  const total=lifetime ? data.allTime : data.total;
  const described=lifetime ? 'All-time participation' : 'Participation in the last 90 days';
  return <div title={!counts ? 'All-time category totals require an administrator to Refresh All Statistics.' : described}>
    <strong style={{display:'block',fontSize:'1.05rem',lineHeight:1.25,marginBottom:'.2rem',fontVariantNumeric:'tabular-nums'}}
      aria-label={described+' total: '+total}>{total}</strong>
    <div style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:'.1rem .2rem',
      fontSize:'.68rem',lineHeight:1.35,fontVariantNumeric:'tabular-nums',overflowWrap:'normal'}}>
      {rosterParticipationKinds.map(([kind,label])=>{
        const count=counts?.[kind];
        return <span key={kind} style={{color:count==null || count===0 ? 'var(--ifm-color-emphasis-600)' : 'var(--ifm-color-emphasis-800)'}}>
          {label}: <strong>{count ?? '—'}</strong>
        </span>;
      })}
    </div>
  </div>;
}
const headerPeriod = {display:'block',marginTop:'.15rem',fontWeight:500,
  fontSize:'.72rem',color:'var(--ifm-color-emphasis-700)'};

// PACT portal account status
// A roster profile and a linked portal login are different things.
function PortalAccountStatus({status, pill = false, syncedAt = null}) {
  const linked = status === 'linked';
  const known = linked || status === 'unlinked';
  const Icon = linked ? UserCheck : known ? User : HelpCircle;
  const label = linked ? 'Portal Account Linked'
    : known ? 'No Linked Account'
    : status === 'loading' ? 'Portal Account Status Loading'
    : 'Portal Account Status Unavailable';
  const color = linked ? 'var(--ifm-color-success-contrast-foreground, var(--ifm-color-success))' : 'var(--ifm-color-emphasis-600)';
  const style = pill ? {
    display:'inline-flex', alignItems:'center', gap:'.3rem',
    color, background:linked ? 'rgba(46, 160, 67, .12)' : 'var(--ifm-color-emphasis-100)'
  } : {
    display:'inline-flex', alignItems:'center', color, transform:'translateY(-1px)',
    marginInlineStart:'.35rem'
  };
  return <span className={pill ? 'pact-member-chip' : undefined} style={style}
    title={syncedAt ? label + ' · Synced ' + syncedAt.toLocaleString() : label} role={pill ? undefined : 'img'} aria-label={pill ? undefined : label}>
    <Icon size={pill ? 14 : 15} strokeWidth={2} aria-hidden="true" />
    {pill && label}
  </span>;
}

// PACT leave/archive table status details
// Membership status reason and notes belong to the immutable audit record,
// not the general member profile. Read only the referenced current change.
function ArchiveStatusCells({member,role}){
  const uid = auth?.currentUser?.uid;
  const id = member.id;
  const status = membershipStatus(member);
  const changeId = member.membershipStatusChangeId;
  const allowed = (role === 'admin' || role === 'leader') && !!uid;
  const validChangeId = typeof changeId === 'string' && !!changeId && !changeId.includes('/');
  const identity = JSON.stringify([uid,role,id,status,changeId]);
  const [result,setResult] = useState(null);
  useEffect(()=>{
    setResult(null);
    if(!allowed || !validChangeId || !db) return;
    let live = true;
    getDocFromServer(doc(db,'membershipStatusChanges',changeId)).then(snap=>{
      if(!live) return;
      const entry = snap.exists() ? snap.data() : null;
      if(!entry){
        setResult({identity,state:'missing'}); return;
      }
      if(entry.memberId !== id || entry.newStatus !== status){
        setResult({identity,state:'unavailable'}); return;
      }
      setResult({identity,state:'ready',reason:text(entry.reason),notes:text(entry.notes)});
    }).catch(()=>{
      if(live) setResult({identity,state:'unavailable'});
    });
    return ()=>{live=false;};
  },[identity,allowed,validChangeId,id,status,changeId]);
  const current = result?.identity === identity ? result : null;
  const ready = current?.state === 'ready';
  const label = !allowed ? 'Unavailable'
    : !validChangeId || current?.state === 'missing' ? 'Not recorded'
    : current?.state === 'unavailable' || !db ? 'Unavailable'
    : 'Loading…';
  return <>
    <td style={cell}>{ready ? current.reason || 'Not recorded' : label}</td>
    <td style={{...cell,whiteSpace:'pre-wrap'}}>{ready ? current.notes || '—' : label}</td>
  </>;
}

export default function MemberRoster({newMemberFormTarget = null, ownMemberId = null, 
  role = 'member',
  onEditLocation = () => {},
  mapContent = null,
  administrationContent = null,
}) {
  const canEdit = role === 'admin' || role === 'leader';
  const canAward = role === 'admin';
  const accountUid = auth?.currentUser?.uid;
  const [portalLinks,setPortalLinks] = useState({uid:null,status:'loading',ids:null});
  useEffect(()=>{
    setPortalLinks({uid:accountUid,status:'loading',ids:null});
    // Account links are admin-only under the existing Firestore rules.
    if(role !== 'admin' || !accountUid || !db) return;
    let live = true;
    const stop = onSnapshot(collection(db,'accountLinks'), snap=>{
      if(!live) return;
      if(snap.metadata.fromCache){
        setPortalLinks({uid:accountUid,status:'unavailable',ids:null});
        return;
      }
      const ids = new Set(snap.docs.map(d=>d.data().memberId).filter(id=>typeof id==='string' && id));
      setPortalLinks({uid:accountUid,status:'ready',ids});
    },()=>{
      if(live) setPortalLinks({uid:accountUid,status:'unavailable',ids:null});
    });
    return ()=>{live=false;stop();};
  },[role,accountUid]);
  function portalAccountStatus(id){
    if(portalLinks.uid !== accountUid) return 'loading';
    if(portalLinks.status !== 'ready') return portalLinks.status;
    return portalLinks.ids.has(id) ? 'linked' : 'unlinked';
  }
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
  const [memberError, setMemberError] = useState('');
  const [memberNotice, setMemberNotice] = useState('');
  const [search, setSearch] = useState('');
  // PACT roster membership status filter
  const [membershipFilter, setMembershipFilter] = useState('current');
  const nonCurrentOnly = membershipFilter === 'leave' || membershipFilter === 'archived';
  const [district, setDistrict] = useState('all');
  const [level, setLevel] = useState('all');
  const [expandedId, setExpandedId] = useState(null);
  // Leaders may read only the sanitized, per-member status when opening View.
  const [leaderAccount,setLeaderAccount] = useState(null);
  useEffect(()=>{
    setLeaderAccount(null);
    if(role !== 'leader' || !expandedId || !accountUid || !db) return;
    let live = true;
    const update = (status,syncedAt=null)=>{
      if(live) setLeaderAccount({uid:accountUid,id:expandedId,status,syncedAt});
    };
    const stop = onSnapshot(doc(db,'portalAccountStatus',expandedId),snap=>{
      if(snap.metadata.fromCache || !snap.exists()){
        update('unavailable'); return;
      }
      const value = snap.data();
      if(typeof value.linked !== 'boolean' || !value.syncedAt?.toDate){
        update('unavailable'); return;
      }
      update(value.linked ? 'linked' : 'unlinked',value.syncedAt.toDate());
    },()=>update('unavailable'));
    return ()=>{live=false;stop();};
  },[role,expandedId,accountUid]);
  function leaderPortalAccountStatus(id){
    return leaderAccount?.uid === accountUid && leaderAccount?.id === id
      ? leaderAccount.status : 'loading';
  }
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState({});
  const [originalProfile, setOriginalProfile] = useState(null);
  const [contactDraft, setContactDraft] = useState(null);
  const [originalContact, setOriginalContact] = useState(null);
  const selectedMember = allMembers.find(m => m.id === expandedId);
  function closeMember() {
    if (saving) return;
    if (editingId && !window.confirm('Close the member editor without saving?')) return;
    setExpandedId(null); setEditingId(null); setMemberError('');
  }
  function cancelEdit() { setEditingId(null); setMemberError(''); setMemberNotice(''); }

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
    setSaving(true); setMemberError(''); setMemberNotice('');
    try {
      const call = text(selectedCall).toUpperCase();
      const guests = await findGuestAttendance(call);
      if (!guests.length) { setMemberNotice('No matching verified guest check-ins found.'); return; }
      // Confirm each dated record: former call signs can be reassigned.
      const selected = guests.filter(g=>window.confirm(`Transfer guest check-in ${g.data().sessionId} for ${call} to ${m.id}? Confirm this person held the call sign on that date.`));
      if (!selected.length) return;
      const result = await reconcileGuestAttendance(m.id, call, selected);
      setMemberNotice(result);
    } catch (err) { setMemberError(err.message || 'Unable to import guest attendance.'); }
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
    return allMembers.filter(m => {
      if(membershipFilter !== 'all' && membershipStatus(m) !== membershipFilter) return false;
      const haystack = [m.id, m.memberId, m.name, m.firstName, m.lastName, m.callSign, m.gmrsCallSign]
        .map(text).join(' ').toLowerCase();
      return (!term || haystack.includes(term)) &&
        matchesCapability(capabilities, m.id, capabilityFilter) &&
        (district === 'all' || districtName(m.district) === district) &&
        (level === 'all' || certifiedLevel(m) === Number(level)) &&
        (!engagement.ready || engagementFilter === 'all' || (isCurrentMember(m) && engagement.byId[m.id]?.status === engagementFilter));
    }).sort(sortByPactId);
  }, [allMembers, membershipFilter, search, district, level, engagement, engagementFilter, capabilities, capabilityFilter]);

  const withCallSign = useMemo(() => filtered.filter(m => Boolean(text(m.callSign))), [filtered]);
  const withoutCallSign = useMemo(() => filtered.filter(m => !text(m.callSign)), [filtered]);

  function beginEdit(m) {
    setMemberNotice('');
    setMemberError('');
    setExpandedId(m.id);
    setEditingId(m.id);
    const values = Object.fromEntries(fields.map(k => [k, text(m[k])]).concat([['certificationLevel', certifiedLevel(m)]]));
    setDraft(values); setOriginalProfile(values);
    const available = contacts !== null && !contactError;
    const contact = available ? contacts[m.id] : null;
    const contactValues = Object.fromEntries(contactKeys.map(k => [k,text(contact?.[k])]));
    setContactDraft(available ? contactValues : null);
    setOriginalContact(available ? {exists:!!contact,values:contactValues} : null);
    setAwardHistory(null);setAwardDateDraft({});
    setReason('');
  }

  async function save(m) {
    if (!canEdit || saving || editingId !== m.id || !originalProfile) return;
    setMemberError('');
    setMemberNotice('');
    const data = Object.fromEntries(fields.map(k => [k, text(draft[k])]));
    data.callSign = data.callSign.toUpperCase();
    data.gmrsCallSign = data.gmrsCallSign.toUpperCase();
    if (!data.firstName || !data.lastName) {
      setMemberError('First and last names are required.');
      return;
    }
    for (const k of fields) {
      if (data[k].length > 120) {
        setMemberError('Profile fields must be 120 characters or fewer.');
        return;
      }
    }
    const callChanged = text(originalProfile.callSign).toUpperCase() !== data.callSign;
    if (callChanged && data.callSign && !/^[A-Z0-9]{2,24}$/.test(data.callSign)) {
      setMemberError('Enter a valid amateur call sign without spaces or punctuation.'); return;
    }
    const newLevel = Number(draft.certificationLevel);
    const oldLevel = originalProfile.certificationLevel;
    const levelChanged = newLevel !== oldLevel;
    if (levelChanged && !canAward) {
      setMemberError('Only administrators can change certifications.');
      return;
    }
    if (!Number.isInteger(newLevel) || newLevel < 0 || newLevel > 4) {
      setMemberError('Select a valid certification level.');
      return;
    }
    if (levelChanged && text(reason).length < 8) {
      setMemberError('Enter a certification reason (at least 8 characters).');
      return;
    }
    const advancing = newLevel > oldLevel;
    const awardOn = advancing ? dateForLevel(newLevel) : '';
    if(advancing){
      if(awardHistory?.memberId!==m.id||!awardHistory.byLevel){setMemberError('Award dates must load before recording a certification advancement.');return;}
      if(!validAwardDate(awardOn)){setMemberError('Enter a valid certification award date that is not in the future.');return;}
      const known=Object.fromEntries(Object.entries(awardHistory.byLevel).map(([n,a])=>[n,a.awardedOn]));
      const problem=awardDateError({...known,[newLevel]:awardOn});
      if(problem){setMemberError(problem);return;}
    }
    const changed = fields.some(k => text(originalProfile[k]) !== data[k]) || levelChanged;
    const contactValues = contactDraft && originalContact ? Object.fromEntries(contactKeys.map(k=>[k,text(contactDraft[k])])) : null;
    const contactChanged = !!contactValues && contactKeys.some(k=>contactValues[k]!==originalContact.values[k]);
    if (contactChanged && contactKeys.some(k=>contactValues[k].length>contactLimits[k])) {setMemberError('A contact field is too long.');return;}
    if (contactChanged && contactValues.email && !/^[^\s@]+@[^\s@]+$/.test(contactValues.email)) {setMemberError('Enter a valid contact email address.');return;}
    if (!changed && !contactChanged) {
      setEditingId(null);
      setMemberNotice('No changes to save.');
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
      if (changed || contactChanged) {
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
        const memberRef=doc(db,'members',m.id);
        const privateRef=doc(db,'memberPrivate',m.id);
        // All transaction reads precede writes. Contact fields remain in memberPrivate.
        const current=changed ? await batch.get(memberRef) : null;
        const privateSnap=contactChanged ? await batch.get(privateRef) : null;
        if(changed && (!current.exists() || certifiedLevel(current.data())!==oldLevel || fields.some(k=>text(current.data()[k])!==text(originalProfile[k]))))throw new Error('Member information changed. Cancel and reopen the editor.');
        if(contactChanged && (privateSnap.exists()!==originalContact.exists || contactKeys.some(k=>text(privateSnap.data()?.[k])!==originalContact.values[k])))throw new Error('Contact information changed. Cancel and reopen the editor.');
        if(changed) batch.update(memberRef, {...data, certificationLevel: newLevel});
        if(contactChanged){
          const updated={...contactValues,updatedAt:serverTimestamp(),updatedBy:auth.currentUser.uid};
          if(privateSnap.exists()) batch.update(privateRef,updated);
          else batch.set(privateRef,{...updated,memberId:m.id,createdAt:serverTimestamp(),createdBy:auth.currentUser.uid});
        }
        if (callChanged) batch.set(doc(collection(db,'callSignChanges')), {
          memberId:m.id, previousCallSign:text(originalProfile.callSign), newCallSign:data.callSign,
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
      }
      setEditingId(null);
      setReason('');
      setCallHistory(null);
      setMemberNotice((contactChanged ? 'Contact information saved. ' : '') + (levelChanged ? 'Certification updated. Refresh All Statistics to publish recent awards.' : callChanged ? 'Call sign updated. Historical attendance preserved. Refresh All Statistics to update published rankings.' : changed ? 'Member information saved.' : ''));
    } catch (err) {
      setMemberError(`Unable to save: ${err?.message || 'Unknown error'}`);
    } finally {
      setSaving(false);
    }
  }

  function renderGroup(group,archive=false){return (
        <div key={group.label} className="pact-roster-page-frame" style={{marginBottom: '1.5rem'}}>
          {!archive && <h3>{group.label} ({group.rows.length})</h3>}
          <div role="region" aria-label={group.label+' table'} tabIndex={0}
            className={'pact-roster-page-scroll '+(archive?'pact-roster-page-scroll--archive':'pact-roster-page-scroll--active')}>
            <table className="table table--striped" style={{display:'table',width:'100%',tableLayout:'fixed',minWidth:archive?'800px':'900px',marginBottom:0}}>
        <colgroup>{(archive?[18,10,12,16,25,12,7]:[20,8,10,11,14,14,16,7]).map((w,i)=><col key={i} style={{width:w+'%'}}/>)}</colgroup>
        <thead><tr>
          <th scope="col" style={headerCell}>Member</th>
          <th scope="col" style={headerCell}>Call Sign</th>
          <th scope="col" style={headerCell}>District</th>
          {archive ? <>
            <th scope="col" style={headerCell}>Reason</th>
            <th scope="col" style={headerCell}>Notes</th>
          </> : <>
            <th scope="col" style={{...headerCell,whiteSpace:"nowrap",overflowWrap:"normal",wordBreak:"normal"}}>Certification</th>
            <th scope="col" style={centeredHeader} title="Verified participation records in the last 90 days">Participation<span style={headerPeriod}>Last 90 Days</span></th>
            <th scope="col" style={centeredHeader}>Participation<span style={headerPeriod}>All Time</span></th>
          </>}
          <th scope="col" style={headerCell}>{archive ? 'Membership Status' : 'Engagement'}</th>
          <th scope="col" style={centeredHeader}>Details</th>
        </tr></thead>
        <tbody>{group.rows.map(m => <React.Fragment key={m.id}>
          <tr>
            <td style={cell}><strong>{fullName(m)}</strong><div><small style={{display:'inline-flex',alignItems:'center',justifyContent:'center',flexWrap:'wrap',gap:'.2rem .4rem'}}>
              <span style={{display:'inline-flex',alignItems:'center'}}><span>{m.id}</span>{role === 'admin' && <PortalAccountStatus status={portalAccountStatus(m.id)}/>}</span>
              {!archive && !isCurrentMember(m) && <MembershipStatusTag member={m}/>}
            </small></div></td>
            <td style={{...cell,verticalAlign:'middle',textAlign:'center'}}>
              {/* PACT stacked call signs */}
              <div style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:'.15rem'}}>
                {text(m.callSign) && <span title="Amateur call sign">{text(m.callSign)}</span>}
                {text(m.gmrsCallSign) && <span title="GMRS call sign" style={{fontSize:'.85em',color:'var(--ifm-color-emphasis-700)'}}>{text(m.gmrsCallSign)}</span>}
                {!text(m.callSign) && !text(m.gmrsCallSign) && <span>—</span>}
              </div>
            </td>
            
            
            
            <td style={cell}>{districtName(m.district) || '—'}</td>
            {archive ? <ArchiveStatusCells member={m} role={role}/> : <>
              <td style={cell} title={'Level '+certifiedLevel(m)+' · '+LEVELS[certifiedLevel(m)]}>Level {certifiedLevel(m)}</td>
              <td style={centeredCell}><RosterParticipation data={engagement.byId[m.id]} ready={engagement.ready}/></td>
              <td style={centeredCell}><RosterParticipation data={engagement.byId[m.id]} ready={engagement.ready} lifetime/></td>
            </>}
            <td style={cell}>{archive ? <MembershipStatusTag member={m}/> : isCurrentMember(m) && engagement.ready ? <EngagementTag status={engagement.byId[m.id]?.status}/> : "—"}</td>
            <td style={centeredCell}><button type="button" style={{whiteSpace:"nowrap",overflowWrap:"normal",wordBreak:"normal",minWidth:"max-content"}} aria-haspopup="dialog" disabled={saving} onClick={() => {setMemberError('');setMemberNotice('');setEditingId(null);setExpandedId(m.id);}}>View</button></td>
          </tr>

        </React.Fragment>)}</tbody>
          </table></div>
        </div>
  );}

  function renderMemberDetails(m) {
    return <MemberDetailsDialog key={m.id} title={editingId === m.id ? `Edit ${fullName(m)}` : 'Member Details'} subtitle={m.id} onClose={closeMember} busy={saving} editing={editingId === m.id} error={memberError} notice={memberNotice}>
      {editingId === m.id ? <div className="pact-member-edit">
              <h3>Membership Information</h3>
              <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(190px, 100%), 1fr))', gap: '0.75rem'}}>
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
                {Number(draft.certificationLevel)>originalProfile?.certificationLevel&&<div style={{marginTop:'.7rem'}}>
                  {awardHistory?.error?<p role="alert">Award dates: {awardHistory.error}. Cancel and reopen to retry.</p>:awardHistory?.memberId!==m.id||!awardHistory?.byLevel?<p>Loading award dates…</p>:<label>Certification award date (required)
                    <input type="date" style={control} max={certificationDay()} value={dateForLevel(Number(draft.certificationLevel))} onChange={e=>setAwardDateDraft(old=>({...old,[Number(draft.certificationLevel)]:e.target.value}))}/>
                    <small>The official award date, not the date the final requirement was verified. Existing dates are preserved by default. For skipped levels, enter their original dates separately if known.</small>
                  </label>}
                </div>}
                {Number(draft.certificationLevel) !== originalProfile?.certificationLevel && <label>Reason for certification change (required)
                  <textarea style={control} maxLength={500} rows={3} value={reason} onChange={e => setReason(e.target.value)} placeholder="Record the verified requirement, date, or correction."/>
                </label>}
              </div>}
              <section className="pact-member-edit-contact">
                <h3>Contact Information</h3>
                {contactDraft ? <div className="pact-member-edit-grid">
                  {contactKeys.map(k=><label key={k}>{contactLabels[k]}<input style={control} type={k==='email'?'email':k==='phone'?'tel':'text'} maxLength={contactLimits[k]} disabled={saving} value={contactDraft[k]} onChange={e=>setContactDraft(old=>({...old,[k]:e.target.value}))}/></label>)}
                </div> : <p>Contact information was unavailable when this editor opened. Cancel and reopen to edit contact fields. Membership fields may still be saved.</p>}
                <small>Contact email is separate from the member's portal login email.</small>
              </section>
              <div style={{display: 'flex', gap: '0.5rem', marginTop: '1rem'}}>
                <button type="button" disabled={saving} onClick={() => save(m)}>{saving ? 'Saving…' : 'Save changes'}</button>
                <button type="button" disabled={saving} onClick={cancelEdit}>Cancel</button>
              </div>
            </div> : <div className="pact-member-dashboard">
              {/* PACT expanded member dashboard */}
              <header className="pact-member-header">
                <div><span className="pact-member-muted">Member profile</span><h3>{fullName(m)}{text(m.callSign) && <span className="pact-member-header-call"> · {text(m.callSign)}</span>}</h3></div>
                <div className="pact-member-tags"><span className="pact-member-chip">{m.id}</span><span className="pact-member-chip">{districtName(m.district) || 'District not recorded'}</span><span className="pact-member-chip pact-member-cert">Level {certifiedLevel(m)} — {LEVELS[certifiedLevel(m)]}</span>{role === 'admin' && <PortalAccountStatus status={portalAccountStatus(m.id)} pill/>}{role === 'leader' && <PortalAccountStatus status={leaderPortalAccountStatus(m.id)} syncedAt={leaderAccount?.id === m.id && leaderAccount?.uid === accountUid ? leaderAccount.syncedAt : null} pill/>}</div>
              </header>
              <div className="pact-member-grid">
                <section className="pact-member-card">
                  <h4>Contact Information</h4>
                  <div className="pact-member-kv"><span>Phone</span><strong>{contactCell(m.id,'phone')}</strong></div>
                  <div className="pact-member-kv"><span>Email</span><strong>{contactCell(m.id,'email')}</strong></div>
                  <div className="pact-member-kv"><span>Address</span><strong>{contactCell(m.id,'address')}</strong></div>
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
                  {canEdit && <button type="button" className="button button--primary button--sm" disabled={saving} onClick={() => beginEdit(m)}>Edit Member</button>}
                  {role === 'admin' && isCurrentMember(m) && <button type="button" disabled={saving} onClick={() => {setExpandedId(null);setEditingId(null);onEditLocation(m.id);}}>Edit Location on Map</button>}
                  {canAward && text(m.callSign) && <button type="button" disabled={saving} onClick={() => importGuestAttendance(m)}>Import Guest Attendance</button>}
                  {canEdit && isCurrentMember(m) && <DirectRequirementVerification key={m.id} member={m} role={role} ownMemberId={ownMemberId}/>}
                </div>
                {!canAward && <p><small>Only administrators can change certification levels.</small></p>}
              </section>
            </div>}
    </MemberDetailsDialog>;
  }

  const licensed = members.filter(m => Boolean(text(m.callSign)) ||
    ['technician', 'general', 'extra', 'amateur extra'].includes(text(m.licenseType).toLowerCase())).length;

  // The overview always describes current members, independent of roster filters.
  const rosterPercent = count => members.length ? 100 * count / members.length : 0;
  const rosterCertified = members.filter(m => certifiedLevel(m) > 0).length;
  const rosterLevelColors = ['#8793a1', '#57966d', '#3f85b5', '#22845a', '#8067bb'];
  const rosterLevels = Object.keys(LEVELS).map(num => {
    const count = members.filter(m => certifiedLevel(m) === Number(num)).length;
    return {num, count, percent: rosterPercent(count), color: rosterLevelColors[Number(num)]};
  });
  const rosterStatuses = [
    {value:'current',label:'Current Members',count:members.length},
    {value:'leave',label:'On Leave',count:leaveMembers.length},
    {value:'archived',label:'Archived',count:archivedMembers.length},
    {value:'all',label:'All Members',count:allMembers.length},
  ];
  const rosterStatusCount = rosterStatuses.find(item => item.value === membershipFilter)?.count ?? 0;
  function resetRosterFilters() {
    setSearch(''); setDistrict('all'); setLevel('all'); setEngagementFilter('all'); setCapabilityFilter('all');
  }


  return (
    <section aria-label="PACT leadership membership roster" style={{marginBottom: '2rem'}}>

      {/* Membership Map */}
      {!loading && !error && <MemberEngagement members={members} historicalMembers={allMembers} engagement={engagement}/>}
      {mapContent}
      <h2>Membership Roster</h2>
      {role === "admin" && newMemberFormTarget && createPortal(<CreateMemberProfile members={allMembers} loading={loading || !!error} onCreated={() => {}}/>, newMemberFormTarget)}
      
      {error && <p role="alert" style={{color: 'var(--ifm-color-danger)'}}>{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {/* PACT compact roster layout */}
      <div className="pact-roster-summary">
        <div className="pact-roster-stat">
          <span>Current members</span><strong>{members.length}</strong>
        </div>
        <div className="pact-roster-stat">
          <span>Amateur operators</span><strong>{licensed}</strong>
          <small>{rosterPercent(licensed).toFixed(1)}% of current members</small>
        </div>
        <div className="pact-roster-stat">
          <span>Certified members</span><strong>{rosterCertified}</strong>
          <small>{rosterPercent(rosterCertified).toFixed(1)}% of current members</small>
        </div>
      </div>
      <div className="pact-roster-certification">
        <h3>Certification Levels</h3>
        <div className="pact-roster-certification-bar" aria-hidden="true">
          {rosterLevels.map(({num,percent,color}) => <span key={num} style={{width:`${percent}%`,background:color}}/>)}
        </div>
        <div className="pact-roster-levels">
          {rosterLevels.map(({num,count,percent,color}) => <div key={num} className="pact-roster-level" title={LEVELS[num]}>
            <div className="pact-roster-level-label"><span aria-hidden="true" style={{background:color}}/>Level {num}</div>
            <strong>{count}</strong><small>{percent.toFixed(1)}%</small>
          </div>)}
        </div>
      </div>
      <div className="pact-roster-status-tabs" role="group" aria-label="Membership status">
        {rosterStatuses.map(({value,label,count}) => <button key={value} type="button" aria-pressed={membershipFilter===value}
          onClick={() => {
            setMembershipFilter(value);
            if(value==='leave' || value==='archived') setEngagementFilter('all');
          }}>{label} ({count})</button>)}
      </div>
      <div className="pact-roster-compact-filters">
        <label>District<select style={control} value={district} onChange={e => setDistrict(e.target.value)}>
          <option value="all">All districts</option>
          {districts.map(v => <option key={v} value={v}>{v}</option>)}
        </select></label>
        <label>Certification<select style={control} value={level} onChange={e => setLevel(e.target.value)}>
          <option value="all">All levels</option>
          {Object.entries(LEVELS).map(([num, name]) => <option key={num} value={num}>Level {num} · {name}</option>)}
        </select></label>
        <label>Engagement<select style={control} disabled={!engagement.ready || nonCurrentOnly} value={engagementFilter} onChange={e=>setEngagementFilter(e.target.value)}><option value="all">All engagement levels</option>{statuses.map(v=><option key={v}>{v}</option>)}</select></label>
        
      <CapabilityFilter value={capabilityFilter} onChange={setCapabilityFilter} disabled={!capabilities.ready}/>
      </div>
      <div className="pact-roster-search-row">
        <label>Search members<input style={control} type="search" placeholder="Name, call sign, PACT ID" value={search} onChange={e => setSearch(e.target.value)}/></label>
        <div className="pact-roster-search-actions">
          <button type="button" disabled={loading || saving} onClick={loadMembers}>{loading ? 'Loading…' : 'Refresh roster'}</button>
        </div>
      </div>
      <div className="pact-roster-search-meta">
        <span className="pact-roster-match-count" role="status">{loading ? 'Loading roster…' : `Showing ${filtered.length} of ${rosterStatusCount} members`}</span>
        <button type="button" onClick={resetRosterFilters}>Reset filters</button>
      </div>

      {engagement.ready && filtered.some(m=>engagement.byId[m.id] && !engagement.byId[m.id].allTimeByKind) &&
        <p style={{fontSize:'.82rem',color:'var(--ifm-color-emphasis-700)'}} role="status">
          {role==='admin' ? 'Refresh All Statistics to populate missing all-time category totals.' : 'An administrator must refresh statistics to populate missing all-time category totals.'}
        </p>}
      {!loading && !error && !filtered.length && <p>No matching members.</p>}
      {!!filtered.length && [
        {label:'Members with Amateur Call Signs',rows:withCallSign},
        {label:'Members without Amateur Call Signs',rows:withoutCallSign},
      ].filter(group=>group.rows.length).map(group=>renderGroup(group))}


      {administrationContent}
      {!loading && !error && <TeamCapabilities members={members} state={capabilities}/>}
      {canEdit && selectedMember && renderMemberDetails(selectedMember)}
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

// Native modal supplies top-layer rendering, keyboard focus containment and inert background.
function MemberDetailsDialog({title,subtitle,onClose,busy,editing,error,notice,children}) {
  const dialogRef=useRef(null);
  const scrollRef=useRef(null);
  const closeRef=useRef(null);
  useEffect(()=>{
    const dialog=dialogRef.current;
    const previous=document.activeElement;
    const previousOverflow=document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow='hidden';
    closeRef.current?.focus({preventScroll:true});
    return ()=>{
      if(dialog.open)dialog.close();
      document.body.style.overflow=previousOverflow;
      if(previous?.isConnected)previous.focus({preventScroll:true});
    };
  },[]);
  useEffect(()=>{
    if(scrollRef.current)scrollRef.current.scrollTop=0;
  },[editing]);
  return <dialog ref={dialogRef} className="pact-member-modal" aria-labelledby="pact-member-modal-title" onCancel={e=>{e.preventDefault();if(!busy)onClose();}}>
    <header className="pact-member-modal-header">
      <div><h2 id="pact-member-modal-title">{title}</h2><small>{subtitle}</small></div>
      <button ref={closeRef} type="button" className="pact-member-modal-close" aria-label="Close member details" disabled={busy} onClick={onClose}>×</button>
    </header>
    {(error || notice) && <div className="pact-member-modal-feedback">{error && <p role="alert" className="pact-member-modal-error">{error}</p>}{notice && <p role="status" className="pact-member-modal-notice">{notice}</p>}</div>}
    <div ref={scrollRef} className="pact-member-modal-body">{children}</div>
    <footer className="pact-member-modal-footer"><button type="button" className="button button--secondary" disabled={busy} onClick={onClose}>Close</button></footer>
  </dialog>;
}
