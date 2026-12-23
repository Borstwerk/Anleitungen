/* Schritte zum Abhaken. Der Browser merkt sie sich. */
(() => {
  'use strict';

  const { storage } = window.Studio;

  /**
   * @param {HTMLElement} list Liste mit einer Checkbox je Punkt
   * @param {{ key: string, field: string, count?: HTMLElement, doneText?: string }} options
   */
  function createChecklist(list, { key, field, count, doneText }) {
    const boxes = [...list.querySelectorAll('input[type=checkbox]')];
    const done = { ...storage.read(key)[field] };

    function render() {
      boxes.forEach((box, index) => {
        box.checked = Boolean(done[index]);
        box.closest('li').classList.toggle('is-done', box.checked);
      });
      if (!count) return;
      const checked = boxes.filter((box) => box.checked).length;
      count.textContent = checked === boxes.length ? doneText : `${checked} von ${boxes.length} erledigt`;
    }

    boxes.forEach((box, index) => box.addEventListener('change', () => {
      done[index] = box.checked;
      storage.write(key, { [field]: done });
      render();
    }));
    render();
  }

  window.Studio.createChecklist = createChecklist;
})();
