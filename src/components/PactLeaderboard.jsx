import React,{useEffect,useState} from 'react';
import {collection,doc,getDocsFromServer,runTransaction,serverTimestamp} from 'firebase/firestore';
import {sharedSnapshot as onSnapshot} from '../lib/pactSharedSnapshot';
import {db} from '../lib/pactFirebase';
import MyAchievements, {earnedAchievements} from './MyAchievements';
import {categories,calculateLeaderboard} from './leaderboardMath.mjs';
import {buildHistory} from './participationHistory.mjs';
import {CERTIFICATION_DATE_COLLECTION} from '../lib/certificationDates.mjs';
const panel={border:'1px solid var(--ifm-color-emphasis-300)',borderRadius:12,padding:'1rem',margin:'1.5rem 0'};
const published=()=>doc(db,'leaderboardStats','current');
const privateStats=id=>doc(db,'leaderboardPersonal',id);
function useDocument(refFactory,id){const [state,setState]=useState({loading:true});useEffect(()=>{setState({loading:true});if(!db||!id)return;return onSnapshot(refFactory(id),s=>setState({data:s.exists()?s.data():null,loading:false}),e=>setState({error:e.message,loading:false}));},[id]);return state;}
function Board({rows,title,personal,category,callSign}) {
  const own = String(callSign || '').trim().toUpperCase();
  const listed = Boolean(own && rows?.some(r=>String(r.label||'').trim().toUpperCase()===own));
  const rank = personal?.ranks?.[category];
  const score = personal?.[category];
  return <div className="pact-lb-board"><h3>{title}</h3>{!rows?.length?<p className="pact-lb-empty">No eligible call-sign results yet.</p>:<><div className="pact-lb-labels"><span>Rank / Call sign</span><span>Score</span></div><ol className="pact-lb-list">{rows.map((r,i)=><li key={i} className="pact-lb-row"><span className={`pact-lb-rank pact-lb-rank--${r.rank}`} aria-label={`Rank ${r.rank}`}>{r.rank}</span><strong className="pact-lb-call">{r.label}</strong><strong className="pact-lb-score">{r.score}</strong></li>)}</ol></>}{personal && !listed && <div className="pact-lb-row pact-lb-self"><span className="pact-lb-rank">{Number.isInteger(rank)?rank:'—'}</span><div className="pact-lb-call"><strong>Your ranking</strong><small style={{display:'block'}}>Among current members{Number.isInteger(rank)?'':' · Not ranked'}</small></div><strong className="pact-lb-score">{Number.isFinite(score)?score:'—'}</strong></div>}</div>;
}
const certificationNames=['Not Certified','Participant','Support','Independent','Leader'];
function RecentAdvancements({rows}) {
  const levelText=n=>`Level ${n} — ${certificationNames[n]}`;
  const dateText=day=>new Date(day+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
  return <div className="pact-lb-board pact-cert-recognition">
    <h3>Recent Certification Advancements</h3>
    <p>Congratulations to our members on achieving new certification levels!</p>
    {!Array.isArray(rows)?<p><small>Recent advancements will appear after the next statistics refresh.</small></p>:!rows.length?<p><small>No certification award dates recorded in the last 12 months.</small></p>:<ul className="pact-cert-recognition-list">{rows.map((r,i)=><li key={i}>
      <div className="pact-cert-recognition-heading"><strong>{r.label}</strong><small>{dateText(r.date)}</small></div>
      <div className="pact-cert-recognition-levels"><span>{levelText(r.previousLevel)}</span><span aria-label="advanced to">→</span><strong className="pact-cert-recognition-gold">{levelText(r.newLevel)}</strong></div>
    </li>)}</ul>}
  </div>;
}
function MyParticipation({state}) {
  const p = state.data;
  const status = p?.total >= 10 ? 'Highly Active' : p?.total >= 4 ? 'Active' : p?.total > 0 ? 'Low Engagement' : p?.total === 0 && p?.lifetime?.total === 0 ? 'Never Participated' : p?.total === 0 && p?.lifetime?.total > 0 ? 'Inactive' : 'No Recorded Participation';
  const color = status === 'Never Participated' ? '#b02d3b' : p?.total >= 10 ? '#22845a' : p?.total >= 4 ? '#83bd8c' : p?.total > 0 ? '#d6a142' : '#9ca3af';
  const rows = [['Weekly Training Nets','net'], ['Events','event'], ['Interface Meetings','interface'], ['Training Exercises','exercise']];
  const cell = {padding:'0.55rem',whiteSpace:'normal'};
  const count = (obj,key) => Number.isFinite(obj?.[key]) ? obj[key] : '—';
  const date = /^\d{4}-\d{2}-\d{2}$/.test(p?.today || '') ? new Date(p.today+'T12:00:00Z').toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'}) : 'Not available';
  return <section style={panel}>
    <h2>My Participation</h2>
    {state.loading ? <p>Loading your participation…</p> : state.error ? <p role="alert">{state.error}</p> : !p ? <p>Your participation summary will be available after an administrator refreshes achievements.</p> : <>
      <div className="pact-ach-participation-metrics">
        {[[p.ranks?.total ? `#${p.ranks.total}` : '—','90-day ranking'],[count(p,'total'),'Last 90 days'],[count(p.lifetime,'total'),'Lifetime activities']].map(([value,label])=><div key={label} className="pact-ach-participation-metric"><strong>{value}</strong><div><small>{label}</small></div></div>)}
      </div>
      <div style={{display:'flex',alignItems:'center',gap:10,flexWrap:'wrap',marginBottom:16}}><strong>Engagement</strong><span style={{background:color,color:p.total>=10||status==='Never Participated'?'#fff':'#17212b',padding:'4px 10px',borderRadius:999,fontWeight:700}}>{status}</span></div>
      <table style={{width:'100%',display:'table',tableLayout:'fixed',marginBottom:12}}><thead><tr><th scope="col" style={{...cell,textAlign:'left',width:'46%'}}>Activity</th><th scope="col" style={cell}>Last 90 Days</th><th scope="col" style={cell}>All Time</th></tr></thead><tbody>
        {rows.map(([label,key])=><tr key={key}><td style={cell}>{label}</td><td style={{...cell,textAlign:'center'}}>{count(p,key)}</td><td style={{...cell,textAlign:'center'}}>{count(p.lifetime,key)}</td></tr>)}
        <tr><th scope="row" style={{...cell,textAlign:'left'}}>Total</th><td style={{...cell,textAlign:'center',fontWeight:700}}>{count(p,'total')}</td><td style={{...cell,textAlign:'center',fontWeight:700}}>{count(p.lifetime,'total')}</td></tr>
      </tbody></table>
      <small>Recorded attendance as of {date}. Your private rank includes current members with positive participation scores.</small>
      {!p.lifetime && <p><small>Lifetime statistics require an administrator to refresh achievements.</small></p>}
    </>}
  </section>;
}

export default function PactLeaderboard({memberId,callSign}){
 const board=useDocument(published,memberId), mine=useDocument(privateStats,memberId);
 const [category,setCategory]=useState('net');
 if(!memberId)return null;
 const b=board.data?.version === 1000000000 && Array.isArray(board.data?.boards?.total) ? board.data : null, p=mine.data;
 const personal = !mine.loading && !mine.error && b && p && b.publishedAt?.toMillis?.() === p.publishedAt?.toMillis?.() && b.today === p.today ? p : null;
 return <><MyAchievements state={mine}/><MyParticipation state={personal ? mine : {...mine,data:p?{...p,ranks:{}}:p}}/><section style={panel}><h2>PACT Leaderboard</h2><p>Recognition for verified participation and certification advancement. Shared rankings display amateur call signs only.</p>
 {board.loading?<p>Loading rankings…</p>:board.error?<p role="alert">Leaderboard: {board.error}</p>:!b?<p>No published leaderboard yet. An administrator must refresh the rankings.</p>:<><p><small>Last refreshed: {b.publishedAt?.toDate ? b.publishedAt.toDate().toLocaleString('en-US', {dateStyle:'long',timeStyle:'short',timeZone:'America/Denver'}) + ' MT' : b.today || 'Not available'}. Shared ranks are among members with amateur call signs.</small></p><div className="pact-lb-grid"><Board title="Most Active Members — 90 days" rows={b.boards?.total} personal={personal} category="total" callSign={callSign}/><RecentAdvancements rows={b.boards?.recentAdvancements}/></div><hr/><label>Participation Rankings<select style={{display:'block',width:'100%',maxWidth:420}} value={category} onChange={e=>setCategory(e.target.value)}>{Object.entries(categories).filter(([k])=>k!=='levels').map(([k,label])=><option key={k} value={k}>{label}</option>)}</select></label><p><small>Last 90 days</small></p><Board title={categories[category]} rows={b.boards?.[category]} personal={personal} category={category} callSign={callSign}/></>}

 </section></>;
}
export function LeaderboardPublisher({role}){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
 if(role!=='admin')return null;
 async function publish(){if(busy || !window.confirm('Refresh all PACT statistics? This recalculates historical attendance, achievements, rankings and personal participation summaries.')) return;setBusy(true);setMessage('');try{const count=await runTransaction(db,async tx=>{await tx.get(published());const names=['members','netAttendance','participationClaims','certificationChanges','trainingClaims',CERTIFICATION_DATE_COLLECTION];const snapshots=await Promise.all(names.map(n=>getDocsFromServer(collection(db,n))));const [members,net,group,changes,training,awards]=snapshots.map(s=>s.docs.map(d=>({...d.data(),id:d.id})));const result=calculateLeaderboard({members,net,group,changes,training,awards});const history=buildHistory(members,net,group,result.today);if(new TextEncoder().encode(JSON.stringify(history)).length>400000)throw new Error("Historical summary exceeds safe size; contact the administrator.");if(result.personal.length>450)throw new Error('Roster exceeds the safe single-transaction limit. Contact the portal administrator.');const previous=await Promise.all(result.personal.map(r=>tx.get(privateStats(r.id))));tx.set(doc(db,'participationHistory','current'),{...history,publishedAt:serverTimestamp()});tx.set(published(),{boards:result.boards,today:result.today,version:1000000000,publishedAt:serverTimestamp()});for(const [i,{id,...data}] of result.personal.entries()){const prior=previous[i].data()?.earnedAchievements;tx.set(privateStats(id),{...data,earnedAchievements:earnedAchievements(data.lifetime,prior),today:result.today,publishedAt:serverTimestamp()});}return result.personal.length;});setMessage(`Statistics refreshed for ${count} members.`);}catch(e){setMessage('Refresh failed: '+e.message);}finally{setBusy(false);}}
 return <section style={panel}><h2>Statistics Administration</h2><p>Refresh achievements, rankings, lifetime participation and historical attendance summaries. Refresh after backdated attendance changes, guest transfers, certification changes or membership status changes; recent leadership engagement stays live.</p><button type="button" className="button button--primary" disabled={busy} onClick={publish}>{busy?'Refreshing…':'Refresh All Statistics'}</button>{message&&<p role="status">{message}</p>}</section>;
}
