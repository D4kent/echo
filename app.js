"use strict";
/* Écho — radios & podcasts, version ordinateur (appli web installable depuis Chrome). */

// ───────────────────────── Données ─────────────────────────
const RF = "https://stream.radiofrance.fr";
// Radios connues : quand on en ajoute une, on reprend son flux officiel, son logo et ses titres
const CATALOGUE = [
  { id: "couleur3", nom: "Couleur 3", slogan: "RTS · Lausanne", couleur: "#FF78CD", sombre: true, logo: "logos/logo_couleur3.png",
    flux: ["https://stream.srg-ssr.ch/m/couleur3/mp3_128"], meta: null },
  { id: "meuh", nom: "Radio Meuh", slogan: "La Clusaz", couleur: "#F2EFE8", sombre: true, logo: "logos/logo_meuh.png",
    flux: ["https://radiomeuh.ice.infomaniak.ch/radiomeuh-128.mp3"], meta: null },
  { id: "fip", nom: "FIP", slogan: "La radio éclectique", couleur: "#E1017A", logo: "logos/logo_fip.png",
    flux: [`${RF}/fip/fip_hifi.m3u8`, `${RF}/fip/fip_midfi.mp3`], meta: { rf: 7 } },
  { id: "fippop", nom: "FIP Pop", slogan: "Webradio FIP", couleur: "#017A93", logo: "logos/logo_fippop.png",
    flux: [`${RF}/fippop/fippop_hifi.m3u8`], meta: { rf: 78 } },
  { id: "fipjazz", nom: "FIP Jazz", slogan: "Webradio FIP", couleur: "#00475A", logo: "logos/logo_fipjazz.png",
    flux: [`${RF}/fipjazz/fipjazz_hifi.m3u8`], meta: { rf: 65 } },
  { id: "fipcultes", nom: "FIP Cultes", slogan: "Webradio FIP", couleur: "#0B2B3C", logo: "logos/logo_fipcultes.png",
    flux: [`${RF}/fipcultes/fipcultes_hifi.m3u8`], meta: { rf: 709 } },
  { id: "nova", nom: "Radio Nova", slogan: "Le grand mix", couleur: "#000000", logo: "logos/logo_nova.png",
    flux: ["https://novazz.ice.infomaniak.ch/novazz-128.mp3"], meta: { nova: "radio-nova" } },
  { id: "nostalgie", nom: "Nostalgie", slogan: "Les plus grands tubes", couleur: "#1B4093", logo: "logos/logo_nostalgie.png",
    flux: ["https://streaming.nrjaudio.fm/oug7girb92oc"], meta: { nrj: 197 } },
];

const THEMES_PODCASTS = [
  ["Tendances", null], ["Humour", 1303], ["Actualités", 1489], ["Société & culture", 1324], ["Histoire", 1487],
  ["True crime", 1488], ["Musique", 1310], ["Fiction", 1483], ["Sciences", 1533], ["Éducation", 1304],
  ["Santé & bien-être", 1512], ["Business", 1321], ["Technologie", 1318], ["Jeux vidéo", 1509], ["Sport", 1545], ["Arts", 1301],
  ["Cinéma & séries", 1309], ["Loisirs", 1502], ["Enfants & famille", 1305],
];

const MODES = [
  // Mêmes thèmes que l'appli Android : Sombre (noir) et Clair
  { id: "sombre", nom: "Sombre", fond: "#000000", carte: "#121212", texte: "#FFFFFF", doux: "#AAAAAA" },
  { id: "clair", nom: "Clair", fond: "#F7F3F5", carte: "#FFFFFF", texte: "#1A1418", doux: "#6E6470" },
];
const COULEURS = [
  { id: "rose", nom: "Rose orangé", a1: "#FF2D8A", a2: "#FF9A2E" },
  { id: "ocean", nom: "Océan", a1: "#00B4D8", a2: "#3A86FF" },
  { id: "menthe", nom: "Menthe", a1: "#14C98A", a2: "#9ED93A" },
  { id: "neon", nom: "Violet néon", a1: "#9D4EDD", a2: "#FF4FD8" },
  { id: "soleil", nom: "Coucher de soleil", a1: "#FF5E3A", a2: "#FFB627" },
  { id: "cerise", nom: "Cerise", a1: "#E0115F", a2: "#FF6B6B" },
  { id: "lagon", nom: "Lagon", a1: "#00C2A8", a2: "#00A3FF" },
  { id: "irise", nom: "Irisé", a1: "#E0218A", a2: "#1FB8B0" },
];

