import { getApps, initializeApp } from "firebase/app";
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut
} from "firebase/auth";

const DEMO_AUTH_STORAGE_KEY = "jansaarthi_demo_auth_user_v1";
const AUTH_META_STORAGE_KEY = "jansaarthi_auth_meta_v1";

function isRealValue(val) {
  if (!val || typeof val !== "string") return false;
  const trimmed = val.trim();
  return trimmed.length > 0 && !trimmed.startsWith("your_") && !trimmed.includes("your_project");
}

function hasValidConfig(cfg) {
  return Boolean(
    cfg &&
      isRealValue(cfg.apiKey) &&
      isRealValue(cfg.authDomain) &&
      isRealValue(cfg.projectId) &&
      isRealValue(cfg.appId)
  );
}

let activeConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

let firebaseReady = hasValidConfig(activeConfig);
let authInstance = null;

export function isFirebaseConfigured() {
  return firebaseReady;
}

export function deriveLoginId({ email, displayName, uid }) {
  const emailLocal = String(email || "")
    .split("@")[0]
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (emailLocal) return emailLocal;
  const nameSlug = String(displayName || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (nameSlug) return nameSlug;
  const uidSlug = String(uid || "citizen")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 10);
  return uidSlug || "citizen";
}

export function isGovernmentEmail(email) {
  const clean = String(email || "").trim().toLowerCase();
  const domain = clean.split("@")[1] || "";
  return (
    domain.endsWith(".gov.in") ||
    domain.endsWith(".nic.in") ||
    domain === "gov.in" ||
    domain === "nic.in"
  );
}

export async function loadRuntimeAuthConfig() {
  if (firebaseReady) return true;
  try {
    const res = await fetch("/api/config");
    if (res.ok) {
      const data = await res.json();
      if (hasValidConfig(data?.firebase)) {
        activeConfig = data.firebase;
        firebaseReady = true;
        return true;
      }
    }
  } catch {
    // Offline / static preview without server.js
  }
  return false;
}

function getFirebaseAuth() {
  if (!firebaseReady) return null;
  if (authInstance) return authInstance;
  const app = getApps().length ? getApps()[0] : initializeApp(activeConfig);
  authInstance = getAuth(app);
  return authInstance;
}

