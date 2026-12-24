/*
 * Was die sechs Programme kosten und können. Wer Preise aktualisiert, ändert nur diese Datei und das Datum.
 *
 * Werte: `true` ja, `false` nein, `null` steht in den gelesenen Quellen nicht, ein Text heißt „ja, aber“.
 * `once: null` heißt: Es gibt einen Einmalkauf, sein Preis stand nicht auf den gelesenen Seiten.
 * Quellen stehen im README. Die Ausgaben jedes Programms stehen mit der günstigsten zuerst.
 */
(() => {
  'use strict';

  const CHECKED = '24.12.2026';
  const FREE = { free: true };

  const offers = {
    virtualdj: {
      systems: { windows: 'Windows 10', mac: 'macOS 12' },
      music: ['soundcloud', 'deezer'],
      recordsStreams: null,
      editions: [
        { title: 'Free', price: FREE, controller: false, record: true, stems: null, note: 'Ab und zu ist eine Ansage zu hören. Bezahlte Auftritte sind nicht erlaubt.' },
        { title: 'Home', price: { month: 5, year: 49 }, controller: 'Nur Einsteiger-Controller. Die Liste steht auf der Seite zu VirtualDJ Home.', record: true, stems: null, note: 'Die Ansage bleibt, bezahlte Auftritte sind nicht erlaubt.' },
        { title: 'Pro', price: { month: 21, year: 221, once: null }, controller: true, record: true, stems: true, note: 'Für einmaliges Zahlen gibt es die Lizenz „Infinity“ mit weniger KI-Funktionen.' },
      ],
    },
    djay: {
      systems: { windows: 'Windows 10 (22H2)', mac: 'macOS 12', ios: 'iOS 15', android: 'Android 10' },
      music: ['spotify', 'apple', 'tidal', 'soundcloud', 'beatport'],
      recordsStreams: false,
      stemsNotWith: ['spotify', 'apple'],
      stemsWithStreams: true, // Die Hilfe nimmt nur Spotify und Apple Music aus.
      editions: [
        { title: 'Free', price: FREE, controller: false, record: false, stems: false, note: 'Auch das Vorhören im Kopfhörer gehört zu PRO.' },
        { title: 'PRO', price: { month: 6.99, year: 49.99 }, controller: true, record: true, stems: true, note: 'Ein Abo gilt für alle Geräte. Die Preise stammen aus dem deutschen App Store, andere Läden können abweichen.' },
      ],
    },
    rekordbox: {
      systems: { windows: 'Windows 10', mac: 'macOS 13', ios: null, android: null },
      music: ['spotify', 'apple', 'tidal', 'soundcloud', 'beatport'],
      recordsStreams: false,
      editions: [
        { title: 'Free', price: FREE, controller: false, record: false, stems: true, note: 'Du steuerst mit Maus und Tastatur.' },
        { title: 'Free mit passendem Gerät', price: FREE, controller: 'Nur mit einem Gerät, das „Hardware Unlock“ hat, zum Beispiel DDJ-FLX4.', needsController: true, record: true, stems: true },
        { title: 'Core', price: { month: 12, year: 120 }, controller: true, record: true, stems: true },
      ],
    },
    serato: {
      systems: { windows: 'Windows 11', mac: 'macOS 13' },
      music: ['spotify', 'apple', 'tidal', 'soundcloud', 'beatport'],
      recordsStreams: false,
      editions: [
        { title: 'DJ Lite', price: FREE, controller: 'Nur mit den rund 50 Geräten, die Lite kennt.', record: false, stems: true, note: 'Ohne Controller läuft es im Practice Mode.' },
        { title: 'DJ Pro mit passendem Gerät', price: FREE, controller: 'Nur mit einem Gerät, das Pro freischaltet. Prüf das vor dem Kauf in der Geräteliste.', needsController: true, record: true, stems: true },
        { title: 'DJ Pro', price: { month: 11.99, once: 299, currency: '$' }, controller: true, record: true, recordNeedsController: true, stems: true },
        { title: 'DJ für iOS, Gratisfassung', price: FREE, systems: { ios: 'iOS, Version nicht geprüft' }, controller: 'Nur mit ausgewählten Geräten.', record: false, stems: null },
        { title: 'DJ für iOS, in der Suite', price: { month: 14.99, once: 499, currency: '$' }, systems: { ios: 'iOS, Version nicht geprüft' }, controller: true, record: true, stems: null, note: 'Die iOS-App gibt es auch einzeln, dieser Preis ist nicht geprüft.' },
      ],
    },
    traktor: {
      systems: { windows: 'Windows 11', mac: 'macOS 15' },
      music: ['beatport'],
      recordsStreams: false,
      editions: [
        { title: 'Play', price: { once: 49 }, controller: 'Nur mit wenigen Geräten, darunter Traktor MX2, S2 MK3 und DDJ-FLX4.', record: false, stems: 'Traktor zerlegt Songs vorher, nicht beim Abspielen.' },
        { title: 'Pro 4', price: { once: 149 }, controller: true, record: true, stems: 'Traktor zerlegt Songs vorher, nicht beim Abspielen.', note: 'Die Demo zum Testen schließt sich nach 30 Minuten und lässt sich neu starten.' },
      ],
    },
    mixxx: {
      systems: { windows: 'Windows 10', mac: 'macOS 11', linux: 'Ubuntu 24.04' },
      music: [],
      recordsStreams: false,
      stemsWhyNot: 'Mixxx trennt nicht selbst. Es spielt nur fertige Stem-Dateien.',
      editions: [
        { title: 'Vollversion', price: FREE, controller: true, record: true, stems: false, note: 'Eine Bezahlfassung gibt es nicht, Spenden sind willkommen.' },
      ],
    },
  };

  const numberText = (value) => value.toLocaleString('de-DE', { minimumFractionDigits: Number.isInteger(value) ? 0 : 2 });

  /** Preis als Text. Wer nur einmal zahlen will, sieht den Einmalpreis, sonst zählt das Abo zuerst. */
  function priceText({ free, month, once, currency = '€' }, isOnce = false) {
    if (free) return `0 ${currency}`;
    if (month !== undefined && !isOnce) return `${numberText(month)} ${currency} im Monat`;
    return once === null ? 'Preis nicht geprüft' : `${numberText(once)} ${currency}`;
  }

  /** Alle bekannten Preise einer Ausgabe, für die Tabelle. */
  function allPrices({ free, month, year, once, currency = '€' }) {
    if (free) return `0 ${currency}`;
    return [
      month !== undefined && `${numberText(month)} ${currency} im Monat`,
      year !== undefined && `${numberText(year)} ${currency} im Jahr`,
      once !== undefined && (once === null ? 'einmalig: nicht geprüft' : `${numberText(once)} ${currency} einmalig`),
    ].filter(Boolean).join(', ');
  }

  Object.assign(window.Studio, { offers, offersChecked: CHECKED, priceText, allPrices });
})();
