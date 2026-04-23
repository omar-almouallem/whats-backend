export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  OWNER: 'owner',
  MANAGER: 'manager',
  STAFF: 'staff',
};

/** Minimum role rank: higher number = more privilege */
const rank = {
  [ROLES.STAFF]: 1,
  [ROLES.MANAGER]: 2,
  [ROLES.OWNER]: 3,
  [ROLES.SUPER_ADMIN]: 4,
};

export function hasAtLeast(role, minimum) {
  return (rank[role] ?? 0) >= (rank[minimum] ?? 99);
}

export const PERMISSIONS = {
  MANAGE_RESTAURANT: [ROLES.OWNER, ROLES.MANAGER],
  MANAGE_MENU: [ROLES.OWNER, ROLES.MANAGER],
  MANAGE_ORDERS: [ROLES.OWNER, ROLES.MANAGER, ROLES.STAFF],
  VIEW_SESSIONS: [ROLES.OWNER, ROLES.MANAGER],
};

export function roleAllowed(role, permissionRoles) {
  return permissionRoles.includes(role);
}
