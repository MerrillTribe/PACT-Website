// Certification award dates are distinct from administrative change timestamps.
// Each correction is appended to the audit collection; never overwrite its history.
export const CERTIFICATION_DATE_COLLECTION = 'certificationAwardDateChanges';
export function certificationDay(date = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Denver', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date).map(({type,value}) => [type,value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}
export function validAwardDate(value, today = certificationDay()) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value > today) return false;
  const date = new Date(value + 'T12:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === value;
}
export function latestAwardRecords(records = []) {
  const result = new Map();
  for (const record of records) {
    if (typeof record.memberId !== 'string' || !record.memberId || !Number.isInteger(record.level) || record.level < 1 || record.level > 4 ||
        !Number.isInteger(record.previousLevel) || record.previousLevel < 0 || record.previousLevel >= record.level ||
        typeof record.awardedOn !== 'string') continue;
    const time = record.changedAt?.toMillis?.();
    if (!Number.isFinite(time)) continue;
    const key = `${record.memberId}|${record.level}`;
    const prior = result.get(key);
    if (!prior || time > prior.changedAt.toMillis() || (time === prior.changedAt.toMillis() && String(record.id || '') > String(prior.id || ''))) result.set(key, record);
  }
  return result;
}
export function memberAwardRecords(records, memberId) {
  return Object.fromEntries([...latestAwardRecords(records).values()].filter(r => r.memberId === memberId).map(r => [r.level,r]));
}
export function awardDateError(dates, today = certificationDay()) {
  let last = '';
  for (let level=1; level<=4; level++) {
    const date = dates[level] || '';
    if (!date) continue;
    if (!validAwardDate(date,today)) return `Level ${level}: enter a valid award date that is not in the future.`;
    if (last && date < last) return 'Certification dates must be in level order. The same award date may be used for more than one level.';
    last = date;
  }
  return '';
}
export function recentAwardRecognitions({members, awards, today, annual, currentIds}) {
  const roster = new Map(members.map(m=>[m.id,m]));
  // PACT recognition: group by member identity and recorded award day before applying the five-row limit.
  const byMemberDay = new Map();
  for (const a of latestAwardRecords(awards).values()) {
    const m=roster.get(a.memberId), label=String(m?.callSign||'').trim().toUpperCase();
    if (!label || !currentIds.has(a.memberId) || !validAwardDate(a.awardedOn,today) || a.awardedOn < annual) continue;
    const key = JSON.stringify([a.memberId,a.awardedOn]);
    const existing = byMemberDay.get(key);
    if (existing) {
      existing.previousLevel = Math.min(existing.previousLevel,a.previousLevel);
      existing.newLevel = Math.max(existing.newLevel,a.level);
    } else {
      byMemberDay.set(key,{label, previousLevel:a.previousLevel, newLevel:a.level, date:a.awardedOn});
    }
  }
  return [...byMemberDay.values()]
    .sort((a,b)=>b.date.localeCompare(a.date)||a.label.localeCompare(b.label)||b.newLevel-a.newLevel)
    .slice(0,5);
}
