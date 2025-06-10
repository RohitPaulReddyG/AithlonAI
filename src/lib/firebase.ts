
import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';

// --- Enhanced Diagnostic Logging ---
console.log("--- Firebase Initialization Attempt ---");
console.log("Checking NEXT_PUBLIC_FIREBASE_API_KEY:", process.env.NEXT_PUBLIC_FIREBASE_API_KEY ? `SET (value starts with: ${String(process.env.NEXT_PUBLIC_FIREBASE_API_KEY).substring(0, 5)}...)` : "MISSING or EMPTY");
console.log("Checking NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN:", process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ? "SET" : "MISSING or EMPTY");
console.log("Checking NEXT_PUBLIC_FIREBASE_PROJECT_ID:", process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ? "SET" : "MISSING or EMPTY");
console.log("Checking NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET:", process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ? "SET" : "MISSING or EMPTY");
console.log("Checking NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID:", process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ? "SET" : "MISSING or EMPTY");
console.log("Checking NEXT_PUBLIC_FIREBASE_APP_ID:", process.env.NEXT_PUBLIC_FIREBASE_APP_ID ? "SET" : "MISSING or EMPTY");
// --- End of Diagnostic Logging ---

const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;

const firebaseConfig = {
  apiKey: apiKey,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

let app: FirebaseApp | undefined = undefined;
let auth: Auth | undefined = undefined;
let db: Firestore | undefined = undefined;
let firebaseInitializationError: Error | null = null;

if (!apiKey) {
  const errorMessage = "CRITICAL ERROR: NEXT_PUBLIC_FIREBASE_API_KEY is MISSING or EMPTY in your environment variables. " +
    "Firebase cannot be initialized correctly. " +
    "Please ensure the .env.local file exists in the project root, contains ALL required NEXT_PUBLIC_FIREBASE_... variables with correct values from your Firebase project console, " +
    "and that you have RESTARTED your development server (e.g., stop and rerun `npm run dev`) after any changes to .env.local.";
  console.error(errorMessage);
  firebaseInitializationError = new Error("Firebase API Key is missing. Check server console for details.");
} else if (
  !firebaseConfig.authDomain ||
  !firebaseConfig.projectId ||
  !firebaseConfig.appId
  // Add checks for other essential config fields if necessary
) {
  const errorMessage = "CRITICAL ERROR: One or more essential Firebase config values (authDomain, projectId, appId, etc.) are MISSING or EMPTY in .env.local. " +
    "Firebase cannot be initialized correctly. Please check your .env.local file and Firebase project settings, then restart your server.";
  console.error(errorMessage);
  firebaseInitializationError = new Error("Essential Firebase config values are missing. Check server console for details.");
} else {
  try {
    if (!getApps().length) {
      console.log("Attempting to initialize Firebase app with derived config. API Key used:", apiKey ? `(Starts with: ${apiKey.substring(0,5)}...)` : "UNDEFINED");
      app = initializeApp(firebaseConfig);
      console.log("Firebase app object created successfully.");
    } else {
      app = getApps()[0];
      console.log("Firebase app already initialized. Using existing instance.");
    }

    // Ensure app is defined before trying to get Auth and Firestore
    if (app) {
        auth = getAuth(app);
        console.log("Firebase Auth service obtained successfully.");
        db = getFirestore(app);
        console.log("Firestore service obtained successfully.");
        console.log("Firebase initialized successfully and services are ready.");
    } else {
        // This case should ideally not be reached if initializeApp succeeded or getApps()[0] returned an app
        const appErrorMessage = "Firebase app object is unexpectedly undefined after initialization attempt.";
        console.error(appErrorMessage);
        firebaseInitializationError = new Error(appErrorMessage);
    }

  } catch (error: any) {
    console.error("--- FIREBASE INITIALIZATION OR SERVICE RETRIEVAL FAILED ---");
    console.error("Error during Firebase setup:", error.message || error);
    console.error("This typically means one or more of your NEXT_PUBLIC_FIREBASE_... environment variables are missing, incorrect in .env.local, or you haven't restarted your server after changes.");
    console.error("Please check the 'Checking NEXT_PUBLIC_...' logs above in your SERVER console.");
    firebaseInitializationError = error;
    // Clear potentially partially initialized services
    app = undefined;
    auth = undefined;
    db = undefined;
  }
}

export { app, auth, db, firebaseInitializationError };
