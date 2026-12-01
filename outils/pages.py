"""Pages web « Écouter <radio> en direct » pour les moteurs de recherche (une par radio),
plus le plan du site (sitemap.xml). Lancé chaque jour par GitHub après l'annuaire.
Chaque page ouvre la radio dans Écho d'un clic et propose l'appli Android."""
import html, json, os, re, shutil, unicodedata, urllib.parse

SITE = "https://d4kent.github.io/echo/"
PLAY = "https://play.google.com/store/apps/details?id=fr.aymeric.mesradios"
RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOSSIER = os.path.join(RACINE, "radio")

CATALOGUE = [
    ("couleur3", "Couleur 3", "RTS · Lausanne", "logos/logo_couleur3.png"),
    ("meuh", "Radio Meuh", "La Clusaz", "logos/logo_meuh.png"),
    ("fip", "FIP", "La radio éclectique", "logos/logo_fip.png"),
    ("fippop", "FIP Pop", "Webradio FIP", "logos/logo_fippop.png"),
    ("fipjazz", "FIP Jazz", "Webradio FIP", "logos/logo_fipjazz.png"),
    ("fipcultes", "FIP Cultes", "Webradio FIP", "logos/logo_fipcultes.png"),
    ("nova", "Radio Nova", "Le grand mix", "logos/logo_nova.png"),
    ("nostalgie", "Nostalgie", "Les plus grands tubes", "logos/logo_nostalgie.png"),
]
PAYS = {"FR": "France", "BE": "Belgique", "CH": "Suisse", "CA": "Canada", "LU": "Luxembourg", "MC": "Monaco",
        "US": "États-Unis", "GB": "Royaume-Uni", "DE": "Allemagne", "IT": "Italie", "ES": "Espagne", "NL": "Pays-Bas"}
NB_FR, NB_AUTRES = 400, 150


def slug(nom):
    s = unicodedata.normalize("NFKD", nom).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s[:60] or "radio"


def page(nom, sous_titre, logo, ecouter, tags, url):
    e = html.escape
    desc = f"Écoutez {nom} en direct et gratuitement sur Écho : radio en ligne, titre en cours, sans inscription." + (f" {sous_titre}." if sous_titre else "")
    genres = "".join(f"<li>{e(t)}</li>" for t in tags[:6])
    return f"""<!doctype html>
<html lang="fr"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Écouter {e(nom)} en direct – Écho</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{e(url)}">
<meta property="og:title" content="Écouter {e(nom)} en direct"><meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{e(url)}"><meta property="og:type" content="website">{f'<meta property="og:image" content="{e(logo)}">' if logo.startswith("https://") else ""}
<link rel="icon" href="../icons/icone-192.png?v=6">
<script type="application/ld+json">{json.dumps({"@context": "https://schema.org", "@type": "RadioStation", "name": nom, "url": url, **({"logo": logo} if logo.startswith("https://") else {})}, ensure_ascii=False)}</script>
<style>
body{{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#0F0B10;color:#fff;min-height:100vh;display:grid;place-items:center}}
main{{max-width:480px;padding:32px 22px;text-align:center}}
img{{width:132px;height:132px;border-radius:30px;object-fit:cover;background:#fff;box-shadow:0 20px 60px rgba(255,45,138,.25)}}
h1{{font-size:30px;margin:22px 0 6px}} p{{color:#B9AEB8;line-height:1.5}}
.go{{display:inline-block;margin-top:18px;padding:15px 30px;border-radius:30px;background:linear-gradient(90deg,#FF2D8A,#FF9A2E);color:#fff;font-weight:800;text-decoration:none;font-size:17px}}
.appli{{display:block;margin-top:16px;color:#FF9A2E;font-weight:600}}
ul{{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:8px;justify-content:center}} li{{background:#1C161D;border-radius:14px;padding:5px 12px;font-size:13px;color:#B9AEB8}}
footer{{margin-top:34px;font-size:13px}} footer a{{color:#B9AEB8}}
</style></head><body><main>
{f'<img src="{e(logo)}" alt="Logo {e(nom)}" width="132" height="132">' if logo else ""}
<h1>{e(nom)}</h1>
<p>{e(sous_titre) + "<br>" if sous_titre else ""}Écoutez {e(nom)} en direct, gratuitement, dans votre navigateur. Le titre en cours s'affiche quand la radio le donne.</p>
<a class="go" href="{e(ecouter)}">Écouter maintenant</a>
<a class="appli" href="{PLAY}">Écho pour Android : vos radios, podcasts et réveil radio</a>
{f"<ul>{genres}</ul>" if genres else ""}
<footer><a href="./">Toutes les radios</a> · <a href="../">Écho</a></footer>
</main></body></html>
"""


