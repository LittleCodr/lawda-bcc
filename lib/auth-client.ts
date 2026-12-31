import {
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendSignInLinkToEmail,
  isSignInWithEmailLink,
  signInWithEmailLink,
  signOut,
  signInAnonymously,
  type User,
} from "firebase/auth";
import { doc, getDoc, getFirestore, setDoc } from "firebase/firestore/lite";
import { app } from "./firebase-app";

const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

export const watchUser = (onUser: (user: User | null) => void) => onAuthStateChanged(auth, onUser);

/** Finishes a sign-in that started from the link in an email. */
export function finishMagicLink() {
  if (!isSignInWithEmailLink(auth, window.location.href)) return;
  const email =
    window.localStorage.getItem("emailForSignIn") || window.prompt("Please provide your email for confirmation");
  if (!email) return;
  signInWithEmailLink(auth, email, window.location.href)
    .then(() => window.localStorage.removeItem("emailForSignIn"))
    .catch((error) => console.error("Magic link sign-in error:", error));
}

export async function loginWithGoogle() {
  const result = await signInWithPopup(auth, googleProvider);
  const user = result.user;
  if (user) {
    const userRef = doc(db, "users", user.uid);
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) {
      await setDoc(userRef, {
        name: user.displayName || "",
        email: user.email,
        photoURL: user.photoURL || "",
        createdAt: new Date(),
      }, { merge: true });
    } else if (!userSnap.data().photoURL && user.photoURL) {
      await setDoc(userRef, { photoURL: user.photoURL }, { merge: true });
    }
  }
}

export async function loginWithEmail(email: string, password: string) {
  await signInWithEmailAndPassword(auth, email, password);
}

export async function signupWithEmail(email: string, password: string) {
  const result = await createUserWithEmailAndPassword(auth, email, password);
  const user = result.user;
  if (user) {
    await setDoc(doc(db, "users", user.uid), {
      email: user.email,
      createdAt: new Date(),
    }, { merge: true });
  }
}

export async function sendMagicLink(email: string) {
  const actionCodeSettings = {
    url: window.location.origin + "/auth",
    handleCodeInApp: true,
  };
  await sendSignInLinkToEmail(auth, email, actionCodeSettings);
  window.localStorage.setItem("emailForSignIn", email);
}

export async function loginAnonymously() {
  const result = await signInAnonymously(auth);
  const user = result.user;
  if (user) {
    const userRef = doc(db, "users", user.uid);
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) {
      await setDoc(userRef, {
        createdAt: new Date(),
        isAnonymous: true,
      }, { merge: true });
    }
  }
}

export async function logout() {
  await signOut(auth);
}
