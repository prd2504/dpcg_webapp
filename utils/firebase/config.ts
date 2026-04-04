import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// Firebase configuration
// IMPORTANT: Replace these with your actual Firebase config values
// Get these from Firebase Console → Project Settings → General → Your apps → Web app
const firebaseConfig = {
  apiKey: "AIzaSyAD5MfFxZg0sED0rVbthDwRmvNcAw5YF6c",
  authDomain: "dpcg-club.firebaseapp.com",
  projectId: "dpcg-club",
  storageBucket: "dpcg-club.firebasestorage.app",
  messagingSenderId: "582548921710",
  appId: "1:582548921710:web:59f80c857ef179a0a6357f"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

// Export project info for compatibility
export const projectId = firebaseConfig.projectId;
export const firebaseApp = app;

export default app;