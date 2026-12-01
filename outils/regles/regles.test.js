// Règles Firestore d'Écho vérifiées sur l'émulateur.
// Le créateur est remplacé par une adresse de test (createur@exemple.fr) : la vraie n'apparaît nulle part.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { test, before, after, beforeEach } from "node:test";
import { initializeTestEnvironment, assertSucceeds, assertFails } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, deleteDoc, updateDoc, collection, getDocs, runTransaction, increment, query, where, orderBy, limit } from "firebase/firestore";

const VRAIE = "57378B5025ACC53A88C2E8C0D9139EFD6D72D1D1A728136A34D7195D6C0B12BF";
const TEST = createHash("sha256").update("createur@exemple.fr").digest("hex").toUpperCase();

let env;
before(async () => {
  const regles = readFileSync(new URL("../../firestore.rules", import.meta.url), "utf8");
  if (!regles.includes(VRAIE)) throw new Error("Empreinte du créateur introuvable dans firestore.rules");
  env = await initializeTestEnvironment({
    projectId: "demo-echo",
    firestore: { rules: regles.replace(VRAIE, TEST), host: "127.0.0.1", port: 8080 },
  });
});
after(async () => { await env?.cleanup(); });
beforeEach(async () => { await env.clearFirestore(); });

const compte = (uid, email, verifie = true) =>
  env.authenticatedContext(uid, { email, email_verified: verifie }).firestore();
const createur = () => compte("u-createur", "Createur@Exemple.fr");
const ami = () => compte("u-ami", "Pre.Nom@gmail.com");
const autre = () => compte("u-autre", "autre@exemple.fr");
const fiche = (db, id) => doc(db, "offerts", id);
const preparer = (id, donnees = { ajout: 1 }) =>
  env.withSecurityRulesDisabled((c) => setDoc(fiche(c.firestore(), id), donnees));

test("le créateur offre, voit la liste et retire", async () => {
  await assertSucceeds(setDoc(fiche(createur(), "prenom@gmail.com"), { ajout: Date.now(), adresse: "pre.nom@gmail.com" }));
  await assertSucceeds(setDoc(fiche(createur(), "jean.dupont@orange.fr"), { ajout: Date.now() }));
  const liste = await assertSucceeds(getDocs(collection(createur(), "offerts")));
  if (liste.size !== 2) throw new Error(`2 fiches attendues, ${liste.size} trouvées`);
  await assertSucceeds(deleteDoc(fiche(createur(), "prenom@gmail.com")));
});

test("chacun ne lit que sa propre fiche (Gmail : points et majuscules ignorés)", async () => {
  await preparer("prenom@gmail.com");
  const s = await assertSucceeds(getDoc(fiche(ami(), "prenom@gmail.com")));
  if (!s.exists()) throw new Error("la fiche de l'ami devrait exister");
  await assertSucceeds(getDoc(fiche(compte("u-g", "pre.nom@googlemail.com"), "prenom@gmail.com")));
  await assertSucceeds(getDoc(fiche(autre(), "autre@exemple.fr"))); // pas de fiche : réponse « rien d'offert »
  await assertFails(getDoc(fiche(autre(), "prenom@gmail.com")));
  await assertFails(getDocs(collection(ami(), "offerts")));
  await assertFails(getDoc(fiche(compte("u-nv", "prenom@gmail.com", false), "prenom@gmail.com")));
  await assertFails(getDoc(fiche(env.unauthenticatedContext().firestore(), "prenom@gmail.com")));
});

test("personne d'autre ne peut s'offrir Écho+ ni le retirer", async () => {
  await assertFails(setDoc(fiche(ami(), "prenom@gmail.com"), { ajout: 1 }));
  await assertFails(setDoc(fiche(autre(), "autre@exemple.fr"), { ajout: 1 }));
  await assertFails(setDoc(fiche(compte("u-faux", "createur@exemple.fr", false), "x@exemple.fr"), { ajout: 1 }));
  await preparer("prenom@gmail.com");
  await assertFails(deleteDoc(fiche(ami(), "prenom@gmail.com")));
  await assertFails(setDoc(doc(ami(), "utilisateurs/u-ami/droits/premium"), { actif: true }));
});

test("fiches mal formées refusées, même pour le créateur", async () => {
  await assertFails(setDoc(fiche(createur(), "Majuscules@Exemple.fr"), { ajout: 1 }));
  await assertFails(setDoc(fiche(createur(), "pasuneadresse"), { ajout: 1 }));
  await assertFails(setDoc(fiche(createur(), "x@exemple.fr"), { ajout: 1, actif: true }));
  await assertFails(setDoc(fiche(createur(), "x@exemple.fr"), { ajout: "hier" }));
});

test("données synchronisées : chacun les siennes", async () => {
  await assertSucceeds(setDoc(doc(ami(), "utilisateurs/u-ami/donnees/principal"), { maj: 1 }));
  await assertSucceeds(getDoc(doc(ami(), "utilisateurs/u-ami/donnees/principal")));
  await assertFails(getDoc(doc(autre(), "utilisateurs/u-ami/donnees/principal")));
  await assertFails(setDoc(doc(autre(), "utilisateurs/u-ami/donnees/principal"), { maj: 2 }));
  await assertFails(getDoc(doc(ami(), "ailleurs/x")));
});

