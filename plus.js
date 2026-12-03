"use strict";
/* Écho — fonctions venues de l'appli Android : mode nuit, genres et ambiances, menu de rangement,
   partage, tri des épisodes, fiche du morceau, blind test et réveil radio.
   Ce fichier est chargé après app.js et réutilise ses fonctions (jouerRadio, afficherRadios…). */

const SITE_ECHO = "https://d4kent.github.io/echo/";

// ───────────────────────── Mode nuit (la lune) ─────────────────────────
// Assombrit tout, vignettes comprises ; un second appui revient au thème d'avant.
let nuit = lire("nuit", false);
function appliquerNuit() {
  document.documentElement.classList.toggle("nuit", nuit);
  const b = $("#bouton-nuit"); if (b) { b.classList.toggle("actif", nuit); b.title = nuit ? "Quitter le mode nuit" : "Mode nuit"; }
}
function basculerNuit() {
  nuit = !nuit; ecrire("nuit", nuit);
  // Fondu : le navigateur photographie la page avant, applique le changement, puis passe de l'une à l'autre
  const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (document.startViewTransition && !reduit) { document.startViewTransition(appliquerNuit); return; }
  // Navigateurs sans transition de vue (Firefox) : les couleurs et l'assombrissement glissent en 0,7 s
  const html = document.documentElement;
  html.classList.add("fondu-nuit"); appliquerNuit();
  clearTimeout(basculerNuit.fin); basculerNuit.fin = setTimeout(() => html.classList.remove("fondu-nuit"), 800);
}

// ───────────────────────── Partage (liens web Écho) ─────────────────────────
function lienRadio(s) {
  if (CATALOGUE.some((c) => c.id === s.id)) return SITE_ECHO + "?radio=" + encodeURIComponent(s.id);
  const q = new URLSearchParams({ nom: s.nom, flux: s.flux?.[0] || "" });
  if (/^https:\/\//.test(s.logo || "")) q.set("logo", s.logo);
  return SITE_ECHO + "?" + q;
}
function lienPodcast(p) {
  const q = new URLSearchParams({ podcast: p.feed, titre: p.titre });
  if (p.auteur) q.set("auteur", p.auteur);
  if (/^https:\/\//.test(p.image || "")) q.set("image", p.image);
  return SITE_ECHO + "?" + q;
}
async function partager(titre, texte, url) {
  try {
    if (navigator.share) await navigator.share({ title: titre, text: texte, url });
    else { await navigator.clipboard.writeText(`${texte} ${url}`); notifier("Lien copié : il n'y a plus qu'à le coller"); }
  } catch (err) { if (err.name !== "AbortError") notifier("Partage impossible sur cet appareil"); }
}
const partagerRadio = (s) => partager(s.nom, `J'écoute ${s.nom} sur Écho :`, lienRadio(s));
const partagerPodcast = (p) => partager(p.titre, `${p.titre}, à écouter sur Écho :`, lienPodcast(p));

// ───────────────────────── Genres (radios) et ambiances (podcasts) ─────────────────────────
const GENRES = [["pop", "Pop"], ["rock", "Rock"], ["electro", "Électro"], ["hiphop", "Hip-hop / Rap"], ["jazz", "Jazz / Soul"],
  ["classique", "Classique"], ["retro", "Années 80-90"], ["infos", "Infos"], ["humour", "Humour / Talk"]];
const AMBIANCES = [["detente", "Détente"], ["sommeil", "Sommeil"], ["trajets", "Trajets"], ["concentration", "Concentration"],
  ["sport", "Sport"], ["humeur", "Bonne humeur"]];
let rangement = lire("rangement", { choix: { r: null, p: null }, perso: { r: [], p: [] }, membres: {} });
const sauverRangement = () => ecrire("rangement", rangement);
const categories = (t) => [...(t === "r" ? GENRES : AMBIANCES), ...rangement.perso[t].map((c) => [c.id, c.nom])];
const cleElement = (t, id) => t + ":" + id;
const dans = (t, id, cat) => (rangement.membres[cleElement(t, id)] || []).includes(cat);
function basculerCategorie(t, id, cat) {
  const k = cleElement(t, id), l = rangement.membres[k] || [];
  rangement.membres[k] = l.includes(cat) ? l.filter((x) => x !== cat) : [...l, cat];
  if (!rangement.membres[k].length) delete rangement.membres[k];
  sauverRangement(); filtrer(t);
}
function ajouterCategorie(t) {
  const nom = (prompt(t === "r" ? "Nom du nouveau genre :" : "Nom de la nouvelle ambiance :") || "").trim().slice(0, 30);
  if (!nom) return null;
  const id = "perso-" + Date.now().toString(36);
  rangement.perso[t].push({ id, nom }); sauverRangement();
  return id;
}
function supprimerCategorie(t, id) {
  rangement.perso[t] = rangement.perso[t].filter((c) => c.id !== id);
  for (const k of Object.keys(rangement.membres)) {
    rangement.membres[k] = rangement.membres[k].filter((c) => c !== id);
    if (!rangement.membres[k].length) delete rangement.membres[k];
  }
  if (rangement.choix[t] === id) rangement.choix[t] = null;
  sauverRangement(); barreAmbiances(t); filtrer(t);
}

/** Barre au-dessus de la grille : « Tout » puis un genre / une ambiance par puce. */
function barreAmbiances(t) {
  const page = t === "r" ? "#page-radios" : "#page-podcasts";
  let barre = document.querySelector(`${page} .barre-ambiances`);
  if (!barre) {
    barre = document.createElement("div"); barre.className = "barre-ambiances"; barre.dataset.type = t;
    document.querySelector(page).prepend(barre);
    barre.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.ajout != null) { const id = ajouterCategorie(t); if (id) { rangement.choix[t] = id; sauverRangement(); } }
      else rangement.choix[t] = b.dataset.cat || null;
      sauverRangement(); barreAmbiances(t); filtrer(t);
    });
    barre.addEventListener("contextmenu", (e) => {
      const b = e.target.closest("button[data-cat^='perso-']"); if (!b) return;
      e.preventDefault();
      if (confirm(`Supprimer la catégorie « ${b.textContent} » ?`)) supprimerCategorie(t, b.dataset.cat);
    });
  }
  const choix = rangement.choix[t];
  barre.innerHTML = `<button class="${!choix ? "actif" : ""}" data-cat="">Tout</button>` +
    categories(t).map(([id, nom]) => `<button class="${choix === id ? "actif" : ""}" data-cat="${echap(id)}" ${id.startsWith("perso-") ? 'title="Clic droit pour supprimer"' : ""}>${echap(nom)}</button>`).join("") +
    `<button class="ajout" data-ajout title="${t === "r" ? "Nouveau genre" : "Nouvelle ambiance"}">+</button>`;
}
/** N'affiche que les vignettes de la catégorie choisie. */
function filtrer(t) {
  const choix = rangement.choix[t];
  const grille = t === "r" ? "#grille-radios" : "#grille-podcasts", attr = t === "r" ? "data-radio" : "data-podcast";
  let visibles = 0;
  document.querySelectorAll(`${grille} [${attr}]`).forEach((el) => {
    const ok = !choix || dans(t, el.getAttribute(attr), choix);
    el.hidden = !ok; if (ok) visibles++;
  });
  let vide = document.querySelector(`${grille} + .vide-categorie`);
  if (!vide) { vide = document.createElement("p"); vide.className = "vide vide-categorie"; document.querySelector(grille).after(vide); }
  const n = (t === "r" ? toutes() : suivis).length;
  vide.hidden = !choix || visibles > 0 || n === 0;
  vide.textContent = t === "r" ? "Aucune radio dans ce genre. Clic droit (ou appui long) sur une vignette pour la ranger."
    : "Aucun podcast dans cette ambiance. Clic droit (ou appui long) sur une vignette pour le ranger.";
}
const afficherRadiosOrigine = afficherRadios;
afficherRadios = function () { afficherRadiosOrigine(); filtrer("r"); };
const afficherPodcastsOrigine = afficherPodcasts;
afficherPodcasts = function () { afficherPodcastsOrigine(); filtrer("p"); };

