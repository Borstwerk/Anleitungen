/*
 * Rahmen für die Bühne einer Seite: 3D oder flach, Bildschleife, Größenänderung, Leertaste und Pfeiltasten.
 * Erwartet im HTML die Elemente #stage, #scene, #device-slot, #view und #reset-view.
 */
(() => {
  'use strict';

  const { Studio } = window;
  const TURN_BY_ARROW = { ArrowLeft: -45, ArrowRight: 45 }; // Grad
  const STORAGE_KEY = 'fl-ansicht-v1'; // gilt für alle Seiten
  const PRINT_FONTS = ['800 40px Anybody', '500 40px "Schibsted Grotesk"'];

  const element = (id) => document.getElementById(id);

  /**
   * @param {object} page
   * @param {(options: object) => object} page.createDevice baut das 3D-Gerät, erst wenn es gebraucht wird
   * @param {(isVisible: boolean) => void} page.onFrame läuft vor jedem Bild
   * @param {() => void} page.onLayout nach jedem Wechsel von Größe oder Ansicht
   * @param {() => boolean} page.isPlaying
   * @param {() => void} page.onTogglePlay
   */
  function createStageView({ createDevice, onFrame, onLayout, isPlaying, onTogglePlay }) {
    const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let device = null;
    let frameRequest = null;
    let lastFrame = 0;
    let isVisible = true;

    /* ---------- Bildschleife: läuft nur, solange sich etwas bewegt ---------- */

    function wake() {
      if (frameRequest !== null) return;
      lastFrame = performance.now();
      frameRequest = requestAnimationFrame(drawFrame);
    }

    function drawFrame(now) {
      frameRequest = null;
      // `now` ist der Beginn des Bildes und kann knapp vor dem Aufruf von wake() liegen.
      const dt = Math.min(Math.max(now - lastFrame, 0) / 1000, 0.1);
      lastFrame = now;
      onFrame(isVisible);
      let isMoving = false;
      if (device && isVisible) {
        isMoving = device.render(dt);
        element('reset-view').hidden = isFlat() || device.isHome();
      }
      if (isPlaying() || isMoving) frameRequest = requestAnimationFrame(drawFrame);
    }

    /* ---------- 3D oder flach ---------- */

    const isFlat = () => document.body.classList.contains('is-flat');

    function setView(view) {
      const canUse3d = Studio.isStageSupported() && (view !== '3d' || ensureDevice());
      const is3d = view === '3d' && canUse3d;
      document.body.classList.toggle('is-flat', !is3d);
      element('view').hidden = !canUse3d;
      element('view').textContent = is3d ? 'Flache Ansicht' : '3D-Ansicht';
      element('reset-view').hidden = true;
      layOut();
    }

    function ensureDevice() {
      if (device) return true;
      try {
        // Die flache Ansicht hat andere Maße. Das Gerät misst beim Aufbau, also vorher umschalten.
        document.body.classList.remove('is-flat');
        device = createDevice({ canvas: element('scene'), slot: element('device-slot'), isCalm, onChange: wake });
        return true;
      } catch (error) {
        console.warn('3D-Ansicht nicht verfügbar, es bleibt bei der flachen Ansicht.', error);
        return false;
      }
    }

    function layOut() {
      if (!isFlat()) device?.frame();
      onLayout();
      wake();
    }

    function handleKey(event) {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target.closest('button, a, input, select, summary')) return;
      if (TURN_BY_ARROW[event.code]) device?.turnBy(TURN_BY_ARROW[event.code]);
      if (event.code === 'Space') {
        event.preventDefault();
        onTogglePlay();
      }
    }

    function switchView() {
      const view = isFlat() ? '3d' : 'flat';
      Studio.storage.write(STORAGE_KEY, { view });
      setView(view);
    }

    /** Wer selbst gewählt hat, bekommt auf jeder Seite dieselbe Ansicht. Sonst entscheidet die Einstellung für Bewegung. */
    function preferredView() {
      const { view } = Studio.storage.read(STORAGE_KEY);
      return ['3d', 'flat'].includes(view) ? view : (isCalm ? 'flat' : '3d');
    }

    async function start() {
      element('view').addEventListener('click', switchView);

      element('reset-view').addEventListener('click', () => device?.resetView());
      document.addEventListener('keydown', handleKey);
      // Aufdrucke werden in Canvas gezeichnet, dafür müssen die Schriften geladen sein.
      await Promise.allSettled(PRINT_FONTS.map((font) => document.fonts.load(font)));
      setView(preferredView());
      new ResizeObserver(layOut).observe(element('stage'));
      new IntersectionObserver(([entry]) => { isVisible = entry.isIntersecting; wake(); }).observe(element('stage'));
    }

    return { start, wake, get device() { return device; } };
  }

  Studio.createStageView = createStageView;
})();
