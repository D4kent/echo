// Écho — compte Google : connexion et synchronisation avec l'appli Android (même format de données).
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, deleteUser, reauthenticateWithPopup } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, deleteDoc, collection, onSnapshot } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const app = initializeApp({
  apiKey: "AIzaSyCb-WHFKhLwJsq4TLmu0LekJMrOjlAEG3A",
  authDomain: "radio-francis.firebaseapp.com",
  projectId: "radio-francis",
  storageBucket: "radio-francis.firebasestorage.app",
  messagingSenderId: "676555883283",
  appId: "1:676555883283:web:6ce5a7408bc949480b90e6",
});
const auth = getAuth(app);
const db = getFirestore(app);
const E = window.echo; // fonctions exposées par app.js

let ecoute = null, ecouteDroits = null, envoi = null, application = false, distantBrut = {};
const document_ = (uid) => doc(db, "utilisateurs", uid, "donnees", "principal");

// ───── Écho+ : acheté (statut écrit par le serveur) ou offert par le créateur ─────
// Même forme d'adresse que l'appli Android et les règles Firestore : minuscules ; Gmail sans les points.
const EMPREINTE_CREATEUR = "57378B5025ACC53A88C2E8C0D9139EFD6D72D1D1A728136A34D7195D6C0B12BF";
const normaliser = (a) => {
  const e = String(a || "").trim().toLowerCase(), i = e.lastIndexOf("@");
  if (i <= 0) return e;
  const dom = e.slice(i + 1);
  return dom === "gmail.com" || dom === "googlemail.com" ? e.slice(0, i).replaceAll(".", "") + "@gmail.com" : e;
};
async function empreinte(t) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
}
let achete = false, offert = false, createur = false, ecouteOffert = null, ecouteListe = null;
function majPremium() {
  // Le créateur a toujours Écho+ ; sinon acheté (écrit par le serveur) ou offert
  window.echoPremium = achete || offert || createur;
  E.statutPlus?.({ achete: achete || createur, offert });
}
function suivreOffert(email) {
  ecouteOffert?.(); ecouteOffert = null;
  const a = normaliser(email);
  if (!a) { offert = false; majPremium(); return; }
  ecouteOffert = onSnapshot(doc(db, "offerts", a), (s) => {
    if (s.metadata.fromCache && !s.exists()) return;
    offert = s.exists(); majPremium();
  }, (e) => console.warn(e));
}
const texteErreur = (e) => e?.code === "permission-denied"
  ? "Refusé par le serveur : les règles Firestore d'Écho doivent être publiées dans la console Firebase."
  : "Impossible pour le moment : vérifie la connexion.";
// Réservé au créateur : les règles Firestore refusent ces opérations à tout autre compte.
window.echoOffres = {
  suivre(liste, erreur) {
    ecouteListe?.();
    ecouteListe = onSnapshot(collection(db, "offerts"), (s) => liste(s.docs
      .map((d) => ({ cle: d.id, adresse: d.data().adresse || d.id }))
      .sort((x, y) => x.adresse.localeCompare(y.adresse))), (e) => erreur(texteErreur(e)));
    return () => { ecouteListe?.(); ecouteListe = null; };
  },
  async offrir(adresse) {
    const a = String(adresse).trim().toLowerCase();
    await setDoc(doc(db, "offerts", normaliser(a)), { ajout: Date.now(), adresse: a });
  },
  async retirer(cle) { await deleteDoc(doc(db, "offerts", cle)); },
  texteErreur,
};