// ───── Menu de rangement : clic droit ou appui long sur une vignette ─────
function fermerMenu() { document.querySelector(".menu-ranger")?.remove(); }
function ouvrirMenu(t, id, x, y) {
  fermerMenu();
  const radio = t === "r" ? toutes().find((s) => s.id === id) : null;
  const pod = t === "p" ? suivis.find((p) => p.feed === id) : null;
  if (!radio && !pod) return;
  const m = document.createElement("div"); m.className = "menu-ranger"; m.setAttribute("role", "menu");
  const rendre = () => {
    m.innerHTML = `<div class="menu-titre">${imgMenu(radio?.logo || pod?.image)}<b>${echap(radio?.nom || pod?.titre)}</b></div>
      <small class="doux">${t === "r" ? "Ranger dans un genre" : "Ranger dans une ambiance"}</small>
      <div class="menu-cats">${categories(t).map(([c, nom]) => `<button data-cat="${echap(c)}" class="${dans(t, id, c) ? "actif" : ""}">${dans(t, id, c) ? "✓ " : ""}${echap(nom)}</button>`).join("")}
        <button data-nouvelle>+ Nouveau</button></div>
      <div class="menu-actions"><button data-partager>Partager</button><button data-supprimer class="danger">Supprimer</button></div>`;
  };
  const imgMenu = (src) => src ? `<img src="${echap(src)}" alt="">` : "";
  rendre();
  document.body.append(m);
  const r = m.getBoundingClientRect();
  m.style.left = Math.max(8, Math.min(x, innerWidth - r.width - 8)) + "px";
  m.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + "px";
  m.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.cat) { basculerCategorie(t, id, b.dataset.cat); rendre(); return; }
    if (b.dataset.nouvelle != null) { const c = ajouterCategorie(t); if (c) { basculerCategorie(t, id, c); barreAmbiances(t); } rendre(); return; }
    fermerMenu();
    if (b.dataset.partager != null) radio ? partagerRadio(radio) : partagerPodcast(pod);
    if (b.dataset.supprimer != null) {
      if (radio) { perso = perso.filter((s) => s.id !== id); ecrire("radiosPerso", perso); afficherRadios(); }
      else { suivis = suivis.filter((p) => p.feed !== id); ecrire("podcasts", suivis); afficherPodcasts(); }
      delete rangement.membres[cleElement(t, id)]; sauverRangement();
    }
  });
}
document.addEventListener("pointerdown", (e) => { if (!e.target.closest(".menu-ranger")) fermerMenu(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") fermerMenu(); });
for (const [t, grille, attr] of [["r", "#grille-radios", "data-radio"], ["p", "#grille-podcasts", "data-podcast"]]) {
  const g = $(grille);
  g.addEventListener("contextmenu", (e) => {
    const el = e.target.closest(`[${attr}]`); if (!el) return;
    e.preventDefault(); ouvrirMenu(t, el.getAttribute(attr), e.clientX, e.clientY);
  });
  // Appui long sur écran tactile
  let minuterie = null, depart = null;
  g.addEventListener("touchstart", (e) => {
    const el = e.target.closest(`[${attr}]`); if (!el) return;
    const p = e.touches[0]; depart = [p.clientX, p.clientY];
    minuterie = setTimeout(() => { navigator.vibrate?.(20); ouvrirMenu(t, el.getAttribute(attr), depart[0], depart[1]); minuterie = null; }, 550);
  }, { passive: true });
  g.addEventListener("touchmove", (e) => { if (minuterie && Math.hypot(e.touches[0].clientX - depart[0], e.touches[0].clientY - depart[1]) > 12) { clearTimeout(minuterie); minuterie = null; } }, { passive: true });
  g.addEventListener("touchend", () => { clearTimeout(minuterie); minuterie = null; });
}

// ───────────────────────── Tri des épisodes (date / durée) ─────────────────────────
let triEpisodes = lire("triEpisodes", { par: "date", croissant: false });
/** « 1:02:03 », « 45:10 », « 3600 », « 1 h 24 », « 45 min » → secondes. */
function secondes(d) {
  d = String(d || "").trim(); if (!d) return 0;
  if (/^\d+$/.test(d)) return +d;
  if (/^\d+(:\d+){1,2}$/.test(d)) return d.split(":").reduce((a, x) => a * 60 + +x, 0);
  const h = /(\d+)\s*h/i.exec(d), m = /(\d+)\s*(min|mn|m\b)/i.exec(d) || /h\s*(\d+)/i.exec(d);
  return (h ? +h[1] * 3600 : 0) + (m ? +m[1] * 60 : 0);
}
function texteTri() { return (triEpisodes.par === "date" ? "Date" : "Durée") + (triEpisodes.croissant ? " ↑" : " ↓"); }
// Remplace l'affichage d'origine (qui ne savait trier que par date)
afficherEpisodes = function () {
  const p = podcastOuvert; if (!p?.episodes) return;
  const cle = triEpisodes.par === "date" ? (e) => e.date || 0 : (e) => secondes(e.duree);
  const sens = triEpisodes.croissant ? 1 : -1;
  const l = [...p.episodes].sort((a, b) => sens * (cle(a) - cle(b)) || (b.date || 0) - (a.date || 0));
  $("#p-tri").textContent = texteTri();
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
};
let triPrecedent = "";
// Nouveau tri choisi : on revient en haut de la liste (pas en bas)
const remonter = () => { const k = JSON.stringify(triEpisodes); if (k !== triPrecedent) { triPrecedent = k; $("#panneau-podcast").scrollTop = 0; $("#episodes").scrollTop = 0; } };
// Le bouton de tri ouvre un petit menu (l'ancien clic inversait simplement l'ordre)
$("#p-tri").replaceWith($("#p-tri").cloneNode(true));
$("#p-tri").addEventListener("click", (e) => {
  e.stopPropagation();
  document.querySelector(".menu-tri")?.remove();
  const m = document.createElement("div"); m.className = "menu-tri";
  m.innerHTML = [["date", false, "Date : plus récents"], ["date", true, "Date : plus anciens"], ["duree", false, "Durée : plus longs"], ["duree", true, "Durée : plus courts"]]
    .map(([par, cr, nom]) => `<button data-par="${par}" data-cr="${cr}" class="${triEpisodes.par === par && triEpisodes.croissant === cr ? "actif" : ""}">${nom}</button>`).join("");
  const r = e.currentTarget.getBoundingClientRect();
  m.style.top = r.bottom + 6 + "px"; m.style.right = Math.max(8, innerWidth - r.right) + "px";
  document.body.append(m);
  m.addEventListener("click", (ev) => {
    const b = ev.target.closest("button"); if (!b) return;
    triEpisodes = { par: b.dataset.par, croissant: b.dataset.cr === "true" }; ecrire("triEpisodes", triEpisodes);
    m.remove(); afficherEpisodes(); remonter();
  });
  setTimeout(() => document.addEventListener("pointerdown", function f(ev) { if (!m.contains(ev.target)) { m.remove(); document.removeEventListener("pointerdown", f); } }), 0);
});

// ───────────────────────── Fiche du morceau (clic sur le lecteur) ─────────────────────────
async function wikipedia(nom) {
  for (const langue of ["fr", "en"]) {
    try {
      const r = await json(`https://${langue}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(nom + " musique")}&srlimit=3&format=json&origin=*`);
      for (const h of r.query?.search || []) {
        const cle = cleNom(h.title.replace(/\s*\(.*\)/, ""));
        if (!cle.includes(cleNom(nom)) && !cleNom(nom).includes(cle)) continue;
        const s = await json(`https://${langue}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(h.title.replace(/ /g, "_"))}`);
        if (s.extract && s.type !== "disambiguation") return { texte: s.extract, lien: s.content_urls?.desktop?.page, image: s.thumbnail?.source };
      }
    } catch {}
  }
  return null;
}
async function ouvrirFiche() {
  if (courant?.type !== "radio" || blind.masque()) return;
  const s = toutes().find((x) => x.id === courant.id); const t = titres[courant.id];
  if (!t?.titre || t.emission) return;
  const enc = encodeURIComponent, q = `${t.artiste} ${t.titre}`.trim();
  const zone = $("#fiche");
  zone.innerHTML = `<img class="f-pochette" src="${echap(t.pochette || s.logo || "icons/icone-192.png")}" alt="">
    <h2>${echap(t.titre)}</h2><div class="f-artiste">${echap(t.artiste || "")}</div>
    <div class="f-album doux" id="f-album"></div>
    <div class="f-liens">
      <a href="https://www.deezer.com/search/${enc(q)}" target="_blank" rel="noopener">Deezer</a>
      <a href="https://open.spotify.com/search/${enc(q)}" target="_blank" rel="noopener">Spotify</a>
      <a href="https://www.youtube.com/results?search_query=${enc(q)}" target="_blank" rel="noopener">YouTube</a>
      <a href="https://music.apple.com/fr/search?term=${enc(q)}" target="_blank" rel="noopener">Apple Music</a>
    </div>
    <h3>${echap(t.artiste || "L'artiste")}</h3><p class="f-bio doux" id="f-bio">Recherche…</p>`;
  ouvrir("#panneau-morceau");
  // Album et année (Deezer)
  jsonp(`https://api.deezer.com/search?q=${enc(`artist:"${t.artiste}" track:"${t.titre}"`)}&limit=1&output=jsonp`).then(async (d) => {
    const x = d.data?.[0]; if (!x) return;
    let annee = "";
    try { annee = ((await jsonp(`https://api.deezer.com/album/${x.album.id}?output=jsonp`)).release_date || "").slice(0, 4); } catch {}
    const el = $("#f-album"); if (el) el.textContent = [x.album?.title, annee].filter(Boolean).join(" · ");
  }).catch(() => {});
  const w = t.artiste ? await wikipedia(t.artiste) : null;
  const bio = $("#f-bio"); if (!bio) return;
  if (w) bio.innerHTML = `${echap(w.texte)}${w.lien ? ` <a href="${echap(w.lien)}" target="_blank" rel="noopener">Wikipédia</a>` : ""}`;
  else bio.innerHTML = `Pas de biographie trouvée. <a href="https://www.last.fm/fr/music/${enc(t.artiste || "")}" target="_blank" rel="noopener">Voir sur Last.fm</a>`;
}

// ───────────────────────── Grand lecteur (clic sur la barre de lecture) ─────────────────────────
// Radio : grande pochette, titre, artiste, liens vers les plateformes et l'artiste en quelques lignes.
// Podcast : l'épisode en cours, avec sa barre de progression, -15 / +30, vitesse et son résumé.
// Les boutons ne refont rien eux-mêmes : ils « cliquent » sur ceux de la petite barre, qui savent déjà tout faire.
let grandOuvert = false, grandCle = "", bioArtiste = "";
const SVG_PARTAGE = `<svg viewBox="0 0 24 24"><path d="M18 8a3 3 0 1 0-2.8-4H15a3 3 0 0 0 .2 1l-6.3 3.2a3 3 0 1 0 0 3.6l6.3 3.2a3 3 0 1 0 .8-1.4l-6.3-3.2a3 3 0 0 0 0-.8l6.3-3.2A3 3 0 0 0 18 8Z"/></svg>`;
/** Le conteneur du grand lecteur, créé une seule fois. */
function grandConteneur() {
  let g = $("#grand");
  if (!g) {
    g = document.createElement("div"); g.id = "grand"; g.className = "grand-lecteur"; g.hidden = true;
    g.setAttribute("role", "dialog"); g.setAttribute("aria-label", "Lecteur");
    g.innerHTML = `<button class="g-fermer" aria-label="Réduire le lecteur" title="Réduire"><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button><div class="g-fond"></div><div class="fiche grand" id="g-zone"></div>`;
    document.body.append(g);
    g.querySelector(".g-fermer").onclick = reduireGrand;
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && grandOuvert) reduireGrand(); });
  }
  return g;
}
const DUREE_GRAND = 420, COURBE_GRAND = "cubic-bezier(.2,.9,.25,1)";
/** Rectangle de la barre de lecture → plein écran : le lecteur « s'agrandit ». */
function agrandir() {
  const g = grandConteneur(), barre = $("#lecteur"), r = barre.getBoundingClientRect();
  g.hidden = false;
  const fin = g.getBoundingClientRect();
  const rayon = getComputedStyle(barre).borderRadius || "28px";
  g.animate([
    { top: r.top + "px", left: r.left + "px", width: r.width + "px", height: r.height + "px", borderRadius: rayon },
    { top: fin.top + "px", left: fin.left + "px", width: fin.width + "px", height: fin.height + "px", borderRadius: getComputedStyle(g).borderRadius },
  ], { duration: DUREE_GRAND, easing: COURBE_GRAND });
  $("#g-zone").animate([{ opacity: 0, transform: "translateY(24px)" }, { opacity: 1, transform: "none" }], { duration: 300, delay: 140, easing: "ease-out", fill: "backwards" });
  barre.classList.add("agrandi");
}
/** Plein écran → retour dans la barre de lecture. */
function reduireGrand() {
  const g = $("#grand"); if (!g || g.hidden || g._ferme) return;
  const barre = $("#lecteur"), d = g.getBoundingClientRect(), r = barre.getBoundingClientRect();
  g._ferme = true; grandOuvert = false;
  $("#g-zone").animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: "forwards" });
  const a = g.animate([
    { top: d.top + "px", left: d.left + "px", width: d.width + "px", height: d.height + "px" },
    { top: r.top + "px", left: r.left + "px", width: r.width + "px", height: r.height + "px", borderRadius: getComputedStyle(barre).borderRadius || "28px" },
  ], { duration: 340, easing: "cubic-bezier(.4,0,.2,1)" });
  a.onfinish = () => { g.hidden = true; g._ferme = false; barre.classList.remove("agrandi"); $("#g-zone").getAnimations().forEach((x) => x.cancel()); };
}
function ouvrirGrand() {
  grandConteneur();
  const zone = $("#g-zone");
  zone.className = "fiche grand";
  zone.innerHTML = `<img class="f-pochette" id="g-poch" alt="">
    <div class="g-source" id="g-source"></div>
    <h2 id="g-titre"></h2><div class="f-artiste" id="g-artiste"></div>
    <div class="g-prog" id="g-prog"><span id="g-temps">0:00</span><input type="range" id="g-barre" min="0" max="1000" value="0" aria-label="Position"><span id="g-reste">0:00</span></div>
    <div class="g-commandes">
      <button class="g-petit" data-l="l-moins15" id="g-moins15">−15</button>
      <button class="lire" data-l="l-lire" id="g-lire" aria-label="Lecture / pause"></button>
      <button class="g-petit" data-l="l-plus30" id="g-plus30">+30</button>
    </div>
    <div class="g-outils">
      <button class="g-petit" data-l="l-vitesse" id="g-vitesse"></button>
      <button class="g-petit" data-l="l-sommeil" id="g-sommeil"></button>
      <button class="g-petit" data-l="l-direct" id="g-direct">Direct</button>
      <button class="g-petit g-icone" data-l="l-partage" aria-label="Partager" title="Partager">${SVG_PARTAGE}</button>
      <label class="g-volume"><svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4V9Zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4Z"/></svg><input type="range" id="g-volume" min="0" max="100" aria-label="Volume"></label>
    </div>
    <div class="f-liens" id="g-liens"></div>
    <div id="g-plus"></div>`;
  zone.onclick = (e) => {
    const b = e.target.closest("[data-l]"); if (b) { $("#" + b.dataset.l)?.click(); setTimeout(majGrand, 50); return; }
    if (e.target.closest("[data-episodes]")) { reduireGrand(); ouvrirPodcast(courant.podcast); }
  };
  zone.oninput = (e) => {
    if (e.target.id === "g-barre") { const l = $("#l-barre"); l.value = e.target.value; l.dispatchEvent(new Event("input", { bubbles: true })); }
    if (e.target.id === "g-volume") { const l = $("#l-volume"); l.value = e.target.value; l.dispatchEvent(new Event("input", { bubbles: true })); }
  };
  grandCle = "";
  grandOuvert = true;
  majGrand();
  agrandir();
}
function majGrand() {
  if (!grandOuvert) return;
  if (!courant) { reduireGrand(); return; }
  const pod = courant.type === "podcast";
  const s = pod ? null : toutes().find((x) => x.id === courant.id);
  const t = pod ? null : titres[courant.id];
  const cache = blind.masque(), morceau = !pod && !cache && t?.titre && !t.emission;
  const titre = pod ? courant.episode.titre : cache ? "Devine le morceau !" : morceau ? t.titre : t?.titre || s?.nom || "";
  const artiste = pod ? courant.podcast.titre : cache ? "Blind test" : morceau ? t.artiste || "" : s?.slogan || "";
  const poch = pod ? courant.episode.image || courant.podcast.image : !cache && t?.pochette || s?.logo;
  const cle = [courant.type, courant.id || courant.episode?.audio, titre, artiste, poch].join("|");
  if (cle !== grandCle) {
    grandCle = cle;
    const img = $("#g-poch"); if (img && poch && img.getAttribute("src") !== poch) img.src = poch;
    $(".g-fond").style.backgroundImage = poch ? `url("${String(poch).replace(/"/g, "%22")}")` : "";
    $("#g-source").innerHTML = pod ? "Podcast" : `<i class="g-point"></i>${echap(s?.nom || "")}`;
    $("#g-titre").textContent = titre; $("#g-artiste").textContent = artiste;
    const q = morceau ? `${t.artiste} ${t.titre}`.trim() : "";
    const enc = encodeURIComponent;
    $("#g-liens").innerHTML = morceau ? `
      <a href="https://open.spotify.com/search/${enc(q)}" target="_blank" rel="noopener">Spotify</a>
      <a href="https://www.deezer.com/search/${enc(q)}" target="_blank" rel="noopener">Deezer</a>
      <a href="https://music.youtube.com/search?q=${enc(q)}" target="_blank" rel="noopener">YouTube Music</a>
      <a href="https://music.apple.com/fr/search?term=${enc(q)}" target="_blank" rel="noopener">Apple Music</a>` : "";
    const plus = $("#g-plus");
    if (pod) {
      const e = courant.episode;
      const date = e.date ? new Date(e.date).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "";
      plus.innerHTML = `${date || e.duree ? `<p class="doux g-date">${echap([date, e.duree].filter(Boolean).join(" · "))}</p>` : ""}
        ${e.resume ? `<h3>À propos de l'épisode</h3><p class="f-bio doux">${echap(e.resume)}</p>` : ""}
        <button class="bouton gris g-episodes" data-episodes>Tous les épisodes</button>`;
    } else if (morceau && t.artiste) {
      plus.innerHTML = `<h3>${echap(t.artiste)}</h3><p class="f-bio doux" id="g-bio">Recherche…</p>`;
      const nom = t.artiste;
      wikipedia(nom).then((w) => {
        const bio = $("#g-bio"); if (!bio || $("#g-artiste").textContent !== nom) return;
        bio.innerHTML = w ? `${echap(w.texte)}${w.lien ? ` <a href="${echap(w.lien)}" target="_blank" rel="noopener">Wikipédia</a>` : ""}` : "Pas de biographie trouvée.";
      });
    } else plus.innerHTML = "";
  }
  // Commandes : même état que la petite barre
  const copie = (id, gid) => { const l = $("#" + id), g = $("#" + gid); if (!l || !g) return; g.hidden = l.hidden; if (gid !== "g-lire") g.textContent = l.textContent; };
  copie("l-moins15", "g-moins15"); copie("l-plus30", "g-plus30"); copie("l-vitesse", "g-vitesse"); copie("l-sommeil", "g-sommeil"); copie("l-direct", "g-direct");
  $("#g-lire").className = $("#l-lire").className;
  $("#g-prog").hidden = $("#l-progression").hidden;
  if (document.activeElement?.id !== "g-barre") $("#g-barre").value = $("#l-barre").value;
  $("#g-temps").textContent = $("#l-temps").textContent; $("#g-reste").textContent = $("#l-reste").textContent;
  if (document.activeElement?.id !== "g-volume") $("#g-volume").value = $("#l-volume").value;
  $(".g-point")?.classList.toggle("eteint", audio.paused);
}
setInterval(majGrand, 500);
audio.addEventListener("play", majGrand); audio.addEventListener("pause", majGrand);

// ───────────────────────── Blind test ─────────────────────────
/** Comparaison de ce qui a été dit avec la réponse, y compris « à l'oreille » (comme l'appli Android). */
const Comparaison = (() => {
  const vides = new Set(["the", "le", "la", "les", "l", "un", "une", "des", "de", "du", "d", "a", "and", "et", "n", "feat", "ft", "featuring",
    "remix", "edit", "radio", "version", "remastered", "live", "c", "est", "ce", "je", "crois", "pense", "que", "qui", "chante", "chanson",
    "titre", "artiste", "euh", "alors"]);
  const normaliser = (s) => String(s || "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[([].*?[)\]]/g, " ").replace(/\s-\s.*$/, " ").replace(/&/g, " and ").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
  const mots = (s) => normaliser(s).split(" ").filter((m) => m && !vides.has(m));
  const chiffres = { 1: "an", 2: "tu", 3: "tri", 4: "far", 5: "faiv", 6: "siks", 7: "sevan", 8: "ait", 9: "nain", 10: "tan" };
  function cle(mot, chDur = false) {
    let s = normaliser(mot).replace(/ /g, ""); if (!s) return s;
    s = s.replace(/[0-9]+/g, (n) => chiffres[n] || n);
    s = s.replace(/sch/g, "ch").replace(/sh/g, "ch").replace(/ph/g, "f").replace(/th/g, "t").replace(/gh/g, "g")
      .replace(/ck/g, "k").replace(/qu/g, "k").replace(/q/g, "k").replace(/c(?=[eiy])/g, "s").replace(/ch/g, chDur ? "k" : "x").replace(/c/g, "k")
      .replace(/g(?=[eiy])/g, "j").replace(/x/g, chDur ? "ks" : "x").replace(/z/g, "s").replace(/w/g, "v").replace(/y/g, "i").replace(/h/g, "");
    s = s.replace(/[aeiou]+/g, "a").replace(/(.)\1+/g, "$1");
    if (s.length > 3) s = s.replace(/a$/, "");
    if (s.length > 3) s = s.replace(/[stdx]$/, "");
    if (s.length > 3) s = s.replace(/a$/, "");
    return s;
  }
  const cles = (m) => new Set([cle(m), cle(m, true)]);
  function distance(a, b) {
    const d = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      let prec = d[0]; d[0] = i;
      for (let j = 1; j <= b.length; j++) { const tmp = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prec + (a[i - 1] === b[j - 1] ? 0 : 1)); prec = tmp; }
    }
    return d[b.length];
  }
  function proche(a, b) {
    if (a === b) return true;
    const tol = b.length >= 8 ? 2 : b.length >= 4 ? 1 : 0;
    if (tol && Math.abs(a.length - b.length) <= tol && distance(a, b) <= tol) return true;
    if (b.length < 3) return false;
    const ka = cles(a), kb = cles(b);
    for (const x of ka) if (kb.has(x)) return true;
    if (b.length >= 6) for (const x of ka) for (const y of kb) if (y.length >= 4 && Math.abs(x.length - y.length) <= 1 && distance(x, y) <= 1) return true;
    return false;
  }
  function correspond(dit, cible) {
    const d = normaliser(dit), c = normaliser(cible);
    if (!c || !d) return false;
    if (c.length >= 3 && ` ${d} `.includes(` ${c} `)) return true;
    let mc = mots(cible); if (!mc.length) mc = c.split(" ");
    const md = mots(dit); if (!md.length) return false;
    const trouves = mc.filter((m) => md.some((x) => proche(x, m))).length;
    if (trouves >= Math.max(1, Math.ceil(mc.length * 0.6))) return true;
    const kc = cles(mc.join("")); if ([...kc].every((k) => k.length < 3)) return false;
    for (let i = 0; i < md.length; i++) for (let f = i; f < Math.min(md.length, i + mc.length + 3); f++) {
      for (const a of cles(md.slice(i, f + 1).join(""))) for (const b of kc) {
        if (a === b) return true;
        const tol = b.length >= 9 ? 2 : b.length >= 5 ? 1 : 0;
        if (tol && Math.abs(a.length - b.length) <= tol && distance(a, b) <= tol) return true;
      }
    }
    return false;
  }
  const EN = new Set("the you your me my i im it its of in to and love baby night dont cant wont is are be we all what get got like just with for this that girl boy heart time dance go up down way life world".split(" "));
  const FR = new Set("le la les je tu il elle nous vous mon ma mes ton ta un une des du et pas est sur dans pour qui que amour toi moi coeur vie nuit".split(" "));
  function anglais(artiste, titre) {
    const m = normaliser(`${titre} ${artiste}`).split(" ");
    return m.filter((x) => EN.has(x)).length > m.filter((x) => FR.has(x)).length && !/[éèêàùçôîœ]/i.test(titre + artiste);
  }
  return { correspond, anglais };
})();

const blind = (() => {
  const DELAI = 3000, DUREE = 35000, BONUS = 12000, GRATUITES = 5;
  let etat = lire("blindtest", { score: 0, manches: 0, serie: 0, record: 0, jour: "", manchesJour: 0 });
  let actif = false, phase = "attente", morceau = null, cle = null, debut = 0, artisteOk = false, titreOk = false, bonus = false, points = 0;
  let reco = null, ecoute = false, minuterieFin = null, volumeAvant = null, micFlux = null, analyseur = null;
  const Reco = window.SpeechRecognition || window.webkitSpeechRecognition;
  const sauver = () => ecrire("blindtest", etat);

  function carte() {
    let c = $("#carte-blind");
    if (!c) {
      c = document.createElement("div"); c.id = "carte-blind"; c.className = "carte-blind";
      $("#lecteur").before(c);
      c.addEventListener("click", (e) => { if (e.target.closest("[data-passer]")) passer(); if (e.target.closest("[data-quitter]")) activer(false); });
    }
    return c;
  }
  function rendre() {
    const c = carte(); c.hidden = !actif;
    if (!actif) return;
    const tete = `<div class="b-tete"><b>Blind test</b><span class="doux">${etat.score} pts · série ${etat.serie} · record ${etat.record}</span><button class="lien" data-quitter>Quitter</button></div>`;
    let corps = "";
    if (!Reco) corps = `<p>La reconnaissance vocale n'existe pas dans ce navigateur. Ouvre Écho dans Chrome ou Edge pour jouer.</p>`;
    else if (phase === "attente") corps = `<p class="doux">${courant?.type === "radio" ? "Le prochain morceau lance une manche. Prépare-toi !" : "Lance une radio pour jouer."}</p>`;
    else if (phase === "ecoute") corps = `<div class="b-ecoute"><div class="b-micro"></div><div class="b-txt"><b>Je t'écoute… artiste et/ou titre ?</b>
        <div class="b-barres">${"<i></i>".repeat(14)}</div>
        ${artisteOk ? `<div class="b-ok">Artiste ✓ ${echap(morceau.artiste)}</div>` : ""}${titreOk ? `<div class="b-ok">Titre ✓ ${echap(morceau.titre)}</div>` : ""}</div>
        <button class="lien" data-passer>Passer</button></div>`;
    else if (phase === "revele") corps = `<div class="b-revele">${morceau.pochette ? `<img src="${echap(morceau.pochette)}" alt="">` : ""}
        <div class="b-txt"><b class="${titreOk ? "" : "doux"}">${titreOk ? "✓" : "✗"} ${echap(morceau.titre)}</b>
        ${morceau.artiste ? `<div class="${artisteOk ? "" : "doux"}">${artisteOk ? "✓" : "✗"} ${echap(morceau.artiste)}</div>` : ""}
        ${bonus && points ? `<small class="b-bonus">Bonus rapidité +1</small>` : ""}</div><span class="b-points">${points ? "+" + points : "0"}</span></div>`;
    c.innerHTML = tete + corps;
  }
  const masque = () => actif && (phase === "attente" && morceau != null || phase === "ecoute");
  function cacher() {
    document.body.classList.toggle("blind-masque", masque());
    if (masque() && courant?.type === "radio") {
      const s = toutes().find((x) => x.id === courant.id);
      $("#l-titre").textContent = "Devine le morceau !";
      if (s?.logo && $("#l-pochette").getAttribute("src") !== s.logo) $("#l-pochette").src = s.logo;
      if ("mediaSession" in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: s?.nom || "Écho", artist: "Blind test" });
    }
  }
  function mancheGratuite() {
    if (window.echoPremium === true) return true;
    const j = new Date().toISOString().slice(0, 10);
    if (etat.jour !== j) { etat.jour = j; etat.manchesJour = 0; }
    if (etat.manchesJour >= GRATUITES) return false;
    etat.manchesJour++; sauver(); return true;
  }
  function titreRecu(t) {
    if (!actif || !t || t.emission || !(t.titre || t.artiste)) return;
    const k = `${t.artiste}|${t.titre}`;
    if (k === cle) { if (t.pochette && morceau && !morceau.pochette) morceau.pochette = t.pochette; return; }
    if (!mancheGratuite()) {
      activer(false);
      notifier(`Tes ${GRATUITES} manches gratuites du jour sont jouées. Avec Écho+, le blind test est illimité.`);
      return;
    }
    arreterEcoute(); cle = k; morceau = { ...t };
    artisteOk = titreOk = bonus = false; points = 0; phase = "attente";
    rendre(); cacher();
    setTimeout(() => { if (cle === k && actif) ecouter(); }, DELAI);
  }
  function ecouter() {
    if (!Reco) return;
    phase = "ecoute"; debut = Date.now(); ecoute = true;
    volumeAvant = audio.volume; audio.volume = Math.min(audio.volume, 0.3);
    rendre(); cacher(); lancer();
    clearTimeout(minuterieFin); minuterieFin = setTimeout(finir, DUREE);
  }
  function lancer() {
    if (!ecoute) return;
    reco = new Reco();
    reco.lang = Comparaison.anglais(morceau.artiste, morceau.titre) ? "en-US" : "fr-FR";
    reco.continuous = true; reco.interimResults = true; reco.maxAlternatives = 5;
    reco.onresult = (e) => {
      const phrases = [];
      for (let i = e.resultIndex; i < e.results.length; i++) for (const alt of e.results[i]) phrases.push(alt.transcript);
      verifier(phrases);
    };
    reco.onerror = (e) => { if (e.error === "not-allowed" || e.error === "service-not-allowed") { notifier("Autorise le micro pour jouer au blind test."); activer(false); } };
    reco.onend = () => { if (ecoute && phase === "ecoute") setTimeout(lancer, 200); };
    try { reco.start(); } catch {}
  }
  function verifier(phrases) {
    if (phase !== "ecoute") return;
    const rapide = Date.now() - debut < BONUS;
    for (const p of phrases) {
      if (!artisteOk && morceau.artiste && Comparaison.correspond(p, morceau.artiste)) { artisteOk = true; if (rapide) bonus = true; rendre(); }
      if (!titreOk && Comparaison.correspond(p, morceau.titre)) { titreOk = true; if (rapide) bonus = true; rendre(); }
    }
    if (titreOk && (artisteOk || !morceau.artiste)) finir();
  }
  function arreterEcoute() {
    ecoute = false; clearTimeout(minuterieFin);
    try { reco?.abort(); } catch {} reco = null;
    if (volumeAvant != null) { audio.volume = volumeAvant; volumeAvant = null; }
  }
  function finir() {
    if (phase === "revele" || !morceau) return;
    arreterEcoute();
    points = (artisteOk ? 1 : 0) + (titreOk ? 1 : 0) + (bonus && (artisteOk || titreOk) ? 1 : 0);
    etat.score += points; etat.manches++; etat.serie = points ? etat.serie + 1 : 0; etat.record = Math.max(etat.record, etat.serie); sauver();
    phase = "revele"; rendre(); cacher(); majLecteur();
  }
  function passer() { if (phase === "ecoute" || phase === "attente" && morceau) finir(); }
  async function micro(oui) {
    if (!oui) { micFlux?.getTracks().forEach((t) => t.stop()); micFlux = null; analyseur = null; return; }
    try {
      micFlux = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AudioContext(); analyseur = ctx.createAnalyser(); analyseur.fftSize = 512;
      ctx.createMediaStreamSource(micFlux).connect(analyseur);
    } catch { /* sans niveau sonore : les barres restent immobiles */ }
  }
  // Barres du micro : le volume de la voix, jamais les mots (pas de triche)
  const donnees = new Uint8Array(256);
  (function animer() {
    requestAnimationFrame(animer);
    if (phase !== "ecoute" || !analyseur) return;
    analyseur.getByteTimeDomainData(donnees);
    let s = 0; for (const v of donnees) s += (v - 128) ** 2;
    const niveau = Math.min(1, Math.sqrt(s / donnees.length) / 30);
    document.querySelectorAll(".b-barres i").forEach((b, i) => {
      const forme = 0.35 + 0.65 * Math.abs(Math.sin(i * 1.7 + 0.6));
      b.style.height = (3 + 15 * niveau * forme) + "px"; b.classList.toggle("fort", niveau > 0.08);
    });
  })();
  function activer(oui) {
    actif = oui;
    $("#bouton-blind")?.classList.toggle("actif", oui);
    if (!oui) { arreterEcoute(); phase = "attente"; morceau = null; cle = null; micro(false); }
    else {
      micro(true);
      phase = "attente"; morceau = null; cle = null;
      const t = courant?.type === "radio" ? titres[courant.id] : null;
      cle = t ? `${t.artiste}|${t.titre}` : null; // le morceau déjà affiché ne compte pas
    }
    rendre(); cacher(); majLecteur();
  }
  // Nouveau titre sur la radio écoutée → nouvelle manche ; changement de radio → manche annulée
  let radioSuivie = null;
  setInterval(() => {
    if (!actif) return;
    const id = courant?.type === "radio" && !audio.paused ? courant.id : null;
    if (id !== radioSuivie) { radioSuivie = id; arreterEcoute(); phase = "attente"; morceau = null; cle = id && titres[id] ? `${titres[id].artiste}|${titres[id].titre}` : null; rendre(); cacher(); }
    if (id) titreRecu(titres[id]);
  }, 1000);
  return { activer, basculer: () => activer(!actif), masque, cacher, get actif() { return actif; } };
})();

