export type AdminRole = 'Administrator' | 'Admin' | 'Moderator';

export const ADMIN_BASE_PATH = process.env.ADMIN_BASE_PATH || '/admin';
export const OWNER_ADMIN_EMAIL = (process.env.OWNER_ADMIN_EMAIL || '').trim().toLowerCase();

export function canAccessSection(role: AdminRole, section: string): boolean {
  const lockedForModerator = ['pl', 'expenses', 'qr-offer-edit', 'staff', 'backups', 'settings'];
  if (role === 'Administrator') return true;
  if (role === 'Admin') return section !== 'delete-owner';
  if (role === 'Moderator') return !lockedForModerator.includes(section);
  return false;
}

export function canViewStoreLink(role: AdminRole): boolean {
  return role === 'Administrator' || role === 'Admin';
}

export function isOwnerEmail(email: string): boolean {
  return Boolean(OWNER_ADMIN_EMAIL) && email.trim().toLowerCase() === OWNER_ADMIN_EMAIL;
}
