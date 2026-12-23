import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  getRedirectResult,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || '',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || '',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || '',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '',
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

function isMobileBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

async function exchangeToken(endpoint: string, idToken: string) {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    await signOut(firebaseAuth).catch(() => {});
    throw new Error(data.error || 'লগইন সম্পন্ন হয়নি। আবার চেষ্টা করুন।');
  }
  return data;
}

export async function signInAdminWithGoogleFirebase() {
  if (isMobileBrowser()) {
    sessionStorage.setItem('ns_fb_redirect_role', 'admin');
    await signInWithRedirect(firebaseAuth, googleProvider);
    return { redirecting: true };
  }
  const cred = await signInWithPopup(firebaseAuth, googleProvider);
  const idToken = await cred.user.getIdToken();
  return exchangeToken('/api/auth/firebase-session', idToken);
}

export async function signInCustomerWithGoogleFirebase() {
  if (isMobileBrowser()) {
    sessionStorage.setItem('ns_fb_redirect_role', 'customer');
    await signInWithRedirect(firebaseAuth, googleProvider);
    return { redirecting: true };
  }
  const cred = await signInWithPopup(firebaseAuth, googleProvider);
  const idToken = await cred.user.getIdToken();
  const data = await exchangeToken('/api/auth/customer-session', idToken);
  return data.customer;
}

export async function completeFirebaseRedirectIfAny(expectedRole: 'admin' | 'customer') {
  try {
    const result = await getRedirectResult(firebaseAuth);
    if (!result?.user) return null;
    const savedRole = sessionStorage.getItem('ns_fb_redirect_role') || expectedRole;
    sessionStorage.removeItem('ns_fb_redirect_role');
    const idToken = await result.user.getIdToken();
    const endpoint = savedRole === 'admin' ? '/api/auth/firebase-session' : '/api/auth/customer-session';
    const data = await exchangeToken(endpoint, idToken);
    return savedRole === 'admin' ? data : data.customer;
  } catch (err) {
    sessionStorage.removeItem('ns_fb_redirect_role');
    throw err;
  }
}

export async function signOutCustomer() {
  await fetch('/api/auth/customer-session', { method: 'DELETE' }).catch(() => {});
  await signOut(firebaseAuth).catch(() => {});
}
