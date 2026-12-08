import {effectiveMembershipRole,isCurrentMember} from '../lib/membershipStatus.mjs';
import {sharedSnapshot as onSnapshot} from '../lib/pactSharedSnapshot';
import React, {useEffect, useState} from 'react';
import {collection, doc, runTransaction, serverTimestamp} from 'firebase/firestore';
import {auth, db} from '../lib/pactFirebase';

const labels = {member:'Member', netControl:'Net Control', leader:'Leadership', admin:'Administrator'};
const effectiveRole = data => data?.active === true && ['admin','leader','netControl'].includes(data.role) ? data.role : 'member';

export default function PermissionsAdministration({role}) {
  const [expanded, setExpanded] = useState(false);
  if (role !== 'admin') return null;
  return <section style={{border:'1px solid var(--ifm-color-emphasis-300)',borderRadius:12,padding:'1rem',margin:'1rem 0'}}>
    <h2 style={{marginBottom:'.5rem'}}>Permissions Administration</h2>
    <button type="button" className="button button--secondary" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?'Hide permissions':'Manage permissions'}</button>
    {!expanded && <p style={{margin:'.5rem 0 0'}}>Expand to view and manage member roles.</p>}
    {expanded && <PermissionsPanel/>}
  </section>;
}

function PermissionsPanel() {
  const [data,setData] = useState({});
  const [errors,setErrors] = useState({});
  const [search,setSearch] = useState('');
  const [elevatedOnly,setElevatedOnly] = useState(false);
  const [draft,setDraft] = useState({});
  const [busy,setBusy] = useState('');
  const [message,setMessage] = useState('');
  const [saveError,setSaveError] = useState('');
  const uid = auth.currentUser?.uid;
  useEffect(() => {
    setData({}); setErrors({}); setDraft({});
    if (!uid || !db) return;
    return (() => {
      const stops = ['members','accountLinks','adminUsers'].map(key => onSnapshot(collection(db,key), snap => {
        setData(old => ({...old,[key]:Object.fromEntries(snap.docs.map(d=>[d.id,d.data()]))}));
        setErrors(old => ({...old,[key]:''}));
      }, err => {setErrors(old=>({...old,[key]:err.message})); setData(old=>({...old,[key]:null}));}));
      return () => stops.forEach(stop=>stop());
    })();
  },[uid]);
  const ready = !!(data.members && data.accountLinks && data.adminUsers);
  const rows = ready ? [...new Set([...Object.keys(data.accountLinks),...Object.keys(data.adminUsers)])].map(id=>{
    const memberId = data.accountLinks[id]?.memberId;
    const member = data.members[memberId];
    const record = data.adminUsers[id];
    return {id,memberId,linked:!!member && isCurrentMember(member),name:member?.name || [member?.firstName,member?.lastName].filter(Boolean).join(' ') || 'Unlinked account',call:member?.callSign || '',current:effectiveMembershipRole(record,member),record};
  }).sort((a,b)=>a.name.localeCompare(b.name)||a.id.localeCompare(b.id)) : [];
  const visible = rows.filter(r=>(!elevatedOnly || r.current!=='member') && [r.name,r.call,r.memberId,r.id].join(' ').toLowerCase().includes(search.trim().toLowerCase()));
  async function save(row) {
    const next = draft[row.id];
    if (!ready || busy || !uid || row.id===uid || !Object.hasOwn(labels,next) || next===row.current || (!row.linked && next!=='member')) return;
    if (!window.confirm(`Change ${row.name} (${row.memberId || row.id}) from ${labels[row.current]} to ${labels[next]}?`)) return;
    setBusy(row.id); setMessage(''); setSaveError('');
    try {
      await runTransaction(db, async tx=>{
        const ownRef = doc(db,'adminUsers',uid), targetRef = doc(db,'adminUsers',row.id);
        const own = await tx.get(ownRef), target = await tx.get(targetRef);
        const link = await tx.get(doc(db,'accountLinks',row.id));
        if (effectiveRole(own.data()) !== 'admin') throw new Error('Administrator access is no longer active.');
        const targetMember = link.exists() ? await tx.get(doc(db,'members',link.data().memberId)) : null;
        if (effectiveMembershipRole(target.data(),targetMember?.data()) !== row.current) throw new Error('The assigned role changed. Review the updated row before retrying.');
        if (next !== 'member') {
          if (!link.exists() || link.data().memberId !== row.memberId) throw new Error('The account link changed. Refresh and retry.');
          if (!targetMember?.exists() || !isCurrentMember(targetMember.data())) throw new Error('Only current members may receive elevated roles.');
        }
        tx.set(targetRef,{role:next,active:next!=='member',updatedBy:uid,updatedAt:serverTimestamp()});
      });
      setDraft(old=>{const copy={...old};delete copy[row.id];return copy;});
      setMessage(`Updated ${row.name} to ${labels[next]}.`);
    } catch(err) {setSaveError(err.message || 'Unable to change permissions.');}
    finally {setBusy('');}
  }
  return <section style={{marginTop:'1rem'}}>
    <p>Manage portal access for linked members. Administrator access only. Role changes take effect in security rules immediately; affected members should sign out and back in to refresh their dashboard.</p>
    {Object.entries(errors).filter(([,v])=>v).map(([k,v])=><p role="alert" key={k}>Unable to load {k}: {v}</p>)}
    {!ready && !Object.values(errors).some(Boolean) && <p>Loading permissions…</p>}
    {ready && <>
      <div style={{display:'flex',gap:'1.5rem',flexWrap:'wrap',marginBottom:'1rem'}}>{['admin','leader','netControl'].map(r=><div key={r}><strong>{rows.filter(x=>x.current===r).length}</strong><div>{labels[r]}</div></div>)}</div>
      <label>Search accounts<input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Name, call sign, PACT ID or UID" style={{display:'block',width:'100%',padding:'.55rem',marginBottom:'.5rem'}}/></label>
      <label><input type="checkbox" checked={elevatedOnly} onChange={e=>setElevatedOnly(e.target.checked)}/> Show elevated roles only</label>
      <div style={{overflowX:'auto',marginTop:'1rem'}}><table className="table table--striped" style={{display:'table',width:'100%'}}><thead><tr><th>Member</th><th>Current role</th><th>Assigned role</th><th>Action</th></tr></thead><tbody>
      {visible.map(r=>{const next=draft[r.id] ?? r.current; return <tr key={r.id}><td><strong>{r.name}</strong><div><small>{[r.memberId,r.call].filter(Boolean).join(' · ') || r.id}</small></div>{r.id===uid && <small>Your account · protected</small>}{!r.linked && <div><small>No valid linked profile · revocation only</small></div>}</td><td>{labels[r.current]}</td><td><select aria-label={`Role for ${r.name}`} value={next} disabled={!!busy || r.id===uid} onChange={e=>setDraft(old=>({...old,[r.id]:e.target.value}))}>{Object.entries(labels).map(([value,label])=><option key={value} value={value} disabled={!r.linked && value!=='member' && value!==r.current}>{label}</option>)}</select></td><td><button type="button" disabled={!!busy || r.id===uid || next===r.current || (!r.linked && next!=='member')} onClick={()=>save(r)}>{busy===r.id?'Saving…':'Save'}</button></td></tr>;})}
      </tbody></table></div>{!visible.length && <p>No matching accounts.</p>}
    </>}
    {saveError && <p role="alert" style={{color:'var(--ifm-color-danger)'}}>{saveError}</p>}{message && <p role="status">{message}</p>}
  </section>;
}
