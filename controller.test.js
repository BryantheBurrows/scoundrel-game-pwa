'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const controller = require('./controller.js');

test('standard buttons and analog stick map to navigation', () => {
  const gamepad = { buttons: Array.from({ length: 16 }, () => ({ pressed: false })), axes: [0.8, -0.9] };
  gamepad.buttons[0].pressed = true;
  const state = controller.readButtons(gamepad);
  assert.deepEqual(controller.edges(state), ['confirm', 'up', 'right']);
  assert.deepEqual(controller.edges(state, state), []);
  gamepad.buttons[0].pressed = false;
  gamepad.buttons[13].pressed = true;
  gamepad.axes = [0, 0];
  assert.deepEqual(controller.edges(controller.readButtons(gamepad), state), ['down']);
});

test('dialog close falls back safely when requestClose is unavailable', () => {
  const dialog = new EventTarget();
  let closed = false;
  dialog.close = () => { closed = true; };
  const prevent = (event) => event.preventDefault();
  dialog.addEventListener('cancel', prevent);
  controller.closeDialog(dialog);
  assert.equal(closed, false);
  dialog.removeEventListener('cancel', prevent);
  controller.closeDialog(dialog);
  assert.equal(closed, true);
  let requested = false;
  dialog.requestClose = () => { requested = true; };
  controller.closeDialog(dialog);
  assert.equal(requested, true);
});