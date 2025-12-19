
import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getFirestore, type Firestore } from "firebase/firestore";
import { getAuth, type Auth } from "firebase/auth";
import { getStorage, type FirebaseStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyDMr10ZWuh3iTnJNbT3bfuwroc9Dd9fi7s",
  authDomain: "studio-6502846450-384d6.firebaseapp.com",
  projectId: "studio-6502846450-384d6",
  storageBucket: "studio-6502846450-384d6.firebasestorage.app",
  messagingSenderId: "126384091757",
  appId: "1:126384091757:web:3a9b93ce732c29a1d5c564",
};

// Helper function to initialize Firebase
function initializeFirebaseApp(): FirebaseApp {
  if (getApps().length > 0) {
    return getApp();
  }
  return initializeApp(firebaseConfig);
};

const app: FirebaseApp = initializeFirebaseApp();
const firestore: Firestore = getFirestore(app);
const auth: Auth = getAuth(app);
const storage: FirebaseStorage = getStorage(app);

export { app, firestore, auth, storage };
