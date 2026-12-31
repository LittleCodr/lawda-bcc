import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { app } from "./firebase-app";

// Pages that only need analytics, sign-in state or reviews should import app-events,
// auth-context or reviews instead: this file pulls in the whole Firestore client.
export const auth = getAuth(app);
export const db = getFirestore(app);

export { logAppEvent, setAppUserProperties } from "./app-events";
