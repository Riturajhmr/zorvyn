/**
 * RBAC role identifiers. Higher privilege roles are not implied by naming;
 * authorization is explicit per route via authorize(...roles).
 */
const ROLES = Object.freeze({
  VIEWER: 'viewer',
  ANALYST: 'analyst',
  ADMIN: 'admin',
});

const ALL_ROLES = Object.freeze([ROLES.VIEWER, ROLES.ANALYST, ROLES.ADMIN]);

module.exports = { ROLES, ALL_ROLES };
