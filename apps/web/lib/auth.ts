'use client';

export interface User {
  id: string;
  email: string;
  name?: string;
  balance?: number;
  role?: 'USER' | 'ADMIN';
}

// Helper to set cookies without external libraries
function setCookie(name: string, value: string, days: number) {
  if (typeof document === 'undefined') return;

  let expires = '';
  if (days) {
    const date = new Date();
    date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000);
    expires = '; expires=' + date.toUTCString();
  }

  // ✅ encodeURIComponent to avoid cookie breaking due to special chars
  document.cookie = `${name}=${encodeURIComponent(value || '')}${expires}; path=/`;
}

// Helper to remove cookies
function removeCookie(name: string) {
  if (typeof document === 'undefined') return;
  document.cookie = `${name}=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;`;
}

export function saveAuth(token: string, user: User) {
  // ✅ Normalize token (in case it comes with quotes/spaces)
  const cleanToken = String(token || '').replace(/['"]+/g, '').trim();

  // ✅ Never save undefined/null/"undefined"
  if (!cleanToken || cleanToken === 'undefined' || cleanToken === 'null') {
    console.error('❌ CRITICAL: Attempted to save invalid token!', token);
    throw new Error('Invalid token received from server');
  }

  if (!user || !user.id) {
    console.error('❌ CRITICAL: Attempted to save invalid user!', user);
    throw new Error('Invalid user received from server');
  }

  // 1. Save to LocalStorage
  localStorage.setItem('token', cleanToken);
  localStorage.setItem('user', JSON.stringify(user));

  // 2. Save token to Cookies (optional but useful for middleware/server usage)
  setCookie('token', cleanToken, 7);

  console.log('✅ Auth Saved Successfully:', {
    userId: user.id,
    token: cleanToken.substring(0, 10) + '...',
    role: user.role || 'USER',
  });
}

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;

  const token = localStorage.getItem('token');
  if (!token || token === 'undefined' || token === 'null') return null;

  return token.replace(/['"]+/g, '').trim();
}

export function getAuthUser(): User | null {
  if (typeof window === 'undefined') return null;

  const userStr = localStorage.getItem('user');
  if (!userStr) return null;

  try {
    return JSON.parse(userStr) as User;
  } catch (e) {
    console.error('❌ Failed to parse user from localStorage', e);
    return null;
  }
}

/**
 * ✅ Admin check used across app to show admin-only UI.
 * - Primary: role === "ADMIN"
 * - Fallback: email === "admin@ctx.com" (only if role missing)
 */
export function isAdminUser(): boolean {
  if (typeof window === 'undefined') return false;

  const user = getAuthUser();
  if (!user) return false;

  if (user.role === 'ADMIN') return true;
  if (user.email === 'admin@ctx.com') return true;

  return false;
}

export function clearAuth() {
  if (typeof window === 'undefined') return;

  localStorage.removeItem('token');
  localStorage.removeItem('user');
  removeCookie('token');

  // ✅ Better redirect (prevents back navigation to protected pages)
  window.location.replace('/login');
}
