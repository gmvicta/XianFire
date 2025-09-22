// public/js/auth.js
import { auth, db } from "./firebase-init.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {
  doc, setDoc, getDoc, serverTimestamp   // 👈 added getDoc
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

// REGISTER
const registerForm = document.getElementById("registerForm");
if (registerForm) {
  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fullname = document.getElementById("regFullname").value.trim();
    const email    = document.getElementById("regEmail").value.trim();
    const password = document.getElementById("regPassword").value;
    const err = document.getElementById("registerError");
    err.textContent = "";

    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await setDoc(doc(db, "users", cred.user.uid), {
        fullname,
        email,
        role: "user",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      }, { merge: true });

      window.location.href = "/dashboard";
    } catch (e) {
      console.error("[REGISTER] setDoc failed:", e);
      err.textContent = e.message;
    }
  });
}

// LOGIN (ensure user doc exists even for older accounts)
const loginForm = document.getElementById("loginForm");
if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email    = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;
    const err = document.getElementById("loginError");
    err.textContent = "";

    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      const uid = cred.user.uid;

      const ref = doc(db, "users", uid);
      const snap = await getDoc(ref);         // 👈 now defined
      if (!snap.exists()) {
        await setDoc(ref, {
          fullname: email.split("@")[0],
          email,
          role: "user",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        }, { merge: true });
      }

      window.location.href = "/dashboard";
    } catch (e) {
      console.error("[LOGIN] error:", e);
      err.textContent = e.message;
    }
  });
}

// Optional: auto-forward if already logged in
onAuthStateChanged(auth, (user) => {
  const path = window.location.pathname;
  if (user && (path === "/" || path === "/login" || path === "/register")) {
    window.location.href = "/dashboard";
  }
});