// Le lecteur et la vignette en cours ne montrent rien tant que la manche n'est pas finie
const majLecteurOrigine = majLecteur;
majLecteur = function () { majLecteurOrigine(); if (typeof blind !== "undefined") blind.cacher(); };

// ───────────────────────── Réveil radio (Écho+) ─────────────────────────
let reveil = lire("reveil", { actif: false, heure: "07:00", jours: [1, 2, 3, 4, 5], radio: null, dernier: "" });
const NOMS_JOURS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
let verrouEcran = null;
async function garderEveille(oui) {
  try {
    if (oui && !verrouEcran && navigator.wakeLock) { verrouEcran = await navigator.wakeLock.request("screen"); verrouEcran.addEventListener("release", () => (verrouEcran = null)); }
    if (!oui && verrouEcran) { await verrouEcran.release(); verrouEcran = null; }
  } catch {}
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && reveil.actif) garderEveille(true); });
function prochainReveil(depuis = new Date()) {
  const [h, m] = reveil.heure.split(":").map(Number);
  const d = new Date(depuis); d.setHours(h, m, 0, 0);
  if (d <= depuis) d.setDate(d.getDate() + 1);
  for (let i = 0; i < 7 && reveil.jours.length; i++) {
    const j = (d.getDay() + 6) % 7 + 1; if (reveil.jours.includes(j)) break; d.setDate(d.getDate() + 1);
  }
  return d;
}
function sonner() {
  const s = toutes().find((x) => x.id === reveil.radio) || toutes()[0];
  if (!s) return;
  audio.volume = Math.max(audio.volume, 0.6);
  jouerRadio(s).catch?.(() => {});
  setTimeout(() => {
    if (!audio.paused) return;
    // Le navigateur a bloqué le son : un grand bouton pour lancer la radio
    const f = document.createElement("div"); f.className = "alerte-reveil";
    f.innerHTML = `<b>Réveil</b><span>${echap(s.nom)}</span><button class="bouton">Écouter</button>`;
    f.querySelector("button").onclick = () => { f.remove(); jouerRadio(s); };
    document.body.append(f);
  }, 4000);
  if (!reveil.jours.length) { reveil.actif = false; ecrire("reveil", reveil); garderEveille(false); }
}
setInterval(() => {
  if (!reveil.actif || window.echoPremium !== true) return;
  const n = new Date(), cleMinute = n.toISOString().slice(0, 16);
  const [h, m] = reveil.heure.split(":").map(Number);
  const jour = (n.getDay() + 6) % 7 + 1;
  if (n.getHours() === h && n.getMinutes() === m && (!reveil.jours.length || reveil.jours.includes(jour)) && reveil.dernier !== cleMinute) {
    reveil.dernier = cleMinute; ecrire("reveil", reveil); sonner();
  }
}, 10000);
/** Déroulé maison pour choisir la radio (la liste du navigateur ne suit pas le thème d'Écho). */
function deroule() {
  const l = toutes(), c = l.find((s) => s.id === reveil.radio) || l[0];
  const logo = (s) => s?.logo ? `<img src="${echap(s.logo)}" alt="">` : `<span class="r-initiale">${echap((s?.nom || "?")[0])}</span>`;
  return `<div class="r-deroule">
    <button class="r-choisie" data-ouvrir aria-haspopup="listbox" aria-expanded="false">${logo(c)}<span>${echap(c?.nom || "Aucune radio")}</span><i class="r-fleche"></i></button>
    <div class="r-liste" role="listbox" hidden>${l.map((s) => `<button role="option" data-radio-reveil="${echap(s.id)}" class="${s.id === c?.id ? "actif" : ""}" aria-selected="${s.id === c?.id}">${logo(s)}<span>${echap(s.nom)}</span>${s.id === c?.id ? '<b class="r-coche">✓</b>' : ""}</button>`).join("")}</div>
  </div>`;
}
// Logo introuvable : on met l'initiale de la radio à la place
document.addEventListener("error", (e) => {
  const im = e.target; if (im.tagName !== "IMG" || !im.closest(".r-deroule")) return;
  const i = document.createElement("span"); i.className = "r-initiale";
  i.textContent = (im.closest("button")?.querySelector("span")?.textContent || "?")[0]; im.replaceWith(i);
}, true);
document.addEventListener("pointerdown", (e) => {
  if (e.target.closest(".r-deroule")) return;
  document.querySelectorAll(".r-deroule.ouvert").forEach((d) => { d.classList.remove("ouvert"); d.querySelector(".r-liste").hidden = true; });
});
function sectionReveil() {
  let sec = $("#section-reveil");
  if (!sec) {
    sec = document.createElement("section"); sec.className = "carte"; sec.id = "section-reveil";
    $("#zone-compte").closest("section").after(sec);
    sec.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.ouvrir != null) {
        const d = b.closest(".r-deroule"), ouvert = !d.classList.contains("ouvert");
        d.classList.toggle("ouvert", ouvert); d.querySelector(".r-liste").hidden = !ouvert; b.setAttribute("aria-expanded", ouvert);
        if (ouvert) d.querySelector(".r-liste .actif")?.scrollIntoView({ block: "nearest" });
        return;
      }
      if (b.dataset.radioReveil) reveil.radio = b.dataset.radioReveil;
      if (b.dataset.jour) { const j = +b.dataset.jour; reveil.jours = reveil.jours.includes(j) ? reveil.jours.filter((x) => x !== j) : [...reveil.jours, j].sort(); }
      ecrire("reveil", reveil); sectionReveil();
    });
    sec.addEventListener("change", (e) => {
      if (e.target.id === "r-actif") { reveil.actif = e.target.checked; garderEveille(reveil.actif); if (reveil.actif && !reveil.radio) reveil.radio = toutes()[0]?.id || null; }
      if (e.target.id === "r-heure") reveil.heure = e.target.value || "07:00";
      ecrire("reveil", reveil); sectionReveil();
    });
  }
  if (window.echoPremium !== true) {
    sec.innerHTML = `<h3>Réveil radio</h3><p class="doux">Ta radio démarre toute seule à l'heure choisie. Inclus dans Écho+ (abonnement pris dans l'appli Android, avec le même compte Google).</p>`;
    return;
  }
  const p = reveil.actif ? prochainReveil() : null;
  sec.innerHTML = `<h3>Réveil radio</h3>
    <label class="interrupteur"><span><b>Réveil activé</b><small class="doux">${p ? "Prochaine sonnerie : " + p.toLocaleString("fr-FR", { weekday: "long", hour: "2-digit", minute: "2-digit" }) : "Laisse cet onglet ouvert : l'ordinateur ne se mettra pas en veille."}</small></span>
      <input type="checkbox" id="r-actif" ${reveil.actif ? "checked" : ""}><i></i></label>
    <div class="r-ligne"><input type="time" id="r-heure" value="${echap(reveil.heure)}">
      ${deroule()}</div>
    <div class="r-jours">${NOMS_JOURS.map((n, i) => `<button data-jour="${i + 1}" class="${reveil.jours.includes(i + 1) ? "actif" : ""}">${n}</button>`).join("")}</div>
    ${reveil.jours.length ? "" : `<p class="doux">Aucun jour choisi : le réveil sonnera une seule fois.</p>`}
    <p class="doux">Pour un vrai réveil, même téléphone éteint : l'appli Écho pour Android.</p>`;
}
const afficherOptionsOrigine = afficherOptions;
afficherOptions = function () { afficherOptionsOrigine(); sectionReveil(); sectionMini(); };
if (reveil.actif) garderEveille(true);