function loadAuthMeta() {
  try {
    const raw = localStorage.getItem(AUTH_META_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveAuthMeta(meta) {
  try {
    if (meta) {
      localStorage.setItem(AUTH_META_STORAGE_KEY, JSON.stringify(meta));
    } else {
      localStorage.removeItem(AUTH_META_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

function loadDemoUser() {
  try {
    const raw = localStorage.getItem(DEMO_AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveDemoUser(user) {
  try {
    if (user) {
      localStorage.setItem(DEMO_AUTH_STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(DEMO_AUTH_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function subscribeToAuth(onUserChanged) {
  const auth = getFirebaseAuth();
  if (!auth) {
    onUserChanged(loadDemoUser());
    return () => {};
  }

  return onAuthStateChanged(auth, (fbUser) => {
    if (!fbUser) {
      onUserChanged(loadDemoUser());
      return;
    }
    const meta = loadAuthMeta();
    const email = fbUser.email || "";
    const restoredRole =
      meta?.role === "Counter Officer" && (isGovernmentEmail(email) || meta?.deptVerified)
        ? "Counter Officer"
        : meta?.role === "Kiosk Sahayak" && meta?.sahayakId
        ? "Kiosk Sahayak"
        : isGovernmentEmail(email)
        ? "Counter Officer"
        : "Citizen";

    onUserChanged({
      uid: fbUser.uid,
      loginId: deriveLoginId({ email, displayName: fbUser.displayName, uid: fbUser.uid }),
      displayName: fbUser.displayName || "Google User",
      email,
      photoURL: fbUser.photoURL || "",
      provider: "firebase-google",
      role: restoredRole,
      sahayakId: restoredRole === "Kiosk Sahayak" ? meta?.sahayakId || "SAH-104" : ""
    });
  });
}

export async function signInWithGoogleForRole({
  targetRole = "Citizen",
  sahayakId = "",
  sahayakPin = "",
  deptPin = ""
}) {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error("FIREBASE_NOT_CONFIGURED");
  }

  const cleanSahayakId = String(sahayakId || "SAH-104").trim().toUpperCase() || "SAH-104";
  const cleanSahayakPin = String(sahayakPin || "").trim();
  if (targetRole === "Kiosk Sahayak") {
    if (!/^SAH-[A-Z0-9]{2,12}$/.test(cleanSahayakId)) {
      throw new Error("Enter a valid Unique Sahayak ID (e.g. SAH-104).");
    }
    if (cleanSahayakPin && cleanSahayakPin !== "1234") {
      throw new Error("Invalid Sahayak PIN (leave empty for Google-only sign-in or enter demo PIN: 1234).");
    }
  }

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const cred = await signInWithPopup(auth, provider);
  const email = cred.user.email || "";

  let deptVerified = false;
  if (targetRole === "Counter Officer") {
    const govEmail = isGovernmentEmail(email);
    const cleanDeptPin = String(deptPin || "").trim();
    if (cleanDeptPin && cleanDeptPin !== "0000") {
      await signOut(auth);
      saveAuthMeta(null);
      throw new Error("Invalid Department Verification PIN (demo: 0000).");
    }
    const validDeptPin = cleanDeptPin === "0000";
    if (!govEmail && !validDeptPin) {
      await signOut(auth);
      saveAuthMeta(null);
      throw new Error(
        `Counter Officer login requires a .gov.in / .nic.in Google email (got ${email || "unknown"}) or Department PIN 0000 for testing.`
      );
    }
    deptVerified = validDeptPin;
  }

  saveDemoUser(null);
  saveAuthMeta({
    role: targetRole,
    sahayakId: targetRole === "Kiosk Sahayak" ? cleanSahayakId : "",
    deptVerified
  });

  return {
    uid: cred.user.uid,
    loginId: deriveLoginId({ email, displayName: cred.user.displayName, uid: cred.user.uid }),
    displayName: cred.user.displayName || "Google User",
    email,
    photoURL: cred.user.photoURL || "",
    provider: "firebase-google",
    role: targetRole,
    sahayakId: targetRole === "Kiosk Sahayak" ? cleanSahayakId : ""
  };
}

export function signInDemoGoogleUser({
  displayName,
  email,
  role = "Citizen",
  sahayakId = "",
  sahayakPin = "",
  deptPin = ""
}) {
  const cleanEmail = String(email || "").trim();
  const cleanSahayakId = String(sahayakId || "").trim().toUpperCase();
  const cleanSahayakPin = String(sahayakPin || "").trim();
  const cleanDeptPin = String(deptPin || "").trim();

  if (role === "Kiosk Sahayak") {
    if (!/^SAH-[A-Z0-9]{2,12}$/.test(cleanSahayakId)) {
      throw new Error("Enter a valid Unique Sahayak ID (e.g. SAH-104).");
    }
    if (cleanSahayakPin !== "1234") {
      throw new Error("Invalid Sahayak PIN (demo PIN: 1234).");
    }
  }

  if (role === "Counter Officer") {
    if (cleanDeptPin && cleanDeptPin !== "0000") {
      throw new Error("Invalid Department Verification PIN (demo: 0000).");
    }
    if (!isGovernmentEmail(cleanEmail) && cleanDeptPin !== "0000") {
      throw new Error(
        "Counter Officer requires a .gov.in / .nic.in email (e.g. officer.tehsil@up.gov.in) or Department PIN 0000."
      );
    }
  }

  const finalEmail =
    cleanEmail ||
    (role === "Counter Officer"
      ? "officer.tehsil@up.gov.in"
      : role === "Kiosk Sahayak"
      ? `${cleanSahayakId.toLowerCase()}@jansaarthi.local`
      : "ayush.citizen@gmail.com");
  const finalName = (
    displayName ||
    (role === "Counter Officer"
      ? "Tehsildar Verma"
      : role === "Kiosk Sahayak"
      ? `Kiosk Sahayak (${cleanSahayakId})`
      : "Ayush Mishra")
  ).trim();
  const uid = `demo_${Date.now()}`;

  const user = {
    uid,
    loginId: deriveLoginId({ email: finalEmail, displayName: finalName, uid }),
    displayName: finalName,
    email: finalEmail,
    photoURL: "",
    provider: "demo-google",
    role,
    sahayakId: role === "Kiosk Sahayak" ? cleanSahayakId : ""
  };
  saveDemoUser(user);
  return user;
}

export async function logoutAuthUser() {
  saveDemoUser(null);
  saveAuthMeta(null);
  const auth = getFirebaseAuth();
  if (auth) {
    await signOut(auth);
  }
}
