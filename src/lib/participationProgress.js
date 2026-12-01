/**
 * Allocate verified participation to unawarded certification levels.
 * Awarded levels remain complete from their historical certification award.
 * An activity counts only once across certification levels for its category.
 */
export function calculateParticipationProgress(claims = [], currentLevel = 0) {
  const awarded = Math.min(4, Math.max(0, Number(currentLevel) || 0));
  const valid = (claims || []).filter(item =>
    item.status === 'verified' && /^\d{4}-\d{2}-\d{2}$/.test(item.eventDate || '')
  ).sort((a, b) => a.eventDate.localeCompare(b.eventDate));
  const unique = new Map();
  for (const item of valid) {
    if (!['event','exercise','interface'].includes(item.kind)) continue;
    const key = `${item.kind}|${item.eventName}|${item.eventDate}`;
    if (!unique.has(key)) unique.set(key, item);
  }
  const verified = [...unique.values()];
  const interfaces = verified.filter(x => x.kind === 'interface');
  const eventsExercises = verified.filter(x => x.kind === 'event' || x.kind === 'exercise');
  const requirements = [
    ['2.10', 2, 1, interfaces],
    ['3.6', 3, 1, interfaces],
    ['4.6', 4, 2, interfaces],
    ['3.8', 3, 2, eventsExercises],
    ['4.8', 4, 1, eventsExercises],
  ];
  const offsets = {interface: 0, eventExercise: 0};
  const result = {};
  for (const [id, level, required, records] of requirements) {
    const kind = records === interfaces ? 'interface' : 'eventExercise';
    if (level <= awarded) {
      result[id] = {done: required, required, awarded: true};
    } else {
      const available = Math.max(0, records.length - offsets[kind]);
      result[id] = {done: Math.min(required, available), required, awarded: false};
      offsets[kind] += required;
    }
  }
  return result;
}
