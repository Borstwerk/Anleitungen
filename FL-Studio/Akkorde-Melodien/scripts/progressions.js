/* Bekannte Akkordfolgen als Stufen, 0 ist die erste Stufe. Vier Akkorde zu je einem Takt. */
(() => {
  'use strict';

  window.Studio.progressions = {
    major: [
      { id: 'pop', name: 'Pop-Klassiker', degrees: [0, 4, 5, 3], about: 'Steckt in unzähligen Popsongs. Hell, mit einem traurigen Moment auf der vi.' },
      { id: 'longing', name: 'Gefühlvoll', degrees: [5, 3, 0, 4], about: 'Dieselben vier Akkorde, nur mit Moll begonnen. Klingt sehnsüchtiger, beliebt in Balladen und EDM.' },
      { id: 'fifties', name: '50er-Jahre', degrees: [0, 5, 3, 4], about: 'Der Klassiker des Doo-Wop. Endet gespannt auf der V, die zurück zur I zieht.' },
      { id: 'anthem', name: 'Hymne', degrees: [0, 3, 5, 4], about: 'Groß und offen, gut für Refrains zum Mitsingen.' },
      { id: 'jazz', name: 'Jazz-Kadenz', degrees: [1, 4, 0, 0], about: 'Weg, Spannung, Ankunft. Die Grundbewegung des Jazz, auch in Lo-Fi und R&B.' },
    ],
    minor: [
      { id: 'epic', name: 'Episch', degrees: [0, 5, 2, 6], about: 'Dunkel und groß, typisch für Filmmusik, Trance und Rap.' },
      { id: 'dark', name: 'Dunkel', degrees: [0, 3, 4, 0], about: 'Bleibt ganz in Moll. Ernst und schwer.' },
      { id: 'trap', name: 'Trap und Drill', degrees: [0, 6, 5, 6], about: 'Pendelt um das Zuhause, ohne lange anzukommen. Läuft gut unter einem durchgehenden Beat.' },
      { id: 'lofi', name: 'Lo-Fi', degrees: [0, 3, 6, 2], about: 'Weich und warm. Landet am Ende in der parallelen Durtonart.' },
      { id: 'rock', name: 'Pop in Moll', degrees: [0, 5, 6, 0], about: 'Zwei Schritte aufwärts, dann ist man zu Hause. Beliebt in Pop und Rock.' },
    ],
  };
})();
