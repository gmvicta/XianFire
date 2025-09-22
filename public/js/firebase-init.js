// public/js/firebase-init.js
// Use CDN ESM imports (pin the version)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAuth }        from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { getFirestore }   from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

// 🔁 REPLACE with your real config from Firebase console
const firebaseConfig = {
  apiKey: "AIzaSyAgPQWoTFMvSVRqIMOcHKnXdJuQlEUxBBI",
  authDomain: "xianfire-3bb94.firebaseapp.com",
  projectId: "xianfire-3bb94",
  storageBucket: "xianfire-3bb94.firebasestorage.app",
  messagingSenderId: "79086173438",
  appId: "1:79086173438:web:360b92e1b83187db9879af"
};

export const app  = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db   = getFirestore(app);
