/* Die flache Ansicht: beide Züge von der Seite, die Marke „Jetzt“ in der Mitte, dazu Elefanten und Gäste. */
(() => {
  'use strict';

  const { PART_NAMES, PART_SHADES, PART_BEATS, tracks } = window.Studio;

  const SIZE = { width: 1536, height: 520 };
  const BARS_VISIBLE = 17;
  const BAR = SIZE.width / BARS_VISIBLE;
  const BEATS_PER_BAR = 4;
  const BARS_PER_PART = PART_BEATS / BEATS_PER_BAR;
  const GROUND = { a: 246, b: 506 }; // Oberkante der Schienen
  const WAGON = { least: 16, most: 104, wheel: 11 };
  const GUEST = { width: 21, height: 30 };
  const ELEPHANT = -1.9; // Takte links von „Jetzt“
  const COLORS = { back: '#cfe0a4', ground: '#2b1a26', ink: '#2b1a26', light: '#fff6e3', window: '#ffe9b8', elephant: '#8b7f9c' };

  const shade = (color, factor) => `#${[1, 3, 5].map((at) => Math.round(parseInt(color.slice(at, at + 2), 16) * factor).toString(16).padStart(2, '0')).join('')}`;

  function createTrainBoard() {
    const canvas = document.createElement('canvas');
    Object.assign(canvas, SIZE);
    const pen = canvas.getContext('2d');
    const center = SIZE.width / 2;

    function drawTrain(name, { beat, height }) {
      const ground = GROUND[name];
      const top = ground - WAGON.least - height * (WAGON.most - WAGON.least);
      const now = beat / BEATS_PER_BAR;
      const firstPart = Math.floor((now - BARS_VISIBLE / 2) / BARS_PER_PART);
      for (let index = firstPart; index * BARS_PER_PART < now + BARS_VISIBLE / 2; index++) {
        drawWagon(name, ((index % 4) + 4) % 4, center + (index * BARS_PER_PART - now) * BAR, top, ground);
      }
      pen.fillStyle = COLORS.ground;
      pen.fillRect(0, ground, SIZE.width, 14);
      return top;
    }

    /** Ein Teil des Songs: je Takt ein Fenster mit seiner Nummer, darunter der Name. Leise Züge stecken in der Straße. */
    function drawWagon(name, part, x, top, ground) {
      const width = BARS_PER_PART * BAR - 14;
      pen.save();
      pen.beginPath();
      pen.rect(0, 0, SIZE.width, ground);
      pen.clip();
      pen.fillStyle = shade(tracks[name].color, PART_SHADES[part]);
      pen.beginPath();
      pen.roundRect(x, top, width, WAGON.most - WAGON.wheel, 8);
      pen.fill();
      for (let bar = 0; bar < BARS_PER_PART; bar++) {
        const middle = x + (bar + 0.5) * BAR - 7;
        pen.fillStyle = COLORS.ink;
        pen.beginPath();
        pen.arc(middle, top + WAGON.most - WAGON.wheel, WAGON.wheel, 0, Math.PI * 2);
        pen.fill();
        pen.fillStyle = COLORS.window;
        pen.beginPath();
        pen.roundRect(middle - 28, top + 9, 56, 40, 8);
        pen.fill();
        pen.fillStyle = COLORS.ink;
        pen.font = '800 30px Anybody, sans-serif';
        pen.textAlign = 'center';
        pen.fillText(bar + 1, middle, top + 40);
      }
      pen.font = '800 27px Anybody, sans-serif';
      pen.textAlign = 'left';
      pen.fillText(PART_NAMES[part], x + 12, top + 78);
      pen.restore();
    }

    function drawElephant(x, y, air, hop) {
      if (air < 0.05) return;
      pen.save();
      pen.translate(x, y - hop * 8 * air);
      pen.scale(air, air);
      pen.fillStyle = COLORS.elephant;
      const oval = (left, top, wide, high) => { pen.beginPath(); pen.ellipse(left, top, wide, high, 0, 0, Math.PI * 2); pen.fill(); };
      [-34, -14, 12, 32].forEach((leg) => pen.fillRect(leg - 8, -30, 16, 30));
      oval(0, -52, 50, 32);
      oval(50, -72, 25, 24);
      pen.lineWidth = 12;
      pen.lineCap = 'round';
      pen.strokeStyle = COLORS.elephant;
      pen.beginPath();
      pen.moveTo(68, -66);
      pen.quadraticCurveTo(88, -46, 80, -24);
      pen.stroke();
      pen.fillStyle = '#6f6482';
      oval(38, -72, 13, 20);
      pen.fillStyle = COLORS.light;
      oval(58, -78, 5, 5);
      pen.restore();
    }

    function drawGuests(tops, guests, hop) {
      guests.forEach(({ x, color, isOnB }, index) => {
        const bounce = hop * (8 + (index % 3) * 4);
        const y = tops[isOnB ? 'b' : 'a'] - GUEST.height - bounce;
        const middle = center + x * BAR;
        const dot = (left, top, radius, fill) => { pen.fillStyle = fill; pen.beginPath(); pen.arc(left, top, radius, 0, Math.PI * 2); pen.fill(); };
        pen.fillStyle = color;
        pen.beginPath();
        pen.ellipse(middle, y, GUEST.width, GUEST.height, 0, 0, Math.PI * 2);
        pen.fill();
        [-8, 8].forEach((eye) => { dot(middle + eye, y - 9, 6, COLORS.light); dot(middle + eye, y - 8, 3, COLORS.ink); });
      });
    }

    /** @param {{ a, b, guests, mood }} view je Zug { beat, height, air, isRunning } */
    function draw(view) {
      pen.fillStyle = COLORS.back;
      pen.fillRect(0, 0, SIZE.width, SIZE.height);
      const beat = view.b.isRunning && !view.a.isRunning ? view.b.beat : view.a.beat;
      const hop = view.mood === 'wait' ? 0 : Math.abs(Math.sin(beat * Math.PI));
      const tops = { a: drawTrain('a', view.a), b: drawTrain('b', view.b) }; // Dächer, auf denen getanzt wird
      drawElephant(center + ELEPHANT * BAR, tops.a, view.a.air, hop);
      drawElephant(center + ELEPHANT * BAR, tops.b, view.b.air, hop);
      drawGuests(tops, view.guests, hop);
      pen.fillStyle = '#e5431f';
      pen.fillRect(center - 2, 0, 4, SIZE.height);
      pen.fillRect(center - 44, 0, 88, 34);
      pen.fillStyle = COLORS.light;
      pen.font = '800 24px Anybody, sans-serif';
      pen.textAlign = 'center';
      pen.fillText('Jetzt', center, 26);
    }

    return { canvas, draw };
  }

  window.Studio.createTrainBoard = createTrainBoard;
})();
