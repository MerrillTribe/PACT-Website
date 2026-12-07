import React,{useState} from 'react';
const groups=[
 ['Weekly Training Nets','net',[
 ['first-contact','First Contact',1,'net'],['net-regular','Net Regular',25,'net'],['net-veteran','Net Veteran',50,'net'],['century-club','Century Club',100,'net'],['net-specialist','Net Specialist',250,'net'],['net-controller','Net Controller',1,'netControl']]],
 ['Events, Meetings, & Exercises','group',[
 ['community-service','Community Service',1,'event'],['team-player','Team Player',1,'interface'],['field-operator','Field Operator',1,'exercise'],['mission-ready','Mission Ready',5,'exercise'],['community-champion','Community Champion',10,'event'],['committed-member','Committed Member',10,'interface']]],
 ['Overall Participation','total',[
 ['getting-involved','Getting Involved',10,'total'],['dedicated-member','Dedicated Member',25,'total'],['committed-operator','Committed Operator',50,'total'],['distinguished-member','Distinguished Member',100,'total'],['exceptional-service','Exceptional Service',250,'total'],['pact-legacy','PACT Legacy',500,'total']]]
];
const all=groups.flatMap(g=>g[2]);
const labels={net:'net check-ins',netControl:'nets as Net Control',event:'PACT events',interface:'interface meetings',exercise:'training exercises',total:'verified activities'};
export function earnedAchievements(counts,previous=[]){const old=new Set(Array.isArray(previous)?previous:[]);return all.filter(([id,,goal,key])=>old.has(id)||(counts?.[key]||0)>=goal).map(a=>a[0]);}
const panel={border:'1px solid var(--ifm-color-emphasis-300)',borderRadius:12,padding:'1rem',margin:'1.5rem 0'};
// PACT unified achievement badge design
function Emblem({earned,kind,goal,keyName}) {
  const color = earned ? (kind==='group'?'#3478b8':goal>=500?'#8067bb':goal>=100?'#b88a20':goal>=50?'#8795a8':'#aa7848') : 'var(--ifm-color-emphasis-500)';
  if (kind==='total') return <svg aria-hidden="true" width="74" height="78" viewBox="0 0 80 84" style={{display:'block',margin:'0 auto 10px'}}>
      <path d="M26 48 18 78 37 68 40 50 M54 48 62 78 43 68 40 50" fill={color} fillOpacity=".4" stroke={color} strokeWidth="1.5"/>
      <circle cx="40" cy="33" r="28" fill="var(--ifm-background-surface-color)" stroke={color} strokeWidth="2.5"/>
      <circle cx="40" cy="33" r="23" fill={color} fillOpacity=".13" stroke={color} strokeOpacity=".5"/>
      <path d="M40 12 43 19 51 20 45 25 47 33 40 29 33 33 35 25 29 20 37 19Z" fill={color}/>
    <text x="40" y="49" textAnchor="middle" fontWeight="800" fontSize="17" fill={color}>{goal}</text>
  </svg>;
  const surface = 'var(--ifm-background-surface-color, #fff)';
  const medal = kind==='total';
  const advanced = goal>1;
  let symbol;
  if (kind==='net') {
    symbol = keyName==='netControl' ? <path d="M5 13V9a7 7 0 0 1 14 0v4 M5 11h3v6H5z M16 11h3v6h-3z M19 17q0 4-7 4"/> : <><path d="M12 6 6 20h12L12 6 M9 14h6 M7 4q-5 5 0 10 M17 4q5 5 0 10 M3 1q-7 8 0 16 M21 1q7 8 0 16"/><circle cx="12" cy="5" r="1.3" fill={color}/></>;
  } else if (kind==='group') {
    if (keyName==='event') symbol = advanced ? <path d="M8 21h8M12 17v4M7 4h10v6a5 5 0 0 1-10 0zM7 6H3v2a4 4 0 0 0 4 4M17 6h4v2a4 4 0 0 1-4 4"/> : <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78Z" fill="none"/>;
    else if (keyName==='interface') symbol = advanced ? <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-13 5 3 3 5-5"/></> : <><circle cx="9" cy="7" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 4a3 3 0 0 1 0 6M21 20v-2a6 6 0 0 0-4-5.7"/></>;
    else symbol = advanced ? <><path d="M12 22s8-3 8-10V5l-8-3-8 3v7c0 7 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/></> : <path d="M12 2 6 10h3l-5 7h16l-5-7h3L12 2Z M12 17v5" fill="none"/>;
  } else {
    symbol = <path d="M12 2 15 8.5 22 9.5 17 14.5 18 22 12 18.5 6 22 7 14.5 2 9.5 9 8.5Z" fill={color} stroke="none"/>;
  }
  return <svg aria-hidden="true" width="84" height="84" viewBox="0 0 84 84" style={{display:'block',margin:'0 auto 10px'}}>
    {kind==='net' ? <>
      <path d="M42 4 75 17V43Q75 65 42 80Q9 65 9 43V17Z" fill={surface} stroke={color} strokeWidth="2.4" strokeLinejoin="round"/>
      <path d="M42 10 70 21V43Q70 61 42 74Q14 61 14 43V21Z" fill={color} fillOpacity=".12" stroke={color} strokeWidth="1" strokeOpacity=".55" strokeLinejoin="round"/>
    </> : <>
      {medal && <path d="M27 49 19 79 40 68 42 52 44 68 65 79 57 49Z" fill={surface} stroke={color} strokeWidth="2.4" strokeLinejoin="round"/>}
      {medal && <path d="M28 53 24 73 36 66 40 53M44 53 48 66 60 73 56 53" fill={color} fillOpacity=".12" stroke={color} strokeWidth="1" strokeOpacity=".55" strokeLinejoin="round"/>}
      <circle cx="42" cy={medal?34:42} r={medal?30:38} fill={surface} stroke={color} strokeWidth="2.4"/>
      <circle cx="42" cy={medal?34:42} r={medal?25:33} fill={color} fillOpacity=".12" stroke={color} strokeWidth="1" strokeOpacity=".55"/>
    </>}
    <g transform={medal ? 'translate(25.2 12) scale(1.4)' : kind === 'net' ? 'translate(28.5 18) scale(1.12)' : 'translate(25.2 14) scale(1.4)'} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{symbol}</g>
    <text x="42" y={medal?53:64} textAnchor="middle" fontSize="18" fontWeight="800" fill={color}>{goal}</text>
  </svg>;
}
// PACT achievement dashboard layout v1
const achievementProgressColor = kind => '#2164a6';
const milestoneCount = (counts,key) => Math.max(0,Number(counts?.[key])||0);
function milestoneText(n,key) {
  const singular={net:'weekly net check-in',netControl:'net as Net Control',event:'PACT event',interface:'interface meeting',exercise:'training exercise',total:'verified activity'};
  return `${n} ${n===1?singular[key]:labels[key]}`;
}
function AchievementStatus({done,n}) {
  return <span className={`pact-request-status pact-request-status--${done?'verified':n>0?'pending':'unverified'}`}>{done?'✓ Earned':n>0?'In Progress':'Not Started'}</span>;
}
export default function MyAchievements({state}) {
  const [filter,setFilter]=useState('all');
  const data=state.data, counts=data?.lifetime;
  const earned=new Set(earnedAchievements(counts,data?.earnedAchievements));
  const upcoming=groups.flatMap(([,kind,items])=>items.map(([id,name,goal,key])=>({id,name,goal,key,kind,n:milestoneCount(counts,key)})))
    .filter(a=>!earned.has(a.id)).sort((a,b)=>b.n/b.goal-a.n/a.goal || (a.goal-a.n)-(b.goal-b.n)).slice(0,3);
  const percent=100*earned.size/all.length;
  return <section style={panel} className="pact-achievement-dashboard">
    <h2>My Achievements</h2>
    <p>Lifetime milestones from verified attendance. Achievements are separate from official certification levels.</p>
    {state.loading?<p>Loading achievements…</p>:state.error?<p role="alert">Achievements: {state.error}</p>:!counts?<p>Achievements will be available after an administrator refreshes all statistics.</p>:<>
      <div className="pact-ach-overview">
        <div className="pact-ach-ring" role="img" aria-label={`${earned.size} of ${all.length} achievements earned`}>
          <svg viewBox="0 0 110 110" aria-hidden="true"><circle cx="55" cy="55" r="46" fill="none" stroke="var(--ifm-color-emphasis-200)" strokeWidth="8"/>{percent>0&&<circle cx="55" cy="55" r="46" fill="none" stroke="#b02d3b" strokeWidth="8" strokeDasharray={`${2*Math.PI*46*percent/100} ${2*Math.PI*46}`} strokeLinecap="round" transform="rotate(-90 55 55)"/>}<text x="55" y="54" textAnchor="middle" fontSize="25" fontWeight="700" fill="currentColor">{earned.size}/{all.length}</text><text x="55" y="72" textAnchor="middle" fontSize="11" fill="currentColor">Earned</text></svg>
        </div>
        <div className="pact-ach-category-progress">{groups.map(([title,kind,items])=>{const n=items.filter(([id])=>earned.has(id)).length;return <div key={kind}><div className="pact-ach-line"><strong>{title}</strong><span>{n}/{items.length}</span></div><div className="pact-ach-track" role="progressbar" aria-label={`${title} achievements earned`} aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={n}><div style={{width:`${n/items.length*100}%`,background:'#2164a6'}}/></div></div>})}</div>
      </div>
      <p className="pact-ach-date"><small>Based on recorded attendance as of {data.today || 'the latest refresh'}.</small></p>
      <div className="pact-ach-upcoming"><h3>Upcoming Achievements</h3>{upcoming.length?upcoming.map(a=><div key={a.id} className="pact-ach-upcoming-row"><div className="pact-ach-mini-emblem"><Emblem earned={false} kind={a.kind} goal={a.goal} keyName={a.key}/></div><div className="pact-ach-upcoming-info"><div className="pact-ach-line"><strong>{a.name}</strong><span>{a.n}/{a.goal}</span></div><small>{milestoneText(a.goal-a.n,a.key)} remaining</small><div className="pact-ach-track" role="progressbar" aria-label={`${a.name} progress`} aria-valuemin={0} aria-valuemax={a.goal} aria-valuenow={a.n}><div style={{width:`${a.n/a.goal*100}%`,background:achievementProgressColor(a.kind)}}/></div></div></div>):<p>All achievement milestones earned.</p>}</div>
      <div className="pact-ach-collection-heading"><h3>Achievement Collection</h3><label>Show <select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All achievements</option><option value="earned">Earned</option><option value="locked">Unearned</option></select></label></div>
      {groups.map(([title,kind,items])=>{const shown=items.filter(([id])=>filter==='all'||(filter==='earned')===earned.has(id));const groupEarned=items.filter(([id])=>earned.has(id)).length;return shown.length?<div key={kind} className="pact-ach-category"><div className="pact-ach-line pact-ach-category-heading"><h4>{title}</h4><small>{groupEarned} of {items.length} earned</small></div><div className="pact-ach-grid">{shown.map(([id,name,goal,key])=>{const done=earned.has(id),n=milestoneCount(counts,key);return <article key={id} className="pact-ach-card"><div className="pact-ach-emblem"><Emblem earned={done} kind={kind} goal={goal} keyName={key}/></div><strong className="pact-ach-name">{name}</strong><small className="pact-ach-requirement">{milestoneText(goal,key)}</small><div className="pact-ach-card-bottom">{!done&&<><progress aria-label={`${name} progress`} value={Math.min(n,goal)} max={goal} style={{accentColor:achievementProgressColor(kind)}}/><small>{Math.min(n,goal)} / {goal}</small></>}<AchievementStatus done={done} n={n}/></div></article>})}</div></div>:null})}
      {filter!=='all'&&!all.some(([id])=>(filter==='earned')===earned.has(id))&&<p>No achievements match this filter yet.</p>}
    </>}
  </section>;
}
