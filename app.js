/* Enneagramm-Kompass: Oberfläche.
   Zwischenstände liegen nur im Browser (localStorage). Es gibt keine Netzwerkzugriffe. */
(function () {
  "use strict";

  var F = window.KOMPASS_FRAGEN;
  var K = window.KompassKern;
  var app = document.getElementById("app");
  var SPEICHER = "enneagramm-kompass-v1";
  var GESAMT = 69;
  var TEILE = 4;

  if (!app) return;
  if (!F || !K || typeof BigInt !== "function" || typeof Promise !== "function") {
    app.textContent = "Dieser Browser ist leider zu alt für den Test. Bitte öffne den Link in einem aktuellen Browser.";
    return;
  }

  /* ---------- Ablauf ---------- */

  var SCHRITTE = [{ art: "start" }];
  F.reihenfolge1.forEach(function (idx, pos) { SCHRITTE.push({ art: "s1", idx: idx, nr: pos + 1 }); });
  SCHRITTE.push({ art: "intro", teil: 2 });
  F.stufe2.forEach(function (_, i) { SCHRITTE.push({ art: "s2", idx: i, nr: i + 1 }); });
  SCHRITTE.push({ art: "intro", teil: 3 });
  F.stufe3.forEach(function (_, i) { SCHRITTE.push({ art: "s3", idx: i, nr: i + 1 }); });
  SCHRITTE.push({ art: "intro", teil: 4 });
  F.stufe4.forEach(function (_, i) { SCHRITTE.push({ art: "s4", idx: i, nr: i + 1 }); });
  SCHRITTE.push({ art: "ergebnis" });

  var INTRO = {
    2: {
      titel: "Teil 2 von 4: Vertiefung",
      text: [
        "Jetzt folgen zehn Fragen mit mehreren Antworten. Sie sind auf deine bisherigen Antworten zugeschnitten.",
        "Wähle jeweils die Antwort, die dich am besten beschreibt, auch wenn sie nicht perfekt passt. Wenn wirklich keine passt, wähle „Keine davon trifft zu“."
      ]
    },
    3: {
      titel: "Teil 3 von 4: Instinkte",
      text: [
        "Zwölf Fragen dazu, worauf deine Energie im Alltag automatisch gerichtet ist: auf Sicherheit und Versorgung, auf Gruppen und Zugehörigkeit oder auf enge Eins-zu-eins-Verbindungen.",
        "Alle drei Antworten sind gleich wertvoll. Wähle, was dich am ehesten beschreibt."
      ]
    },
    4: {
      titel: "Teil 4 von 4: Kontrolle",
      text: [
        "Zum Schluss zwei Fragen dazu, wie du dich in entspannten Zeiten und unter länger anhaltendem Stress veränderst.",
        "Sie zählen nicht in die Typwertung, sondern prüfen, ob das Ergebnis stimmig ist."
      ]
    }
  };

  var KEINE = "Keine davon trifft zu";

  /* ---------- Zustand ---------- */

  function leer(n) {
    var a = [];
    for (var i = 0; i < n; i++) a.push(null);
    return a;
  }

  function neueSaat() {
    if (window.crypto && window.crypto.getRandomValues) {
      var a = new Uint32Array(1);
      window.crypto.getRandomValues(a);
      return a[0];
    }
    return Math.floor(Math.random() * 4294967296);
  }

  function leererZustand() {
    return { v: 1, seed: neueSaat(), schritt: 0, top2: null, s1: leer(45), s2: leer(10), s3: leer(12), s4: leer(2) };
  }

  function gueltig(a, n, min, max) {
    if (!Array.isArray(a) || a.length !== n) return false;
    for (var i = 0; i < n; i++) {
      var v = a[i];
      if (v !== null && !(typeof v === "number" && Math.floor(v) === v && v >= min && v <= max)) return false;
    }
    return true;
  }

  function laden() {
    try {
      var roh = window.localStorage.getItem(SPEICHER);
      if (!roh) return null;
      var z = JSON.parse(roh);
      if (!z || z.v !== 1 || typeof z.seed !== "number" || typeof z.schritt !== "number") return null;
      if (!gueltig(z.s1, 45, 1, 5) || !gueltig(z.s2, 10, 0, 9) || !gueltig(z.s3, 12, 0, 2) || !gueltig(z.s4, 2, 0, 9)) return null;
      if (Math.floor(z.schritt) !== z.schritt || z.schritt < 0 || z.schritt >= SCHRITTE.length) z.schritt = 0;
      if (typeof z.top2 !== "string") z.top2 = null;
      return z;
    } catch (e) {
      return null;
    }
  }

  function anzahlBeantwortet() {
    var n = 0;
    [zustand.s1, zustand.s2, zustand.s3, zustand.s4].forEach(function (a) {
      a.forEach(function (v) { if (v !== null) n++; });
    });
    return n;
  }

  function speichern() {
    if (zustand.schritt === 0 && anzahlBeantwortet() === 0) return;
    var daten = zustand;
    // Auf der Startseite die letzte Position behalten, damit „Fortsetzen“ auch nach erneutem Laden stimmt.
    if (zustand.schritt === 0 && fortsetzenBei > 0) daten = Object.assign({}, zustand, { schritt: fortsetzenBei });
    try { window.localStorage.setItem(SPEICHER, JSON.stringify(daten)); } catch (e) { /* ohne Speicher geht es auch */ }
  }

  function loeschen() {
    try { window.localStorage.removeItem(SPEICHER); } catch (e) { /* nichts zu tun */ }
  }

  var zustand = laden();
  var fortsetzenBei = 0;
  var meldung = "";
  if (zustand) {
    fortsetzenBei = zustand.schritt;
    zustand.schritt = 0;
  } else {
    zustand = leererZustand();
  }

  function istFrage(s) {
    return s.art === "s1" || s.art === "s2" || s.art === "s3" || s.art === "s4";
  }

  function wertVon(s) {
    return istFrage(s) ? zustand[s.art][s.idx] : null;
  }

  function ersterOffener() {
    for (var i = 0; i < SCHRITTE.length; i++) {
      if (istFrage(SCHRITTE[i]) && wertVon(SCHRITTE[i]) === null) return i;
    }
    return SCHRITTE.length - 1;
  }

  function aktuelleTop() {
    if (zustand.s1.indexOf(null) >= 0) return null;
    return K.topTypen(K.screening(zustand.s1));
  }

  /* Ändert sich nach Teil 1 die Auswahl der Kandidaten, passen die Antworten aus Teil 2 und 4 nicht mehr. */
  function topAbgleichen() {
    var top = aktuelleTop();
    var schluessel = top ? top.slice().sort().join(",") : null; // Menge, nicht Reihenfolge
    if (zustand.top2 !== schluessel) {
      if (zustand.top2 !== null) {
        zustand.s2 = leer(10);
        zustand.s4 = leer(2);
      }
      zustand.top2 = schluessel;
    }
    if (top) {
      ["s2", "s4"].forEach(function (teil) {
        zustand[teil] = zustand[teil].map(function (v) {
          return v === null || v === 0 || top.indexOf(v) >= 0 ? v : null;
        });
      });
    }
    return top;
  }

  function antworten() {
    return { s1: zustand.s1.slice(), s2: zustand.s2.slice(), s3: zustand.s3.slice(), s4: zustand.s4.slice() };
  }

  /* ---------- Hilfen ---------- */

  function el(tag, attrs, kinder) {
    var e = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === "text") e.textContent = v;
        else if (k === "class") e.className = v;
        else if (k === "onclick") e.addEventListener("click", v);
        else e.setAttribute(k, v === true ? "" : String(v));
      });
    }
    (kinder || []).forEach(function (kind) {
      if (kind === null || kind === undefined || kind === false) return;
      e.appendChild(typeof kind === "string" ? document.createTextNode(kind) : kind);
    });
    return e;
  }

  function knopf(text, klasse, aktion, attrs) {
    var a = attrs || {};
    a.type = "button";
    a["class"] = "knopf " + (klasse || "");
    a.text = text;
    a.onclick = aktion;
    return el("button", a);
  }

  function mulberry32(a) {
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* Antworten werden je Person gemischt, aber bei jedem Aufruf gleich angezeigt. */
  function gemischt(liste, salz) {
    var zufall = mulberry32((zustand.seed ^ Math.imul(salz + 1, 2654435761)) >>> 0);
    var a = liste.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(zufall() * (i + 1));
      var x = a[i]; a[i] = a[j]; a[j] = x;
    }
    return a;
  }

  /* Bestätigung per zweitem Tippen statt window.confirm, das manche App-internen Browser unterdrücken. */
  function knopfMitBestaetigung(text, rueckfrage, klasse, aktion) {
    var scharf = false, uhr = null, b;
    b = knopf(text, klasse, function () {
      if (!scharf) {
        scharf = true;
        b.textContent = rueckfrage;
        b.classList.add("scharf");
        uhr = window.setTimeout(function () {
          scharf = false;
          b.textContent = text;
          b.classList.remove("scharf");
        }, 5000);
        return;
      }
      window.clearTimeout(uhr);
      aktion();
    });
    return b;
  }

  function typName(t) {
    return "Typ " + t + " · " + F.typen[t].name;
  }

  /* ---------- Bildschirme ---------- */

  var sperre = false, sperrUhr = null, weiterUhr = null;

  function zeige() {
    // Laufendes automatisches Weiterblättern abbrechen und neue Antworten kurz sperren,
    // damit ein Doppelklick nicht gleich die nächste Frage mit beantwortet.
    window.clearTimeout(weiterUhr);
    window.clearTimeout(sperrUhr);
    sperre = true;
    sperrUhr = window.setTimeout(function () { sperre = false; }, 300);
    topAbgleichen();
    var offen = ersterOffener();
    if (zustand.schritt > offen) zustand.schritt = offen;
    speichern();
    var s = SCHRITTE[zustand.schritt];
    while (app.firstChild) app.removeChild(app.firstChild);
    if (s.art === "start") zeigeStart();
    else if (s.art === "intro") zeigeIntro(s.teil);
    else if (s.art === "ergebnis") zeigeErgebnis();
    else zeigeFrage(s);
    window.scrollTo(0, 0);
    var fokus = app.querySelector("[data-fokus]");
    if (fokus && zustand.schritt > 0) fokus.focus();
  }

  function geheZu(i) {
    zustand.schritt = Math.max(0, Math.min(SCHRITTE.length - 1, i));
    zeige();
  }

  function weiter() { geheZu(zustand.schritt + 1); }
  function zurueck() { geheZu(zustand.schritt - 1); }

  function fortschritt() {
    var n = anzahlBeantwortet();
    var prozent = Math.round(n / GESAMT * 100);
    var balken = el("div", { "class": "balken" });
    balken.style.width = prozent + "%";
    return el("div", {
      "class": "fortschritt", role: "progressbar", "aria-valuemin": 0, "aria-valuemax": GESAMT,
      "aria-valuenow": n, "aria-label": "Fortschritt: " + n + " von " + GESAMT + " Fragen beantwortet"
    }, [balken]);
  }

  function navigation(mitWeiter) {
    return el("div", { "class": "navigation" }, [
      knopf("Zurück", "zweitrangig", zurueck),
      mitWeiter ? knopf("Weiter", "", weiter) : null
    ]);
  }

  function zeigeStart() {
    var n = anzahlBeantwortet();
    var fertig = ersterOffener() === SCHRITTE.length - 1;
    var knoepfe = [];
    if (n === 0) {
      knoepfe.push(knopf("Test starten", "haupt", function () { meldung = ""; geheZu(1); }));
    } else {
      if (fertig) {
        knoepfe.push(knopf("Ergebnis ansehen", "haupt", function () {
          fortsetzenBei = 0;
          geheZu(SCHRITTE.length - 1);
        }));
      } else {
        knoepfe.push(knopf("Fortsetzen (" + n + " von " + GESAMT + " beantwortet)", "haupt", function () {
          var ziel = fortsetzenBei > 0 ? fortsetzenBei : ersterOffener();
          fortsetzenBei = 0;
          geheZu(ziel);
        }));
      }
      knoepfe.push(knopfMitBestaetigung("Neu beginnen", "Alle Antworten löschen? Nochmal tippen", "zweitrangig", function () {
        loeschen();
        zustand = leererZustand();
        fortsetzenBei = 0;
        meldung = "";
        geheZu(1);
      }));
    }

    app.appendChild(el("section", { "class": "karte" }, [
      el("h1", { text: "Enneagramm-Kompass", tabindex: "-1", "data-fokus": true }),
      el("p", { "class": "lead", text: "Ein Selbsttest zu den neun Typen des Enneagramms. Er dauert etwa 15 Minuten und hat 69 Fragen in vier Teilen." }),
      meldung ? el("p", { "class": "meldung", role: "status", text: meldung }) : null,
      el("h2", { text: "So gehst du vor" }),
      el("ul", null, [
        el("li", { text: "Antworte so, wie du die meiste Zeit deines Lebens warst, nicht wie du sein möchtest oder wie dich dein aktueller Job formt." }),
        el("li", { text: "Wenn du schwankst: Was würde jemand antworten, der dich gut kennt?" }),
        el("li", { text: "Es gibt keine guten oder schlechten Typen. Jeder Typ hat Stärken und typische Fallen." }),
        el("li", { text: "Du kannst jederzeit unterbrechen. Dein Zwischenstand bleibt auf diesem Gerät." })
      ]),
      el("h2", { text: "Deine Daten" }),
      el("p", { text: "Deine Antworten bleiben auf diesem Gerät. Nichts wird an einen Server geschickt. Am Ende erhältst du einen Code. Den kannst du weitergeben, wenn du ein ausführliches Dossier möchtest." }),
      el("div", { "class": "knoepfe" }, knoepfe),
      el("p", { "class": "klein" }, [el("a", { href: "hinweise.html", text: "Hinweise zu Datenschutz, Grenzen des Tests und Quellen" })])
    ]));
  }

  function zeigeIntro(teil) {
    var info = INTRO[teil];
    var inhalt = [
      fortschritt(),
      el("h2", { text: info.titel, tabindex: "-1", "data-fokus": true })
    ];
    info.text.forEach(function (t) { inhalt.push(el("p", { text: t })); });
    inhalt.push(el("div", { "class": "navigation" }, [
      knopf("Zurück", "zweitrangig", zurueck),
      knopf("Los geht's", "haupt", weiter)
    ]));
    app.appendChild(el("section", { "class": "karte" }, inhalt));
  }

  function optionenFuer(s) {
    var top, liste;
    if (s.art === "s1") {
      return F.skala.map(function (text, i) { return { wert: i + 1, text: text }; });
    }
    if (s.art === "s2") {
      top = topAbgleichen() || [];
      liste = gemischt(top, 100 + s.idx).map(function (t) {
        return { wert: t, text: F.stufe2[s.idx].antworten[t] };
      });
      liste.push({ wert: 0, text: KEINE, keine: true });
      return liste;
    }
    if (s.art === "s3") {
      return gemischt(K.INSTINKTE, 200 + s.idx).map(function (k) {
        return { wert: K.INSTINKTE.indexOf(k), text: F.stufe3[s.idx].antworten[k] };
      });
    }
    top = topAbgleichen() || [];
    liste = gemischt(top, 300 + s.idx).map(function (t) {
      return { wert: t, text: F.stufe4[s.idx].antworten[t].text };
    });
    liste.push({ wert: 0, text: KEINE, keine: true });
    return liste;
  }

  function zeigeFrage(s) {
    var teil = { s1: 1, s2: 2, s3: 3, s4: 4 }[s.art];
    var gesamtTeil = { s1: 45, s2: 10, s3: 12, s4: 2 }[s.art];
    var bezeichnung = s.art === "s1" ? "Aussage" : "Frage";
    var kopf = "Teil " + teil + " von " + TEILE + " · " + bezeichnung + " " + s.nr + " von " + gesamtTeil;
    var frage, hinweis = null;
    if (s.art === "s1") {
      hinweis = "Wie sehr trifft das auf dich zu?";
      frage = F.stufe1[s.idx].text;
    } else if (s.art === "s2") {
      frage = F.stufe2[s.idx].frage;
    } else if (s.art === "s3") {
      frage = F.stufe3[s.idx].frage;
    } else {
      frage = F.stufe4[s.idx].frage;
    }

    var aktuell = wertVon(s);
    var liste = el("div", { "class": "optionen" + (s.art === "s1" ? " skala" : ""), role: "group", "aria-label": "Antworten" });
    optionenFuer(s).forEach(function (o, i) {
      var gewaehlt = aktuell === o.wert;
      var b = el("button", {
        type: "button",
        "class": "option" + (gewaehlt ? " gewaehlt" : "") + (o.keine ? " keine" : ""),
        "aria-pressed": gewaehlt ? "true" : "false",
        "data-option": i + 1
      }, [
        el("span", { "class": "nummer", "aria-hidden": "true", text: String(i + 1) }),
        el("span", { "class": "text", text: o.text })
      ]);
      b.addEventListener("click", function () {
        if (sperre) return;
        sperre = true;
        zustand[s.art][s.idx] = o.wert;
        speichern();
        Array.prototype.forEach.call(liste.children, function (k) {
          k.classList.remove("gewaehlt");
          k.setAttribute("aria-pressed", "false");
        });
        b.classList.add("gewaehlt");
        b.setAttribute("aria-pressed", "true");
        weiterUhr = window.setTimeout(weiter, 180);
      });
      liste.appendChild(b);
    });

    app.appendChild(el("section", { "class": "karte" }, [
      fortschritt(),
      el("p", { "class": "teil", text: kopf }),
      hinweis ? el("p", { "class": "hinweis", text: hinweis }) : null,
      el("h2", { "class": "frage", text: frage, tabindex: "-1", "data-fokus": true }),
      liste,
      navigation(aktuell !== null)
    ]));
  }

  function balkenZeile(t, e, istKern) {
    var wert = Math.round(e.end10[t] / 10);
    var balken = el("div", { "class": "wert" });
    balken.style.width = Math.max(2, wert) + "%";
    return el("li", { "class": istKern ? "kern" : "" }, [
      el("span", { "class": "name", text: typName(t) }),
      el("div", { "class": "skalenbalken", "aria-hidden": "true" }, [balken]),
      el("span", { "class": "zahl", text: wert + " von 100" })
    ]);
  }

  function subtypAbsatz(kern, inst) {
    var st = F.subtypen[kern][inst];
    var titel = F.instinkte[inst].name + ": „" + st.name + "“";
    var kinder = [el("strong", { text: titel }), " " + st.text];
    if (st.gegentyp) kinder.push(el("span", { "class": "klein", text: " Gegentyp: wirkt in manchen Zügen untypisch für Typ " + kern + "." }));
    return el("p", null, kinder);
  }

  function zeigeErgebnis() {
    var e, code;
    try {
      e = K.auswerten(antworten());
      code = K.kodieren(antworten());
    } catch (fehler) {
      app.appendChild(el("section", { "class": "karte" }, [
        el("h2", { text: "Das Ergebnis lässt sich nicht berechnen", tabindex: "-1", "data-fokus": true }),
        el("p", { text: (fehler && fehler.message) || "Unbekannter Fehler." }),
        navigation(false)
      ]));
      return;
    }
    var kern = e.kern;
    var typ = F.typen[kern];
    var status = el("p", { "class": "status", role: "status", "aria-live": "polite" });

    function melde(text) { status.textContent = text; }

    var fluegelText = e.fluegel
      ? kern + " mit Flügel " + e.fluegel + " (" + F.typen[e.fluegel].name + ")"
      : "beide Nachbartypen gleich stark (" + (kern === 1 ? 9 : kern - 1) + " und " + (kern === 9 ? 1 : kern + 1) + ")";

    var instText;
    if (e.dominant.length === 1) instText = F.instinkte[e.dominant[0]].name + " (" + F.instinkte[e.dominant[0]].kurz + ")";
    else if (e.dominant.length === 2) instText = F.instinkte[e.dominant[0]].name + " und " + F.instinkte[e.dominant[1]].name + " gleich stark";
    else instText = "alle drei Instinkte gleich stark";

    var subtypTeil;
    if (e.dominant.length === 0) {
      subtypTeil = [el("p", { text: "Der Subtyp lässt sich nicht bestimmen, weil alle drei Instinkte gleich stark sind." })];
    } else {
      subtypTeil = e.dominant.map(function (inst) { return subtypAbsatz(kern, inst); });
    }

    var kontrollText = {
      2: "Die beiden Kontrollfragen zu Entspannung und Stress passen zu dieser Tendenz (2 von 2).",
      1: "Die Kontrollfragen zu Entspannung und Stress passen teilweise zu dieser Tendenz (1 von 2).",
      0: "Die Kontrollfragen zu Entspannung und Stress passen nicht zu dieser Tendenz (0 von 2). Lies das Ergebnis deshalb mit Vorsicht."
    }[e.kontrolle.anzahl];

    var kandidaten = el("ul", { "class": "kandidaten" });
    e.rang.forEach(function (t, i) { kandidaten.appendChild(balkenZeile(t, e, i === 0)); });

    var codeFeld = el("p", { "class": "code", id: "code", text: code });
    codeFeld.addEventListener("click", function () {
      var auswahl = window.getSelection();
      var bereich = document.createRange();
      bereich.selectNodeContents(codeFeld);
      auswahl.removeAllRanges();
      auswahl.addRange(bereich);
    });

    var codeKnoepfe = [];
    if (navigator.share) {
      codeKnoepfe.push(knopf("Code teilen", "haupt", function () {
        navigator.share({ text: "Mein Ergebniscode vom Enneagramm-Kompass: " + code }).then(function () {
          melde("Geteilt.");
        }, function (err) {
          if (err && err.name === "AbortError") return;
          kopieren(code, melde);
        });
      }));
    }
    codeKnoepfe.push(knopf("Code kopieren", navigator.share ? "zweitrangig" : "haupt", function () { kopieren(code, melde); }));

    app.appendChild(el("section", { "class": "karte ergebnis" }, [
      el("p", { "class": "teil", text: "Dein Kurzergebnis" }),
      el("h1", { text: typName(kern), tabindex: "-1", "data-fokus": true }),
      el("p", { "class": "sicherheit " + e.sicherheit }, [
        el("strong", { text: "Tendenz " + e.sicherheit + ". " }),
        F.sicherheit[e.sicherheit]
      ]),
      e.hinweisAusserhalb ? el("p", { "class": "warnung", text: "Du hast in Teil 2 oft „" + KEINE + "“ gewählt. Vielleicht liegt dein Typ außerhalb dieser Kandidaten. Das ausführliche Dossier geht darauf ein." }) : null,
      el("p", { text: typ.kurz }),
      el("dl", { "class": "fakten" }, [
        el("dt", { text: "Flügel" }), el("dd", { text: fluegelText }),
        el("dt", { text: "Stärkster Instinkt" }), el("dd", { text: instText }),
        el("dt", { text: "Entwicklungsrichtung" }), el("dd", { text: "von " + typ.leidenschaft + " zu " + typ.tugend })
      ]),
      el("h2", { text: "Subtyp nach Chestnut" }),
      el("div", null, subtypTeil),
      el("h2", { text: "Kandidaten im Vergleich" }),
      kandidaten,
      el("p", { "class": "klein", text: kontrollText }),
      el("p", { "class": "merksatz", text: "Das ist ein Ausgangspunkt, kein Etikett. Ein Typ beschreibt, wohin deine Aufmerksamkeit gewohnheitsmäßig geht, nicht, wer du bist." })
    ]));

    app.appendChild(el("section", { "class": "karte" }, [
      el("h2", { text: "Dein Ergebniscode" }),
      el("p", { text: "Möchtest du ein ausführliches Dossier mit etwa sechs Seiten und einem 4-Wochen-Plan? Dann schick diesen Code an die Person, die dir den Link gegeben hat. Der Code enthält nur deine Antworten, keinen Namen. Wie er ausgewertet wird, steht unten unter „Datenschutz, Grenzen und Quellen“." }),
      codeFeld,
      el("div", { "class": "knoepfe" }, codeKnoepfe),
      status
    ]));

    app.appendChild(el("section", { "class": "karte" }, [
      el("h2", { text: "Deine Daten" }),
      el("p", { text: "Deine Antworten liegen nur auf diesem Gerät. Wenn du sie entfernst, ist auch dieses Ergebnis weg. Notiere dir vorher den Code, falls du ihn noch brauchst." }),
      el("div", { "class": "knoepfe" }, [
        knopf("Antworten ansehen oder ändern", "zweitrangig", function () { geheZu(1); }),
        knopfMitBestaetigung("Meine Daten löschen", "Wirklich löschen? Nochmal tippen", "gefahr", function () {
          loeschen();
          zustand = leererZustand();
          fortsetzenBei = 0;
          meldung = "Deine Daten wurden von diesem Gerät gelöscht.";
          geheZu(0);
        })
      ]),
      el("p", { "class": "klein" }, [el("a", { href: "hinweise.html", text: "Hinweise zu Datenschutz, Grenzen des Tests und Quellen" })])
    ]));
  }

  function kopieren(text, melde) {
    function vonHand() {
      var feld = el("textarea", { readonly: true, "class": "unsichtbar", "aria-hidden": "true" });
      feld.value = text;
      document.body.appendChild(feld);
      feld.select();
      try { feld.setSelectionRange(0, text.length); } catch (e) { /* iOS braucht das zusätzlich */ }
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(feld);
      melde(ok ? "Code kopiert." : "Kopieren hat nicht geklappt. Tippe auf den Code, um ihn zu markieren, und kopiere ihn von Hand.");
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { melde("Code kopiert."); }, vonHand);
    } else {
      vonHand();
    }
  }

  /* Zifferntasten wählen Antworten aus (1 = erste Antwort). */
  document.addEventListener("keydown", function (ev) {
    if (ev.repeat || ev.altKey || ev.ctrlKey || ev.metaKey) return;
    var n = parseInt(ev.key, 10);
    if (!(n >= 1 && n <= 9)) return;
    var knoepfe = app.querySelectorAll("[data-option]");
    if (knoepfe[n - 1]) {
      ev.preventDefault();
      knoepfe[n - 1].click();
    }
  });

  /* Ein Link der Form index.html#code=EK1-… zeigt das Ergebnis zu einem Code (zum Prüfen).
     Der Teil nach # wird vom Browser nicht an den Server geschickt. */
  function codeAusAdresse() {
    var treffer = /^#code=(.+)$/.exec(window.location.hash || "");
    if (!treffer) return;
    try {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    } catch (e) {
      window.location.hash = ""; // sonst würde jedes Neuladen den Code erneut übernehmen
    }
    var a;
    try {
      a = K.dekodieren(decodeURIComponent(treffer[1]));
    } catch (fehler) {
      meldung = "Der Code im Link ist ungültig. " + ((fehler && fehler.message) || "");
      return;
    }
    if (anzahlBeantwortet() > 0 &&
        !window.confirm("Der Link enthält einen Ergebniscode. Deine bisherigen Antworten auf diesem Gerät werden dadurch ersetzt. Fortfahren?")) {
      return;
    }
    zustand = leererZustand();
    zustand.s1 = a.s1;
    zustand.s2 = a.s2;
    zustand.s3 = a.s3;
    zustand.s4 = a.s4;
    zustand.top2 = K.topTypen(K.screening(a.s1)).sort().join(",");
    zustand.schritt = SCHRITTE.length - 1;
    fortsetzenBei = 0;
  }

  window.addEventListener("hashchange", function () {
    if (!/^#code=/.test(window.location.hash || "")) return;
    codeAusAdresse();
    zeige();
  });

  codeAusAdresse();
  zeige();
})();
