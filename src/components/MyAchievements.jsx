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
function Emblem({earned,kind,goal,keyName}) {
  const color=earned?(goal>=500?'#8067bb':goal>=100?'#b88a20':goal>=50?'#8795a8':kind==='group'?'#3478b8':'#aa7848'):'var(--ifm-color-emphasis-500)';
  const stroke={fill:'none',stroke:color,strokeWidth:2.5,strokeLinecap:'round',strokeLinejoin:'round'};
  return <svg aria-hidden="true" width="74" height="78" viewBox="0 0 80 84">
    {kind==='net'?<>
      <path d="M40 4 72 17 72 44 Q72 65 40 80 Q8 65 8 44 L8 17Z" fill={color} fillOpacity=".13" stroke={color} strokeWidth="2.5"/>
      <g {...stroke}>{keyName==='netControl'?<><path d="M27 33v-5a13 13 0 0 1 26 0v5 M27 30h5v11h-5z M48 30h5v11h-5z M53 41q0 6-13 6"/></>:<><path d="M40 25 30 47h20L40 25 M35 37h10 M40 25v-6 M30 20q-7 7 0 14 M50 20q7 7 0 14 M24 15q-12 12 0 24 M56 15q12 12 0 24"/><circle cx="40" cy="19" r="2" fill={color}/></>}</g>
    </>:kind==='group'?<>
      <path d="M40 3 69 13 77 40 61 66 40 79 19 66 3 40 11 13Z" fill={color} fillOpacity=".13" stroke={color} strokeWidth="2.5"/>
      <g {...stroke}>{keyName==='interface'?<><circle cx="40" cy="23" r="5"/><circle cx="26" cy="29" r="4"/><circle cx="54" cy="29" r="4"/><path d="M30 43v-4q10-14 20 0v4 M18 43v-4q4-9 12-5 M62 43v-4q-4-9-12-5"/></>:keyName==='exercise'?<><path d="M20 43 33 20 46 43Z M38 31 46 18 61 43H46 M33 20v23 M21 47h40"/></>:<><path d="M19 28 29 19 40 28 51 19 61 28 40 47Z"/><path d="M29 32 35 38 48 25"/></>}</g>
    </>:<>
      <path d="M26 48 18 78 37 68 40 50 M54 48 62 78 43 68 40 50" fill={color} fillOpacity=".4" stroke={color} strokeWidth="1.5"/>
      <circle cx="40" cy="33" r="28" fill="var(--ifm-background-surface-color)" stroke={color} strokeWidth="2.5"/>
      <circle cx="40" cy="33" r="23" fill={color} fillOpacity=".13" stroke={color} strokeOpacity=".5"/>
      <path d="M40 12 43 19 51 20 45 25 47 33 40 29 33 33 35 25 29 20 37 19Z" fill={color}/>
    </>}
    <text x="40" y={kind==='total'?49:65} textAnchor="middle" fontWeight="800" fontSize={kind==='total'?17:19} fill={color}>{goal}</text>
  </svg>;
}
export default function MyAchievements({state}){const [filter,setFilter]=useState('all');const data=state.data;const counts=data?.lifetime;const earned=new Set(earnedAchievements(counts,data?.earnedAchievements));return <section style={panel}><h2>My Achievements</h2><p>Lifetime milestones from verified attendance. Achievements are separate from official certification levels.</p>{state.loading?<p>Loading achievements…</p>:state.error?<p role="alert">Achievements: {state.error}</p>:!counts?<p>Achievements will be available after an administrator refreshes the leaderboard.</p>:<><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:12}}><strong>{earned.size} of {all.length} earned</strong><label>Show <select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All achievements</option><option value="earned">Earned</option><option value="locked">Locked</option></select></label></div><progress aria-label="Achievements earned" value={earned.size} max={all.length} style={{width:'100%'}}/><p><small>Based on recorded attendance as of {data.today}. Progress updates with the leaderboard refresh.</small></p>{groups.map(([title,kind,items])=>{const shown=items.filter(([id])=>filter==='all'||(filter==='earned')===earned.has(id));return shown.length?<div key={kind}><h3>{title}</h3><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(155px,1fr))',gap:12,marginBottom:24}}>{shown.map(([id,name,goal,key])=>{const done=earned.has(id),n=counts[key]||0;return <article key={id} style={{border:'1px solid var(--ifm-color-emphasis-300)',borderRadius:10,padding:12,textAlign:'center'}}><Emblem earned={done} kind={kind} goal={goal} keyName={key}/><div><strong>{name}</strong></div><small>{goal} {labels[key]}</small><div style={{marginTop:8}}>{done?<strong>✓ Earned</strong>:<><progress aria-label={name+' progress'} value={Math.min(n,goal)} max={goal} style={{width:'100%'}}/><small>{Math.min(n,goal)} / {goal} · Locked</small></>}</div></article>})}</div></div>:null})}{filter!=='all'&&!all.some(([id])=>(filter==='earned')===earned.has(id))&&<p>No achievements in this category yet.</p>}</>}</section>}
