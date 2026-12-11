(function (root) {
  'use strict';

  function readButtons(gamepad) {
    const pressed = (index) => Boolean(gamepad.buttons[index] && gamepad.buttons[index].pressed);
    const axes = gamepad.axes || [];
    return {
      confirm: pressed(0), back: pressed(1),
      up: pressed(12) || axes[1] < -0.65, down: pressed(13) || axes[1] > 0.65,
      left: pressed(14) || axes[0] < -0.65, right: pressed(15) || axes[0] > 0.65
    };
  }

  function edges(current, previous = {}) {
    return Object.keys(current).filter((key) => current[key] && !previous[key]);
  }

  function closeDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.requestClose === 'function') dialog.requestClose();
    else if (dialog.dispatchEvent(new Event('cancel', { cancelable: true }))) dialog.close();
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { readButtons, edges, closeDialog };
    return;
  }

  let frame = null;
  let previous = {};
  function visibleControls() {
    const dialogs = [...document.querySelectorAll('dialog[open]')];
    const scope = dialogs.at(-1) || document;
    return [...scope.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), a[href]')]
      .filter((element) => element.getClientRects().length && !element.closest('[hidden], [inert]'));
  }

  function adjust(element, direction) {
    if (element && element.matches('select')) {
      element.selectedIndex = Math.max(0, Math.min(element.options.length - 1, element.selectedIndex + direction));
      element.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }
    if (element && element.matches('input[type="range"]')) {
      if (direction > 0) element.stepUp(); else element.stepDown();
      element.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    }
    return false;
  }

  function handle(action) {
    const controls = visibleControls();
    const focused = document.activeElement;
    if (action === 'confirm') { if (controls.includes(focused)) focused.click(); return; }
    if (action === 'back') {
      const dialog = [...document.querySelectorAll('dialog[open]')].at(-1);
      closeDialog(dialog);
      return;
    }
    const direction = action === 'up' || action === 'left' ? -1 : 1;
    if ((action === 'left' || action === 'right') && adjust(focused, direction)) return;
    if (!controls.length) return;
    const index = controls.indexOf(focused);
    controls[(index < 0 ? 0 : (index + direction + controls.length) % controls.length)].focus();
  }

  function tick() {
    if (!root.ScoundrelExperience.gamepadEnabled() || document.hidden) { frame = null; previous = {}; return; }
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gamepad = Array.from(pads || []).find((pad) => pad && pad.connected);
    if (gamepad) {
      const current = readButtons(gamepad);
      edges(current, previous).forEach(handle);
      previous = current;
    } else previous = {};
    frame = root.requestAnimationFrame(tick);
  }

  function start() {
    if (frame === null && root.ScoundrelExperience.gamepadEnabled() && !document.hidden) frame = root.requestAnimationFrame(tick);
  }
  root.addEventListener('gamepadconnected', start);
  document.addEventListener('visibilitychange', start);
  document.addEventListener('scoundrel-settings-changed', start);
  start();
})(typeof globalThis !== 'undefined' ? globalThis : this);