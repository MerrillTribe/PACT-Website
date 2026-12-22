import {isCurrentMember} from '../lib/membershipStatus.mjs';
import {recentAwardRecognitions} from '../lib/certificationDates.mjs';
export const categories = {
  total: 'Overall Participation', net: 'Weekly Training Nets', group: 'Events, Meetings, & Exercises',
  levels: 'Certification Levels Earned', requirements: 'Certification Requirements Completed',
};
export function localDay(date = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {timeZone:'America/Denver', year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date).map(x=>[x.type,x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}
function dayShift(day,n) {const d=new Date(day+'T12:00:00Z'); d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
function validDay(s) {return typeof s==='string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10)===s;}
function timestampDay(t) {try {const d=t?.toDate?.();return d && Number.isFinite(d.getTime())?localDay(d):null;}catch{return null;}}
// Group existing published rows without exposing private roster identifiers.
export function groupLeaderboardRows(rows) {
  const groups = new Map();
  for (const row of Array.isArray(rows) ? rows : []) {
    const key = JSON.stringify([row.rank,row.score]);
    if (!groups.has(key)) groups.set(key,{rank:row.rank,score:row.score,calls:[]});
    groups.get(key).calls.push(row.label);
  }
  return [...groups.values()];
}
export function calculateLeaderboard({members,net,group,changes,training,awards=[], today=localDay()}) {
  const start=dayShift(today,-89), parts=today.split('-').map(Number), year=parts[0]-1, month=parts[1], day=Math.min(parts[2],new Date(Date.UTC(year,month,0)).getUTCDate());
  const annual=`${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
  const rows=new Map(members.map(m=>[m.id,{id:m.id,label:String(m.callSign||'').trim().toUpperCase(),total:0,net:0,event:0,interface:0,exercise:0,group:0,levels:0,requirements:0,ranks:{},lifetime:{net:0,event:0,interface:0,exercise:0,total:0,netControl:0}}]));
  const seen=new Set();
  function activity(id,kind,date,name='',role='') {
    const r=rows.get(id);if(!r||!validDay(date)||date>today)return;
    const key=JSON.stringify([id,kind,date,kind==='net'?'':name.trim().toLowerCase()]);if(kind==='net'&&role==='netControl'){const controlKey=JSON.stringify(['netControl',id,date]);if(!seen.has(controlKey)){seen.add(controlKey);r.lifetime.netControl++;}}
    if(seen.has(key))return;seen.add(key);
    r.lifetime[kind]++;r.lifetime.total++;if(date<start)return;
    r[kind]++;r.total++;if(kind!=='net')r.group++;
  }
  net.forEach(r=>{if(r.verified===true)activity(r.memberId,'net',r.date,'',r.role);});
  group.forEach(r=>{if(r.status==='verified'&&['event','interface','exercise'].includes(r.kind)&&typeof r.eventName==='string'&&r.eventName.trim())activity(r.memberId,r.kind,r.eventDate,r.eventName);});
  // Count each distinct level reached within the window; never count downgrades or repeated awards twice.
  for(const c of changes){const r=rows.get(c.memberId),d=timestampDay(c.changedAt);if(!r||!d||d<annual||d>today||!Number.isInteger(c.previousLevel)||!Number.isInteger(c.newLevel)||c.previousLevel<0||c.newLevel>4)continue;for(let i=c.previousLevel+1;i<=c.newLevel;i++){const k=JSON.stringify(['level',c.memberId,i]);if(!seen.has(k)){seen.add(k);r.levels++;}}}
  for(const c of training){const r=rows.get(c.memberId),d=timestampDay(c.reviewedAt);if(!r||c.status!=='verified'||!d||d<start||d>today||typeof c.requirementId!=='string'||!c.requirementId)continue;const k=JSON.stringify(['req',c.memberId,c.requirementId]);if(!seen.has(k)){seen.add(k);r.requirements++;}}
  const currentIds=new Set(members.filter(isCurrentMember).map(m=>m.id));
  const boards={};
  for(const k of Object.keys(categories)){
    const sorted=[...rows.values()].filter(r=>currentIds.has(r.id)&&r[k]>0).sort((a,b)=>b[k]-a[k]||a.id.localeCompare(b.id));
    // PACT dense leaderboard rankings
    let privateRank=0, previousScore;
    for(const r of sorted){
      if(r[k]!==previousScore){privateRank++;previousScore=r[k];}
      r.ranks[k]=privateRank;
    }
    // Rank the shared call-sign list separately, then keep five distinct scores.
    const opted=sorted.filter(r=>r.label);
    let sharedRank=0, previousSharedScore;
    boards[k]=[];
    for(const r of opted){
      if(r[k]!==previousSharedScore){sharedRank++;previousSharedScore=r[k];}
      if(sharedRank>5)break;
      boards[k].push({label:r.label,score:r[k],rank:sharedRank});
    }
  }
  // Only explicitly recorded award dates qualify; changedAt is an audit timestamp, not an award date.
  boards.recentAdvancements=recentAwardRecognitions({members,awards,today,annual,currentIds});
  const personal=[...rows.values()].map(({label,...r})=>r);
  return {boards,personal,today,start,annual};
}
