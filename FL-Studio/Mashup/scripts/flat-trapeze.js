/* Flache Fassung des Trapezes. Ohne Bewegung zeigt sie trotzdem, wer spielt und wer den Bass trägt. */
(() => {
  'use strict';

  const PIVOT = { a: 200, b: 400, y: 36 };
  const ROPE = 220;
  const SWING = 18; // Grad
  const FLOOR = { x: 300, y: 392 };

  const DRAWING = `
    <svg viewBox="0 0 600 440" role="img" aria-label="Zwei Trapeze, A links und B rechts. Die schwarze Kugel ist der Bass.">
      <path class="rig" d="M40 420V30H560V420"/><path class="ring" d="M70 424H530"/>
      ${['a', 'b'].map((song) => `<g class="swing is-${song}" data-song="${song}">
        <path class="rope" d="M${PIVOT[song]} ${PIVOT.y}l-46 ${ROPE}h92z"/>
        <circle cx="${PIVOT[song]}" cy="${PIVOT.y + ROPE - 48}" r="46"/>
        <text x="${PIVOT[song]}" y="${PIVOT.y + ROPE - 30}">${song.toUpperCase()}</text></g>`).join('')}
      <circle class="ball" r="25"/><circle class="ball" r="25"/>
    </svg>`;

  /** @param {boolean} isCalm lässt das Schwingen weg */
  function createFlatTrapeze(container, isCalm) {
    container.innerHTML = DRAWING;
    const swings = Object.fromEntries([...container.querySelectorAll('.swing')].map((node) => [node.dataset.song, node]));
    const [ball, secondBall] = container.querySelectorAll('.ball');

    const angleOf = (song, { level, swing }) => (isCalm ? 0 : SWING * level * swing * (song === 'a' ? -1 : 1));

    function place(node, holder, pose) {
      const angle = holder === 'floor' ? 0 : (angleOf(holder, pose[holder]) * Math.PI) / 180;
      const length = ROPE + 34;
      const x = holder === 'floor' ? FLOOR.x : PIVOT[holder] - Math.sin(angle) * length;
      const y = holder === 'floor' ? FLOOR.y : PIVOT.y + Math.cos(angle) * length;
      node.setAttribute('transform', `translate(${x} ${y})`);
    }

    return {
      show(pose, isPlaying) {
        ['a', 'b'].forEach((song) => {
          swings[song].setAttribute('transform', `rotate(${angleOf(song, pose[song])} ${PIVOT[song]} ${PIVOT.y})`);
          swings[song].style.opacity = isPlaying ? 0.3 + 0.7 * pose[song].level : 1;
          swings[song].classList.toggle('is-rubbing', pose.isRubbing);
        });
        place(ball, pose.holder, pose);
        place(secondBall, 'b', pose);
        secondBall.style.display = pose.hasSecondBall ? '' : 'none';
      },
    };
  }

  window.Studio.createFlatTrapeze = createFlatTrapeze;
})();