// ───── Conversion vers / depuis le format partagé ─────
function metaVersTexte(s) {
  if (s.metaTexte) return s.metaTexte;
  const m = s.meta || {};
  if (m.rf) return `rf:${m.rf}:0`;
  if (m.nova) return `nova:${m.nova}`;
  if (m.nrj) return `nrj:${m.nrj}`;
  return "icy";
}
function texteVersMeta(t) {
  const p = String(t || "").split(":");
  if (p[0] === "rf") return { rf: +p[1] || 7 };
  if (p[0] === "nova") return { nova: p[1] };
  if (p[0] === "nrj") return { nrj: +p[1] };
  return null;
}
function exporter() {
  const d = E.donnees();
  const radios = d.radios.map((s) => {
    const integree = E.catalogue.some((c) => c.id === s.id);
    return { id: s.id, nom: s.nom, slogan: s.slogan || "", couleur: s.couleur, flux: s.flux, meta: metaVersTexte(s), integree,
      ...(s.logo && /^https?:/.test(s.logo) ? { logoUrl: s.logo } : {}) };
  });
  const positions = {};
  Object.entries(d.positions).forEach(([a, p]) => {
    positions[a] = p.tot && p.pos / p.tot > 0.95 ? { fini: true } : { pos: p.pos };
  });
  return {
    maj: d.maj || Date.now(),
    radios: JSON.stringify(radios),
    podcasts: JSON.stringify(d.podcasts.map((p) => ({ feed: p.feed, titre: p.titre, auteur: p.auteur || "", image: p.image || "" }))),
    positions: JSON.stringify(positions),
    theme: JSON.stringify(d.theme),
    // Données que seul le téléphone utilise : renvoyées telles quelles
    ...(distantBrut.favoris ? { favoris: distantBrut.favoris } : {}),
    ...(distantBrut.android ? { android: distantBrut.android } : {}),
  };
}
async function importer(d) {
  distantBrut = { favoris: d.favoris, android: d.android };
  const radios = JSON.parse(d.radios || "[]").map((r) => {
    const c = E.catalogue.find((x) => x.id === r.id);
    if (r.integree && c) return { ...c, perso: true };
    return { id: r.id, nom: r.nom, slogan: r.slogan || "", couleur: r.couleur || "#E1017A", flux: r.flux || [],
      metaTexte: r.meta, meta: texteVersMeta(r.meta), logo: r.logoUrl || null, perso: true };
  }).filter((s) => s.flux.length);
  const anciens = E.donnees().podcasts;
  const podcasts = JSON.parse(d.podcasts || "[]").map((p) => ({ ...anciens.find((a) => a.feed === p.feed), ...p, image: p.image || null }));
  const positions = {};
  Object.entries(JSON.parse(d.positions || "{}")).forEach(([a, p]) => {
    positions[a] = p.fini ? { pos: 1, tot: 1 } : { pos: p.pos || 0, tot: 0 };
  });
  application = true;
  await E.appliquer({ radios, podcasts, positions, theme: d.theme ? JSON.parse(d.theme) : null, maj: d.maj || Date.now() });
  application = false;
}

// ───── Synchronisation ─────
async function demarrer(uid) {
  E.etatCompte("Synchronisation…");
  try {
    const s = await getDoc(document_(uid));
    if (!s.exists()) await setDoc(document_(uid), exporter());
    else if (localStorage.getItem("syncCompte") !== uid) {
      // Premier passage de ce navigateur sur ce compte : on FUSIONNE (rien n'est perdu d'un côté ni de l'autre)
      const fus = fusionner(exporter(), s.data());
      await importer({ ...fus, maj: Date.now() });
      await setDoc(document_(uid), sansListesVides(exporter(), s.data()), { merge: true });
    }
    else await importer(s.data()); // ensuite, ce qui est dans le compte l'emporte
    try { localStorage.setItem("syncCompte", uid); } catch {}
    E.etatCompte("");
  } catch (e) { console.warn(e); E.etatCompte("Synchronisation impossible : " + (e.code || e.message)); }
  ecoute?.();
  ecoute = onSnapshot(document_(uid), (s) => {
    if (!s.exists() || s.metadata.hasPendingWrites) return;
    const d = s.data();
    if ((d.maj || 0) > (E.donnees().maj || 0)) importer(d);
  });
  // Statut Écho+ acheté : document en lecture seule, écrit uniquement par le serveur (jamais par le navigateur)
  ecouteDroits?.();
  ecouteDroits = onSnapshot(doc(db, "utilisateurs", uid, "droits", "premium"), (s) => {
    achete = s.exists() && s.data().actif === true; majPremium();
  }, (e) => { console.warn(e); achete = false; majPremium(); });
  suivreOffert(auth.currentUser?.email);
}
// Réunit deux jeux de données : l'ordre du compte d'abord, puis ce qui n'existe qu'ici
function fusionner(local, distant) {
  const r = { ...distant };
  const union = (cle, id) => {
    const a = JSON.parse(distant[cle] || "[]"), b = JSON.parse(local[cle] || "[]");
    const vus = new Set(a.map((x) => x[id]));
    b.forEach((x) => { if (!vus.has(x[id])) { vus.add(x[id]); a.push(x); } });
    r[cle] = JSON.stringify(a);
  };
  union("radios", "id"); union("podcasts", "feed");
  return r;
}
// Garde-fou : une liste vide ici n'écrase jamais une liste pleine du compte
function sansListesVides(d, distant) {
  const r = { ...d };
  ["podcasts", "favoris"].forEach((k) => {
    const ici = JSON.parse(r[k] || "[]"), la = JSON.parse((distant && distant[k]) || "[]");
    if (!ici.length && la.length) delete r[k];
  });
  return r;
}
function changementLocal() {
  if (application || !auth.currentUser) return;
  clearTimeout(envoi);
  envoi = setTimeout(async () => {
    try {
      const uid = auth.currentUser.uid, s = await getDoc(document_(uid));
      await setDoc(document_(uid), sansListesVides(exporter(), s.exists() ? s.data() : null), { merge: true });
    } catch (e) { console.warn(e); }
  }, 2500);
}

