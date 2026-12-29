// Liest inhalt.json und baut daraus die Seite auf.
// Leere Bereiche bleiben unsichtbar.

const LINKTEXT = {
  projekte: "Projekt ansehen",
  zertifikate: "Zertifikat ansehen",
  auszeichnungen: "Auszeichnung ansehen",
};

function element(tag, klasse, text) {
  const el = document.createElement(tag);
  if (klasse) el.className = klasse;
  if (text) el.textContent = text;
  return el;
}

// "linkedin.com/in/name" soll auch ohne https:// funktionieren.
// Dateien im Repo wie "zertifikate/python.pdf" bleiben unverändert.
function adresse(eingabe) {
  const text = (eingabe || "").trim();
  if (!text) return null;
  const istDatei = /^[^/]+\.(pdf|png|jpe?g|webp|html?)$/i.test(text);
  const istDomain = /^[\w-]+(\.[\w-]+)+([/?#].*)?$/.test(text);
  try {
    const url = new URL(istDomain && !istDatei ? "https://" + text : text, document.baseURI);
    return ["http:", "https:", "mailto:"].includes(url.protocol) ? url : null;
  } catch {
    return null;
  }
}

function linkElement(url, text) {
  const a = element("a", "", text);
  a.href = url.href;
  // Wird nur beim Drucken angezeigt.
  a.dataset.adresse = url.href.replace(/^(https?:\/\/(www\.)?|mailto:)/, "").replace(/\/$/, "");
  return a;
}

function eintragElement(bereich, eintrag) {
  const li = element("li", "eintrag");
  const kopf = element("div", "eintrag-kopf");
  kopf.append(element("h3", "", eintrag.titel));
  if (eintrag.datum) kopf.append(element("span", "datum", eintrag.datum));
  li.append(kopf);

  if (eintrag.von) li.append(element("p", "neben", eintrag.von));
  if (eintrag.beschreibung) li.append(element("p", "fliesstext", eintrag.beschreibung));
  if (eintrag.technik) li.append(element("p", "neben", "Gemacht mit " + eintrag.technik));

  const url = adresse(eintrag.url);
  if (url) {
    const a = linkElement(url, LINKTEXT[bereich]);
    a.setAttribute("aria-label", `${LINKTEXT[bereich]}: ${eintrag.titel}`);
    const p = element("p", "eintrag-link");
    p.append(a);
    li.append(p);
  }
  return li;
}

function zeigeHinweis(text) {
  const hinweis = document.getElementById("hinweis");
  hinweis.textContent = text;
  hinweis.hidden = false;
}

function zeige(inhalt) {
  const name = inhalt.name || "MB";
  document.title = name;
  document.getElementById("name").textContent = name;

  if (inhalt.kurztext) {
    const p = document.getElementById("kurztext");
    p.textContent = inhalt.kurztext;
    p.hidden = false;
  }

  const links = (inhalt.links || []).filter((l) => l.titel && adresse(l.url));
  if (links.length) {
    const ul = document.getElementById("links");
    for (const l of links) {
      const li = element("li");
      li.append(linkElement(adresse(l.url), l.titel));
      ul.append(li);
    }
    ul.hidden = false;
  }

  let leer = true;

  if (inhalt.ueberMich) {
    const section = document.getElementById("ueberMich");
    section.querySelector("p").textContent = inhalt.ueberMich;
    section.hidden = false;
    leer = false;
  }

  for (const bereich of ["staerken", "projekte", "zertifikate", "auszeichnungen"]) {
    const eintraege = (inhalt[bereich] || []).filter((e) => e.titel);
    if (!eintraege.length) continue;
    const section = document.getElementById(bereich);
    section.querySelector("ul").append(...eintraege.map((e) => eintragElement(bereich, e)));
    section.hidden = false;
    leer = false;
  }

  if (leer) zeigeHinweis("Hier stehen bald meine Projekte und Zertifikate.");
}

fetch("inhalt.json", { cache: "no-cache" })
  .then((antwort) => {
    if (!antwort.ok) throw new Error("inhalt.json: HTTP " + antwort.status);
    return antwort.json();
  })
  .then(zeige)
  .catch((fehler) => {
    console.error(fehler);
    document.getElementById("name").textContent = "MB";
    zeigeHinweis("Die Inhalte konnten nicht geladen werden. Bitte lade die Seite neu.");
  });
