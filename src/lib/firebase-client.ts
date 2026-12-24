import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  getRedirectResult,
  onAuthStateChanged,
  signInWithRedirect,
  signOut,
  type User,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "",
  authDomain:
    typeof window !== "undefined"
      ? window.location.host
      : process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "",
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

async function exchangeToken(endpoint: string, idToken: string) {
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    await signOut(firebaseAuth).catch(() => {});
    throw new Error(data.error || "লগইন সম্পন্ন হয়নি। আবার চেষ্টা করুন।");
  }
  return data;
}

function waitForSignedInUser(timeoutMs = 3000): Promise<User | null> {
  if (firebaseAuth.currentUser) return Promise.resolve(firebaseAuth.currentUser);
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      unsub();
      resolve(null);
    }, timeoutMs);
    const unsub = onAuthStateChanged(firebaseAuth, (user) => {
      if (user) {
        clearTimeout(timer);
        unsub();
        resolve(user);
      }
    });
  });
}

export async function signInAdminWithGoogleFirebase() {
  sessionStorage.setItem("ns_fb_redirect_role", "admin");
  await signInWithRedirect(firebaseAuth, googleProvider);
  return { redirecting: true };
}

export async function signInCustomerWithGoogleFirebase() {
  sessionStorage.setItem("ns_fb_redirect_role", "customer");
  await signInWithRedirect(firebaseAuth, googleProvider);
  return { redirecting: true };
}

export async function completeFirebaseRedirectIfAny(expectedRole: "admin" | "customer") {
  try {
    const pendingRole = sessionStorage.getItem("ns_fb_redirect_role");
    const result = await getRedirectResult(firebaseAuth);
    let user: User | null = result?.user || null;

    if (!user && pendingRole) {
      user = await waitForSignedInUser(3500);
    }
    if (!user) {
      if (pendingRole) sessionStorage.removeItem("ns_fb_redirect_role");
      return null;
    }

    const savedRole = pendingRole || expectedRole;
    sessionStorage.removeItem("ns_fb_redirect_role");
    const idToken = await user.getIdToken(true);
    const endpoint =
      savedRole === "admin" ? "/api/auth/firebase-session" : "/api/auth/customer-session";
    const data = await exchangeToken(endpoint, idToken);
    return savedRole === "admin" ? data : data.customer;
  } catch (err) {
    sessionStorage.removeItem("ns_fb_redirect_role");
    throw err;
  }
}

export async function signOutCustomer() {
  await fetch("/api/auth/customer-session", { method: "DELETE" }).catch(() => {});
  await signOut(firebaseAuth).catch(() => {});
}