onAuthStateChanged(auth, async (u) => {
  createur = !!u?.email && (await empreinte(normaliser(u.email)).catch(() => "")) === EMPREINTE_CREATEUR;
  E.compte(u ? { nom: u.displayName, email: u.email, photo: u.photoURL, createur } : null);
  majPremium();
  if (u) demarrer(u.uid);
  else {
    ecoute?.(); ecoute = null; ecouteDroits?.(); ecouteDroits = null;
    ecouteOffert?.(); ecouteOffert = null; ecouteListe?.(); ecouteListe = null;
    achete = false; offert = false; createur = false; majPremium();
  }
});

window.connecterGoogle = async () => {
  try { await signInWithPopup(auth, new GoogleAuthProvider()); }
  catch (e) { if (e.code !== "auth/popup-closed-by-user") E.etatCompte("Connexion impossible : " + (e.code || e.message)); }
};
window.deconnecterGoogle = () => signOut(auth);
// Suppression du compte depuis la version bureau (exigée par Google Play : une voie web pour effacer ses données)
window.supprimerCompteGoogle = async () => {
  const u = auth.currentUser;
  if (!u) return;
  E.etatCompte("Suppression du compte…");
  try {
    ecoute?.(); ecoute = null;
    await deleteDoc(document_(u.uid));
    try { await deleteUser(u); }
    catch (e) {
      // Connexion trop ancienne : Google redemande le compte, puis on termine
      if (e.code !== "auth/requires-recent-login") throw e;
      await reauthenticateWithPopup(u, new GoogleAuthProvider());
      await deleteUser(u);
    }
    E.etatCompte("");
  } catch (e) { console.warn(e); E.etatCompte("Suppression impossible : " + (e.code || e.message)); }
};
window.changementLocal = changementLocal;

// Sauvegarde dans un fichier (même format que l'appli Android : on peut passer de l'un à l'autre)
window.exporterSauvegarde = () => {
  const d = { ...exporter(), format: "echo-sauvegarde-1", date: Date.now() };
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: "application/json" }));
  a.download = "echo-sauvegarde-" + new Date().toISOString().slice(0, 10) + ".json";
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
window.restaurerSauvegarde = async (texte) => {
  const d = JSON.parse(texte);
  if (!d.radios && !d.podcasts) throw new Error("Ce fichier n'est pas une sauvegarde d'Écho");
  const norm = {};
  Object.entries(d).forEach(([k, v]) => { norm[k] = typeof v === "string" || k === "maj" ? v : JSON.stringify(v); });
  await importer({ ...norm, maj: Date.now() });
  try { localStorage.setItem("maj", String(Date.now())); } catch {}
  if (auth.currentUser) await setDoc(document_(auth.currentUser.uid), exporter(), { merge: true });
};
