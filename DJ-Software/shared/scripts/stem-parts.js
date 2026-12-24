/* Die acht Teile: zwei Songs, je vier Stems. Ein Teil heißt überall gleich, zum Beispiel `a-vocals`. */
(() => {
  'use strict';

  const { tracks } = window.Studio;

  /** Von unten nach oben, so wie sie auf dem Turm stecken. */
  const kinds = [
    { kind: 'drums', label: 'Schlagzeug', the: 'das Schlagzeug' },
    { kind: 'bass', label: 'Bass', the: 'der Bass' },
    { kind: 'music', label: 'Musik', the: 'die Musik' },
    { kind: 'vocals', label: 'Gesang', the: 'der Gesang' },
  ];
  const songs = ['a', 'b'].map((side) => ({ side, title: tracks[side].name, code: tracks[side].code, color: tracks[side].color }));

  const idOf = (side, kind) => `${side}-${kind}`;
  const parts = kinds.flatMap(({ kind, label }) => songs.map(({ side, title, color }) => ({ id: idOf(side, kind), side, kind, label, title, color })));

  /** Alle Teile eines Songs, auf Wunsch nur bestimmte. */
  const partsOf = (side, ...wanted) => (wanted.length ? wanted : kinds.map(({ kind }) => kind)).map((kind) => idOf(side, kind));

  window.Studio.stemParts = { kinds, songs, parts, idOf, partsOf };
})();
