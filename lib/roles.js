/**
 * Member roles. Values are stored in English in the database and shown in
 * Arabic in the UI. Order matters: higher index = more access.
 *
 *  visitor  زائر           signed up, sees nothing until promoted
 *  member   عضو            sees all coverages, works on the ones assigned to them
 *  manager  مسؤول قسم      manages coverages and members, sees join applications and contact messages
 *  ceo      مؤسس           the founders; same access as مسؤول قسم
 *  admin    مدير النظام     runs the system: everything, including the CEO account
 */
export const ROLES = ["visitor", "member", "manager", "ceo", "admin"];

export const ROLE_LABELS = {
  visitor: "زائر",
  member: "عضو",
  manager: "مسؤول قسم",
  ceo: "مؤسس",
  admin: "مدير النظام",
};

export function roleRank(role) {
  return ROLES.indexOf(role);
}

/** عضو and above: can see the club's data. */
export function isMemberOrAbove(role) {
  return roleRank(role) >= roleRank("member");
}

/** مسؤول قسم and above: can manage coverages and members. */
export function isAdminRole(role) {
  return roleRank(role) >= roleRank("manager");
}

/** Join applications and contact messages: مسؤول قسم and above (same access as a مؤسس). */
export function canSeeRequests(role) {
  return isAdminRole(role);
}

/** The meetings pages: عضو and above. Which meetings each one sees: canSeeMeeting in lib/meetings.js. */
export function canSeeMeetings(role) {
  return isMemberOrAbove(role);
}

/** Creating, editing and deleting a meeting: مؤسس and مدير النظام only, not مسؤول قسم. */
export function canManageMeetings(role) {
  return roleRank(role) >= roleRank("ceo");
}

/**
 * Whether `actorRole` may change an account that currently has `targetRole`
 * and give it `newRole`: nobody can touch or create an account ranked above themselves.
 */
export function canManageRole(actorRole, targetRole, newRole = targetRole) {
  return (
    isAdminRole(actorRole) &&
    roleRank(targetRole) <= roleRank(actorRole) &&
    roleRank(newRole) <= roleRank(actorRole)
  );
}