// ───────────────────────── Mini-lecteur flottant (version bureau) ─────────────────────────
// Au lancement d'une radio, une petite fenêtre toujours au premier plan montre la pochette, le titre,
// l'artiste et des raccourcis pour retrouver le morceau sur les plateformes.
// Chrome / Edge : « Document Picture-in-Picture » (fenêtre qui reste au-dessus des autres) ;
// ailleurs : une petite fenêtre classique.
let miniActif = lire("miniLecteur", true);
let mini = null, miniRadio = null, miniCle = "";
const PLATEFORMES = [
  ["Spotify", "#1DB954", (q) => `https://open.spotify.com/search/${encodeURIComponent(q)}`],
  ["Deezer", "#A238FF", (q) => `https://www.deezer.com/search/${encodeURIComponent(q)}`],
  ["YouTube Music", "#FF0033", (q) => `https://music.youtube.com/search?q=${encodeURIComponent(q)}`],
  ["Apple Music", "#FA2D48", (q) => `https://music.apple.com/fr/search?term=${encodeURIComponent(q)}`],
  ["Amazon Music", "#25D1DA", (q) => `https://music.amazon.fr/search/${encodeURIComponent(q)}`],
  ["Qobuz", "#4A90E2", (q) => `https://www.qobuz.com/fr-fr/search?q=${encodeURIComponent(q)}`],
];
const STYLE_MINI = `
*{box-sizing:border-box;margin:0}
body{font-family:Inter,system-ui,-apple-system,Segoe UI,sans-serif;background:#0F0B10;color:#fff;height:100vh;overflow:hidden;
  display:flex;flex-direction:column;align-items:center;padding:16px;gap:10px;user-select:none}
.fond{position:fixed;inset:-40px;background-size:cover;background-position:center;filter:blur(40px) brightness(.45) saturate(1.3);z-index:-1;transition:background-image .4s}
.poch{width:min(62vw,62vh,260px);aspect-ratio:1;border-radius:22px;object-fit:cover;background:#fff;box-shadow:0 18px 50px rgba(0,0,0,.55);transition:opacity .3s}
.radio{font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;opacity:.7;display:flex;align-items:center;gap:6px}
.radio i{width:7px;height:7px;border-radius:50%;background:#FF2D8A;box-shadow:0 0 8px #FF2D8A}
.titre{font-size:20px;font-weight:900;text-align:center;line-height:1.2;max-width:100%;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.artiste{font-size:15px;font-weight:600;color:#FFB36B;text-align:center;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ligne{display:flex;gap:8px;align-items:center}
.lire{width:46px;height:46px;border-radius:50%;border:0;cursor:pointer;background:linear-gradient(120deg,#FF2D8A,#FF9A2E);display:grid;place-items:center}
.lire svg{width:20px;height:20px;fill:#fff}
.copier{border:0;cursor:pointer;background:rgba(255,255,255,.12);color:#fff;border-radius:16px;padding:8px 12px;font:inherit;font-size:13px;font-weight:700}
.plat{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin-top:auto}
.plat a{display:flex;align-items:center;gap:6px;padding:7px 11px;border-radius:15px;background:rgba(255,255,255,.1);color:#fff;text-decoration:none;font-size:12.5px;font-weight:700;transition:background .15s}
.plat a:hover{background:rgba(255,255,255,.2)}
.plat a b{width:9px;height:9px;border-radius:50%}
.plat.off{opacity:.35;pointer-events:none}
.aide{font-size:11px;opacity:.55;text-align:center}
`;
function construireMini(w) {
  const d = w.document;
  d.title = "Écho";
  const st = d.createElement("style"); st.textContent = STYLE_MINI; d.head.append(st);
  d.body.innerHTML = `<div class="fond"></div><img class="poch" alt=""><div class="radio"><i></i><span></span></div>
    <div class="titre"></div><div class="artiste"></div>
    <div class="ligne"><button class="lire" title="Lecture / arrêt"></button><button class="copier" title="Copier « titre – artiste »">Copier</button></div>
    <div class="plat"></div><div class="aide">Ouvre le morceau sur ta plateforme pour l'ajouter à tes titres</div>`;
  d.querySelector(".lire").onclick = () => basculerLecture();
  d.querySelector(".copier").onclick = async (e) => {
    const t = titres[courant?.id]; if (!t) return;
    try { await navigator.clipboard.writeText([t.titre, t.artiste].filter(Boolean).join(" – ")); e.target.textContent = "Copié ✓"; setTimeout(() => (e.target.textContent = "Copier"), 1500); } catch {}
  };
  w.addEventListener("pagehide", () => { mini = null; });
  mini = w; miniCle = ""; majMini();
}
function majMini() {
  if (!mini || mini.closed) { mini = null; return; }
  const d = mini.document, s = courant?.type === "radio" ? toutes().find((x) => x.id === courant.id) : null;
  const t = s ? titres[s.id] : null, cache = blind.masque();
  const titre = cache ? "Devine le morceau !" : t?.titre && !t.emission ? t.titre : s?.nom || "Écho";
  const artiste = cache ? "Blind test" : t?.titre && !t.emission ? t.artiste || "" : t?.titre || s?.slogan || "";
  const poch = !cache && t?.pochette || s?.logo || "icons/icone-512.png";
  const cle = [titre, artiste, poch, audio.paused, s?.id].join("|");
  if (cle === miniCle) return; miniCle = cle;
  const img = d.querySelector(".poch"), url = new URL(poch, location.href).href;
  if (img.src !== url) img.src = url;
  d.querySelector(".fond").style.backgroundImage = `url("${url.replace(/"/g, "%22")}")`;
  d.querySelector(".radio span").textContent = s ? s.nom : "";
  d.querySelector(".radio i").style.visibility = audio.paused ? "hidden" : "visible";
  d.querySelector(".titre").textContent = titre;
  d.querySelector(".artiste").textContent = artiste;
  d.querySelector(".lire").innerHTML = audio.paused ? `<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>` : `<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>`;
  const q = [t?.artiste, t?.titre].filter(Boolean).join(" "), ok = !cache && t?.titre && !t.emission;
  const plat = d.querySelector(".plat"); plat.classList.toggle("off", !ok);
  plat.innerHTML = PLATEFORMES.map(([nom, coul, lien]) => `<a href="${echap(lien(q))}" target="_blank" rel="noopener"><b style="background:${coul}"></b>${nom}</a>`).join("");
  d.title = ok ? `${titre} – ${artiste}` : "Écho";
}
setInterval(majMini, 1000);
audio.addEventListener("play", majMini); audio.addEventListener("pause", majMini);
async function ouvrirMini() {
  if (mini && !mini.closed) { mini.focus?.(); return; }
  try {
    if ("documentPictureInPicture" in window) {
      construireMini(await documentPictureInPicture.requestWindow({ width: 340, height: 560 }));
    } else {
      const w = open("", "echo-mini", "popup,width=340,height=560");
      if (w) { w.document.body.innerHTML = ""; construireMini(w); }
    }
  } catch { /* fenêtre refusée par le navigateur : tant pis, la radio joue quand même */ }
}
// Lancer une radio (clic) ouvre le mini-lecteur ; pas une seconde fois pour la même radio si on l'a fermé
const jouerRadioOrigine = jouerRadio;
jouerRadio = function (s, ...reste) {
  const geste = navigator.userActivation ? navigator.userActivation.isActive : true;
  if (miniActif && geste && s && (s.id !== miniRadio || (mini && !mini.closed))) { miniRadio = s.id; ouvrirMini(); }
  return jouerRadioOrigine(s, ...reste);
};
function sectionMini() {
  let sec = $("#section-mini");
  if (!sec) {
    sec = document.createElement("section"); sec.className = "carte"; sec.id = "section-mini";
    ($("#section-reveil") || $("#zone-compte").closest("section")).after(sec);
    sec.addEventListener("change", (e) => { if (e.target.id === "m-actif") { miniActif = e.target.checked; ecrire("miniLecteur", miniActif); if (!miniActif && mini) mini.close(); } });
    sec.addEventListener("click", (e) => { if (e.target.closest("[data-mini]")) ouvrirMini(); });
  }
  sec.innerHTML = `<h3>Mini-lecteur</h3>
    <label class="interrupteur"><span><b>Ouvrir au lancement d'une radio</b><small class="doux">Une petite fenêtre au premier plan : pochette, titre, artiste et liens vers Spotify, Deezer, YouTube Music…</small></span>
      <input type="checkbox" id="m-actif" ${miniActif ? "checked" : ""}><i></i></label>
    <button class="bouton gris" data-mini style="margin-top:10px">Ouvrir maintenant</button>`;
}

