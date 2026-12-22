// Historical attendance summaries contain no contact information.
export const kinds=['net','event','interface','exercise'];
export const emptyCategoryTotals=()=>Object.fromEntries(kinds.map(kind=>[kind,0]));
export function historicalCategoryTotals(entry){
  if(!entry || !Number.isSafeInteger(entry.total) || entry.total<0) return null;
  const counts=entry.byKind;
  if(counts==null) return entry.total===0 ? emptyCategoryTotals() : null;
  if(!kinds.every(k=>Number.isSafeInteger(counts[k])&&counts[k]>=0)) return null;
  if(kinds.reduce((sum,k)=>sum+counts[k],0)!==entry.total) return null;
  return Object.fromEntries(kinds.map(k=>[k,counts[k]]));
}
export const shiftDay=(key,days)=>{const d=new Date(key+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);};
export const validDay=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
export function attendanceRecords(members,net,group,today){
 const ids=new Set(members.map(m=>m.id)), seen=new Set(), rows=[];
 function add(id,kind,date,name){if(!ids.has(id)||!validDay(date)||date>today)return;const key=JSON.stringify([id,kind,date,kind==='net'?'':String(name||'').trim().toLowerCase()]);if(seen.has(key))return;seen.add(key);rows.push({id,kind,date,name});}
 net.forEach(r=>{if(r.verified===true)add(r.memberId,'net',r.date,'Weekly Training Net');});
 group.forEach(r=>{if(r.status==='verified'&&kinds.slice(1).includes(r.kind)&&String(r.eventName||'').trim())add(r.memberId,r.kind,r.eventDate,r.eventName);});
 return rows;
}
export function buildHistory(members,net,group,today){
 const cutoff=shiftDay(today,-89).slice(0,7)+'-01';
 const byId=Object.fromEntries(members.map(m=>[m.id,{total:0,last:null,months:{},byKind:emptyCategoryTotals()}]));
 const d=new Date(today.slice(0,7)+'-01T12:00:00Z');d.setUTCMonth(d.getUTCMonth()-23);const first=d.toISOString().slice(0,7);
 const historicalRecords=attendanceRecords(members,net,group,today).filter(r=>r.date<cutoff);
 for(const r of historicalRecords){const x=byId[r.id];x.total++;x.byKind[r.kind]++;if(!x.last||r.date>x.last)x.last=r.date;const month=r.date.slice(0,7);if(month>=first)x.months[month]=(x.months[month]||0)|(1<<kinds.indexOf(r.kind));}
 // Store actual zeroes for months covered by this summary, not missing data.
 const monthlyHeld={};
 const cursor=new Date(first+'-01T12:00:00Z');
 while(cursor.toISOString().slice(0,7)<cutoff.slice(0,7)){
   const month=cursor.toISOString().slice(0,7);
   monthlyHeld[month]=monthlyHeldCounts(historicalRecords,null,members,month);
   cursor.setUTCMonth(cursor.getUTCMonth()+1);
 }
 return {version:1,cutoff,today,byId,monthlyHeld};
}
export function usableHistory(h,today){return !!h&&h.version===1&&validDay(h.cutoff)&&h.cutoff.endsWith('-01')&&h.cutoff<=shiftDay(today,-89)&&validDay(h.today)&&h.today<=today&&h.byId&&typeof h.byId==='object'&&!Array.isArray(h.byId);}
export function monthlyCounts(records,history,members,month){
 const ids=new Set(members.map(m=>m.id));const sets=kinds.map(()=>new Set());
 if(history&&month<history.cutoff.slice(0,7))for(const id of ids){const mask=history.byId[id]?.months?.[month]||0;sets.forEach((s,i)=>{if(mask&(1<<i))s.add(id);});}
 for(const r of records)if(ids.has(r.id)&&r.date.startsWith(month)&&kinds.includes(r.kind))sets[kinds.indexOf(r.kind)].add(r.id);
 return sets.map(s=>s.size);
}

// A net is identified by its date; other sessions by category, date and
// normalized event name, matching attendanceRecords' deduplication rules.
export function monthlyHeldCounts(records,history,members,month){
 if(history&&month<history.cutoff.slice(0,7)){
   const counts=history.monthlyHeld?.[month];
   return Array.isArray(counts)&&counts.length===kinds.length&&
     counts.every(n=>Number.isInteger(n)&&n>=0)?counts:null;
 }
 const ids=new Set(members.map(m=>m.id));
 const sets=kinds.map(()=>new Set());
 for(const r of records){
   const i=kinds.indexOf(r.kind);
   if(i<0||!ids.has(r.id)||!r.date.startsWith(month))continue;
   const name=r.kind==='net'?'':String(r.name||'').trim().toLowerCase();
   sets[i].add(JSON.stringify([r.date,name]));
 }
 return sets.map(s=>s.size);
}
