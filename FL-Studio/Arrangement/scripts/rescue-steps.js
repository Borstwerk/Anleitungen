/* Aus der Loop-Falle zum Song: Jeder Schritt übernimmt das Ergebnis des vorigen und ändert eine Sache. */
(() => {
  'use strict';

  const { createSection, FULL } = window.Studio.songForm;

  const build = (entries) => entries.map((entry) => createSection(...entry));
  const LOOP = 'drums bass hats chords melody';

  const outline = [['intro', 8], ['verse', 8], ['verse', 8], ['chorus', 8], ['verse', 8], ['verse', 8], ['chorus', 8], ['bridge', 8], ['chorus', 8], ['outro', 8]];
  const carved = {
    intro: 'chords', verse: 'drums bass chords', chorus: LOOP, bridge: 'chords melody', outro: 'drums chords',
  };
  const isSecondVerse = (index) => outline[index][0] === 'verse' && outline[index - 1]?.[0] === 'verse';
  const isLastChorus = (index) => index === outline.findLastIndex(([type]) => type === 'chorus');
  const exits = { verse: 'fill crash', chorus: 'downlifter', bridge: 'riser silence crash' };

  const withTracks = (tracksOf, exitOf = () => '') => build(outline.map(([type, bars], index) => [type, bars, exitOf(type, index), tracksOf(type, index)]));
  const variedTracks = (type, index) => (isSecondVerse(index) ? `${carved.verse} hats` : carved[type]);
  const exitOf = (type, index) => (type === 'verse' && !isSecondVerse(index) ? 'fill' : exits[type] ?? '');

  window.Studio.rescueSteps = [
    {
      id: 'outline', title: 'Form abschauen',
      text: 'Kopier den vollen Loop über die ganze Länge. Zieh einen Lieblingssong in die Playlist, notier seine Abschnitte mit Markern und übernimm sie. Noch klingt alles gleich.',
      sections: withTracks(() => LOOP),
    },
    {
      id: 'carve', title: 'Wegnehmen',
      text: 'Lösch in jedem Abschnitt Spuren. Das fällt leichter, als neue zu erfinden. Der Refrain wirkt jetzt groß, obwohl du an ihm nichts geändert hast.',
      sections: withTracks((type) => carved[type]),
    },
    {
      id: 'vary', title: 'Alle 8 Takte etwas ändern',
      text: 'In der zweiten Hälfte jeder Strophe kommt die Hi-Hat dazu. Eine Spur mehr, eine weniger oder ein anderer Rhythmus reicht schon.',
      sections: withTracks(variedTracks),
    },
    {
      id: 'connect', title: 'Übergänge einbauen',
      text: 'Vor jeder Änderung ein Signal: Fills in den Strophen, Crash auf der Eins, vor dem letzten Refrain ein Riser und ein Moment Stille.',
      sections: withTracks(variedTracks, exitOf),
    },
    {
      id: 'grow', title: 'Den letzten Refrain größer machen',
      text: 'Eine Wiederholung wirkt kleiner als das Original. Also kommt eine Schicht dazu: Streicher, Chor und Congas, die es vorher nicht gab.',
      sections: withTracks((type, index) => (isLastChorus(index) ? FULL : variedTracks(type, index)), exitOf),
    },
  ];
})();
