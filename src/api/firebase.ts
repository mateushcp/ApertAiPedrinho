import { initializeApp, getApps, getApp } from 'firebase/app';
// @ts-ignore - getReactNativePersistence is not exported in the main types but is available in firebase/auth at runtime
import { initializeAuth, getReactNativePersistence, getAuth } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Same config as apertai-site-react
const firebaseConfig = {
  apiKey: 'AIzaSyCzwBaFi-FRIPzU1O_ijI2ZSFoeTgUtkZ4',
  authDomain: 'apertai.firebaseapp.com',
  projectId: 'apertai',
  storageBucket: 'apertai.appspot.com',
  messagingSenderId: '893772993623',
  appId: '1:893772993623:web:340566c39a20ba2c42bf12',
};

/**
 * OAuth Client IDs for Google Sign-In via expo-auth-session.
 *
 * Where to get them (pick the same Firebase/GCP project `apertai`, number 893772993623):
 *   Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client IDs
 *
 *   - GOOGLE_WEB_CLIENT_ID:     "Web client (auto created by Google Service)"
 *                               — used by Expo Go and as the Firebase audience
 *   - GOOGLE_IOS_CLIENT_ID:     iOS client (bundle id: com.apertai.pedrinho) — only for dev/prod builds
 *   - GOOGLE_ANDROID_CLIENT_ID: Android client (package: com.apertai.pedrinho) — only for dev/prod builds
 *
 * For Expo Go, only GOOGLE_WEB_CLIENT_ID is strictly required.
 */
export const GOOGLE_WEB_CLIENT_ID =
  '893772993623-6t56lvklu526o2iat0e7m6atk1cmh0tb.apps.googleusercontent.com';
export const GOOGLE_IOS_CLIENT_ID: string | undefined = undefined;
export const GOOGLE_ANDROID_CLIENT_ID: string | undefined = undefined;

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// Initialize auth with AsyncStorage persistence so the user stays signed in across app restarts.
// If initializeAuth was already called (hot reload), fall back to getAuth.
let authInstance;
try {
  authInstance = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
} catch {
  authInstance = getAuth(app);
}

export const auth = authInstance;
