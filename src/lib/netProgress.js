/**
 * Assign verified training-net records to certification levels in date order.
 * Historical awarded levels are already complete; recorded sessions are
 * allocated only to levels not yet awarded, with no session reused between
 * levels for the same activity category.
 *
 * Level 1: three nets; Levels 2, 3, 4: five additional nets each.
 * Level 3: one Net Control session; Level 4: three additional sessions.
 */
const NET_TARGETS = {1: 3, 2: 5, 3: 5, 4: 5};
const NET_CONTROL_TARGETS = {3: 1, 4: 3};

export function calculateNetProgress(records, currentLevel = 0) {
  const awardedLevel = Math.min(4, Math.max(0, Number(currentLevel) || 0));
  const byDate = new Map();
  for (const record of records || []) {
    if (!record || record.verified !== true ||
      !/^\d{4}-\d{2}-\d{2}$/.test(record.date || '')) continue;
    const existing = byDate.get(record.date);
    // A net-control role supersedes an ordinary check-in on the same date.
    if (!existing || record.role === 'netControl') {
      byDate.set(record.date, record);
    }
  }
  const sessions = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  const attended = sessions;
  const controlled = sessions.filter(entry => entry.role === 'netControl');
  let netOffset = 0;
  let controlOffset = 0;
  const details = {};
  for (let level = 1; level <= 4; level += 1) {
    const netNeed = NET_TARGETS[level];
    if (level <= awardedLevel) {
      details[`${level === 1 ? '1.7' : level === 2 ? '2.9' : level === 3 ? '3.5' : '4.5'}`] = {
        done: netNeed, required: netNeed, awarded: true,
      };
    } else {
      const remaining = Math.max(0, attended.length - netOffset);
      details[level === 1 ? '1.7' : level === 2 ? '2.9' : level === 3 ? '3.5' : '4.5'] = {
        done: Math.min(netNeed, remaining), required: netNeed, awarded: false,
      };
      netOffset += netNeed;
    }
  }
  for (const level of [3, 4]) {
    const need = NET_CONTROL_TARGETS[level];
    const id = level === 3 ? '3.9' : '4.9';
    if (level <= awardedLevel) {
      details[id] = {done: need, required: need, awarded: true};
    } else {
      details[id] = {
        done: Math.min(need, Math.max(0, controlled.length - controlOffset)),
        required: need,
        awarded: false,
      };
      controlOffset += need;
    }
  }
  return details;
}
