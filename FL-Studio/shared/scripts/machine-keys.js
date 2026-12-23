/* Verhalten der Maschinentasten: Druck, Aufleuchten, Dimmen und Lampe. Gebaut werden sie in scene-kit.js. */
(() => {
  'use strict';

  const { approach } = window.Studio;

  const LIFT = { rest: 0.44, raised: 0.07, off: 0.16 };
  const PRESS_DEPTH = 0.26;
  const DIMMED = 0.28;
  const LAMP_BRIGHTNESS = 2.4;
  const SPEED = { press: 13, flash: 6.5, light: 9 };

  /** Ergänzt eine Taste aus dem Baukasten um ihren Zustand. */
  function createMachineKey(part) {
    const color = part.material.color.clone();
    return { ...part, color, dimColor: color.clone().multiplyScalar(DIMMED), press: 0, flash: 0, brightness: 1, isOn: true, isDone: false };
  }

  function hitMachineKey(key, velocity = 1) {
    key.press = Math.max(key.press, velocity);
    key.flash = Math.max(key.flash, velocity);
  }

  /** @param {{ offset?: number, isRaised?: boolean, isFocused?: boolean }} pose `offset` hebt die Kappe zusätzlich an */
  function moveMachineKey(key, { offset = 0, isRaised = false, isFocused = false }, dt) {
    key.press = approach(key.press, 0, SPEED.press, dt);
    key.flash = approach(key.flash, 0, SPEED.flash, dt);
    key.brightness = approach(key.brightness, key.isOn ? 1 : 0, SPEED.light, dt);
    const lift = LIFT.rest + (isRaised ? LIFT.raised : 0) - (key.isOn ? 0 : LIFT.off);
    key.cap.position.y = lift - key.press * PRESS_DEPTH + offset;
    key.material.color.lerpColors(key.dimColor, key.color, key.brightness);
    key.material.emissiveIntensity = 0.04 * key.brightness + 0.55 * key.flash + (isFocused ? 0.25 : 0);
    key.glow.material.opacity = Math.min(1, 0.95 * key.flash + (isFocused ? 0.5 : 0));
    if (key.lamp) key.lamp.material.emissiveIntensity = approach(key.lamp.material.emissiveIntensity, key.isDone ? LAMP_BRIGHTNESS : 0, SPEED.light, dt);
  }

  const isMachineKeyMoving = (key) => (
    key.press > 0.004 || key.flash > 0.004 || Math.abs(key.brightness - (key.isOn ? 1 : 0)) > 0.01);

  Object.assign(window.Studio, { createMachineKey, hitMachineKey, moveMachineKey, isMachineKeyMoving });
})();
