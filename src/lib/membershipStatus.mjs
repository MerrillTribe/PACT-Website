export const membershipStatus = member => member?.membershipStatus ?? 'current';
export const isCurrentMember = member => !!member && membershipStatus(member) === 'current';
export const canAccessPortal = member => !!member && ['current','leave'].includes(membershipStatus(member));
export const membershipLabels = {current:'Current Member',leave:'On Leave',archived:'Archived'};
// A previous elevated role cannot become active again after archival.
export function effectiveMembershipRole(record, member) {
  if (!member || !canAccessPortal(member) || record?.active !== true || !['admin','leader','netControl'].includes(record.role)) return 'member';
  const reset = member.membershipAccessResetAt;
  if (reset && !(record.updatedAt?.toMillis?.() > reset.toMillis?.())) return 'member';
  return record.role;
}
