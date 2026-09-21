/**
 * Firebase web config. These values identify the project and are safe to ship in client
 * code (they are not secrets); access is controlled by Firebase security rules and by
 * restricting the API key to your domains in the Google Cloud console.
 * Each can be overridden with NEXT_PUBLIC_FIREBASE_* (see .env.example).
 */
export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "AIzaSyCSlR5fP_pVJeRiHZ0VWT90fFWuhkB13fE",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "kinplayy-119b7.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "kinplayy-119b7",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? "kinplayy-119b7.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "690761276787",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "1:690761276787:web:4ee958839065240ed9f906",
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID ?? "G-8DE7JF82HT",
};