// ───────────────────────── Outils ─────────────────────────
const $ = (s) => document.querySelector(s);
const lire = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const PARTAGES = ["radiosPerso", "podcasts", "positions", "theme"];
const ecrire = (k, v) => {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch {}
  // Données du compte : on note l'heure du changement et on prévient la synchronisation
  if (PARTAGES.includes(k)) { try { localStorage.setItem("maj", String(Date.now())); } catch {} window.changementLocal?.(); }
};
const echap = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const temps = (s) => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")}` : `${m}:${String(x).padStart(2, "0")}`; };
const propre = (t) => { t = String(t || "").replace(/\s+/g, " ").trim();
  const l = t.replace(/[^A-Za-zÀ-ÿ]/g, ""); if (l && l === l.toUpperCase() && l.length > 3) t = t.toLowerCase().replace(/(^|[\s(\-'"])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()); return t; };
const cleNom = (n) => String(n || "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]/g, "");
const melange = (a, b, k) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const x = p(a), y = p(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, "0")).join(""); };

let nJsonp = 0;
function jsonp(url, param = "callback") {
  return new Promise((ok, ko) => {
    const nom = "__rf" + (++nJsonp);
    const s = document.createElement("script");
    const fin = () => { delete window[nom]; s.remove(); };
    const minuterie = setTimeout(() => { fin(); ko(new Error("délai")); }, 15000);
    window[nom] = (d) => { clearTimeout(minuterie); fin(); ok(d); };
    s.onerror = () => { clearTimeout(minuterie); fin(); ko(new Error("réseau")); };
    s.src = url + (url.includes("?") ? "&" : "?") + param + "=" + nom;
    document.head.appendChild(s);
  });
}
async function json(url, ms = 12000) {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(url, { signal: c.signal }); if (!r.ok) throw new Error(r.status); return await r.json(); }
  finally { clearTimeout(t); }
}

// ───────────────────────── Thème ─────────────────────────
let theme = lire("theme", { mode: "sombre", couleur: "rose" });
function appliquerTheme() {
  if (theme.mode === "noir") theme.mode = "sombre";
  const m = MODES.find((x) => x.id === theme.mode) || MODES[0];
  const c = COULEURS.find((x) => x.id === theme.couleur) || COULEURS[0];
  const r = document.documentElement.style;
  r.setProperty("--fond", m.fond); r.setProperty("--carte", m.carte); r.setProperty("--texte", m.texte); r.setProperty("--doux", m.doux);
  r.setProperty("--a1", c.a1); r.setProperty("--a2", c.a2);
  if (c.id === "irise") r.setProperty("--degrade", "linear-gradient(120deg,#FF1F3D,#E0218A 30%,#8B2FD8 55%,#1FB8B0 78%,#FF7A59)");
  else r.removeProperty("--degrade");
  document.documentElement.classList.toggle("clair", m.id === "clair");
  document.querySelector('meta[name="theme-color"]').content = m.fond;
  ecrire("theme", theme);
  majLecteur();
}
// ───────────────────────── Affichage (taille, pochettes, mode voiture) ─────────────────────────
let affichage = lire("affichage", { texte: 1, tuiles: 1, voiture: false });
const TAILLES_TEXTE = [0.9, 1, 1.15, 1.3];
const TAILLES_TUILE = [150, 170, 210, 260];
function appliquerAffichage() {
  affichage.texte = Math.min(3, Math.max(0, affichage.texte | 0));
  affichage.tuiles = Math.min(3, Math.max(0, affichage.tuiles | 0));
  const r = document.documentElement.style;
  r.setProperty("--echelle", TAILLES_TEXTE[affichage.texte]);
  r.setProperty("--tuile-min", TAILLES_TUILE[affichage.tuiles] + "px");
  document.body.classList.toggle("voiture", affichage.voiture === true);
  ecrire("affichage", affichage);
}
appliquerAffichage();
function afficherOptions() {
  afficherEgaliseur();
  $("#choix-taille").innerHTML = ["Petit", "Normal", "Grand", "Très grand"].map((n, i) =>
    `<button data-affichage="texte:${i}" class="${i === affichage.texte ? "actif" : ""}">${n}</button>`).join("");
  $("#choix-tuiles").innerHTML = ["Serré", "Normal", "Large", "Très large"].map((n, i) =>
    `<button data-affichage="tuiles:${i}" class="${i === affichage.tuiles ? "actif" : ""}">${n}</button>`).join("");
  $("#choix-voiture").innerHTML = `<button data-affichage="voiture:${affichage.voiture ? 0 : 1}" class="${affichage.voiture ? "actif" : ""}">${affichage.voiture ? "Désactiver le mode voiture" : "Activer le mode voiture"}</button>`;
  $("#choix-modes").innerHTML = MODES.map((m) => `<button data-mode="${m.id}" class="${m.id === theme.mode ? "actif" : ""}">
    <span class="carre" style="background:${m.fond};box-shadow:inset 0 -18px 0 ${m.carte}"></span>${m.nom}</button>`).join("");
  $("#choix-couleurs").innerHTML = COULEURS.map((c) => `<button data-couleur="${c.id}" class="${c.id === theme.couleur ? "actif" : ""}">
    <span class="rond" style="background:linear-gradient(135deg,${c.a1},${c.a2})"></span>${c.nom}</button>`).join("");
}
$("#panneau-options").addEventListener("click", (e) => {
  const a = e.target.closest("button[data-affichage]");
  if (a) {
    const [cle, val] = a.dataset.affichage.split(":");
    affichage[cle] = cle === "voiture" ? val === "1" : Number(val);
    appliquerAffichage(); afficherOptions(); return;
  }
  const b = e.target.closest("button[data-mode],button[data-couleur]"); if (!b) return;
  if (b.dataset.mode) theme.mode = b.dataset.mode; else theme.couleur = b.dataset.couleur;
  appliquerTheme(); afficherOptions();
});

// ───────────────────────── Onglets / pages ─────────────────────────
let page = 0;
function allerPage(p) {
  page = p;
  document.querySelectorAll("#onglets button").forEach((b, i) => b.classList.toggle("actif", i === p));
  const b = document.querySelectorAll("#onglets button")[p];
  const g = $("#goutte"); g.style.left = b.offsetLeft + "px"; g.style.width = b.offsetWidth + "px";
  g.animate([{ transform: "scaleY(1)" }, { transform: "scaleY(.82) scaleX(1.08)" }, { transform: "scaleY(1)" }], { duration: 450 });
  document.querySelectorAll(".page").forEach((el, i) => { el.style.transform = `translateX(${-100 * p}%)`; el.classList.toggle("actif", i === p); });
  // Titre qui se transforme lettre par lettre
  const mot = p === 0 ? "adios" : "odcasts";
  $("#titre .lettre1").textContent = p === 0 ? "R" : "P";
  $("#titre-reste").innerHTML = [...mot].map((l, i) => `<span style="animation-delay:${i * 40}ms">${l}</span>`).join("");
}
document.querySelectorAll("#onglets button").forEach((b) => b.addEventListener("click", () => allerPage(+b.dataset.page)));
document.addEventListener("keydown", (e) => {
  if (e.target.tagName === "INPUT") return;
  if (e.key === "ArrowRight") allerPage(1); if (e.key === "ArrowLeft") allerPage(0);
  if (e.key === " ") { e.preventDefault(); basculerLecture(); }
});

// ───────────────────────── Radios ─────────────────────────
let perso = lire("radiosPerso", []);
const toutes = () => perso;
const titres = {}; // id → {titre, artiste, pochette}

// ───── Logos vérifiés : on essaie plusieurs images et on garde la première qui est nette ─────
function candidatsLogo(nom, logo, flux) {
  const l = [];
  const fw = fipWeb(nom); if (fw) l.push(`logos/logo_${fw}.png`);
  if (logo) l.push(logo);
  if (annuaire) {
    const c = cleNom(nom);
    annuaire.filter((r) => r.favicon && (r.cle === c || (flux && flux.includes(r.url_resolved))))
      .sort((a, b) => b.clickcount - a.clickcount).forEach((r) => l.push(r.favicon));
  }
  return [...new Set(l.filter((u) => /^(https?:|logos\/)/.test(u)))].slice(0, 8);
}
// Logos déjà validés (une fois trouvés, ils s'affichent tout de suite aux chargements suivants)
const logosOk = lire("logosOk", {});
function imgLogo(classe, nom, liste, idRadio = "") {
  const ini = echap((nom || "?")[0]);
  const ok = idRadio && !String(liste[0] || "").startsWith("logos/") && logosOk[idRadio];
  if (ok) liste = [ok, ...liste.filter((u) => u !== ok)];
  if (!liste.length) return `<div class="${classe === "logo" ? "initiale" : "ini"}">${ini}</div>`;
  return `<img class="${classe}${ok ? " pret" : ""}" src="${echap(liste[0])}" alt="" decoding="async" referrerpolicy="no-referrer"
    data-c="${echap(JSON.stringify(liste))}" data-i="0" data-ini="${ini}" data-radio-logo="${echap(idRadio)}">`;
}
// Couleur sûre pour un style inline : seulement #RRGGBB, sinon une couleur de repli
const couleurSure = (c, repli = "#6A1B4D") => (/^#[0-9a-fA-F]{6}$/.test(c || "") ? c : repli);
// Logos : gestion par délégation (aucun gestionnaire inline, compatible avec une CSP stricte)
document.addEventListener("load", (e) => { if (e.target instanceof HTMLImageElement && e.target.dataset.c) verifLogo(e.target); }, true);
document.addEventListener("error", (e) => { if (e.target instanceof HTMLImageElement && e.target.dataset.c) suivantLogo(e.target); }, true);
window.suivantLogo = (img) => {
  const l = JSON.parse(img.dataset.c), i = +img.dataset.i + 1;
  const id = img.dataset.radioLogo;
  if (id && logosOk[id] === l[i - 1]) { delete logosOk[id]; try { localStorage.setItem("logosOk", JSON.stringify(logosOk)); } catch {} }
  img.classList.remove("pret");
  if (i < l.length) { img.dataset.i = i; img.src = l[i]; return; }
  const d = document.createElement("div");
  d.className = img.classList.contains("logo") ? "initiale" : "ini"; d.textContent = img.dataset.ini;
  img.replaceWith(d);
};
window.verifLogo = (img) => {
  const w = img.naturalWidth, h = img.naturalHeight;
  if (w < 64 || h < 64) return suivantLogo(img); // trop petit : flou
  const r = w / h;
  img.classList.toggle("large", r < 0.85 || r > 1.18); // logo en longueur : posé sur fond clair, sans déformation
  img.classList.add("pret");
  // On retient le logo qui marche pour la prochaine fois (et pour le téléphone)
  const id = img.dataset.radioLogo;
  if (id && logosOk[id] !== img.src) { logosOk[id] = img.src; try { localStorage.setItem("logosOk", JSON.stringify(logosOk)); } catch {} }
  if (id) {
    const s = perso.find((x) => x.id === id);
    if (s && s.logo !== img.src && !String(s.logo || "").startsWith("logos/")) { s.logo = img.src; clearTimeout(window.__logos); window.__logos = setTimeout(() => ecrire("radiosPerso", perso), 1500); }
  }
};

function afficherRadios() {
  $("#radios-vide").hidden = toutes().length > 0;
  const gardes = {};
  document.querySelectorAll("#grille-radios img[data-radio-logo].pret").forEach((im) => (gardes[im.dataset.radioLogo] = im));
  $("#grille-radios").innerHTML = toutes().map((s) => {
    const t = titres[s.id];
    const c = couleurSure(s.couleur);
    const fond = `linear-gradient(160deg, ${c}, ${melange(c, "#000000", .25)})`;
    return `<div class="tuile ${s.sombre ? "sombre" : ""} ${courant?.type === "radio" && courant.id === s.id ? "en-cours" : ""}" draggable="true" data-radio="${echap(s.id)}" style="background:${fond}">
      ${imgLogo("logo", s.nom, candidatsLogo(s.nom, s.logo, s.flux), s.id)}
      <div class="etat"><div class="eq"><i></i><i></i><i></i></div></div>
      ${s.perso ? `<button class="retirer" data-retirer="${echap(s.id)}" title="Retirer" aria-label="Retirer ${echap(s.nom)}">✕</button>` : ""}
      <div class="nom">${echap(s.nom)}</div>
      <div class="t1">${echap(t ? t.titre : s.slogan)}</div>
      <div class="t2">${echap(t ? t.artiste : "")}</div>
    </div>`;
  }).join("");
  document.querySelectorAll("#grille-radios img[data-radio-logo]").forEach((im) => {
    const g = gardes[im.dataset.radioLogo]; if (g) im.replaceWith(g);
  });
  if (toutes().some((s) => !verifiees?.has(s.id))) setTimeout(() => majTuiles(), 0);
}
$("#grille-radios").addEventListener("click", (e) => {
  const r = e.target.closest("[data-retirer]");
  if (r) { e.stopPropagation(); perso = perso.filter((s) => s.id !== r.dataset.retirer); ecrire("radiosPerso", perso); afficherRadios(); return; }
  const t = e.target.closest("[data-radio]"); if (!t) return;
  const s = toutes().find((x) => x.id === t.dataset.radio);
  if (courant?.type === "radio" && courant.id === s.id && !audio.paused) arreter(); else jouerRadio(s);
});

// ───── Titre en cours ─────
// On interroge les sites des radios ; quand un site refuse les navigateurs, on passe par un relais public.
// Plusieurs relais publics : on retient, pour chaque site, le chemin qui a marché la dernière fois.
// Relais à toi (voir relais/relais.js) : mets son adresse une fois déployé. Vide = non utilisé.
const RELAIS_ECHO = "";
// Relais publics tiers : ils voient les adresses consultées. Passe à false dès que RELAIS_ECHO est renseigné.
const RELAIS_PUBLICS = true;
const RELAIS = [
  (u) => u,
  ...(RELAIS_ECHO ? [(u) => RELAIS_ECHO + "?url=" + encodeURIComponent(u)] : []),
  ...(RELAIS_PUBLICS ? [
    (u) => "https://api.allorigins.win/raw?url=" + encodeURIComponent(u),
    (u) => "https://api.codetabs.com/v1/proxy/?quest=" + encodeURIComponent(u),
    (u) => "https://corsproxy.io/?url=" + encodeURIComponent(u),
  ] : []),
];
const routeHote = {};
const memoire = {}; // réponses récentes partagées entre vignettes (ex. le fichier Nova commun)
async function lireTexte(url) {
  const m = memoire[url]; if (m && Date.now() - m.t < 4000) return m.p;
  const hote = new URL(url).host;
  const ordre = [...RELAIS.keys()]; const pref = routeHote[hote];
  if (pref != null) { ordre.splice(ordre.indexOf(pref), 1); ordre.unshift(pref); }
  const p = (async () => {
    let err;
    for (const i of ordre) {
      const c = new AbortController(); const t = setTimeout(() => c.abort(), i === 0 ? 5000 : 8000);
      try {
        const r = await fetch(RELAIS[i](url), { signal: c.signal, cache: "no-store" });
        if (!r.ok) throw new Error(r.status);
        const txt = await r.text(); routeHote[hote] = i; return txt;
      } catch (e) { err = e; } finally { clearTimeout(t); }
    }
    throw err;
  })();
  memoire[url] = { t: Date.now(), p }; p.catch(() => delete memoire[url]);
  return p;
}
const lireJson = async (url) => JSON.parse(await lireTexte(url));
const sansAccent = (x) => String(x || "").normalize("NFD").replace(/\p{M}+/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "");
function metaDe(s) {
  if (s.meta && Object.keys(s.meta).length) return s.meta;
  const p = String(s.metaTexte || "").split(":");
  if (p[0] === "rf") return { rf: +p[1] || 7 };
  if (p[0] === "nova") return { nova: p[1] };
  if (p[0] === "nrj") return { nrj: +p[1] };
  if (p[0] === "oui") return { oui: p[1] };
  if (p[0] === "lag") return { lag: [p[1], +p[2] || 1] };
  return officielParNom(s) || { icy: true };
}
// Radios ajoutées depuis l'annuaire : on reconnaît les grandes radios par leur nom ou leur flux (comme sur le téléphone)
const OUI_HOTES = {"ouifm.ice.infomaniak.ch":"2174546520932614531","ouifm3.ice.infomaniak.ch":"3134161803443976427","ouifm5.ice.infomaniak.ch":"3134161803443976526","ouifm2.ice.infomaniak.ch":"3134161803443976382","ouifmtopoftheweek.ice.infomaniak.ch":"3754485939764896014","ouifmgaragerock.ice.infomaniak.ch":"1016696403088961793","ouifmgirlsrock.ice.infomaniak.ch":"3864441174941011218","ouifmrockfrancais.ice.infomaniak.ch":"3820775684199026845","ouifmbluesnrock.ice.infomaniak.ch":"3134161803443976485","ouifmbringthenoise.ice.infomaniak.ch":"4004502594738215513","ouifmsummertime.ice.infomaniak.ch":"3652031559378160590","ouifmacoustic.ice.infomaniak.ch":"3906034555622012146","ouifmwoodstock.ice.infomaniak.ch":"3707948669989820452","ouifmlesslowsdurock.ice.infomaniak.ch":"3818508936105954443","ouifmganja.ice.infomaniak.ch":"3540892623380233022","ouifmrock60s.ice.infomaniak.ch":"3540892623380233039","ouifmrock70s.ice.infomaniak.ch":"3540892623380233057","ouifmrock80s.ice.infomaniak.ch":"3610476513821993259","ouifmrock90s.ice.infomaniak.ch":"3610476513821993340","ouifmrock2000s.ice.infomaniak.ch":"3652031559378160547","ouifmrocknfood.ice.infomaniak.ch":"3796007387461058949"};
const OFFICIELS = {
  franceinter: { rf: 1 }, franceinfo: { rf: 2 }, francemusique: { rf: 4 }, franceculture: { rf: 5 }, mouv: { rf: 6 }, fip: { rf: 7 },
  nostalgie: { nrj: 197 }, nrj: { nrj: 158 }, cheriefm: { nrj: 190 }, cherie: { nrj: 190 }, rireetchansons: { nrj: 200 }, rirechansons: { nrj: 200 },
  europe2: { lag: ["www.europe2.fr", 1] }, rfm: { lag: ["www.rfm.fr", 1] }, ouifm: { oui: "2174546520932614531" },
};
// Webradios FIP : identifiant des titres Radio France et logo fourni avec l'appli
const FIP_WEB = { fiprock: 64, fipjazz: 65, fipgroove: 66, fipmonde: 69, fipnouveautes: 70, fipreggae: 71, fipelectro: 74,
  fipmetal: 77, fippop: 78, fiphiphop: 95, fipcultes: 709 };
function fipWeb(nom) {
  const k = String(nom || "").normalize("NFD").replace(/\p{M}+/gu, "").toLowerCase().replace(/[^a-z]/g, "").replace(/^radio/, "").replace(/webradio/, "");
  return FIP_WEB[k] ? k : null;
}
const PERMIS = ["fm", "france", "officiel", "officielle", "official", "radio", "live", "direct", "en", "le", "la", "hd", "hq", "mp3", "aac", "aacp",
  "ogg", "64", "96", "128", "160", "192", "256", "320", "kbps", "k", "ex", "virgin", "paris", "national", "nationale", "stream", "flux", "high", "low"];
const EXTRAS = ["classics", "classic", "hits", "new", "80", "90", "2000", "best", "love", "rock", "dance", "jazz", "pop", "hiphop", "reggae", "soul", "nuit", "nouvelle", "chill", "latino", "rap"];
function officielParNom(s) {
  const fw = fipWeb(s.nom); if (fw) return { rf: FIP_WEB[fw] };
  for (const f of s.flux || []) { try { const id = OUI_HOTES[new URL(f).host]; if (id) return { oui: id }; } catch {} }
  const mots = String(s.nom || "").normalize("NFD").replace(/\p{M}+/gu, "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  if (mots.includes("nova") || mots.includes("novazz")) return { nova: "?" + s.nom };
  const m = mots[0] === "radio" ? mots.slice(1) : mots;
  let trouve = null, n = 0, debut = "";
  m.slice(0, 4).forEach((w, i) => { debut += w; if (OFFICIELS[debut]) { trouve = OFFICIELS[debut]; n = i + 1; } });
  // Tout mot en plus qui n'est pas anodin (« Classics », « Sketches », « 2000 », « Belgique »…) désigne une autre radio
  if (trouve && m.slice(n).some((w) => !PERMIS.includes(w))) return null;
  return trouve;
}
const INUTILES = ["publicit", "advert", "jingle", "en direct", "live stream", "unknown", "inconnu", "now playing", "info goes here", "untitled", "no title"];
// Identifiants techniques envoyés à la place du titre (ex. « nrjaudio_314015 »)
const technique = (x) => /^[A-Za-z]*[_\-.]?\d{3,}[\w.\-]*$/.test(x.trim()) || /nrjaudio/i.test(x);
const utile = (t) => t && t.titre && !INUTILES.some((x) => (t.titre + " " + t.artiste).toLowerCase().includes(x)) && !/^\d+$/.test(t.titre)
  && ![t.titre, t.artiste].filter((x) => x && x.trim()).every(technique);
async function titreIcecast(flux) {
  for (const u of flux) {
    try {
      const url = new URL(u);
      const d = await lireJson(url.origin + "/status-json.xsl");
      let src = d.icestats?.source; if (!src) continue;
      if (!Array.isArray(src)) src = [src];
      const s = src.find((x) => String(x.listenurl || "").endsWith(url.pathname)) || (src.length === 1 ? src[0] : null);
      const brut = s?.title || (s?.artist ? `${s.artist} - ${s.title || ""}` : "");
      if (!brut) continue;
      return coupe(brut);
    } catch {}
  }
  return null;
}
// ───── Plateformes de diffusion : titre par leur API publique (comme sur le téléphone) ─────
const NOMS_SSR = { couleur3: "couleur3", "la-1ere": "la1ere", la1ere: "la1ere", "espace-2": "espace2", espace2: "espace2",
  "option-musique": "optionmusique", optionmusique: "optionmusique", drs1: "srf1", drs2: "srf2kultur", drs3: "srf3",
  drsvirus: "srfvirus", drs4news: "srf4news", drsmw: "srfmusikwelle", rsj: "radioswissjazz", rsc_de: "radioswissclassic",
  rsc_fr: "radioswissclassic", rsc_it: "radioswissclassic", rsp: "radioswisspop", reteuno: "reteuno", retedue: "retedue",
  retetre: "retetre", rr: "rtr" };
const chainesSsr = {};
const coupe = (brut) => {
  const x = String(brut || "").replace(/\u0000/g, "").trim(); if (!x) return null;
  for (const sep of [" - ", " – ", " — "]) { const i = x.indexOf(sep); if (i > 0) return { artiste: propre(x.slice(0, i)), titre: propre(x.slice(i + sep.length)), pochette: null }; }
  return { artiste: "", titre: propre(x), pochette: null };
};
async function titreSsr(u, nom) {
  const segs = u.pathname.toLowerCase().split("/").filter(Boolean);
  let dossier = null;
  for (const sg of segs) for (const c of [sg, sg.split(".")[0], sg.split("_")[0]]) if (!dossier && NOMS_SSR[c]) dossier = c;
  if (!dossier) return null;
  const attendu = NOMS_SSR[dossier];
  const unites = /^(drs|srf)/.test(dossier) ? ["srf"] : /^(rete|rsi)/.test(dossier) ? ["rsi"] : dossier === "rr" ? ["rtr"] : /^rs/.test(dossier) ? ["srf", "rts", "rsi"] : ["rts", "srf"];
  for (const unite of unites) {
    if (!chainesSsr[unite]) chainesSsr[unite] = lireJson(`https://il.srgssr.ch/integrationlayer/2.0/${unite}/channelList/radio`).then((d) => d.channelList || []).catch(() => []);
    const c = (await chainesSsr[unite]).find((x) => cleNom(x.title) === attendu || (cleNom(x.title).length >= 4 && cleNom(x.title).endsWith(attendu)));
    if (!c) continue;
    const d = await lireJson(`https://il.srgssr.ch/integrationlayer/2.0/${unite}/songList/radio/byChannel/${c.id}?pageSize=3`);
    const now = Date.now();
    const x = (d.songList || []).find((e) => e.isPlayingNow === true || (e.isPlayingNow == null && e.date && now >= Date.parse(e.date) && now <= Date.parse(e.date) + (e.duration || 0) + 30000));
    if (!x?.title) return null;
    return { titre: propre(x.title), artiste: propre(x.artist?.name || ""), pochette: x.imageUrl || null };
  }
  return null;
}
async function titreHebergeur(s) {
  for (const f of s.flux || []) {
    let u; try { u = new URL(f); } catch { continue; }
    const h = u.hostname, p = u.pathname; let m;
    try {
      if (/(srg-ssr|swisstxt)\.ch$/.test(h)) return await titreSsr(u, s.nom);
      if (/radio\.co$/.test(h) && (m = p.match(/^\/(s[0-9a-f]{10})/))) {
        const ct = (await lireJson(`https://public.radio.co/stations/${m[1]}/status`)).current_track; if (!ct?.title) return null;
        const t = coupe(ct.title); if (t) t.pochette = ct.artwork_url_large || ct.artwork_url || null; return t;
      }
      if (/radioking\.(com|io)$/.test(h) && (m = p.match(/\/radio\/(\d+)/))) {
        const o = await lireJson(`https://api.radioking.io/widget/radio/${m[1]}/track/current`); if (!o?.title) return null;
        return { titre: propre(o.title), artiste: propre(o.artist || ""), pochette: o.cover || null };
      }
      // SomaFM : liste des derniers morceaux de la chaîne (« groovesalad-128-mp3 » → « groovesalad »)
      if (/(^|\.)somafm\.com$/.test(h)) {
        const ch = p.replace(/^\//, "").split(/[/.]/)[0].replace(/-\d+(-\w+)?$/, "").replace(/\d{2,3}$/, ""); if (!/^[a-z0-9]+$/i.test(ch)) continue;
        const o = (await lireJson(`https://somafm.com/songs/${ch}.json`))?.songs?.[0]; if (!o?.title) return null;
        return { titre: propre(o.title), artiste: propre(o.artist || ""), pochette: /^https?:/.test(o.albumArt || "") ? o.albumArt : null };
      }
      if (/laut\.fm$/.test(h)) {
        const nom = p.replace(/^\//, "").split(/[/.]/)[0]; if (!nom) continue;
        const o = await lireJson(`https://api.laut.fm/station/${encodeURIComponent(nom)}/current_song`); if (!o?.title) return null;
        return { titre: propre(o.title), artiste: propre(o.artist?.name || ""), pochette: null };
      }
      if ((m = p.match(/^\/listen\/([^/]+)\//))) {
        const song = (await lireJson(`${u.origin}/api/nowplaying/${m[1]}`))?.now_playing?.song; if (!song) return null;
        const t = song.title ? { titre: propre(song.title), artiste: propre(song.artist || ""), pochette: null } : coupe(song.text);
        if (t && song.art && !/generic_song/.test(song.art)) t.pochette = song.art; return t;
      }
    } catch {}
  }
  return null;
}
// Chanson ou émission : « Couleur 3 - Le journal », « Le Journal horaire de 17h00 » sont des émissions
const MOTS_EMISSION = /(^|[^\p{L}\p{N}])(journal|flash|infos?|actu(alit[ée]s?)?|m[ée]t[ée]o|[ée]mission|chronique|matinale|magazine|programme|podcast|interview|d[ée]bat|[ée]dition|bulletin|rediffusion|replay)([^\p{L}\p{N}]|$)/u;
// Comparaison sans les petits mots (« Rire et Chansons » = « Rire & Chansons »)
const LIAISONS = ["et", "and", "n", "the", "le", "la", "les", "de", "du"];
const sansLiaisons = (x) => cleNom(String(x || "").normalize("NFD").replace(/\p{M}+/gu, "").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w && !LIAISONS.includes(w)).join(" "));
function qualifier(t, nom) {
  if (!t) return null;
  const radio = sansLiaisons(nom).replace(/^radio/, ""), art = sansLiaisons(t.artiste).replace(/^radio/, ""), tit = sansLiaisons(t.titre).replace(/^radio/, "");
  if (radio.length >= 3) {
    if (tit === radio && !art) return null;
    if (art && (art === radio || (art.length >= 5 && radio.includes(art)) || (radio.length >= 5 && art.includes(radio))))
      return !tit || tit === radio ? null : { titre: t.titre, artiste: "", pochette: null, emission: true };
    // « Les stars du rire ! - Rire & Chansons » : le « titre » est la radio, l'« artiste » son slogan
    if (art && tit.length >= 5 && (tit === radio || radio.includes(tit))) return { titre: t.artiste, artiste: "", pochette: null, emission: true };
  }
  if (!t.artiste && ((radio.length >= 4 && tit.includes(radio)) || MOTS_EMISSION.test(t.titre.toLowerCase()) || t.titre.includes(" : ")))
    return { ...t, pochette: null, emission: true };
  return t;
}
async function titreRadio(s) {
  return qualifier(await titreRadioBrut(s), s.nom);
}
async function titreRadioBrut(s) {
  const m = metaDe(s);
  try {
    if (m.rf) {
      const d = await lireJson(`https://api.radiofrance.fr/livemeta/live/${m.rf}/webrf_webradio_player`);
      const n = d.now; if (!n || !n.songUuid) return null;
      return { titre: propre(n.firstLine), artiste: propre(n.secondLine || ""), pochette: n.cover ? `https://www.radiofrance.fr/pikapi/images/${n.cover}/400x400` : null };
    }
    if (m.nova) {
      const arr = await lireJson("https://www.nova.fr/radios-data/www.nova.fr/all.json");
      const cible = m.nova.startsWith("?") ? sansAccent(m.nova.slice(1)) : null;
      const r = cible ? (arr.find((x) => sansAccent(x.radio?.name) === cible) || arr.find((x) => sansAccent(x.radio?.name).includes(cible.replace(/^radio/, "")) || cible.includes(sansAccent(x.radio?.code))))
        : arr.find((x) => x.radio?.code === m.nova);
      const o = r?.currentTrack; if (!o?.title) return null;
      return { titre: propre(o.title), artiste: propre(o.artist), pochette: o.media_url || null };
    }
    if (m.nrj) {
      const d = await lireJson(`https://players.nrjaudio.fm/wr_api/live/fr?act=get_cur&id_wr=${m.nrj}&cp=utf8&fmt=json`);
      const o = (d.itms || []).find((x) => x?.tit && !["PUB", "JINGLE", "AD", "ADVERT", "HABILLAGE", "LINER", "SPOT"].includes(String(x.type || "").toUpperCase())); if (!o) return null;
      return { titre: propre(o.tit), artiste: propre(o.art), pochette: o.cov ? `https://players.nrjaudio.fm/live-metadata/player/img/600x/${o.cov}` : null };
    }
    if (m.oui) {
      // Le site d'OUI FM refuse les autres sites : en cas d'échec, on lit le flux lui-même (plus bas)
      try {
        const d = await lireJson(`https://www.ouifm.fr/api/TitleDiffusions?size=1&radioStreamId=${m.oui}&date=${Date.now()}`);
        const t = d?.[0]?.title;
        if (t?.title) return { titre: propre(t.title), artiste: propre(t.artist || ""), pochette: /^https?:/.test(t.coverUrl || "") ? t.coverUrl : null };
      } catch {}
      return await titreIcecast(s.flux || []);
    }
    if (m.lag) {
      const o = await lireJson(`https://${m.lag[0]}/cache/titrage/${m.lag[1]}`);
      const cur = (o.nowplaying || []).find((e) => String(e.status).toLowerCase() === "playing") || o;
      if (!cur.title) return null;
      return { titre: propre(cur.title), artiste: propre(cur.artist || ""), pochette: cur.imageUrl || cur.image || null };
    }
    if (m.icy) { const h = await titreHebergeur(s); if (h) return h; }
    return await titreIcecast(s.flux || []);
  } catch { return null; }
}
async function pochetteDeezer(titre, artiste) {
  try {
    const d = await jsonp(`https://api.deezer.com/search?q=${encodeURIComponent(`artist:"${artiste}" track:"${titre}"`)}&limit=1&output=jsonp`);
    return d.data?.[0]?.album?.cover_xl || d.data?.[0]?.album?.cover_big || null;
  } catch { return null; }
}
async function majTitre() {
  if (courant?.type !== "radio") return;
  const s = toutes().find((x) => x.id === courant.id); if (!s) return;
  let t = await titreRadio(s);
  if (!utile(t)) t = null;
  if (t && !t.emission && !t.pochette && t.artiste) t.pochette = await pochetteDeezer(t.titre, t.artiste);
  if (courant?.type !== "radio" || courant.id !== s.id) return;
  const avant = titres[s.id];
  if (t) titres[s.id] = t; else delete titres[s.id];
  if (JSON.stringify(avant) !== JSON.stringify(t)) { majTexteTuile(s); majLecteur(); }
}
// Onglet caché : titre en cours toutes les 20 s seulement (écran de verrouillage), sinon toutes les 5 s
let toursTitre = 0;
setInterval(() => { if (!document.hidden || ++toursTitre % 4 === 0) majTitre(); }, 5000);

// Titres de toutes les vignettes (pas seulement la radio en cours), mis à jour sans redessiner la grille
function majTexteTuile(s) {
  const el = document.querySelector(`#grille-radios [data-radio="${CSS.escape(s.id)}"]`); if (!el) return;
  const t = titres[s.id];
  el.querySelector(".t1").textContent = t ? t.titre : s.slogan || "";
  el.querySelector(".t2").textContent = t ? t.artiste : "";
  el.classList.toggle("avec-titre", !!t);
}
var tuilesEnCours = false;
var verifiees = new Set(); // radios déjà interrogées au moins une fois
async function majTuiles() {
  if (tuilesEnCours || document.hidden) return;
  tuilesEnCours = true;
  try {
    const file = [...toutes()];
    const travail = async () => {
      for (let s; (s = file.shift()); ) {
        let t = await titreRadio(s); if (!utile(t)) t = null;
        const ancien = titres[s.id];
        if (t) titres[s.id] = { ...t, pochette: ancien?.titre === t.titre ? ancien.pochette : t.pochette }; else delete titres[s.id];
        verifiees.add(s.id);
        majTexteTuile(s);
      }
    };
    await Promise.all([travail(), travail(), travail()]);
  } finally { tuilesEnCours = false; }
}
let toursTuiles = 0;
setInterval(() => { if (!document.hidden && ++toursTuiles % 4 === 0) majTuiles(); }, 5000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) majTuiles(); });
majTuiles();

// ───────────────────────── Lecture ─────────────────────────
const audio = $("#audio");
let hls = null;
let courant = null; // {type:"radio", id} ou {type:"podcast", episode, podcast}
audio.volume = lire("volume", 0.9);
$("#l-volume").value = Math.round(audio.volume * 100);
$("#l-volume").addEventListener("input", (e) => { audio.volume = e.target.value / 100; ecrire("volume", audio.volume); });

function charger(url) {
  if (hls) { hls.destroy(); hls = null; }
  if (/\.m3u8/i.test(url) && !audio.canPlayType("application/vnd.apple.mpegurl") && window.Hls?.isSupported()) {
    hls = new Hls({ lowLatencyMode: false }); hls.loadSource(url); hls.attachMedia(audio);
  } else { audio.src = url; }
  return audio.play();
}
async function jouerRadio(s) {
  sauverPosition();
  courant = { type: "radio", id: s.id };
  majLecteur(); afficherRadios();
  for (const url of s.flux) {
    try { await charger(url); break; } catch (e) { if (e.name === "NotAllowedError") break; }
  }
  majTitre();
}
function arreter() { audio.pause(); if (courant?.type === "radio") { if (hls) { hls.destroy(); hls = null; } audio.removeAttribute("src"); audio.load(); } majLecteur(); afficherRadios(); }
function basculerLecture() {
  if (!courant) return;
  if (audio.paused) { if (courant.type === "radio") jouerRadio(toutes().find((x) => x.id === courant.id)); else audio.play(); }
  else if (courant.type === "radio") arreter(); else audio.pause();
}
$("#l-lire").addEventListener("click", basculerLecture);
$("#l-moins15").addEventListener("click", () => (audio.currentTime = Math.max(0, audio.currentTime - 15)));
$("#l-plus30").addEventListener("click", () => (audio.currentTime += 30));
// Radio en direct (HLS) : fenêtre rembobinable, sans contrôle pour les flux Icecast
function fenetreDvr() {
  if (courant?.type !== "radio" || !audio.seekable.length) return null;
  if (!hls && !/\.m3u8/i.test(audio.currentSrc || "")) return null;
  const debut = audio.seekable.start(0), fin = audio.seekable.end(0);
  return fin - debut > 10 ? { debut, fin } : null;
}
function majDvr() {
  const f = fenetreDvr();
  $("#l-direct").hidden = !f;
  if (!f || courant?.type !== "radio") return;
  const duree = f.fin - f.debut, pos = Math.max(0, audio.currentTime - f.debut), retard = f.fin - audio.currentTime;
  $("#l-progression").hidden = false;
  $("#l-barre").value = Math.min(1000, pos / duree * 1000);
  $("#l-temps").textContent = temps(pos);
  $("#l-reste").textContent = retard < 3 ? t("live") : "−" + temps(retard);
}
$("#l-barre").addEventListener("input", (e) => {
  const f = fenetreDvr();
  if (f) { audio.currentTime = f.debut + e.target.value / 1000 * (f.fin - f.debut); return; }
  if (audio.duration && isFinite(audio.duration)) audio.currentTime = e.target.value / 1000 * audio.duration;
});
$("#l-direct").addEventListener("click", () => { const f = fenetreDvr(); if (f) audio.currentTime = f.fin - 0.5; });
// Lecture continue des podcasts : l'épisode suivant de la liste démarre à la fin du précédent
$("#opt-continue").checked = lire("lectureContinue", true);
$("#opt-continue").addEventListener("change", (e) => ecrire("lectureContinue", e.target.checked));
audio.addEventListener("ended", () => {
  if (sommeil.episode) return arreterSommeil(); // minuterie « fin de l'épisode » : on ne lance pas la suite
  if (courant?.type !== "podcast" || !lire("lectureContinue", true)) return;
  const p = courant.podcast; if (!p.episodes?.length) return;
  const l = [...p.episodes].sort((a, b) => recentsDabord ? b.date - a.date : a.date - b.date);
  const i = l.findIndex((x) => x.audio === courant.episode.audio);
  const suivant = l.slice(i + 1).find((x) => { const q = positions[x.audio]; return !(q && q.tot && q.pos / q.tot > .95); });
  if (i >= 0 && suivant) { jouerEpisode(p, suivant); if (podcastOuvert === p) setTimeout(afficherEpisodes, 300); }
});
["play", "pause", "waiting", "playing", "ended"].forEach((ev) => audio.addEventListener(ev, () => { majLecteur(); appliquerVitesse(); if (ev === "pause") sauverPosition(); }));
audio.addEventListener("loadedmetadata", appliquerVitesse);

// ───── Vitesse, minuterie d'arrêt avec fondu, limite gratuite ─────
const VITESSES = [1, 1.25, 1.5, 2, 0.8];
let vitesse = lire("vitesse", 1);
if (!VITESSES.includes(vitesse)) vitesse = 1;
const MINUTERIES = [15, 30, 60]; // minutes ; 3 = fin de l'épisode ; -1 = désactivée
const sommeil = { fin: 0, episode: false };
let rangSommeil = -1;
const FONDU_MS = 8000;

function appliquerVitesse() {
  const podcast = courant?.type === "podcast";
  audio.playbackRate = podcast ? vitesse : 1; // la vitesse ne concerne que les podcasts
  $("#l-vitesse").hidden = !podcast;
  $("#l-vitesse").textContent = String(vitesse).replace(".", ",") + "×";
}
function majSommeil() {
  const b = $("#l-sommeil");
  b.textContent = rangSommeil < 0 ? "Veille" : rangSommeil === 3 ? "Fin ép." : `${MINUTERIES[rangSommeil]} min`;
  b.classList.toggle("actif", rangSommeil >= 0);
}
function arreterSommeil() {
  sommeil.fin = 0; sommeil.episode = false; rangSommeil = -1;
  audio.volume = lire("volume", 0.9); // rend le volume après le fondu
  majSommeil();
}
function cycleSommeil() {
  rangSommeil = rangSommeil >= 3 ? -1 : rangSommeil + 1;
  sommeil.episode = rangSommeil === 3;
  sommeil.fin = rangSommeil >= 0 && rangSommeil < 3 ? Date.now() + MINUTERIES[rangSommeil] * 60000 : 0;
  if (rangSommeil < 0) audio.volume = lire("volume", 0.9);
  majSommeil();
}
// Toutes les secondes : fondu sur les dernières 8 secondes, puis pause
setInterval(() => {
  if (!sommeil.fin) return;
  const reste = sommeil.fin - Date.now();
  const base = lire("volume", 0.9);
  if (reste <= 0) { audio.pause(); arreterSommeil(); return; }
  audio.volume = reste < FONDU_MS ? base * (reste / FONDU_MS) : base;
}, 1000);

$("#l-vitesse").addEventListener("click", () => {
  vitesse = VITESSES[(VITESSES.indexOf(vitesse) + 1) % VITESSES.length];
  ecrire("vitesse", vitesse); appliquerVitesse();
});
$("#l-sommeil").addEventListener("click", cycleSommeil);
majSommeil(); appliquerVitesse();

// Limite gratuite : 10 radios et 10 podcasts. window.echoPremium vient du compte (compte.js), jamais du navigateur seul.
const LIMITE = 10;
const peutAjouter = (n) => window.echoPremium === true || n < LIMITE;
function avertirLimite(quoi) {
  const d = document.createElement("div");
  d.setAttribute("role", "status");
  d.style.cssText = "position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:99;max-width:min(92vw,420px);padding:12px 16px;border-radius:14px;background:#1d1b22;color:#fff;font:14px/1.4 Inter,system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.35)";
  d.textContent = `Limite gratuite atteinte : ${LIMITE} ${quoi} suivis. Écho+ lève cette limite, à activer en te connectant avec ton compte.`;
  document.body.append(d);
  setTimeout(() => d.remove(), 6000);
}
// ───────────────────────── Égaliseur (Web Audio, 5 bandes) ─────────────────────────
// Le navigateur ne peut passer le son par l'égaliseur que si la source envoie les en-têtes CORS.
// Quand l'égaliseur s'active, on demande une lecture « CORS » : une source qui ne le permet pas échoue
// proprement (on désactive alors l'égaliseur) au lieu de rester muette.
const BANDES_EQ = [60, 230, 910, 3600, 14000];
const PRESETS_EQ = { plat: [0, 0, 0, 0, 0], voix: [-3, -1, 2, 4, 1], basses: [6, 4, 1, 0, 0], aigus: [0, 0, 1, 4, 6], pop: [4, 2, -1, 2, 4] };
const NOMS_EQ = { plat: "Plat", voix: "Voix", basses: "Basses", aigus: "Aigus", pop: "Pop", perso: "Perso" };
let egaliseur = lire("egaliseur", { actif: false, preset: "plat", gains: PRESETS_EQ.plat });
let eqFiltres = null, eqEnAttente = false;
function notifier(texte) {
  const d = document.createElement("div");
  d.setAttribute("role", "status");
  d.style.cssText = "position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:99;max-width:min(92vw,420px);padding:12px 16px;border-radius:14px;background:#1d1b22;color:#fff;font:14px/1.4 Inter,system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.35)";
  d.textContent = texte;
  document.body.append(d);
  setTimeout(() => d.remove(), 6000);
}
function eqConstruire() {
  if (eqFiltres) return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  const ctx = new Ctx();
  let noeud = ctx.createMediaElementSource(audio);
  eqFiltres = BANDES_EQ.map((f) => { const b = ctx.createBiquadFilter(); b.type = "peaking"; b.frequency.value = f; b.Q.value = 1; return b; });
  eqFiltres.forEach((b) => { noeud.connect(b); noeud = b; });
  noeud.connect(ctx.destination);
  ctx.resume();
}
function eqAppliquer() {
  if (!eqFiltres) return;
  eqFiltres.forEach((b, i) => { b.gain.value = egaliseur.actif ? egaliseur.gains[i] : 0; });
}
function egaliseurActiver(on) {
  egaliseur.actif = on; ecrire("egaliseur", egaliseur);
  if (!on) {
    eqEnAttente = false;
    if (!eqFiltres) audio.removeAttribute("crossorigin");
    eqAppliquer(); afficherEgaliseur(); return;
  }
  if (eqFiltres) { eqAppliquer(); afficherEgaliseur(); return; }
  // Première activation : la prochaine lecture se fait en mode CORS, puis le graphe audio est construit
  eqEnAttente = true;
  audio.crossOrigin = "anonymous";
  if (courant && !audio.paused) { const u = audio.currentSrc; const pos = audio.currentTime; charger(u).then(() => { audio.currentTime = pos; }).catch(() => {}); }
  afficherEgaliseur();
}
audio.addEventListener("playing", () => {
  if (!eqEnAttente || !audio.crossOrigin) return;
  eqEnAttente = false;
  eqConstruire(); eqAppliquer();
});
audio.addEventListener("error", () => {
  if (!audio.crossOrigin) return;
  if (eqEnAttente) {
    eqEnAttente = false; egaliseur.actif = false; ecrire("egaliseur", egaliseur);
    audio.removeAttribute("crossorigin"); afficherEgaliseur();
    notifier("Égaliseur indisponible pour cette source : elle n'autorise pas le traitement du son.");
  } else if (eqFiltres) {
    notifier("Cette source ne se lit pas avec l'égaliseur actif. Désactive-le dans Options, puis recharge la page.");
  }
});
function afficherEgaliseur() {
  $("#eq-actif").checked = egaliseur.actif;
  $("#eq-presets").innerHTML = Object.keys(PRESETS_EQ).map((k) =>
    `<button data-preset="${k}" class="${egaliseur.preset === k ? "actif" : ""}">${NOMS_EQ[k]}</button>`).join("");
  $("#eq-curseurs").innerHTML = BANDES_EQ.map((f, i) => `<label class="eq-bande">
    <input type="range" min="-12" max="12" step="1" value="${egaliseur.gains[i]}" data-bande="${i}" aria-label="Bande ${f} Hz">
    <span>${f >= 1000 ? f / 1000 + " kHz" : f + " Hz"}</span></label>`).join("");
  $("#eq-curseurs").classList.toggle("inactif", !egaliseur.actif);
}
$("#eq-actif").addEventListener("change", (e) => egaliseurActiver(e.target.checked));
$("#eq-curseurs").addEventListener("input", (e) => {
  const i = Number(e.target.dataset.bande); if (Number.isNaN(i)) return;
  egaliseur.gains[i] = Number(e.target.value); egaliseur.preset = "perso";
  ecrire("egaliseur", egaliseur); eqAppliquer(); afficherEgaliseur();
});
$("#eq-presets").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-preset]"); if (!b) return;
  egaliseur.preset = b.dataset.preset; egaliseur.gains = [...PRESETS_EQ[b.dataset.preset]];
  ecrire("egaliseur", egaliseur); eqAppliquer(); afficherEgaliseur();
});
if (egaliseur.actif) egaliseurActiver(true);

["timeupdate", "progress", "playing"].forEach((ev) => audio.addEventListener(ev, majDvr));
audio.addEventListener("timeupdate", () => {
  if (courant?.type !== "podcast" || !audio.duration) return;
  $("#l-barre").value = audio.currentTime / audio.duration * 1000;
  $("#l-temps").textContent = temps(audio.currentTime); $("#l-reste").textContent = "−" + temps(audio.duration - audio.currentTime);
});
setInterval(() => { if (!audio.paused) sauverPosition(); }, 5000);

function majLecteur() {
  const l = $("#lecteur");
  if (!courant) { l.hidden = true; $("#eq-entete").hidden = true; return; }
  l.hidden = false;
  const enLecture = !audio.paused;
  const charge = enLecture && audio.readyState < 3;
  $("#eq-entete").hidden = !enLecture;
  const b = $("#l-lire"); b.classList.toggle("en-lecture", enLecture); b.classList.toggle("charge", charge);
  const mode = MODES.find((x) => x.id === theme.mode) || MODES[0];
  let teinte = mode.carte, image = "", radio = "", texte = "";
  if (courant.type === "radio") {
    const s = toutes().find((x) => x.id === courant.id); const t = titres[courant.id];
    radio = s.nom; texte = t ? `${t.titre}${t.artiste ? " · " + t.artiste : ""}` : (enLecture ? "En direct" : s.slogan);
    image = t?.pochette || s.logo || "icons/icone-192.png";
    teinte = melange(mode.carte, s.couleur, theme.mode === "clair" ? .28 : .55);
    b.classList.add("direct"); l.classList.remove("podcast");
  } else {
    radio = courant.episode.titre; texte = courant.podcast.titre;
    image = courant.episode.image || courant.podcast.image || "icons/icone-192.png";
    teinte = melange(mode.carte, courant.podcast.couleur || "#FF2D8A", theme.mode === "clair" ? .28 : .55);
    b.classList.remove("direct"); l.classList.add("podcast");
  }
  l.style.setProperty("--teinte", teinte);
  $("#l-radio").textContent = radio; $("#l-titre").textContent = texte;
  if ($("#l-pochette").getAttribute("src") !== image) $("#l-pochette").src = image;
  const pod = courant.type === "podcast";
  $("#l-progression").hidden = !pod; $("#l-moins15").hidden = !pod; $("#l-plus30").hidden = !pod;
  // Touches multimédia, notification de Chrome, écran verrouillé
  if ("mediaSession" in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: courant.type === "radio" ? (titres[courant.id]?.titre || radio) : radio,
      artist: courant.type === "radio" ? (titres[courant.id]?.artiste || "En direct") : texte,
      album: courant.type === "radio" ? radio : "Podcast",
      artwork: [{ src: new URL(image, location.href).href, sizes: "512x512" }],
    });
    navigator.mediaSession.playbackState = enLecture ? "playing" : "paused";
  }
}
if ("mediaSession" in navigator) {
  navigator.mediaSession.setActionHandler("play", basculerLecture);
  navigator.mediaSession.setActionHandler("pause", basculerLecture);
  navigator.mediaSession.setActionHandler("stop", arreter);
  navigator.mediaSession.setActionHandler("seekbackward", () => courant?.type === "podcast" && (audio.currentTime -= 15));
  navigator.mediaSession.setActionHandler("seekforward", () => courant?.type === "podcast" && (audio.currentTime += 30));
}

// ───────────────────────── Podcasts ─────────────────────────
let suivis = lire("podcasts", []);
let positions = lire("positions", {});
function sauverPosition() {
  if (courant?.type !== "podcast" || !audio.currentTime) return;
  positions[courant.episode.audio] = { pos: audio.currentTime, tot: audio.duration || 0 };
  ecrire("positions", positions);
}
// Couleur dominante d'une image ; si le site de l'image refuse, on la relit via un relais d'images (en tout petit)
async function couleurImage(url) {
  if (!url) return "#6A1B4D";
  const c = await couleurImage1(url);
  if (c !== "#6A1B4D") return c;
  return couleurImage1("https://images.weserv.nl/?w=32&h=32&url=" + encodeURIComponent(url.replace(/^https?:\/\//, "")));
}
async function couleurImage1(url) {
  return new Promise((ok) => {
    const img = new Image(); img.crossOrigin = "anonymous";
    img.onload = () => { try {
      const c = document.createElement("canvas"); c.width = c.height = 16; const x = c.getContext("2d"); x.drawImage(img, 0, 0, 16, 16);
      const d = x.getImageData(0, 0, 16, 16).data; let r = 0, g = 0, b = 0, n = 0, best = null, bs = -1;
      for (let i = 0; i < d.length; i += 4) { const R = d[i], G = d[i + 1], B = d[i + 2]; r += R; g += G; b += B; n++;
        const s = Math.max(R, G, B) - Math.min(R, G, B); if (s > bs) { bs = s; best = [R, G, B]; } }
      const c2 = bs > 60 ? best : [r / n, g / n, b / n];
      const f = Math.min(1, 150 / Math.max(...c2, 1)); // pas trop clair, pour le texte blanc
      ok("#" + c2.map((v) => Math.round(v * f).toString(16).padStart(2, "0")).join(""));
    } catch { ok("#6A1B4D"); } };
    img.onerror = () => ok("#6A1B4D"); img.src = url;
  });
}
function afficherPodcasts() {
  $("#podcasts-vide").hidden = suivis.length > 0;
  $("#grille-podcasts").innerHTML = suivis.map((p) => `<div class="tuile" draggable="true" data-podcast="${echap(p.feed)}"
      style="background:linear-gradient(160deg, ${couleurSure(p.couleur)}, ${melange(couleurSure(p.couleur), "#000000", .3)})">
      <img class="logo" src="${echap(p.image || "icons/icone-192.png")}" alt="" loading="lazy">
      <button class="retirer" data-retirer-pod="${echap(p.feed)}" title="Retirer">✕</button>
      <div class="nom">${echap(p.titre)}</div><div class="t2">${echap(p.auteur || "")}</div></div>`).join("");
}
$("#grille-podcasts").addEventListener("click", (e) => {
  const r = e.target.closest("[data-retirer-pod]");
  if (r) { e.stopPropagation(); suivis = suivis.filter((p) => p.feed !== r.dataset.retirerPod); ecrire("podcasts", suivis); afficherPodcasts(); return; }
  const t = e.target.closest("[data-podcast]"); if (t) ouvrirPodcast(suivis.find((p) => p.feed === t.dataset.podcast));
});
async function suivre(p) {
  if (suivis.some((x) => x.feed === p.feed)) return;
  if (!peutAjouter(suivis.length)) return avertirLimite("podcasts");
  p.couleur = await couleurImage(p.image);
  suivis.push(p); ecrire("podcasts", suivis); afficherPodcasts();
}

async function lireFlux(feed) {
  const r = await fetch(feed); if (!r.ok) throw new Error(r.status);
  const xml = new DOMParser().parseFromString(await r.text(), "text/xml");
  const txt = (el, sel) => el.querySelector(sel)?.textContent?.trim() || "";
  const canal = xml.querySelector("channel");
  const desc = txt(canal, ":scope > description").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const episodes = [...xml.querySelectorAll("item")].map((it) => {
    const enc = it.querySelector("enclosure");
    const img = [...it.getElementsByTagName("itunes:image")][0]?.getAttribute("href");
    const duree = [...it.getElementsByTagName("itunes:duration")][0]?.textContent || "";
    return { titre: txt(it, "title"), lien: txt(it, "link") || null, date: Date.parse(txt(it, "pubDate")) || 0, audio: enc?.getAttribute("url"),
      image: img || null, duree, resume: txt(it, "description").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() };
  }).filter((e) => e.audio);
  return { desc, episodes };
}
let podcastOuvert = null, recentsDabord = true;
async function ouvrirPodcast(p) {
  podcastOuvert = p; ouvrir("#panneau-podcast");
  // Couleurs du podcast pour toute la page (épisodes, halo du haut)
  const teinter = (c) => {
    const ok = c && c !== "#6A1B4D";
    $("#panneau-podcast").style.setProperty("--pod", ok ? melange(c, "#FFFFFF", .25) : "var(--a1)");
    $("#panneau-podcast").style.setProperty("--pod-fond", ok ? c : "var(--a1)");
  };
  teinter(p.couleur);
  if ((!p.couleur || p.couleur === "#6A1B4D") && p.image) couleurImage(p.image).then((c) => {
    if (c !== "#6A1B4D") { p.couleur = c; if (suivis.includes(p)) { ecrire("podcasts", suivis); afficherPodcasts(); } }
    if (podcastOuvert === p) teinter(c);
  });
  $("#p-image").src = p.image || "icons/icone-192.png"; $("#p-titre").textContent = p.titre; $("#p-auteur").textContent = p.auteur || "";
  $("#p-desc").textContent = ""; $("#episodes").innerHTML = `<div class="chargement">Chargement des épisodes…</div>`;
  try {
    const f = await lireFlux(p.feed);
    if (podcastOuvert !== p) return;
    p.episodes = f.episodes; $("#p-desc").textContent = f.desc; afficherEpisodes();
  } catch {
    $("#episodes").innerHTML = `<p class="erreur">Ce podcast ne laisse pas lire sa liste d'épisodes depuis un navigateur. Il reste disponible dans l'appli Android.</p>`;
  }
  chargerSimilaires(p);
}
// Podcasts similaires : même genre iTunes (seulement pour les podcasts trouvés par la recherche)
let derniersSimilaires = [];
const genresConnus = {};
// Genre iTunes d'un podcast suivi (on le retrouve par son titre, puis on compare l'adresse du flux)
async function genreDe(p) {
  if (p.genre) return p.genre;
  if (p.feed in genresConnus) return genresConnus[p.feed];
  const url = `https://itunes.apple.com/search?media=podcast&country=fr&limit=10&term=${encodeURIComponent(p.titre)}`;
  let d; try { d = await json(url); } catch { d = await jsonp(url); }
  const norme = (u) => String(u || "").trim().replace(/^http:/i, "https:").replace(/\/+$/, "").toLowerCase();
  const resultats = d.results || [];
  const trouve = resultats.find((r) => norme(r.feedUrl) === norme(p.feed))
    || resultats.find((r) => (r.collectionName || "").toLowerCase() === p.titre.toLowerCase());
  genresConnus[p.feed] = trouve?.primaryGenreId ? String(trouve.primaryGenreId) : null;
  return genresConnus[p.feed];
}
async function chargerSimilaires(p) {
  const zone = $("#p-similaires"), titre = $("#p-sim-titre");
  zone.innerHTML = ""; titre.hidden = true;
  const aucun = () => { if (podcastOuvert !== p) return; titre.hidden = false; zone.innerHTML = `<p class="doux">Pas de podcasts similaires trouvés pour le moment.</p>`; };
  try {
    // 1) Même genre iTunes ; 2) à défaut, les autres podcasts du même auteur ou producteur
    let l = [];
    try { const g = await genreDe(p); if (g) l = await podcastsPopulaires(g); } catch (err) { console.warn("Similaires (genre) :", err); }
    l = l.filter((x) => x.feed !== p.feed);
    if (!l.length && p.auteur) {
      try {
        const url = `https://itunes.apple.com/search?media=podcast&country=fr&limit=20&term=${encodeURIComponent(p.auteur)}`;
        const d = await jsonp(url);
        l = (d.results || []).map(depuisItunes).filter(Boolean).filter((x) => x.feed !== p.feed);
      } catch (err) { console.warn("Similaires (auteur) :", err); }
    }
    if (podcastOuvert !== p) return;
    l = l.slice(0, 8);
    if (!l.length) return aucun();
    derniersSimilaires = l; titre.hidden = false;
    zone.innerHTML = l.map((x, i) => `<button class="sim-pastille" data-voir-sim="${i}" title="${echap(x.titre)}">${x.image ? `<img src="${echap(x.image)}" alt="" loading="lazy">` : ""}<span>${echap(x.titre)}</span></button>`).join("");
  } catch (err) { console.warn("Podcasts similaires :", err); aucun(); }
}
$("#p-similaires").addEventListener("click", (e) => { const v = e.target.closest("[data-voir-sim]"); if (v) ouvrirPodcast(derniersSimilaires[+v.dataset.voirSim]); });
function afficherEpisodes() {
  const p = podcastOuvert; if (!p?.episodes) return;
  const l = [...p.episodes].sort((a, b) => recentsDabord ? b.date - a.date : a.date - b.date);
  $("#p-tri").textContent = recentsDabord ? "Plus récents" : "Plus anciens";
  $("#episodes").innerHTML = l.map((e) => {
    const pos = positions[e.audio]; const fini = pos && pos.tot && pos.pos / pos.tot > .95;
    const actif = courant?.type === "podcast" && courant.episode.audio === e.audio;
    const date = e.date ? new Date(e.date).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "";
    return `<div class="ligne episode ${fini && !actif ? "lu" : ""}" data-ep="${echap(e.audio)}">
      <img src="${echap(e.image || p.image || "icons/icone-192.png")}" alt="" loading="lazy">
      <div class="txt"><b>${echap(e.titre)}</b><small>${[date, e.duree].filter(Boolean).map(echap).join(" · ")}${fini ? " · ✓ Lu" : ""}</small>
        <div class="resume">${echap(e.resume)}</div>
        ${pos && pos.tot && !fini ? `<div class="avance"><i style="width:${Math.round(pos.pos / pos.tot * 100)}%"></i></div>` : ""}</div>
      <button class="partager" data-partager="${echap(e.audio)}" aria-label="Partager l'épisode" title="Partager"><svg viewBox="0 0 24 24"><path d="M18 8a3 3 0 1 0-2.8-4H15a3 3 0 0 0 .2 1l-6.3 3.2a3 3 0 1 0 0 3.6l6.3 3.2a3 3 0 1 0 .8-1.4l-6.3-3.2a3 3 0 0 0 0-.8l6.3-3.2A3 3 0 0 0 18 8Z"/></svg></button>
      <button class="jouer ${actif ? "actif" : ""} ${actif && !audio.paused ? "pause" : ""}" data-jouer="${echap(e.audio)}" aria-label="Lecture"></button>
    </div>`;
  }).join("");
}
$("#p-tri").addEventListener("click", () => { recentsDabord = !recentsDabord; afficherEpisodes(); });
$("#p-desc").addEventListener("click", (e) => e.currentTarget.classList.toggle("ouvert"));
$("#episodes").addEventListener("click", async (e) => {
  const b = e.target.closest("[data-partager]");
  if (b) {
    e.stopPropagation();
    const ep = podcastOuvert.episodes.find((x) => x.audio === b.dataset.partager);
    const url = ep.lien || ep.audio, donnees = { title: ep.titre, text: `${ep.titre} — ${podcastOuvert.titre}`, url };
    try {
      if (navigator.share) await navigator.share(donnees);
      else { await navigator.clipboard.writeText(url); notifier("Lien copié"); }
    } catch (err) { if (err.name !== "AbortError") notifier("Partage impossible sur cet appareil"); }
    return;
  }
  const j = e.target.closest("[data-jouer]");
  if (j) {
    const ep = podcastOuvert.episodes.find((x) => x.audio === j.dataset.jouer);
    if (courant?.type === "podcast" && courant.episode.audio === ep.audio) { audio.paused ? audio.play() : audio.pause(); }
    else jouerEpisode(podcastOuvert, ep);
    setTimeout(afficherEpisodes, 300); return;
  }
  e.target.closest(".episode")?.classList.toggle("ouvert"); // toucher = déplier / replier
});
async function jouerEpisode(p, e) {
  sauverPosition();
  courant = { type: "podcast", podcast: p, episode: e };
  afficherRadios();
  try { await charger(e.audio); } catch {}
  const pos = positions[e.audio]; if (pos && pos.tot && pos.pos / pos.tot < .97) audio.currentTime = pos.pos;
  majLecteur();
}

// ───────────────────────── Recherche ─────────────────────────
// Deux recherches bien séparées : Radios ou Podcasts
const GENRES_RADIOS = [
  ["Populaires", null], ["Pop", "pop"], ["Rock", "rock"], ["Électro", "electronic"], ["Hip-hop", "hip hop"],
  ["Jazz", "jazz"], ["Classique", "classical"], ["Soul & funk", "soul"], ["Années 80", "80s"], ["Info", "news"], ["Talk", "talk"],
];
let modeRecherche = "radios";
let themeRecherche = "Populaires";
function ouvrirRecherche() {
  ouvrir("#panneau-recherche"); $("#champ-recherche").value = "";
  choisirMode(page === 0 ? "radios" : "podcasts");
}
function choisirMode(m) {
  modeRecherche = m;
  themeRecherche = m === "radios" ? "Populaires" : "Tendances";
  document.querySelectorAll("#mode-recherche button").forEach((b) => b.classList.toggle("actif", b.dataset.mode === m));
  const g = $("#goutte-recherche"), b = document.querySelector(`#mode-recherche button[data-mode="${m}"]`);
  g.style.left = b.offsetLeft + "px"; g.style.width = b.offsetWidth + "px";
  $("#champ-recherche").placeholder = m === "radios" ? "Nom d'une radio…" : "Nom d'un podcast, d'une émission…";
  afficherPuces(); chercher();
}
$("#mode-recherche").addEventListener("click", (e) => { const b = e.target.closest("[data-mode]"); if (b) choisirMode(b.dataset.mode); });
function afficherPuces() {
  const noms = (modeRecherche === "radios" ? GENRES_RADIOS : THEMES_PODCASTS).map((t) => t[0]);
  const zone = $("#puces-recherche");
  if (zone.dataset.mode !== modeRecherche) {
    zone.dataset.mode = modeRecherche;
    zone.innerHTML = `<div class="pastille" id="pastille"></div>` +
      noms.map((n) => `<button class="puce" data-theme="${echap(n)}">${echap(n)}</button>`).join("");
  }
  // La pastille glisse jusqu'à la catégorie choisie
  zone.querySelectorAll(".puce").forEach((b) => b.classList.toggle("actif", b.dataset.theme === themeRecherche));
  const b = zone.querySelector(".puce.actif"), p = $("#pastille");
  if (b && p) {
    p.style.left = b.offsetLeft + "px"; p.style.width = b.offsetWidth + "px"; p.style.top = b.offsetTop + "px"; p.style.height = b.offsetHeight + "px";
    p.animate([{ transform: "scaleY(1)" }, { transform: "scaleY(.85) scaleX(1.06)" }, { transform: "scaleY(1)" }], { duration: 420 });
    b.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }
}
$("#puces-recherche").addEventListener("click", (e) => { const b = e.target.closest("[data-theme]"); if (!b) return; themeRecherche = b.dataset.theme; $("#champ-recherche").value = ""; afficherPuces(); chercher(); });
let minuterieRecherche;
$("#champ-recherche").addEventListener("input", () => { clearTimeout(minuterieRecherche); minuterieRecherche = setTimeout(chercher, 400); });

// Annuaire des radios hébergé avec l'appli (mis à jour chaque jour) : rien à joindre d'extérieur
let annuaire = null;
async function chargerAnnuaire() {
  if (annuaire) return annuaire;
  const r = await fetch("donnees/radios.json", { cache: "no-cache" });
  if (!r.ok) throw new Error("annuaire " + r.status);
  annuaire = (await r.json()).map((x) => ({ stationuuid: x.id, name: x.n, url_resolved: x.u, favicon: x.f, tags: x.t,
    countrycode: x.c, country: x.c, bitrate: x.b, clickcount: x.k, cle: cleNom(x.n) }));
  return annuaire;
}
async function radiosLocales({ q, tag }) {
  const tout = await chargerAnnuaire();
  if (q) {
    const c = cleNom(q);
    return tout.filter((r) => r.cle.includes(c))
      .sort((a, b) => (b.cle.startsWith(c) - a.cle.startsWith(c)) || (b.countrycode === "FR") - (a.countrycode === "FR") || b.clickcount - a.clickcount)
      .slice(0, 50);
  }
  const fr = tout.filter((r) => r.countrycode === "FR");
  if (!tag) return fr.slice(0, 60);
  const avec = (l) => l.filter((r) => (r.tags || "").toLowerCase().split(",").some((t) => t.trim().includes(tag)));
  const res = avec(fr);
  return res.length >= 15 ? res.slice(0, 60) : [...res, ...avec(tout.filter((r) => r.countrycode !== "FR"))].slice(0, 60);
}
function depuisItunes(o) { return o.feedUrl ? { feed: o.feedUrl, titre: o.collectionName || o.trackName, auteur: o.artistName || "", image: o.artworkUrl600 || o.artworkUrl100, genre: o.primaryGenreId ? String(o.primaryGenreId) : null } : null; }
async function podcastsPopulaires(genre) {
  const g = genre ? `/genre=${genre}` : "";
  let ids = [];
  try { const d = await json(`https://itunes.apple.com/fr/rss/toppodcasts/limit=50${g}/json`); ids = (d.feed?.entry || []).map((e) => e.id?.attributes?.["im:id"]); }
  catch { const d = await jsonp(`https://itunes.apple.com/fr/rss/toppodcasts/limit=50${g}/json`); ids = (d.feed?.entry || []).map((e) => e.id?.attributes?.["im:id"]); }
  ids = [...new Set(ids.filter(Boolean))];
  if (!ids.length) return [];
  const d = await jsonp(`https://itunes.apple.com/lookup?id=${ids.join(",")}&country=fr`);
  const par = Object.fromEntries((d.results || []).map((r) => [String(r.collectionId), r]));
  return ids.map((i) => par[i] && depuisItunes(par[i])).filter(Boolean);
}
async function chercher() {
  const q = $("#champ-recherche").value.trim();
  const zone = $("#resultats");
  const mode = modeRecherche, theme = themeRecherche;
  zone.innerHTML = `<div class="chargement">Recherche…</div>`;
  let html = "";
  try {
    if (mode === "radios") {
      const tag = GENRES_RADIOS.find((t) => t[0] === theme)?.[1];
      const radios = await radiosLocales({ q: q.length >= 2 ? q : null, tag });
      const titre = q.length >= 2 ? "Radios trouvées" : tag ? `Radios · ${echap(theme)}` : "Les radios les plus écoutées en France";
      html = radios.length ? `<div class="titre-liste">${titre}</div>` + lignesRadios(radios) : `<p class="doux">Aucune radio trouvée.</p>`;
    } else {
      const g = THEMES_PODCASTS.find((t) => t[0] === theme)?.[1];
      const pods = q.length >= 2
        ? await jsonp(`https://itunes.apple.com/search?media=podcast&country=fr&limit=30&term=${encodeURIComponent(q)}`).then((d) => (d.results || []).map(depuisItunes).filter(Boolean))
        : await podcastsPopulaires(g);
      const titre = q.length >= 2 ? "Podcasts trouvés" : theme === "Tendances" ? "Les podcasts les plus écoutés en France" : "Les plus écoutés · " + echap(theme);
      html = pods.length ? `<div class="titre-liste">${titre}</div>` + lignesPodcasts(pods) : `<p class="doux">Aucun podcast trouvé.</p>`;
    }
  } catch (e) {
    html = mode === "radios"
      ? `<p class="erreur">Impossible de charger l'annuaire des radios.<br><small>${echap(e.message)}</small></p>`
      : `<p class="erreur">Impossible de joindre le catalogue des podcasts. Vérifie ta connexion.</p>`;
  }
  if (mode === modeRecherche && theme === themeRecherche) zone.innerHTML = html;
}
let derniersResultats = { radios: [], pods: [] };
/** Plusieurs fiches pour la même radio : on garde la meilleure (logo, flux sécurisé, qualité, écoutes). */
function meilleuresVersions(radios) {
  const groupes = new Map();
  for (const r of radios) {
    if (!r.url_resolved) continue;
    const k = cleNom(r.name).replace(/^(radio|rts)/, "") || r.stationuuid;
    (groupes.get(k) || groupes.set(k, []).get(k)).push(r);
  }
  const note = (r) => (r.favicon ? 4 : 0) + (r.url_resolved.startsWith("https") ? 2 : 0) +
    (r.bitrate >= 128 ? 2 : r.bitrate >= 96 ? 1 : 0) + Math.log10(1 + (r.clickcount || 0));
  return [...groupes.values()].map((g) => {
    const best = [...g].sort((a, b) => note(b) - note(a))[0];
    return { ...best, logos: [...new Set(g.filter((x) => x.favicon).sort((a, b) => b.clickcount - a.clickcount).map((x) => x.favicon))] };
  });
}
function lignesRadios(radios) {
  radios = meilleuresVersions(radios);
  derniersResultats.radios = radios;
  return radios.map((r) => {
    const deja = toutes().some((s) => s.flux[0] === r.url_resolved);
    const connue = CATALOGUE.find((c) => cleNom(c.nom).replace(/^radio/, "") === cleNom(r.name).replace(/^(radio|rts)/, ""));
    return `<div class="ligne">${imgLogo("vignette", r.name, connue ? [connue.logo] : candidatsLogo(r.name, r.logos?.[0] || r.favicon, [r.url_resolved]))}
      <div class="txt"><b>${echap(r.name)}</b><small>${echap([r.country, r.tags?.split(",")[0], r.bitrate ? r.bitrate + " kbps" : ""].filter(Boolean).join(" · "))}</small></div>
      <button class="bouton gris" data-ecouter="${echap(r.stationuuid)}">Écouter</button>
      <button class="bouton ${deja ? "gris" : ""}" data-ajouter-radio="${echap(r.stationuuid)}" ${deja ? "disabled" : ""}>${deja ? "Ajoutée" : "Ajouter"}</button></div>`;
  }).join("");
}
function lignesPodcasts(pods) {
  const vus = new Set(); pods = pods.filter((p) => !vus.has(p.feed) && vus.add(p.feed));
  derniersResultats.pods = pods;
  return pods.map((p) => {
    const deja = suivis.some((x) => x.feed === p.feed);
    return `<div class="ligne"><img src="${echap(p.image)}" alt="" loading="lazy"><div class="txt"><b class="nom-pod" data-voir-pod="${echap(p.feed)}">${echap(p.titre)}</b><small>${echap(p.auteur)}</small></div>
      <button class="bouton ${deja ? "gris" : ""}" data-ajouter-pod="${echap(p.feed)}" ${deja ? "disabled" : ""}>${deja ? "Ajouté" : "Ajouter"}</button></div>`;
  }).join("");
}
function radioDepuisRB(r) {
  // Radio connue (FIP, Nova…) : flux officiel, logo et titres en cours
  const connue = CATALOGUE.find((c) => cleNom(c.nom) === cleNom(r.name) || cleNom(c.nom) === cleNom(r.name).replace(/^radio/, ""));
  if (connue) return { ...connue, perso: true };
  const couleurs = ["#E1017A", "#017A93", "#6A1B9A", "#1B4093", "#C2185B", "#00796B", "#E65100", "#283593"];
  let h = 0; for (const c of r.name) h = (h * 31 + c.charCodeAt(0)) | 0;
  return { id: "rb-" + r.stationuuid, nom: propre(r.name), slogan: [r.country, r.tags?.split(",")[0]].filter(Boolean).join(" · "),
    couleur: couleurs[Math.abs(h) % couleurs.length], logo: r.logos?.[0] || r.favicon || null, flux: [r.url_resolved], meta: null, perso: true };
}
$("#resultats").addEventListener("click", (e) => {
  const nomPod = e.target.closest("[data-voir-pod]");
  if (nomPod) { const p = derniersResultats.pods.find((x) => x.feed === nomPod.dataset.voirPod); if (p) ouvrirPodcast(p); return; }
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.ecouter) { const r = derniersResultats.radios.find((x) => x.stationuuid === b.dataset.ecouter); jouerRadio(radioDepuisRB(r)); }
  if (b.dataset.ajouterRadio) {
    if (!peutAjouter(perso.length)) return avertirLimite("radios");
    const r = derniersResultats.radios.find((x) => x.stationuuid === b.dataset.ajouterRadio);
    perso.push(radioDepuisRB(r)); ecrire("radiosPerso", perso); afficherRadios();
    b.textContent = "Ajoutée"; b.classList.add("gris"); b.disabled = true;
  }
  if (b.dataset.ajouterPod) {
    suivre(derniersResultats.pods.find((x) => x.feed === b.dataset.ajouterPod));
    b.textContent = "Ajouté"; b.classList.add("gris"); b.disabled = true;
  }
});

// ───────────────────────── Panneaux ─────────────────────────
// Voile sombre derrière les fenêtres (recherche, épisodes) ; un clic dessus ferme la fenêtre du dessus
function majVoile() {
  const v = $("#voile"), reste = document.querySelector(".panneau.fenetre:not([hidden]):not(.sortie)");
  if (reste) { v.classList.remove("sortie"); v.hidden = false;
    v.classList.toggle("leger", !document.querySelector(".panneau.fenetre:not(.laterale):not([hidden]):not(.sortie)")); return; }
  if (v.hidden) return;
  v.classList.add("sortie");
  setTimeout(() => { if (!document.querySelector(".panneau.fenetre:not([hidden]):not(.sortie)")) v.hidden = true; v.classList.remove("sortie"); }, 280);
}
function ouvrir(sel) { const p = $(sel); clearTimeout(p._sortie); p.classList.remove("sortie"); p.hidden = false; majVoile(); }
function fermerPanneau(p) {
  if (!p || p.hidden || p.classList.contains("sortie")) return;
  if (!p.classList.contains("fenetre")) { p.hidden = true; majVoile(); return; }
  p.classList.add("sortie"); majVoile();
  p._sortie = setTimeout(() => { p.hidden = true; p.classList.remove("sortie"); }, 280);
}
document.querySelectorAll("[data-fermer]").forEach((b) => b.addEventListener("click", () => fermerPanneau(b.closest(".panneau"))));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { const l = [...document.querySelectorAll(".panneau:not([hidden]):not(.sortie)")]; if (l.length) fermerPanneau(l[l.length - 1]); } });
$("#voile").addEventListener("click", () => { const l = [...document.querySelectorAll(".panneau.fenetre:not([hidden]):not(.sortie)")]; if (l.length) fermerPanneau(l[l.length - 1]); });
$("#bouton-recherche").addEventListener("click", ouvrirRecherche);
$("#bouton-options").addEventListener("click", () => { afficherOptions(); afficherCompte(); ouvrir("#panneau-options"); });
// Clic sur le lecteur d'un podcast : géré dans plus.js

// ───────────────────────── Bulles de présentation ─────────────────────────
const BULLES = [
  [`<svg viewBox="0 0 35 39" width="52" height="58" aria-hidden="true"><defs><linearGradient id="bulle-e" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2FE0D0"/><stop offset="1" stop-color="#8B2FD8"/></linearGradient></defs><g fill="url(#bulle-e)"><rect x="0" y="0" width="35" height="10" rx="5"/><rect x="0" y="14.5" width="29" height="10" rx="5"/><rect x="0" y="29" width="35" height="10" rx="5"/></g></svg>`, "Bienvenue sur Écho", "Tes radios et tes podcasts préférés, réunis au même endroit. Un clic et ça joue."],
  ["＋", "Ajoute tes radios", "Clique sur la loupe, cherche une radio par son nom ou par style, puis « Ajouter ». Clique sur une vignette pour écouter."],
  ["♪", "Et tes podcasts", "Passe sur l'onglet Podcasts : suis tes émissions, déplie un épisode pour lire son résumé, reprends là où tu t'étais arrêté."],
  ["⌨", "Au clavier", "Espace pour lecture / pause, flèches gauche et droite pour changer d'onglet, Échap pour fermer. Les touches multimédia marchent aussi."],
  ["G", "Garde tout avec Google", "Connecte ton compte Google : tes radios et tes podcasts te suivent sur ton ordinateur et ton téléphone."],
];
let bulle = 0;
function afficherBulle() {
  $("#bulles-piste").style.transform = `translateX(${-100 * bulle}%)`;
  $("#points").innerHTML = BULLES.map((_, i) => `<i class="${i === bulle ? "actif" : ""}"></i>`).join("");
  const fin = bulle === BULLES.length - 1;
  $("#accueil-passer").textContent = fin ? "Plus tard" : "Passer";
  const b = $("#accueil-suivant");
  b.className = fin ? "bouton google" : "bouton";
  b.innerHTML = fin ? "<b>G</b> Se connecter avec Google" : "Suivant";
}
function ouvrirAccueil() {
  $("#bulles-piste").innerHTML = BULLES.map(([s, t, p]) => `<div class="une-bulle"><div class="rond-bulle">${s}</div><h2>${t}</h2><p>${p}</p></div>`).join("");
  bulle = 0; afficherBulle(); $("#accueil").hidden = false;
}
function fermerAccueil() { $("#accueil").hidden = true; ecrire("accueilVu", true); }
$("#accueil-passer").addEventListener("click", fermerAccueil);
$("#accueil-suivant").addEventListener("click", () => {
  if (bulle < BULLES.length - 1) { bulle++; afficherBulle(); }
  else { fermerAccueil(); window.connecterGoogle?.(); }
});

// ───────────────────────── Logos manquants ─────────────────────────
// Radios venues du téléphone sans logo : on cherche dans les radios connues, puis dans l'annuaire
async function completerLogos() {
  const sans = perso.filter((s) => !s.logo);
  if (!sans.length) return;
  let tout = [];
  try { tout = await chargerAnnuaire(); } catch {}
  let change = false;
  for (const s of sans) {
    const c = cleNom(s.nom).replace(/^(rts|radio)/, "");
    const connue = CATALOGUE.find((x) => cleNom(x.nom).replace(/^radio/, "") === c);
    if (connue) { s.logo = connue.logo; change = true; continue; }
    const parFlux = tout.find((r) => r.favicon && s.flux.includes(r.url_resolved));
    const parNom = tout.find((r) => r.favicon && r.cle === cleNom(s.nom));
    const r = parFlux || parNom;
    if (r) { s.logo = r.favicon; change = true; }
  }
  if (change) { ecrire("radiosPerso", perso); afficherRadios(); }
}

// ───────────────────────── Compte Google (voir compte.js) ─────────────────────────
let compteActuel = null, etatSync = "", statutPlus = { achete: false, offert: false }, suppressionDemandee = false;
function afficherCompte() {
  const z = $("#zone-compte"); if (!z) return;
  if (compteActuel) {
    const plus = statutPlus.achete ? "✓ Écho+ est actif. Merci !" : statutPlus.offert ? "✓ Écho+ t'est offert. Profite bien !" : "";
    z.innerHTML = `<div class="compte">${compteActuel.photo ? `<img src="${echap(compteActuel.photo)}" alt="" referrerpolicy="no-referrer">` : `<div class="ini">${echap((compteActuel.nom || "?")[0])}</div>`}
      <div><b>${echap(compteActuel.nom || "Connecté")}</b><small>${echap(compteActuel.email || "")}</small></div></div>
      <p class="${etatSync ? "doux" : "ok"}">${echap(etatSync || "✓ Synchronisé avec ton téléphone")}</p>
      ${plus ? `<p class="ok">${plus}</p>` : ""}
      <button class="bouton gris" id="b-deconnexion">Se déconnecter</button>
      <button class="bouton gris" id="b-supprimer-compte">${suppressionDemandee ? "Confirmer la suppression du compte" : "Supprimer mon compte"}</button>
      ${compteActuel.createur ? `<div class="offres">
        <h4>Offrir Écho+</h4>
        <p class="doux">Les comptes Google de ces adresses ont Écho+ gratuitement, sur la version bureau et le téléphone, dès qu'ils sont connectés. Retirer une adresse reprend l'accès.</p>
        <div class="ligne-offre"><input id="offre-adresse" type="email" inputmode="email" autocomplete="off" maxlength="254" placeholder="Adresse e-mail (compte Google)" aria-label="Adresse e-mail à qui offrir Écho+"><button class="bouton" id="b-offrir">Offrir</button></div>
        <p class="ok" id="offre-message" role="status"></p>
        <ul class="liste-offres" id="liste-offres"></ul>
      </div>` : ""}`;
    $("#b-deconnexion").onclick = () => window.deconnecterGoogle?.();
    // Double appui, comme dans l'appli : le compte et les données synchronisées sont effacés
    $("#b-supprimer-compte").onclick = () => {
      if (!suppressionDemandee) { suppressionDemandee = true; afficherCompte(); return; }
      suppressionDemandee = false; window.supprimerCompteGoogle?.();
    };
    if (compteActuel.createur) brancherOffres(); else arreterOffres();
  } else {
    z.innerHTML = `<button class="bouton google" id="b-connexion"><b>G</b> Se connecter avec Google</button>
      ${etatSync ? `<p class="erreur">${echap(etatSync)}</p>` : ""}`;
    $("#b-connexion").onclick = () => window.connecterGoogle?.();
    arreterOffres();
  }
  // Sauvegarde dans un fichier, connecté ou non
  z.insertAdjacentHTML("beforeend", `<div class="sauvegarde"><h4>Sauvegarde</h4>
    <p class="doux">Un fichier avec toutes tes radios et tes podcasts, à garder dans ton Drive.</p>
    <button class="bouton gris" id="b-exporter">Exporter une sauvegarde</button>
    <button class="bouton gris" id="b-restaurer">Restaurer</button>
    <input type="file" id="f-restaurer" accept=".json,application/json" hidden>
    <p class="ok" id="sauvegarde-message" role="status"></p></div>`);
  $("#b-exporter").onclick = () => { window.exporterSauvegarde?.(); $("#sauvegarde-message").textContent = "✓ Sauvegarde téléchargée"; };
  $("#b-restaurer").onclick = () => $("#f-restaurer").click();
  $("#f-restaurer").onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { await window.restaurerSauvegarde(await f.text()); $("#sauvegarde-message").textContent = "✓ Radios et podcasts restaurés"; }
    catch (err) { $("#sauvegarde-message").textContent = "Restauration impossible : " + err.message; }
    e.target.value = "";
  };
}

