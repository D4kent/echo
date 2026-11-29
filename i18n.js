// Traduction de l'interface : français (par défaut), anglais, espagnol, allemand, italien.
// Les textes statiques sont marqués dans index.html par data-i18n (texte) et data-i18n-attr (attributs).

const LANGUES = { fr: "Français", en: "English", es: "Español", de: "Deutsch", it: "Italiano" };

const TEXTES = {
  fr: {
    nav_radios: "Radios", nav_podcasts: "Podcasts", options: "Options", search: "Rechercher", add: "Ajouter",
    back: "Retour", close: "Fermer",
    radios_vide: "Aucune radio pour l'instant. Touche la loupe pour en ajouter.",
    podcasts_vide: "Aucun podcast suivi pour l'instant. Touche la loupe pour en ajouter.",
    play_pause: "Lecture / pause", live: "Direct", speed: "Vitesse de lecture", sleep: "Veille", sleep_title: "Minuterie d'arrêt",
    volume: "Volume", search_placeholder: "Nom d'une radio…",
    google_account: "Compte Google", google_desc: "Tes radios, tes podcasts et ton thème, synchronisés avec l'appli Écho de ton téléphone.",
    bg: "Fond", colors: "Couleurs", podcasts_section: "Podcasts", continuous: "Lecture continue",
    continuous_desc: "À la fin d'un épisode, le suivant de la liste démarre tout seul.",
    display: "Affichage", text_size: "Taille du texte", cover_size: "Taille des pochettes",
    car_desc: "Mode voiture : gros boutons et texte agrandi, pour un usage simplifié.",
    eq: "Égaliseur", eq_enable: "Activer l'égaliseur",
    eq_desc: "Ajuste les graves et les aigus. Certaines radios ne le permettent pas et restent lisibles sans lui.",
    language: "Langue", about: "À propos",
  },
  en: {
    nav_radios: "Radios", nav_podcasts: "Podcasts", options: "Options", search: "Search", add: "Add",
    back: "Back", close: "Close",
    radios_vide: "No radio yet. Tap the magnifier to add one.",
    podcasts_vide: "No podcast followed yet. Tap the magnifier to add one.",
    play_pause: "Play / pause", live: "Live", speed: "Playback speed", sleep: "Sleep", sleep_title: "Sleep timer",
    volume: "Volume", search_placeholder: "Radio name…",
    google_account: "Google account", google_desc: "Your radios, podcasts and theme, synced with the Écho app on your phone.",
    bg: "Background", colors: "Colors", podcasts_section: "Podcasts", continuous: "Continuous play",
    continuous_desc: "When an episode ends, the next one in the list starts automatically.",
    display: "Display", text_size: "Text size", cover_size: "Cover size",
    car_desc: "Car mode: large buttons and bigger text, for simpler use.",
    eq: "Equalizer", eq_enable: "Turn on the equalizer",
    eq_desc: "Adjusts bass and treble. Some radios don't allow it, and they still play without it.",
    language: "Language", about: "About",
  },
  es: {
    nav_radios: "Radios", nav_podcasts: "Podcasts", options: "Opciones", search: "Buscar", add: "Añadir",
    back: "Volver", close: "Cerrar",
    radios_vide: "Ninguna radio por ahora. Toca la lupa para añadir una.",
    podcasts_vide: "Ningún podcast seguido por ahora. Toca la lupa para añadir uno.",
    play_pause: "Reproducir / pausa", live: "Directo", speed: "Velocidad de reproducción", sleep: "Apagado", sleep_title: "Temporizador de apagado",
    volume: "Volumen", search_placeholder: "Nombre de una radio…",
    google_account: "Cuenta de Google", google_desc: "Tus radios, podcasts y tema, sincronizados con la app Écho de tu teléfono.",
    bg: "Fondo", colors: "Colores", podcasts_section: "Podcasts", continuous: "Reproducción continua",
    continuous_desc: "Al terminar un episodio, empieza automáticamente el siguiente de la lista.",
    display: "Pantalla", text_size: "Tamaño del texto", cover_size: "Tamaño de las portadas",
    car_desc: "Modo coche: botones grandes y texto ampliado, para un uso más sencillo.",
    eq: "Ecualizador", eq_enable: "Activar el ecualizador",
    eq_desc: "Ajusta graves y agudos. Algunas radios no lo permiten y se escuchan igual sin él.",
    language: "Idioma", about: "Acerca de",
  },
  de: {
    nav_radios: "Radios", nav_podcasts: "Podcasts", options: "Optionen", search: "Suchen", add: "Hinzufügen",
    back: "Zurück", close: "Schließen",
    radios_vide: "Noch keine Radio. Tippe auf die Lupe, um eine hinzuzufügen.",
    podcasts_vide: "Noch keine Podcasts abonniert. Tippe auf die Lupe, um einen hinzuzufügen.",
    play_pause: "Wiedergabe / Pause", live: "Live", speed: "Wiedergabegeschwindigkeit", sleep: "Schlaf", sleep_title: "Schlaftimer",
    volume: "Lautstärke", search_placeholder: "Name eines Senders…",
    google_account: "Google-Konto", google_desc: "Deine Radios, Podcasts und dein Design, synchronisiert mit der Écho-App auf deinem Telefon.",
    bg: "Hintergrund", colors: "Farben", podcasts_section: "Podcasts", continuous: "Dauerwiedergabe",
    continuous_desc: "Am Ende einer Folge startet automatisch die nächste der Liste.",
    display: "Anzeige", text_size: "Textgröße", cover_size: "Covergröße",
    car_desc: "Auto-Modus: große Schaltflächen und größerer Text für einfachere Bedienung.",
    eq: "Equalizer", eq_enable: "Equalizer aktivieren",
    eq_desc: "Passt Bässe und Höhen an. Manche Sender erlauben das nicht, sie bleiben aber auch ohne lesbar.",
    language: "Sprache", about: "Über",
  },
  it: {
    nav_radios: "Radio", nav_podcasts: "Podcast", options: "Opzioni", search: "Cerca", add: "Aggiungi",
    back: "Indietro", close: "Chiudi",
    radios_vide: "Nessuna radio per ora. Tocca la lente per aggiungerne una.",
    podcasts_vide: "Nessun podcast seguito per ora. Tocca la lente per aggiungerne uno.",
    play_pause: "Riproduci / pausa", live: "Diretta", speed: "Velocità di riproduzione", sleep: "Timer", sleep_title: "Timer di spegnimento",
    volume: "Volume", search_placeholder: "Nome di una radio…",
    google_account: "Account Google", google_desc: "Le tue radio, i tuoi podcast e il tema, sincronizzati con l'app Écho sul telefono.",
    bg: "Sfondo", colors: "Colori", podcasts_section: "Podcast", continuous: "Riproduzione continua",
    continuous_desc: "Alla fine di un episodio parte automaticamente il successivo della lista.",
    display: "Visualizzazione", text_size: "Dimensione del testo", cover_size: "Dimensione delle copertine",
    car_desc: "Modalità auto: pulsanti grandi e testo ingrandito, per un uso più semplice.",
    eq: "Equalizzatore", eq_enable: "Attiva l'equalizzatore",
    eq_desc: "Regola bassi e acuti. Alcune radio non lo consentono e restano ascoltabili anche senza.",
    language: "Lingua", about: "Info",
  },
};

function langueInitiale() {
  const memo = localStorage.getItem("langue");
  if (memo && TEXTES[memo]) return memo;
  const navigateur = (navigator.language || "fr").slice(0, 2).toLowerCase();
  return TEXTES[navigateur] ? navigateur : "fr";
}

let langue = langueInitiale();

function t(cle) {
  return (TEXTES[langue] && TEXTES[langue][cle]) || TEXTES.fr[cle] || cle;
}

function appliquerLangue() {
  document.documentElement.lang = langue;
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-attr]").forEach((el) => {
    el.dataset.i18nAttr.split(";").forEach((paire) => {
      const [attr, cle] = paire.split(":");
      if (attr && cle) el.setAttribute(attr.trim(), t(cle.trim()));
    });
  });
  const choix = document.getElementById("l-langue");
  if (choix) choix.value = langue;
}

document.addEventListener("DOMContentLoaded", () => {
  appliquerLangue();
  const choix = document.getElementById("l-langue");
  if (choix) choix.addEventListener("change", (e) => {
    langue = TEXTES[e.target.value] ? e.target.value : "fr";
    localStorage.setItem("langue", langue);
    appliquerLangue();
  });
});