// ───────────────────────── Boutons et branchements ─────────────────────────
(function brancher() {
  const actions = document.querySelector(".entete .actions");
  const blindB = document.createElement("button");
  blindB.className = "bouton-blind"; blindB.id = "bouton-blind"; blindB.textContent = "Blind test";
  blindB.title = "Devine les morceaux de la radio au micro";
  blindB.onclick = () => blind.basculer();
  const lune = document.createElement("button");
  lune.className = "bouton-rond"; lune.id = "bouton-nuit"; lune.setAttribute("aria-label", "Mode nuit");
  lune.innerHTML = `<svg viewBox="0 0 24 24"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z"/></svg>`;
  lune.onclick = basculerNuit;
  actions.prepend(blindB, lune);
  appliquerNuit();

  // Bouton partager dans le lecteur
  const part = document.createElement("button");
  part.className = "petit"; part.id = "l-partage"; part.title = "Partager"; part.setAttribute("aria-label", "Partager");
  part.innerHTML = `<svg viewBox="0 0 24 24"><path d="M18 8a3 3 0 1 0-2.8-4H15a3 3 0 0 0 .2 1l-6.3 3.2a3 3 0 1 0 0 3.6l6.3 3.2a3 3 0 1 0 .8-1.4l-6.3-3.2a3 3 0 0 0 0-.8l6.3-3.2A3 3 0 0 0 18 8Z"/></svg>`;
  part.onclick = (e) => {
    e.stopPropagation();
    if (courant?.type === "radio") { const s = toutes().find((x) => x.id === courant.id); if (s) partagerRadio(s); }
    else if (courant?.type === "podcast") partagerPodcast(courant.podcast);
  };
  $("#l-sommeil").before(part);

  // Clic sur le lecteur : grand lecteur (radio en cours ou épisode en cours)
  $("#lecteur").addEventListener("click", (e) => { if (courant && !e.target.closest("button,input,label") && !grandOuvert) ouvrirGrand(); });

  // Blind test : seulement sur l'onglet Radios
  const allerPageOrigine = allerPage;
  allerPage = function (p) { allerPageOrigine(p); blindB.hidden = p !== 0; };
  blindB.hidden = page !== 0;

  barreAmbiances("r"); barreAmbiances("p");
  filtrer("r"); filtrer("p");
})();
