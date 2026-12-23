import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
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
  const cred = await signInWithPopup(firebaseAuth, googleProvider);
  const idToken = await cred.user.getIdToken();
  return exchangeToken('/api/auth/firebase-session', idToken);
}

export async function signInCustomerWithGoogleFirebase() {
  const cred = await signInWithPopup(firebaseAuth, googleProvider);
  const idToken = await cred.user.getIdToken();
  const data = await exchangeToken('/api/auth/customer-session', idToken);
  return data.customer;
}

// Sign-in now uses a popup on every device, so there is no redirect result to finish.
// Kept because other pages still call it.
export async function completeFirebaseRedirectIfAny(_expectedRole: 'admin' | 'customer'): Promise<any> {
  return null;
}

export async function signOutCustomer() {
  await fetch('/api/auth/customer-session', { method: 'DELETE' }).catch(() => {});
  await signOut(firebaseAuth).catch(() => {});
}
