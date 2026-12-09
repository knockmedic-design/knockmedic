import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyAR4EFk3hRUx6B8rJvBQVeT7dFS16-FJgI",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "knockmedic-healthcare.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "knockmedic-healthcare",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "knockmedic-healthcare.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "586176380257",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:586176380257:web:0fea1f234e0fbe90149920",
};

export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('email');

