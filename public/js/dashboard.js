import { auth, db } from "./firebase-init.js";
import { onAuthStateChanged, signOut, updateEmail } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {
  collection, getDocs, doc, updateDoc, serverTimestamp,
  getDoc, setDoc, deleteDoc
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const tbody = document.getElementById("usersTbody");
const editModal = document.getElementById("editModal");
const cancelEdit = document.getElementById("cancelEdit");
const editForm = document.getElementById("editForm");
const editUid = document.getElementById("editUid");
const editFullname = document.getElementById("editFullname");
const editEmail = document.getElementById("editEmail");
const editError = document.getElementById("editError");

// error banner
const tableError = document.createElement("p");
tableError.className = "error";
tbody.parentElement.prepend(tableError);

let currentUser = null;
let rowsCache = [];

// helpers
function openModal() { editModal.hidden = false; }
function closeModal() { editModal.hidden = true; editError.textContent = ""; }
if (cancelEdit) cancelEdit.onclick = closeModal;

// ensure current user's doc exists
async function ensureUserDoc(user) {
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, {
      fullname: user.email?.split("@")[0] || "User",
      email: user.email || "",
      role: "user",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    }, { merge: true });
  }
}

async function loadUsers() {
  tableError.textContent = "";
  tbody.innerHTML = `<tr><td colspan="3">Loading...</td></tr>`; // 3 cols now

  try {
    const snap = await getDocs(collection(db, "users"));
    rowsCache = [];
    snap.forEach((d) => rowsCache.push({ uid: d.id, ...d.data() }));

    tbody.innerHTML = "";
    if (!rowsCache.length) {
      tbody.innerHTML = `<tr><td colspan="3" style="opacity:.7">No users found.</td></tr>`;
      return;
    }

    rowsCache.forEach((u) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${u.fullname || ""}</td>
        <td>${u.email || ""}</td>
        <td class="td-actions">
          <div class="row">
            <button class="btn btn--primary editBtn" data-uid="${u.uid}">Edit</button>
            <button class="btn btn--danger delBtn" data-uid="${u.uid}">Delete</button>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });

    // edit handlers (self-only by default)
    document.querySelectorAll(".editBtn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const uid = btn.getAttribute("data-uid");
        const row = rowsCache.find(r => r.uid === uid);
        if (!row) return;

        const canEditSelfOnly = true; // flip to false if you add admin rules
        if (canEditSelfOnly && currentUser && currentUser.uid !== uid) {
          alert("You can only edit your own profile.");
          return;
        }

        editUid.value = uid;
        editFullname.value = row.fullname || "";
        editEmail.value = row.email || "";
        openModal();
      });
    });

    // delete handlers (self-only by default)
    document.querySelectorAll(".delBtn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const uid = btn.getAttribute("data-uid");
        const row = rowsCache.find(r => r.uid === uid);
        if (!row) return;

        const canDeleteSelfOnly = true; // flip to false if you add admin rules
        if (canDeleteSelfOnly && currentUser && currentUser.uid !== uid) {
          alert("You can only delete your own profile.");
          return;
        }

        if (!confirm(`Delete user "${row.fullname || row.email}"? This cannot be undone.`)) return;

        try {
          await deleteDoc(doc(db, "users", uid));

          // if user deleted themselves, sign out
          if (currentUser && currentUser.uid === uid) {
            await signOut(auth);
            alert("Your profile was deleted. Signing out…");
            window.location.href = "/login";
            return;
          }

          await loadUsers();
        } catch (err) {
          console.error("[DASHBOARD] deleteDoc error:", err);
          tableError.textContent = err.message || String(err);
        }
      });
    });

  } catch (err) {
    console.error("[DASHBOARD] loadUsers error:", err);
    tableError.textContent = err.message || String(err);
    tbody.innerHTML = `<tr><td colspan="3">—</td></tr>`;
  }
}

// save edits (fullname+email only)
if (editForm) {
  editForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    editError.textContent = "";
    try {
      const uid = editUid.value;
      const newFullname = editFullname.value.trim();
      const newEmail = editEmail.value.trim();

      // 1) update Firestore
      await updateDoc(doc(db, "users", uid), {
        fullname: newFullname,
        email: newEmail,
        updatedAt: serverTimestamp()
      });

      // 2) if editing self and email changed, try update Auth email
      if (currentUser && currentUser.uid === uid && currentUser.email !== newEmail) {
        try {
          await updateEmail(currentUser, newEmail);
        } catch (err) {
          // Common: auth/requires-recent-login
          console.warn("[DASHBOARD] updateEmail warning:", err);
          editError.textContent = (err && err.message) || "Could not update Auth email (you may need to log in again).";
        }
      }

      closeModal();
      await loadUsers();
    } catch (e) {
      console.error("[DASHBOARD] updateDoc error:", e);
      editError.textContent = e.message;
    }
  });
}

// bootstrap
onAuthStateChanged(auth, async (user) => {
  if (!user) return;
  currentUser = user;
  await ensureUserDoc(user);
  await loadUsers();
});