// Écho+ offert (réservé au créateur ; le serveur refuse ces changements à tout autre compte)
let offres = [], saisieOffre = "", messageOffre = "", finSuiviOffres = null;
function brancherOffres() {
  const champ = $("#offre-adresse"), bouton = $("#b-offrir");
  if (!champ || !window.echoOffres) return;
  champ.value = saisieOffre;
  champ.oninput = () => { saisieOffre = champ.value; messageOffre = ""; afficherMessageOffre(); };
  const envoyer = async () => {
    const a = champ.value.trim();
    if (a.length > 254 || !/^[^@\s/]+@[^@\s/]+\.[^@\s/]+$/.test(a)) { messageOffre = "Adresse e-mail invalide"; afficherMessageOffre(); return; }
    bouton.disabled = true; messageOffre = "Envoi…"; afficherMessageOffre();
    try { await window.echoOffres.offrir(a); saisieOffre = ""; champ.value = ""; messageOffre = `✓ Écho+ offert à ${a}`; }
    catch (e) { messageOffre = window.echoOffres.texteErreur(e); }
    bouton.disabled = false; afficherMessageOffre();
  };
  bouton.onclick = envoyer;
  champ.onkeydown = (e) => { if (e.key === "Enter") envoyer(); };
  afficherMessageOffre(); afficherListeOffres();
  if (!finSuiviOffres) finSuiviOffres = window.echoOffres.suivre(
    (l) => { offres = l; afficherListeOffres(); },
    (m) => { messageOffre = m; afficherMessageOffre(); });
}
function arreterOffres() { finSuiviOffres?.(); finSuiviOffres = null; offres = []; messageOffre = ""; }
function afficherMessageOffre() { const m = $("#offre-message"); if (m) m.textContent = messageOffre; }
function afficherListeOffres() {
  const l = $("#liste-offres"); if (!l) return;
  l.innerHTML = offres.length
    ? offres.map((o) => `<li><span>${echap(o.adresse)}</span><button class="bouton gris" data-retirer-offre="${echap(o.cle)}">Retirer</button></li>`).join("")
    : `<li class="doux">Aucune adresse pour le moment.</li>`;
  l.querySelectorAll("[data-retirer-offre]").forEach((b) => {
    b.onclick = async () => {
      const o = offres.find((x) => x.cle === b.dataset.retirerOffre);
      try { await window.echoOffres.retirer(b.dataset.retirerOffre); messageOffre = `Accès retiré à ${o?.adresse || ""}`; }
      catch (e) { messageOffre = window.echoOffres.texteErreur(e); }
      afficherMessageOffre();
    };
  });
}
window.echo = {
  catalogue: CATALOGUE,
  donnees: () => ({ radios: perso, podcasts: suivis, positions, theme, maj: +localStorage.getItem("maj") || 0 }),
  async appliquer(d) {
    perso = d.radios; suivis = d.podcasts; positions = d.positions;
    if (d.theme) theme = { mode: d.theme.mode || "sombre", couleur: d.theme.couleur || "rose" };
    for (const p of suivis) if (!p.couleur && p.image) p.couleur = await couleurImage(p.image);
    localStorage.setItem("radiosPerso", JSON.stringify(perso)); localStorage.setItem("podcasts", JSON.stringify(suivis));
    localStorage.setItem("positions", JSON.stringify(positions)); localStorage.setItem("theme", JSON.stringify(theme));
    localStorage.setItem("maj", String(d.maj));
    appliquerTheme(); afficherRadios(); afficherPodcasts();
    setTimeout(completerLogos, 500);
  },
  etatCompte(t) { etatSync = t; afficherCompte(); },
  compte(c) { compteActuel = c; afficherCompte(); },
  statutPlus(s) {
    if (s.achete === statutPlus.achete && s.offert === statutPlus.offert) return;
    statutPlus = s; afficherCompte();
  },
};

