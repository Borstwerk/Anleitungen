/* Eine Reihe Tasten auf einem 3D-Bedienfeld: Aufschrift, Druck und Licht. */
(() => {
  'use strict';

  const { Studio } = window;
  const { COLORS, createKey, printText } = Studio.kit;
  const { approach } = Studio;

  const LIFT = 0.36; // so weit ragt eine Taste heraus
  const REST = 0.004;
  const MAX_WIDE = 6; // Längere Wörter stehen schmal auf der Taste.

  /**
   * @param {[name: string, text: string, x: number, color: string][]} entries
   * @param {{ size: number, y: number, z: number }} place
   */
  function createKeyRow(entries, { size, y, z }) {
    const keys = new Map(entries.map(([name, text, x, color]) => {
      const key = createKey({
        size, color, hasLamp: false,
        drawCap(pen) {
          pen.fillStyle = COLORS.darkInk;
          const isLong = text.length > 2;
          const weight = text.length > MAX_WIDE ? '850 extra-condensed' : 850; // landet so in der Schriftangabe des Stifts
          printText(pen, text, 0, isLong ? 0.1 : 0.2, isLong ? 0.32 : 0.58, { align: 'center', maxWidth: size * 0.82, weight });
        },
      });
      key.root.position.set(x, y, z);
      key.cap.userData = { action: 'key', gesture: 'press', name };
      return [name, Object.assign(key, { press: 0, isOn: false })];
    }));

    function update(dt) {
      let isMoving = false;
      const follow = (value, target, speed) => {
        if (Math.abs(target - value) < REST) return target;
        isMoving = true;
        return approach(value, target, speed, dt);
      };
      keys.forEach((key) => {
        key.press = follow(key.press, 0, 13);
        key.material.emissiveIntensity = follow(key.material.emissiveIntensity, key.isOn ? 0.6 : 0, 14);
        key.glow.material.opacity = key.material.emissiveIntensity * 0.9;
        key.cap.position.y = LIFT - Math.max(key.press * 0.24, key.isOn ? 0.12 : 0);
      });
      return isMoving;
    }

    return {
      update,
      roots: [...keys.values()].map((key) => key.root),
      caps: [...keys.values()].map((key) => key.cap),
      capOf: (name) => keys.get(name)?.cap ?? null,
      push(name) { keys.get(name).press = 1; },
      /** @param {Set<string>} lit Namen der leuchtenden Tasten */
      light(lit) { keys.forEach((key, name) => { key.isOn = lit.has(name); }); },
    };
  }

  Studio.createKeyRow = createKeyRow;
})();
