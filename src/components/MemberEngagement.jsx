import {districtName, districtNumber, DISTRICT_NAMES, NEIGHBORHOODS} from '../lib/pactDistricts';
import React, {useEffect, useMemo, useState} from 'react';
import {collection, doc, query, where} from 'firebase/firestore';
import {sharedSnapshot as onSnapshot} from '../lib/pactSharedSnapshot';
import {attendanceRecords, usableHistory, monthlyCounts, monthlyHeldCounts, emptyCategoryTotals, historicalCategoryTotals} from './participationHistory.mjs';
import {db} from '../lib/pactFirebase';

const monthLabel = key => new Intl.DateTimeFormat('en-US',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(key+'-01T12:00:00Z'));
const categories = {net:'Weekly nets', event:'Events', interface:'Meetings', exercise:'Exercises'};
const colors = ['#3478b8','#248557','#c48b30','#8755a5'];
export const statuses = ['Highly Active','Active','Low Engagement','Inactive','Never Participated'];
const statusColors = ['#22845a','#83bd8c','#d6a142','#9ca3af','#b02d3b'];
export function EngagementTag({status}) {
  const index=statuses.indexOf(status);
  if(index<0)return <span>—</span>;
  return <span style={{display:'inline-block',padding:'0.22rem 0.55rem',borderRadius:6,fontSize:'0.78rem',fontWeight:700,background:statusColors[index],color:index===0||index===4?'#fff':'#17212b',lineHeight:1.4}}>{status}</span>;
}
const dateKey = d => new Intl.DateTimeFormat('en-CA',{timeZone:'America/Denver',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d).filter(p=>p.type!=='literal').reduce((a,p)=>({...a,[p.type]:p.value}),{});
function todayKey(){ const p=dateKey(new Date()); return `${p.year}-${p.month}-${p.day}`; }
const shift = (key,days) => {const d=new Date(key+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);};
const validDate = s => typeof s==='string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10)===s;
export function classify(n,lifetime){return statuses[n>=10?0:n>=4?1:n>0?2:lifetime===0?4:3];}
export function useMemberEngagement(members, role){
  const [historical,setHistorical]=useState({loaded:false,data:null});
  const [live,setLive]=useState({key:null,net:null,group:null,errors:{}});
  const today=todayKey(), allowed=['admin','leader'].includes(role);
  const [day,setDay]=useState(today);
  useEffect(()=>{const timer=setInterval(()=>setDay(todayKey()),60000);return ()=>clearInterval(timer);},[]);
  useEffect(()=>{
    setHistorical({loaded:false,data:null});
    if(!db||!allowed)return;
    return onSnapshot(doc(db,'participationHistory','current'),s=>setHistorical({loaded:true,data:s.exists()?s.data():null}),()=>setHistorical({loaded:true,data:null}));
  },[role,allowed]);
  // A roster member not covered by the snapshot needs full-history fallback.
  const history=usableHistory(historical.data,day)&&members.every(m=>Object.prototype.hasOwnProperty.call(historical.data.byId,m.id))?historical.data:null;
  const key=historical.loaded?(history?history.cutoff:'full'):null;
  useEffect(()=>{
    if(!db||!allowed||!key)return;
    setLive({key,net:null,group:null,errors:{}});
    let active=true;
    const listen=(name,field,dateField)=>{
      const ref=collection(db,name);
      const q=key==='full'?ref:query(ref,where(dateField,'>=',key));
      return onSnapshot(q,s=>{if(active)setLive(old=>old.key===key?{...old,[field]:s.docs.map(d=>d.data()),errors:{...old.errors,[field]:null}}:old);},err=>{if(active)setLive(old=>old.key===key?{...old,[field]:null,errors:{...old.errors,[field]:err.message}}:old);});
    };
    const a=listen('netAttendance','net','date'),b=listen('participationClaims','group','eventDate');
    return ()=>{active=false;a();b();};
  },[role,allowed,key]);
  return useMemo(()=>{
    const error=Object.values(live.errors).filter(Boolean).join('; ');
    const ready=allowed&&key!==null&&live.key===key&&live.net!==null&&live.group!==null&&!error;
    const byId=Object.fromEntries(members.map(m=>[m.id,{total:0,allTime:0,allTimeByKind:emptyCategoryTotals(),net:0,event:0,interface:0,exercise:0,last:null,history:[],status:statuses[3]}]));
    const cutoff=shift(day,-89), records=ready?attendanceRecords(members,live.net,live.group,day):[];
    if(ready){
      if(history)for(const m of members){const old=history.byId[m.id];byId[m.id].allTime=old.total;byId[m.id].allTimeByKind=historicalCategoryTotals(old);byId[m.id].last=old.last;}
      for(const r of records){const x=byId[r.id];x.allTime++;if(x.allTimeByKind)x.allTimeByKind[r.kind]++;if(!x.last||r.date>x.last)x.last=r.date;if(r.date>=cutoff){x[r.kind]++;x.total++;x.history.push({kind:r.kind,date:r.date,name:r.name});}}
      Object.values(byId).forEach(x=>{x.status=classify(x.total,x.allTime);x.history.sort((a,b)=>b.date.localeCompare(a.date));});
    }
    return {ready,error,byId,records,today:day,history};
  },[members,live,key,day,allowed,history]);
}
export function EngagementDetails({data}){
  if(!data)return null;
  return <div className="pact-member-participation">
    <div className="pact-member-muted">Last 90 days</div>
    <div className="pact-member-stats">{Object.entries(categories).map(([k,v])=><div key={k}><strong>{data[k]}</strong><span>{v}</span></div>)}</div>
    <div className="pact-member-kv"><span>Total (last 90 days)</span><strong>{data.total}</strong></div>
    <div className="pact-member-kv"><span>Engagement</span><EngagementTag status={data.status}/></div>
    <div className="pact-member-kv"><span>All-time participation</span><strong>{data.allTime}</strong></div>
    <div className="pact-member-kv"><span>Last recorded activity</span><strong>{data.last||'None recorded'}</strong></div>
    {!!data.history.length&&<details><summary>Recent attendance history</summary><ul>{data.history.map((r,i)=><li key={i}>{r.date} — {r.name}</li>)}</ul></details>}
  </div>;
}
const panel={border:'1px solid var(--ifm-color-emphasis-300)',borderRadius:12,padding:'1rem',margin:'1.5rem 0'};
export default function MemberEngagement({members,historicalMembers=members,engagement}){
  const [historyMonths,setHistoryMonths]=useState(6);
  const [monthlyView,setMonthlyView]=useState("chart");
  const {ready,error,byId,records,today,history}=engagement;
  if(!ready)return <section style={panel}><h2>Member Engagement</h2><p role={error?'alert':'status'}>{error?'Attendance data unavailable: '+error:'Loading verified attendance…'}</p></section>;
  const total=members.length, active=members.filter(m=>byId[m.id].total>0).length;
  const counts=statuses.map(s=>members.filter(m=>byId[m.id].status===s).length);
  const percent=(n,d)=>d?Math.round(n/d*100):0;
  // Pie segments use exact category counts.
  const months=Array.from({length:historyMonths},(_,i)=>{const d=new Date(today.slice(0,7)+'-01T12:00:00Z');d.setUTCMonth(d.getUTCMonth()+i-historyMonths+1);return d.toISOString().slice(0,7);});
  const series=months.map(month=>({month,counts:monthlyCounts(records,history,historicalMembers,month),held:monthlyHeldCounts(records,history,historicalMembers,month)}));
  const max=Math.max(1,...series.flatMap(s=>s.counts));
  const districts=[1,2,3,4,5,'Unassigned'].map(d=>{const rows=members.filter(m=>{const v=districtNumber(m.district);return d==='Unassigned'?!v:v===d;});return {d,n:rows.length,a:rows.filter(m=>byId[m.id].total>0).length};});
  return <section style={panel} aria-label="Member engagement">
    <h2>Member Engagement</h2>
    <div style={{display:'flex',flexWrap:'wrap',gap:'2rem',marginBottom:'1rem'}}>{[['Total members',total],['Participating members',active],['Participation rate',total?`${percent(active,total)}%`:'—']].map(([label,n])=><div key={label}><strong style={{fontSize:'1.5rem'}}>{n}</strong><div>{label}</div></div>)}</div>
    <div style={{display:'flex',flexWrap:'wrap',alignItems:'center',gap:'1.5rem'}}>
      <svg viewBox="0 0 340 252" width="340" height="252" role="img" aria-label="Engagement breakdown by category" style={{maxWidth:'100%',height:'auto',flexShrink:0}}>
        {!total && <circle cx="170" cy="126" r="94" fill="var(--ifm-color-emphasis-200)"/>}
        {(()=>{
          if(!total)return null;
          const cx=170,cy=126,r=94;
          let angle=-Math.PI/2;
          const slices=counts.map((n,i)=>{
            const fraction=n/total,start=angle,end=angle+fraction*2*Math.PI;
            angle=end;
            const mid=(start+end)/2;
            return {n,i,fraction,start,end,mid,side:Math.cos(mid)>=0?1:-1,y:cy+110*Math.sin(mid)};
          }).filter(s=>s.n>0);
          for(const side of [-1,1]){
            const labels=slices.filter(s=>s.fraction<0.10&&s.side===side).sort((a,b)=>a.y-b.y);
            let prev=8;
            for(const s of labels){s.y=Math.max(s.y,prev+19);prev=s.y;}
            let next=244;
            for(const s of [...labels].reverse()){s.y=Math.min(s.y,next-19);next=s.y;}
          }
          const point=a=>`${cx+r*Math.cos(a)} ${cy+r*Math.sin(a)}`;
          return slices.map(s=>{
            const {n,i,fraction,start,end,mid,side,y}=s;
            const label=`${(fraction*100).toFixed(1)}%`;
            const x1=cx+r*Math.cos(mid),y1=cy+r*Math.sin(mid);
            const x2=cx+(r+10)*Math.cos(mid),y2=cy+(r+10)*Math.sin(mid);
            const edge=cx+side*125;
            return <g key={i}><title>{statuses[i]}: {n} members ({label})</title>
              {n===total?<circle cx={cx} cy={cy} r={r} fill={statusColors[i]}/>:<path d={`M${cx} ${cy} L${point(start)} A${r} ${r} 0 ${fraction>0.5?1:0} 1 ${point(end)} Z`} fill={statusColors[i]} stroke="var(--ifm-background-color)" strokeWidth="1.5"/>}
              {fraction>=0.10&&<text x={n===total?cx:cx+60*Math.cos(mid)} y={n===total?cy:cy+60*Math.sin(mid)} textAnchor="middle" dominantBaseline="central" fontSize="13" fontWeight="700" fill={i===0||i===4?'#fff':'#17202b'}>{label}</text>}
              {fraction<0.10&&<><path d={`M${x1} ${y1} L${x2} ${y2} L${edge-side*9} ${y} H${edge}`} fill="none" stroke="var(--ifm-color-emphasis-700)" strokeWidth="1.2" strokeLinejoin="round"/><text x={edge+side*4} y={y} textAnchor={side===1?'start':'end'} dominantBaseline="central" fontSize="13" fontWeight="700" fill="var(--ifm-font-color-base)">{label}</text></>}
            </g>;
          });
        })()}
      </svg>
      <div style={{flex:'1 1 240px'}}>{statuses.map((s,i)=><div key={s} style={{display:'flex',alignItems:'center',gap:10,margin:'0.5rem 0'}}><span style={{background:statusColors[i],width:12,height:12,borderRadius:3}}/><span style={{flex:1}}>{s} <small>({['10+ recent activities','4–9 recent activities','1–3 recent activities','0 recent, prior participation','0 lifetime activities'][i]})</small></span><strong>{counts[i]}</strong></div>)}</div>
    </div>
    <p style={{margin:".5rem 0 0"}}><small><em>Engagement is based on verified participation within the last 90 days.</em></small></p>
    <hr/><h3>Monthly Participation</h3>
    {/* PACT monthly participation view toggle */}
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:12,marginBottom:12}}>
      <label style={{display:"block",margin:0}}>Historical period <select value={historyMonths} onChange={e=>setHistoryMonths(Number(e.target.value))}>{[6,12,24].map(n=><option key={n} value={n}>Last {n} months</option>)}</select></label>
      <div role="group" aria-label="Monthly participation view" style={{display:'inline-flex',gap:3,padding:3,borderRadius:8,background:'var(--ifm-color-emphasis-100)',border:'1px solid var(--ifm-color-emphasis-200)'}}>
        {['chart','table'].map(view=><button key={view} type="button" aria-pressed={monthlyView===view} onClick={()=>setMonthlyView(view)}
          style={{fontFamily:'inherit',fontSize:'.85rem',lineHeight:1.35,padding:'.4rem .85rem',cursor:'pointer',borderRadius:5,
            color:monthlyView===view?'var(--ifm-font-color-base)':'var(--ifm-color-emphasis-700)',
            border:monthlyView===view?'1px solid var(--ifm-color-emphasis-300)':'1px solid transparent',
            background:monthlyView===view?'var(--ifm-background-color)':'transparent',fontWeight:monthlyView===view?650:500}}>
          {view==='chart'?'Chart':'Table'}
        </button>)}
      </div>
    </div>
    {monthlyView==="chart" ? <>
      <div style={{display:'flex',flexWrap:'wrap',gap:'1rem'}}>{Object.values(categories).map((v,i)=><span key={v}><span style={{display:'inline-block',background:colors[i],width:10,height:10,marginRight:5}}/>{v}</span>)}</div>
    <div style={{overflowX:'auto'}}><div style={{display:'flex',gap:8,minWidth:Math.max(560,historyMonths*128),height:190,marginTop:12}}>{series.map(s=><div key={s.month} style={{flex:1,display:'flex',flexDirection:'column',minWidth:0}}><div style={{flex:1,display:'flex',alignItems:'end',justifyContent:'center',gap:3,paddingTop:22}}>{s.counts.map((n,i)=><div key={i} title={`${monthLabel(s.month)}: ${Object.values(categories)[i]} — ${n}`} style={{position:'relative',width:'22%',height:'100%',minWidth:20}}><div style={{position:'absolute',bottom:0,left:2,right:2,background:colors[i],height:`${n/max*100}%`,minHeight:3}}/><span data-monthly-value style={{position:'absolute',bottom:`calc(${n/max*100}% + 3px)`,left:0,right:0,textAlign:'center',fontSize:'0.72rem',fontWeight:600,lineHeight:'16px',fontVariantNumeric:'tabular-nums'}}>{n}</span></div>)}</div><small style={{textAlign:'center',whiteSpace:'nowrap',fontSize:'0.78rem'}}>{monthLabel(s.month)}</small></div>)}</div></div>
    </> : <>
      {/* PACT monthly held rows */}
      <div style={{overflowX:'auto'}}>
        <table aria-label="Monthly participation by category" style={{display:'table',width:'100%',minWidth:610,tableLayout:'fixed',marginBottom:0,fontVariantNumeric:'tabular-nums'}}>
          <thead><tr>
            <th scope="col" style={{width:'24%',textAlign:'left',padding:'.65rem'}}>Month</th>
            <th scope="col" style={{width:'16%',textAlign:'left',padding:'.65rem'}}>Metric</th>
            {['Nets','Events','Meetings','Exercises'].map((v,i)=>
              <th key={v} scope="col" style={{textAlign:'center',padding:'.65rem .35rem'}}>
                <span style={{display:'inline-block',width:9,height:9,background:colors[i],marginRight:5,verticalAlign:'middle'}}/>{v}
              </th>)}
          </tr></thead>
          {series.map((s,j)=>{
            const background=j%2?'var(--ifm-table-stripe-background)':'var(--ifm-table-background, transparent)';
            const cell={textAlign:'center',padding:'.35rem .55rem'};
            const muted={...cell,color:'var(--ifm-color-emphasis-700)',fontSize:'.85rem',fontWeight:500};
            return <tbody key={s.month}>
              <tr style={{background}}>
                <th scope="rowgroup" rowSpan={2} style={{textAlign:'left',verticalAlign:'middle',padding:'.65rem',fontWeight:600}}>{monthLabel(s.month)}</th>
                <th scope="row" style={{...cell,textAlign:'left',fontWeight:600}}>Members</th>
                {s.counts.map((n,i)=><td key={i} style={{...cell,fontWeight:700}}>{n}</td>)}
              </tr>
              <tr style={{background}}>
                <th scope="row" style={{...muted,textAlign:'left'}}># Held</th>
                {s.counts.map((_,i)=><td key={i} style={muted}>{s.held===null?<span aria-label="Historical activity count unavailable">—</span>:s.held[i]}</td>)}
              </tr>
            </tbody>;
          })}
        </table>
      </div>
    </>}
    <p style={{margin:".5rem 0 0"}}><small><em>Historical unique members per activity category, including former members; current month is partial.</em></small></p>
    {monthlyView==="table"&&<p style={{margin:".25rem 0 0"}}><small><em># Held counts distinct activities with verified attendance records, not all scheduled activities.{series.some(s=>s.held===null)&&' — indicates historical activity counts are unavailable until statistics are republished.'}</em></small></p>}
    <hr/><h3>Participation by District</h3>
    {districts.filter(x=>x.d!=='Unassigned'||x.n).map(x=><div key={x.d} style={{marginBottom:10}}><div style={{display:'flex',justifyContent:'space-between'}}><span>{x.d==='Unassigned'?x.d:districtName(x.d)}</span><strong>{x.a}/{x.n} · {x.n?`${percent(x.a,x.n)}%`:'—'}</strong></div><div style={{height:9,background:'var(--ifm-color-emphasis-200)',borderRadius:6}}><div style={{height:9,width:`${percent(x.a,x.n)}%`,background:'#3478b8',borderRadius:6}}/></div></div>)}
    <p style={{margin:".5rem 0 0"}}><small><em>Members with at least one verified activity in the last 90 days.</em></small></p>
    
  </section>;
}
