/* Enneagramm-Kompass: Auswertung und Ergebniscode.
   Reine Rechenlogik ohne Oberfläche und ohne Netzwerkzugriffe.
   Das Gegenstück für den Laptop ist kompass_kern.py. Beide müssen identisch rechnen. */
(function (global) {
  "use strict";

  var VERSION = "EK1";
  var ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // Crockford-Base32: ohne I, L, O, U
  var ANZAHL = { s1: 45, s2: 10, s3: 12, s4: 2 };
  var NUTZLAST = 33;   // Zeichen für die Antworten
  var PRUEF_MOD = 1021; // Primzahl: erkennt jeden einzelnen Tippfehler und jeden Zahlendreher
  var INSTINKTE = ["SP", "SO", "SX"];

  function KompassFehler(text) {
    this.name = "KompassFehler";
    this.message = text;
  }
  KompassFehler.prototype = Object.create(Error.prototype);
  KompassFehler.prototype.constructor = KompassFehler;

  function ganzzahl(v, min, max) {
    return typeof v === "number" && Math.floor(v) === v && v >= min && v <= max;
  }

  /* Screening: Summe der fünf Aussagen je Typ (5–25), umgerechnet auf 0–100 in Fünferschritten. */
  function screening(s1) {
    var werte = {};
    for (var t = 1; t <= 9; t++) {
      var summe = 0;
      for (var k = 0; k < 5; k++) summe += s1[(t - 1) * 5 + k];
      werte[t] = (summe - 5) * 5;
    }
    return werte;
  }

  /* Die drei höchsten Typen; bei Gleichstand mit Platz 3 kommt Platz 4 dazu. */
  function topTypen(werte) {
    var folge = [1, 2, 3, 4, 5, 6, 7, 8, 9].sort(function (a, b) {
      return (werte[b] - werte[a]) || (a - b);
    });
    var top = folge.slice(0, 3);
    if (werte[folge[3]] === werte[folge[2]]) top.push(folge[3]);
    return top;
  }

  function pruefeAntworten(a) {
    if (!a || !a.s1 || !a.s2 || !a.s3 || !a.s4) throw new KompassFehler("Antworten unvollständig.");
    if (a.s1.length !== ANZAHL.s1 || a.s2.length !== ANZAHL.s2 ||
        a.s3.length !== ANZAHL.s3 || a.s4.length !== ANZAHL.s4) {
      throw new KompassFehler("Anzahl der Antworten stimmt nicht.");
    }
    var i;
    for (i = 0; i < a.s1.length; i++) if (!ganzzahl(a.s1[i], 1, 5)) throw new KompassFehler("Teil 1 ist unvollständig.");
    for (i = 0; i < a.s2.length; i++) if (!ganzzahl(a.s2[i], 0, 9)) throw new KompassFehler("Teil 2 ist unvollständig.");
    for (i = 0; i < a.s3.length; i++) if (!ganzzahl(a.s3[i], 0, 2)) throw new KompassFehler("Teil 3 ist unvollständig.");
    for (i = 0; i < a.s4.length; i++) if (!ganzzahl(a.s4[i], 0, 9)) throw new KompassFehler("Teil 4 ist unvollständig.");
    var top = topTypen(screening(a.s1));
    var gewaehlt = a.s2.concat(a.s4);
    for (i = 0; i < gewaehlt.length; i++) {
      if (gewaehlt[i] !== 0 && top.indexOf(gewaehlt[i]) < 0) {
        throw new KompassFehler("Antworten in Teil 2 oder 4 passen nicht zu Teil 1.");
      }
    }
  }

  function auswerten(a) {
    pruefeAntworten(a);
    var sc = screening(a.s1);
    var top = topTypen(sc);
    var treffer = {}, keine = 0, i;
    top.forEach(function (t) { treffer[t] = 0; });
    a.s2.forEach(function (v) { if (v === 0) keine++; else treffer[v]++; });

    var end10 = {}; // Endwert x 10: 40 % Screening + 60 % Vertiefung, 0–1000
    top.forEach(function (t) { end10[t] = 4 * sc[t] + 6 * (treffer[t] * 10); });
    var rang = top.slice().sort(function (x, y) {
      return (end10[y] - end10[x]) || (sc[y] - sc[x]) || (x - y);
    });
    var kern = rang[0];
    var abstand10 = end10[rang[0]] - end10[rang[1]];
    var sicherheit = abstand10 >= 150 ? "deutlich" : (abstand10 >= 80 ? "erkennbar" : "knapp");
    var hinweisAusserhalb = keine >= 4;
    if (hinweisAusserhalb) sicherheit = "knapp";

    var links = kern === 1 ? 9 : kern - 1;
    var rechts = kern === 9 ? 1 : kern + 1;
    var fluegel = sc[links] > sc[rechts] ? links : (sc[rechts] > sc[links] ? rechts : 0);

    var inst = { SP: 0, SO: 0, SX: 0 };
    a.s3.forEach(function (v) { inst[INSTINKTE[v]]++; });
    var werteI = INSTINKTE.map(function (k) { return inst[k]; });
    var max = Math.max.apply(null, werteI), min = Math.min.apply(null, werteI);
    var dominant = [], blind = [];
    if (max !== min) {
      dominant = INSTINKTE.filter(function (k) { return inst[k] === max; });
      blind = INSTINKTE.filter(function (k) { return inst[k] === min; });
    }
    var instRang = INSTINKTE.slice().sort(function (x, y) {
      return (inst[y] - inst[x]) || (INSTINKTE.indexOf(x) - INSTINKTE.indexOf(y));
    });

    var kontrolle = { sicherheit: a.s4[0] === kern, stress: a.s4[1] === kern };
    kontrolle.anzahl = (kontrolle.sicherheit ? 1 : 0) + (kontrolle.stress ? 1 : 0);

    return {
      screening: sc, top: top, treffer: treffer, keine: keine, end10: end10, rang: rang,
      kern: kern, abstand10: abstand10, sicherheit: sicherheit, hinweisAusserhalb: hinweisAusserhalb,
      fluegel: fluegel, instinkte: inst, instRang: instRang, dominant: dominant, blind: blind,
      kontrolle: kontrolle, antworten: a
    };
  }

  /* Einheitliche Kurzfassung, damit Browser und Python-Gegenstück vergleichbar sind. */
  function kurzfassung(e) {
    var sc = [];
    for (var t = 1; t <= 9; t++) sc.push(e.screening[t]);
    return [
      "kern=" + e.kern,
      "sc=" + sc.join(","),
      "top=" + e.top.join(","),
      "rang=" + e.rang.map(function (t) { return t + ":" + e.end10[t]; }).join(","),
      "keine=" + e.keine,
      "sicher=" + e.sicherheit,
      "fluegel=" + e.fluegel,
      "inst=" + INSTINKTE.map(function (k) { return k + ":" + e.instinkte[k]; }).join(","),
      "dom=" + (e.dominant.join(",") || "-"),
      "blind=" + (e.blind.join(",") || "-"),
      "kontrolle=" + (e.kontrolle.sicherheit ? 1 : 0) + (e.kontrolle.stress ? 1 : 0)
    ].join("|");
  }

  function radien() {
    var r = [], i;
    for (i = 0; i < ANZAHL.s1; i++) r.push(5);
    for (i = 0; i < ANZAHL.s2; i++) r.push(10);
    for (i = 0; i < ANZAHL.s3; i++) r.push(3);
    for (i = 0; i < ANZAHL.s4; i++) r.push(10);
    return r;
  }

  function pruefsumme(werte) {
    var s = 0;
    for (var i = 0; i < werte.length; i++) s += (i + 1) * werte[i];
    return s % PRUEF_MOD;
  }

  function kodieren(a) {
    pruefeAntworten(a);
    var ziffern = a.s1.map(function (v) { return v - 1; }).concat(a.s2, a.s3, a.s4);
    var r = radien();
    var n = BigInt(0), i;
    for (i = ziffern.length - 1; i >= 0; i--) n = n * BigInt(r[i]) + BigInt(ziffern[i]);
    var b32 = BigInt(32), werte = [];
    for (i = 0; i < NUTZLAST; i++) {
      werte.unshift(Number(n % b32));
      n = n / b32;
    }
    if (n !== BigInt(0)) throw new KompassFehler("Interner Fehler: Code zu lang.");
    var p = pruefsumme(werte);
    werte.push(Math.floor(p / 32), p % 32);
    var zeichen = werte.map(function (v) { return ALPHABET.charAt(v); }).join("");
    return VERSION + "-" + zeichen.match(/.{1,5}/g).join("-");
  }

  function dekodieren(code) {
    var s = String(code || "").toUpperCase().replace(/[\s\-‐-―_.:]/g, "");
    if (s.indexOf(VERSION) !== 0) throw new KompassFehler("Der Code muss mit " + VERSION + " beginnen.");
    s = s.slice(VERSION.length).replace(/O/g, "0").replace(/[IL]/g, "1");
    if (s.length !== NUTZLAST + 2) throw new KompassFehler("Der Code hat nicht die richtige Länge.");
    var werte = [], i;
    for (i = 0; i < s.length; i++) {
      var w = ALPHABET.indexOf(s.charAt(i));
      if (w < 0) throw new KompassFehler("Der Code enthält ein ungültiges Zeichen: " + s.charAt(i));
      werte.push(w);
    }
    var nutz = werte.slice(0, NUTZLAST);
    if (pruefsumme(nutz) !== werte[NUTZLAST] * 32 + werte[NUTZLAST + 1]) {
      throw new KompassFehler("Die Prüfsumme passt nicht. Vermutlich ist ein Tippfehler im Code.");
    }
    var n = BigInt(0), b32 = BigInt(32);
    for (i = 0; i < nutz.length; i++) n = n * b32 + BigInt(nutz[i]);
    var r = radien(), z = [];
    for (i = 0; i < r.length; i++) {
      var radix = BigInt(r[i]);
      z.push(Number(n % radix));
      n = n / radix;
    }
    if (n !== BigInt(0)) throw new KompassFehler("Der Code ist ungültig.");
    var a = {
      s1: z.slice(0, 45).map(function (v) { return v + 1; }),
      s2: z.slice(45, 55),
      s3: z.slice(55, 67),
      s4: z.slice(67, 69)
    };
    pruefeAntworten(a);
    return a;
  }

  var api = {
    VERSION: VERSION, INSTINKTE: INSTINKTE, ANZAHL: ANZAHL, KompassFehler: KompassFehler,
    screening: screening, topTypen: topTypen, pruefeAntworten: pruefeAntworten,
    auswerten: auswerten, kurzfassung: kurzfassung, kodieren: kodieren, dekodieren: dekodieren
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.KompassKern = api;
})(typeof window !== "undefined" ? window : this);
