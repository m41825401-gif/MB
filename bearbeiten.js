// Formular für inhalt.json. Gespeichert wird auf GitHub,
// deshalb kann nur ändern, wer Zugriff auf das Repo hat.

const NEUSTER_STAND = "https://api.github.com/repos/m41825401-gif/MB/contents/inhalt.json?ref=main";

const TITEL = { name: "titel", text: "Titel", pflicht: true };
const DATUM = { name: "datum", text: "Datum", beispiel: "z. B. März 2027" };
const LINK = { name: "url", text: "Link", beispiel: "https://…" };
const BESCHREIBUNG = { name: "beschreibung", text: "Beschreibung", lang: true };

const BEREICHE = {
  links: {
    titel: "Links",
    neu: "Link hinzufügen",
    felder: [{ ...TITEL, beispiel: "z. B. LinkedIn oder GitHub" }, { ...LINK, pflicht: true }],
  },
  staerken: {
    titel: "Das kann ich gut",
    neu: "Stärke hinzufügen",
    felder: [
      { ...TITEL, beispiel: "z. B. Python" },
      { ...BESCHREIBUNG, beispiel: "Woran sieht man das? Ein Beispiel überzeugt am meisten." },
    ],
  },
  projekte: {
    titel: "Projekte",
    neu: "Projekt hinzufügen",
    felder: [
      TITEL,
      DATUM,
      { ...BESCHREIBUNG, beispiel: "Was ist es, was hast du selbst gemacht, was hast du gelernt?" },
      { name: "technik", text: "Gemacht mit", beispiel: "z. B. Python, HTML" },
      LINK,
    ],
  },
  zertifikate: {
    titel: "Zertifikate",
    neu: "Zertifikat hinzufügen",
    felder: [TITEL, { name: "von", text: "Ausgestellt von" }, DATUM, LINK],
  },
  auszeichnungen: {
    titel: "Auszeichnungen",
    neu: "Auszeichnung hinzufügen",
    felder: [TITEL, { name: "von", text: "Verliehen von" }, DATUM, BESCHREIBUNG, LINK],
  },
};

const formular = document.getElementById("formular");
const meldung = document.getElementById("meldung");
const kopiert = document.getElementById("kopiert");
let ungespeichert = false;

function geaendert() {
  ungespeichert = true;
  kopiert.textContent = "";
}

function eintragFelder(bereich, werte = {}) {
  const box = document.createElement("li");
  box.className = "karte";

  for (const feld of BEREICHE[bereich].felder) {
    const label = document.createElement("label");
    label.append(feld.text + (feld.pflicht ? " (nötig)" : ""));
    const eingabe = document.createElement(feld.lang ? "textarea" : "input");
    if (feld.lang) eingabe.rows = 3;
    eingabe.dataset.feld = feld.name;
    eingabe.required = Boolean(feld.pflicht);
    eingabe.placeholder = feld.beispiel || "";
    eingabe.autocomplete = "off";
    eingabe.value = werte[feld.name] || "";
    label.append(eingabe);
    box.append(label);
  }

  const loeschen = document.createElement("button");
  loeschen.type = "button";
  loeschen.textContent = "Entfernen";
  loeschen.addEventListener("click", () => {
    const ausgefuellt = [...box.querySelectorAll("[data-feld]")].some((e) => e.value.trim());
    if (ausgefuellt && !confirm("Diesen Eintrag entfernen?")) return;
    const knopf = box.closest("section").querySelector(".neu");
    box.remove();
    geaendert();
    knopf.focus();
  });
  box.append(loeschen);
  return box;
}

function bereichElement(bereich, eintraege) {
  const section = document.createElement("section");
  const h2 = document.createElement("h2");
  h2.textContent = BEREICHE[bereich].titel;

  const inhalt = document.createElement("div");
  const neu = document.createElement("button");
  neu.type = "button";
  neu.className = "neu";
  neu.textContent = BEREICHE[bereich].neu;

  const liste = document.createElement("ul");
  liste.className = "karten";
  liste.dataset.bereich = bereich;
  liste.append(...eintraege.map((e) => eintragFelder(bereich, e)));

  // Neues kommt nach oben, damit das Neuste zuerst auf der Seite steht.
  neu.addEventListener("click", () => {
    const box = eintragFelder(bereich);
    liste.prepend(box);
    box.querySelector("[data-feld]").focus();
    geaendert();
  });

  inhalt.append(neu, liste);
  section.append(h2, inhalt);
  return section;
}

function auslesen() {
  const daten = {
    name: formular.elements.name.value.trim(),
    kurztext: formular.elements.kurztext.value.trim(),
    ueberMich: formular.elements.ueberMich.value.trim(),
  };
  for (const liste of formular.querySelectorAll("[data-bereich]")) {
    daten[liste.dataset.bereich] = [...liste.children].map((box) => {
      const eintrag = {};
      for (const eingabe of box.querySelectorAll("[data-feld]")) {
        const wert = eingabe.value.trim();
        if (wert) eintrag[eingabe.dataset.feld] = wert;
      }
      return eintrag;
    });
  }
  return JSON.stringify(daten, null, 2) + "\n";
}

function anzeigen(daten) {
  for (const name of ["name", "kurztext", "ueberMich"]) {
    formular.elements[name].value = daten[name] || "";
  }
  for (const bereich of Object.keys(BEREICHE)) {
    formular.append(bereichElement(bereich, daten[bereich] || []));
  }
  formular.hidden = false;
  document.getElementById("speichern").hidden = false;
}

async function hole(url, optionen) {
  const antwort = await fetch(url, { cache: "no-store", ...optionen });
  if (!antwort.ok) throw new Error(`${url}: HTTP ${antwort.status}`);
  return antwort.json();
}

async function laden() {
  try {
    // Direkt von GitHub, weil die Website nach dem Speichern kurz hinterherhinkt.
    // Sonst würde man mit einem alten Stand das Neuste überschreiben.
    anzeigen(await hole(NEUSTER_STAND, { headers: { Accept: "application/vnd.github.raw+json" } }));
  } catch (fehler) {
    console.error(fehler);
    try {
      anzeigen(await hole("inhalt.json"));
      meldung.textContent = "GitHub ist gerade nicht erreichbar. Du siehst den Stand der Website. Wenn du in den letzten Minuten etwas gespeichert hast, warte kurz und lade diese Seite neu, sonst überschreibst du es.";
    } catch (fehler2) {
      console.error(fehler2);
      meldung.textContent = "inhalt.json konnte nicht gelesen werden. Vielleicht fehlt darin ein Komma oder eine Klammer. Auf GitHub findest du unter «History» die letzte Version, die funktioniert hat.";
    }
    meldung.hidden = false;
  }
}

document.getElementById("kopieren").addEventListener("click", async () => {
  if (!formular.reportValidity()) return;
  const text = auslesen();
  const ausgabe = document.getElementById("ausgabe");
  try {
    await navigator.clipboard.writeText(text);
    ausgabe.hidden = true;
    kopiert.textContent = "Kopiert. Weiter mit Schritt 2.";
  } catch {
    ausgabe.value = text;
    ausgabe.hidden = false;
    ausgabe.select();
    kopiert.textContent = "Automatisch kopieren ging nicht. Kopiere den Text unten von Hand.";
  }
  ungespeichert = false;
});

formular.addEventListener("input", geaendert);
formular.addEventListener("submit", (e) => e.preventDefault());
window.addEventListener("beforeunload", (e) => {
  if (ungespeichert) e.preventDefault();
});

laden();