// ───────────────────────── Déplacer les vignettes (glisser-déposer) ─────────────────────────
function deplacable(grille, attr, onOrdre) {
  let tenue = null;
  grille.addEventListener("dragstart", (e) => {
    tenue = e.target.closest(`[${attr}]`); if (!tenue) return;
    tenue.classList.add("tenue"); e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", "");
  });
  grille.addEventListener("dragover", (e) => {
    if (!tenue) return; e.preventDefault();
    const cible = e.target.closest(`[${attr}]`); if (!cible || cible === tenue) return;
    // Animation douce des autres vignettes (FLIP)
    const avant = new Map([...grille.children].map((el) => [el, el.getBoundingClientRect()]));
    const r = cible.getBoundingClientRect();
    const apres = (e.clientX - r.left) > r.width / 2;
    grille.insertBefore(tenue, apres ? cible.nextSibling : cible);
    for (const el of grille.children) {
      const a = avant.get(el), b = el.getBoundingClientRect();
      if (!a || el === tenue) continue;
      const dx = a.left - b.left, dy = a.top - b.top;
      if (dx || dy) el.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: "none" }], { duration: 220, easing: "cubic-bezier(.3,.9,.4,1)" });
    }
  });
  grille.addEventListener("dragend", () => {
    if (!tenue) return; tenue.classList.remove("tenue"); tenue = null;
    onOrdre([...grille.querySelectorAll(`[${attr}]`)].map((el) => el.getAttribute(attr)));
  });
}
deplacable($("#grille-radios"), "data-radio", (ids) => {
  perso = ids.map((id) => perso.find((s) => s.id === id)).filter(Boolean); ecrire("radiosPerso", perso);
});
deplacable($("#grille-podcasts"), "data-podcast", (ids) => {
  suivis = ids.map((f) => suivis.find((p) => p.feed === f)).filter(Boolean); ecrire("podcasts", suivis);
});

