// Règles Firestore d'Écho vérifiées sur l'émulateur.
// Le créateur est remplacé par une adresse de test (createur@exemple.fr) : la vraie n'apparaît nulle part.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { test, before, after, beforeEach } from "node:test";
import { initializeTestEnvironment, assertSucceeds, assertFails } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, deleteDoc, collection, getDocs } from "firebase/firestore";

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