def main():
    radios = json.load(open(os.path.join(RACINE, "donnees", "radios.json"), encoding="utf-8"))
    radios = [r for r in radios if (r.get("u") or "").startswith("https://") and r.get("n")]
    radios.sort(key=lambda r: -(r.get("k") or 0))
    fr = [r for r in radios if r.get("c") == "FR"][:NB_FR]
    autres = [r for r in radios if r.get("c") != "FR"][:NB_AUTRES]

    if os.path.isdir(DOSSIER): shutil.rmtree(DOSSIER)
    os.makedirs(DOSSIER)
    vus, liste = set(), []

    def ecrire(nom, s_titre, logo, ecouter, tags):
        s = slug(nom); n = 2
        while s in vus: s = f"{slug(nom)}-{n}"; n += 1
        vus.add(s)
        url = f"{SITE}radio/{s}.html"
        with open(os.path.join(DOSSIER, s + ".html"), "w", encoding="utf-8") as f:
            f.write(page(nom, s_titre, logo, ecouter, tags, url))
        liste.append((nom, s, s_titre))

    for id_, nom, slogan, logo in CATALOGUE:
        ecrire(nom, slogan, "../" + logo, f"../?radio={id_}", [])
    noms = {slug(c[1]) for c in CATALOGUE}
    for r in fr + autres:
        nom = r["n"].strip()[:80]
        if slug(nom) in noms: continue
        noms.add(slug(nom))
        logo = r.get("f") if (r.get("f") or "").startswith("https://") else ""
        q = {"nom": nom, "flux": r["u"]}
        if logo: q["logo"] = logo
        tags = [t.strip().capitalize() for t in (r.get("t") or "").split(",") if t.strip()]
        ecrire(nom, PAYS.get(r.get("c"), ""), logo, "../?" + urllib.parse.urlencode(q), tags)

    e = html.escape
    items = "".join(f'<li><a href="{s}.html">{e(n)}</a>{f" <small>{e(t)}</small>" if t else ""}</li>' for n, s, t in liste)
    with open(os.path.join(DOSSIER, "index.html"), "w", encoding="utf-8") as f:
        f.write(f"""<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Radios en direct à écouter gratuitement – Écho</title>
<meta name="description" content="Plus de {len(liste)} radios françaises et du monde à écouter en direct et gratuitement avec Écho.">
<link rel="canonical" href="{SITE}radio/">
<style>body{{margin:0;font-family:system-ui,sans-serif;background:#0F0B10;color:#fff}}main{{max-width:760px;margin:auto;padding:30px 20px}}
a{{color:#fff}}small{{color:#B9AEB8}}ul{{columns:2;padding-left:18px}}li{{margin:4px 0;break-inside:avoid}}</style></head>
<body><main><h1>Radios en direct</h1><p><a href="../">Ouvrir Écho</a></p><ul>{items}</ul></main></body></html>""")

    urls = [SITE, SITE + "radio/"] + [f"{SITE}radio/{s}.html" for _, s, _ in liste]
    with open(os.path.join(RACINE, "sitemap.xml"), "w", encoding="utf-8") as f:
        f.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n')
        f.writelines(f"  <url><loc>{html.escape(u)}</loc></url>\n" for u in urls)
        f.write("</urlset>\n")
    with open(os.path.join(RACINE, "robots.txt"), "w", encoding="utf-8") as f:
        f.write(f"User-agent: *\nAllow: /\nSitemap: {SITE}sitemap.xml\n")
    print(f"{len(liste)} pages de radios")


if __name__ == "__main__":
    main()