// ───── Liens partagés depuis l'appli : ?radio=fip, ?flux=…&nom=…, ?podcast=…&titre=… ─────
function lienPartage() {
  const q = new URLSearchParams(location.search);
  const http = (u) => /^https?:\/\//i.test(u || "") && u.length < 2000;
  let radio = null, pod = null;
  if (q.get("radio")) { const c = CATALOGUE.find((x) => x.id === q.get("radio")); if (c) radio = { ...c, perso: true }; }
  if (!radio && http(q.get("flux"))) {
    const nom = (q.get("nom") || "Radio").trim().slice(0, 60);
    let h = 0; for (const c of nom) h = (h * 31 + c.charCodeAt(0)) | 0;
    const logo = /^https:\/\//.test(q.get("logo") || "") ? q.get("logo") : null;
    radio = { id: "lien-" + Math.abs(h).toString(36), nom, slogan: "Partagée avec Écho", couleur: "#E1017A", logo, flux: [q.get("flux")], meta: null, perso: true };
  }
  if (!radio && http(q.get("podcast"))) {
    const image = /^https:\/\//.test(q.get("image") || "") ? q.get("image") : null;
    pod = { feed: q.get("podcast"), titre: (q.get("titre") || "Podcast").slice(0, 120), auteur: (q.get("auteur") || "").slice(0, 120), image };
  }
  if (!radio && !pod) return;
  history.replaceState(null, "", location.pathname);
  const android = /android/i.test(navigator.userAgent);
  const carte = document.createElement("div");
  carte.className = "carte-lien";
  const img = radio ? radio.logo : pod.image;
  carte.innerHTML = `<button class="fermer-lien" aria-label="Fermer">✕</button>
    ${img ? `<img src="${echap(img)}" alt="">` : ""}
    <div class="txt"><small>${radio ? "Radio partagée avec vous" : "Podcast partagé avec vous"}</small><b>${echap(radio ? radio.nom : pod.titre)}</b>${pod?.auteur ? `<small>${echap(pod.auteur)}</small>` : ""}</div>
    <button class="bouton" data-go>${radio ? "Écouter" : "Ouvrir le podcast"}</button>
    ${android ? `<a class="appli-lien" href="https://play.google.com/store/apps/details?id=fr.aymeric.mesradios" target="_blank" rel="noopener">Écouter dans l'appli Écho pour Android</a>` : ""}`;
  document.body.appendChild(carte);
  carte.querySelector(".fermer-lien").onclick = () => carte.remove();
  carte.querySelector("[data-go]").onclick = () => {
    carte.remove();
    if (radio) {
      if (!perso.some((s) => s.id === radio.id || s.flux?.[0] === radio.flux[0]) && peutAjouter(perso.length)) { perso.push(radio); ecrire("radiosPerso", perso); afficherRadios(); }
      jouerRadio(perso.find((s) => s.id === radio.id || s.flux?.[0] === radio.flux[0]) || radio);
    } else ouvrirPodcast(suivis.find((x) => x.feed === pod.feed) || pod);
  };
}

// ───────────────────────── Démarrage ─────────────────────────
appliquerTheme();
afficherRadios();
afficherPodcasts();
requestAnimationFrame(() => allerPage(0));
window.addEventListener("resize", () => allerPage(page));
if (!lire("accueilVu", false)) ouvrirAccueil();
completerLogos();
lienPartage();
chargerAnnuaire().then(() => afficherRadios()).catch(() => {});
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

// ───── Logo : au survol il rebondit dans le flou puis se stabilise ─────
$(".marque")?.addEventListener("click", (e) => e.preventDefault());
$(".marque")?.addEventListener("mouseenter", (e) => {
  const m = e.currentTarget;
  if (m.classList.contains("echo")) return;
  m.classList.add("echo");
  setTimeout(() => m.classList.remove("echo"), 1150);
});