// ───── Ambiances : une voix par compte ─────
const el = (db, amb = "sommeil", cle = "abc") => doc(db, "ambiances", amb, "elements", cle);
const voteDe = (db, uid, amb = "sommeil", cle = "abc") => doc(db, "ambiances", amb, "elements", cle, "votes", uid);
const fiche0 = { type: "podcast", nom: "Les Grosses Têtes", image: null, ref: "https://exemple.fr/flux.xml", ajouts: 1, ecoutes: 0 };
const compteur = { ajout: "ajouts", ecoute: "ecoutes", signale: "signalements" };
async function voter(db, uid, champ, amb = "sommeil", fiche = fiche0) {
  await runTransaction(db, async (tx) => {
    const v = await tx.get(voteDe(db, uid, amb));
    if (v.exists() && v.data()[champ]) return;
    const e = await tx.get(el(db, amb));
    if (!e.exists()) tx.set(el(db, amb), fiche);
    else tx.update(el(db, amb), compteur[champ], increment(1));
    tx.set(voteDe(db, uid, amb), { [champ]: true }, { merge: true });
  });
}

test("ambiances : rangé et écouté comptent une fois par personne", async () => {
  await assertSucceeds(voter(ami(), "u-ami", "ajout"));
  await assertSucceeds(voter(autre(), "u-autre", "ajout"));
  await assertSucceeds(voter(ami(), "u-ami", "ecoute"));
  const s = await getDoc(el(env.unauthenticatedContext().firestore()));
  if (s.data().ajouts !== 2 || s.data().ecoutes !== 1) throw new Error(JSON.stringify(s.data()));
  // Deuxième voix du même compte : refusée
  await assertFails(setDoc(el(ami()), { ajouts: 3 }, { merge: true }));
  const dba = ami();
  await assertFails(runTransaction(dba, async (tx) => {
    tx.update(el(dba), "ajouts", increment(1));
    tx.set(voteDe(dba, "u-ami"), { ajout: true }, { merge: true });
  }));
  // Sans fiche de vote, ou de +5 d'un coup : refusé
  await assertFails(setDoc(el(autre()), { ecoutes: 2 }, { merge: true }));
  const dbx = compte("u-x", "x@exemple.fr");
  await assertFails(runTransaction(dbx, async (tx) => {
    tx.update(el(dbx), "ajouts", increment(5));
    tx.set(voteDe(dbx, "u-x"), { ajout: true });
  }));
  // Lecture publique et requête des suggestions
  const db0 = env.unauthenticatedContext().firestore();
  await assertSucceeds(getDocs(query(collection(db0, "ambiances", "sommeil", "elements"), where("ajouts", ">=", 1), orderBy("ajouts", "desc"), limit(40))));
  // Votes des autres : illisibles ; ambiance inconnue : refusée
  await assertFails(getDoc(voteDe(autre(), "u-ami")));
  await assertFails(voter(ami(), "u-ami", "ajout", "Pas Valide!"));
  await assertSucceeds(voter(ami(), "u-ami", "ajout", "reggae"));
  await assertFails(setDoc(voteDe(ami(), "u-ami"), { ajout: false }));
});

test("ambiances : signalement, modération par le créateur, effacement de ses voix", async () => {
  await assertSucceeds(voter(ami(), "u-ami", "ajout"));
  // Signaler : une fois par personne
  await assertSucceeds(voter(autre(), "u-autre", "signale"));
  const dbo = autre();
  await assertFails(runTransaction(dbo, async (tx) => {
    tx.update(el(dbo), "signalements", increment(1));
    tx.set(voteDe(dbo, "u-autre"), { signale: true }, { merge: true });
  }));
  // Masquer : réservé au créateur
  await assertFails(updateDoc(el(ami()), { masque: true }));
  await assertSucceeds(updateDoc(el(createur()), { masque: true }));
  await assertFails(updateDoc(el(createur()), { masque: true, ajouts: 50 }));
  // Chacun efface ses propres voix, pas celles des autres
  await assertSucceeds(deleteDoc(voteDe(ami(), "u-ami")));
  await assertFails(deleteDoc(voteDe(ami(), "u-autre")));
});

test("ambiances : adresses et images vérifiées", async () => {
  await assertFails(voter(ami(), "u-ami", "ajout", "detente", { ...fiche0, ref: "javascript:alert(1)" }));
  await assertFails(voter(ami(), "u-ami", "ajout", "detente", { ...fiche0, image: "http://exemple.fr/x.jpg" }));
  await assertFails(voter(ami(), "u-ami", "ajout", "detente", { ...fiche0, nom: "" }));
  await assertSucceeds(voter(ami(), "u-ami", "ajout", "detente", { ...fiche0, type: "radio", ref: "catalogue:fip", image: "https://exemple.fr/x.jpg" }));
});

test("données synchronisées : seulement les rubriques connues", async () => {
  await assertSucceeds(setDoc(doc(ami(), "utilisateurs/u-ami/donnees/principal"),
    { maj: 1, radios: "[]", podcasts: "[]", favoris: "[]", positions: "{}", theme: "{}", android: "{}" }));
  await assertFails(setDoc(doc(ami(), "utilisateurs/u-ami/donnees/principal"), { maj: 2, nimportequoi: "x" }, { merge: true }));
  await assertSucceeds(deleteDoc(doc(ami(), "utilisateurs/u-ami/donnees/principal")));
});
