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
 * OAuth clients (projeto GCP `apertai`, 893772993623):
 *  - WEB: "Web client (auto created by Google Service)" — audiência do idToken aceita pelo Firebase.
 *  - IOS: criado ao registrar o app iOS com.apertai.app no Firebase.
 *  - Android: não precisa de ID no código; o Google valida pelo package + SHA-1 da assinatura
 *    (cadastrar o SHA-1 do upload key do EAS E o do "App signing" do Play no Firebase).
 */
export const GOOGLE_WEB_CLIENT_ID =
  '893772993623-6t56lvklu526o2iat0e7m6atk1cmh0tb.apps.googleusercontent.com';
export const GOOGLE_IOS_CLIENT_ID =
  '893772993623-9c2c5h05s4n088fttg5156d8ddgef09o.apps.googleusercontent.com';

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
