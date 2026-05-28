import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

const isDev = process.env.NODE_ENV !== 'production';

const apiKey        = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
const authDomain    = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN;
const projectId     = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const storageBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
const messagingSenderId = process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID;
const appId         = process.env.NEXT_PUBLIC_FIREBASE_APP_ID;

if (isDev) {
  console.log('--- Firebase Initialization ---');
  console.log('API Key:',            apiKey            ? `SET (${String(apiKey).slice(0, 5)}…)` : 'MISSING');
  console.log('Auth Domain:',        authDomain        ? 'SET' : 'MISSING');
  console.log('Project ID:',         projectId         ? 'SET' : 'MISSING');
  console.log('Storage Bucket:',     storageBucket     ? 'SET' : 'MISSING');
  console.log('Messaging Sender ID:', messagingSenderId ? 'SET' : 'MISSING');
  console.log('App ID:',             appId             ? 'SET' : 'MISSING');
}

let app:    FirebaseApp | undefined;
let auth:   Auth        | undefined;
let db:     Firestore   | undefined;
let firebaseInitializationError: Error | null = null;

if (!apiKey) {
  const msg =
    'CRITICAL: NEXT_PUBLIC_FIREBASE_API_KEY is missing. ' +
    'Ensure .env.local exists with all NEXT_PUBLIC_FIREBASE_* variables and restart the dev server.';
  console.error(msg);
  firebaseInitializationError = new Error('Firebase API Key is missing. Check server console for details.');
} else if (!authDomain || !projectId || !appId) {
  const msg =
    'CRITICAL: One or more Firebase config values (authDomain, projectId, appId) are missing in .env.local.';
  console.error(msg);
  firebaseInitializationError = new Error('Incomplete Firebase configuration. Check server console.');
} else {
  try {
    app = getApps().length ? getApps()[0] : initializeApp({ apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId });
    auth = getAuth(app);
    db   = getFirestore(app);
    if (isDev) console.log('Firebase initialised successfully.');
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error('Firebase initialisation failed:', err.message);
    firebaseInitializationError = err;
    app  = undefined;
    auth = undefined;
    db   = undefined;
  }
}

export { app, auth, db, firebaseInitializationError };
