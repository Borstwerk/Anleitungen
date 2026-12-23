/* Drehung des Geräts: Ziehen, Schwung, Zurückstellen. Winkel relativ zur Grundansicht, in Radiant. */
(() => {
  'use strict';

  const RADIANS_PER_PIXEL = 0.0075;
  const FRICTION = 2.6;
  const RETURN_SPEED = 5;
  const FULL_TURN = Math.PI * 2;
  const STILL = 0.002;

  /**
   * @param {{ min: number, max: number }} tilt wie weit das Gerät nach vorn und hinten kippen darf
   * @param {boolean} hasMomentum ob es nach dem Loslassen weiterdreht
   */
  function createOrbit({ tilt, hasMomentum }) {
    const angle = { turn: 0, tilt: 0 };
    const speed = { turn: 0, tilt: 0 };
    let isHeld = false;
    let isReturning = false;
    let lastMove = 0;

    const clampTilt = (value) => Math.min(tilt.max, Math.max(tilt.min, value));

    function grab() {
      isHeld = true;
      isReturning = false;
      Object.assign(speed, { turn: 0, tilt: 0 });
      lastMove = performance.now();
    }

    function drag(deltaX, deltaY) {
      const now = performance.now();
      const seconds = Math.max((now - lastMove) / 1000, 0.008);
      lastMove = now;
      const turn = -deltaX * RADIANS_PER_PIXEL;
      const lean = deltaY * RADIANS_PER_PIXEL;
      angle.turn += turn;
      angle.tilt = clampTilt(angle.tilt + lean);
      // Gleitender Mittelwert, damit ein einzelner Ruck nicht den Schwung bestimmt.
      speed.turn = speed.turn * 0.6 + (turn / seconds) * 0.4;
      speed.tilt = speed.tilt * 0.6 + (lean / seconds) * 0.4;
    }

    function release() {
      isHeld = false;
      const wasResting = performance.now() - lastMove > 90;
      if (!hasMomentum || wasResting) Object.assign(speed, { turn: 0, tilt: 0 });
    }

    /** Schubs für die Pfeiltasten. */
    function nudge(turn) {
      isReturning = false;
      if (hasMomentum) speed.turn += turn * FRICTION;
      else angle.turn += turn;
    }

    /** Dreht auf dem kürzesten Weg in die Grundansicht zurück. */
    function reset() {
      Object.assign(speed, { turn: 0, tilt: 0 });
      angle.turn = ((((angle.turn + Math.PI) % FULL_TURN) + FULL_TURN) % FULL_TURN) - Math.PI;
      isReturning = hasMomentum;
      if (!hasMomentum) Object.assign(angle, { turn: 0, tilt: 0 });
    }

    function update(dt) {
      if (isReturning) {
        const rest = Math.exp(-RETURN_SPEED * dt);
        angle.turn *= rest;
        angle.tilt *= rest;
        if (Math.abs(angle.turn) + Math.abs(angle.tilt) < STILL) {
          Object.assign(angle, { turn: 0, tilt: 0 });
          isReturning = false;
        }
      } else if (!isHeld) {
        angle.turn += speed.turn * dt;
        angle.tilt = clampTilt(angle.tilt + speed.tilt * dt);
        const rest = Math.exp(-FRICTION * dt);
        speed.turn *= rest;
        speed.tilt *= rest;
      }
    }

    return {
      angle, grab, drag, release, nudge, reset, update,
      isMoving: () => isHeld || isReturning || Math.abs(speed.turn) + Math.abs(speed.tilt) > STILL * 4,
      isHome: () => Math.abs(angle.turn) + Math.abs(angle.tilt) < 0.02,
    };
  }

  window.Studio.createOrbit = createOrbit;
})();
