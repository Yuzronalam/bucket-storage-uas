import type { UserRole } from '../types/storage';

/**
 * Daftar email yang otomatis mendapatkan role "admin" saat pertama kali login.
 * Ubah atau tambahkan email institusi admin di sini sesuai kebutuhan.
 */
export const ADMIN_EMAILS: string[] = ['agustoyuzron002@gmail.com'];

export function isAdminEmail(
  email: string | null | undefined,
  adminList: string[] = ADMIN_EMAILS
): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return adminList.some((entry) => entry.trim().toLowerCase() === normalized);
}

export function determineInitialRole(
  email: string | null | undefined,
  adminList: string[] = ADMIN_EMAILS
): UserRole {
  return isAdminEmail(email, adminList) ? 'admin' : 'mahasiswa';
}
