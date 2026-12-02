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
export default function MyAchievements({state}){const [filter,setFilter]=useState('all');const data=state.data;const counts=data?.lifetime;const earned=new Set(earnedAchievements(counts,data?.earnedAchievements));return <section style={panel}><h2>My Achievements</h2><p>Lifetime milestones from verified attendance. Achievements are separate from official certification levels.</p>{state.loading?<p>Loading achievements…</p>:state.error?<p role="alert">Achievements: {state.error}</p>:!counts?<p>Achievements will be available after an administrator refreshes the leaderboard.</p>:<><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:12}}><strong>{earned.size} of {all.length} earned</strong><label>Show <select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All achievements</option><option value="earned">Earned</option><option value="locked">Locked</option></select></label></div><progress aria-label="Achievements earned" value={earned.size} max={all.length} style={{width:'100%'}}/><p><small>Based on recorded attendance as of {data.today}. Progress updates with the leaderboard refresh.</small></p>{groups.map(([title,kind,items])=>{const shown=items.filter(([id])=>filter==='all'||(filter==='earned')===earned.has(id));return shown.length?<div key={kind}><h3>{title}</h3><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(155px,1fr))',gap:12,marginBottom:24}}>{shown.map(([id,name,goal,key])=>{const done=earned.has(id),n=counts[key]||0;return <article key={id} style={{border:'1px solid var(--ifm-color-emphasis-300)',borderRadius:10,padding:12,textAlign:'center'}}><Emblem earned={done} kind={kind} goal={goal} keyName={key}/><div><strong>{name}</strong></div><small>{goal} {labels[key]}</small><div style={{marginTop:8}}>{done?<strong>✓ Earned</strong>:<><progress aria-label={name+' progress'} value={Math.min(n,goal)} max={goal} style={{width:'100%'}}/><small>{Math.min(n,goal)} / {goal} · Locked</small></>}</div></article>})}</div></div>:null})}{filter!=='all'&&!all.some(([id])=>(filter==='earned')===earned.has(id))&&<p>No achievements in this category yet.</p>}</>}</section>}
