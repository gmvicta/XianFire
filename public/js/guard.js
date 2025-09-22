import { auth } from "./firebase-init.js";
import {
  onAuthStateChanged, signOut
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

const logoutBtn = document.getElementById("logoutBtn");
const currentUserEmail = document.getElementById("currentUserEmail");

if (logoutBtn) {
  logoutBtn.addEventListener("click", async () => {
    await signOut(auth);
    window.location.href = "/login";
  });
}

onAuthStateChanged(auth, (user) => {
  if (!user) window.location.href = "/login";
  else if (currentUserEmail) currentUserEmail.textContent = user.email;
});
