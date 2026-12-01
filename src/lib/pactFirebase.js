
import {initializeApp, getApps, getApp} from 'firebase/app';
import {getAuth} from 'firebase/auth';
import {getFirestore} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyDJMCI3jUDXIFyat3K56OAzbI7DXjox5Rs',
  authDomain: 'pact-website-e46b6.firebaseapp.com',
  projectId: 'pact-website-e46b6',
  storageBucket: 'pact-website-e46b6.firebasestorage.app',
  messagingSenderId: '1012093263440',
  appId: '1:1012093263440:web:e7fca768a3ffa410113b55',
  measurementId: 'G-P12DHY9SE7',
};

export const configured = true;

let auth;
let db;

if (typeof window !== 'undefined') {
  const app = getApps().length
    ? getApp()
    : initializeApp(firebaseConfig);

  auth = getAuth(app);
  db = getFirestore(app);
}

export {auth, db};
