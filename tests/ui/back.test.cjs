const { assert, beforeEach, test } = require('../support/test.cjs');
const { createHookHarness } = require('../support/hooks.cjs');
const { createModuleMock } = require('../support/mock-module.cjs');
const { createAnimationFrames } = require('../support/frames.cjs');
const hooks = createHookHarness();
const frames = createAnimationFrames();
const mock = createModuleMock(require);
const handlers = new Set();
const keyboardListeners = new Map();
let visible, dismissed, exits, toasts;
mock('react', hooks.react);
mock('expo-router', { useFocusEffect: (callback) => hooks.react.useEffect(callback, [callback]) });
mock('react-native', {
  Keyboard: {
    isVisible: () => visible,
    dismiss: () => {
      visible = false;
      dismissed++;
    },
    addListener: (name, callback) => {
      keyboardListeners.set(name, callback);
      return { remove: () => keyboardListeners.delete(name) };
    },
  },
  BackHandler: {
    addEventListener: (_, callback) => {
      handlers.add(callback);
      return { remove: () => handlers.delete(callback) };
    },
    exitApp: () => exits++,
  },
});
mock('../../src/components/ui/index.tsx', { showToast: (message) => toasts.push(message) });
const { useExitBack } = require('../../src/hooks/useExitBack.ts');
const { useMemoBack } = require('../../src/features/notes/hooks/useMemoBack.ts');
const { useMemoInputFocus } = require('../../src/features/notes/hooks/useMemoInputFocus.ts');
global.requestAnimationFrame = frames.request;
global.cancelAnimationFrame = frames.cancel;
const pressBack = () => [...handlers].at(-1)();
beforeEach(() => {
  hooks.reset();
  frames.reset();
  handlers.clear();
  keyboardListeners.clear();
  visible = false;
  dismissed = exits = 0;
  toasts = [];
});

test('root back dismisses the keyboard first and requires two further presses to exit', () => {
  hooks.render(() => useExitBack(() => false));
  visible = true;
  assert.equal(pressBack(), true);
  assert.equal(dismissed, 1);
  assert.equal(exits, 0);
  assert.equal(toasts.length, 0);
  pressBack();
  assert.equal(toasts.length, 1);
  assert.match(toasts[0], /한 번 더/);
  assert.equal(exits, 0);
  pressBack();
  assert.equal(exits, 1);
  hooks.unmount();
  assert.equal(handlers.size, 0);
});

test('exit confirmation expires after two seconds and dismissing selection resets it', (t) => {
  let now = 1000,
    selecting = false;
  t.mock.method(Date, 'now', () => now);
  hooks.render(() => useExitBack(() => selecting));
  pressBack();
  now += 2001;
  pressBack();
  assert.equal(exits, 0);
  assert.equal(toasts.length, 2);
  selecting = true;
  pressBack();
  selecting = false;
  pressBack();
  assert.equal(exits, 0);
  assert.equal(toasts.length, 3);
});

test('memo back dismisses its keyboard before closing the editor and then selection and trash', () => {
  const calls = [];
  const state = {
    editing: { id: 'saved' },
    selecting: false,
    trashOpen: false,
    closeEditor: () => calls.push('close'),
    cancelSelection: () => calls.push('selection'),
    closeTrash: () => calls.push('trash'),
  };
  hooks.render(() => useMemoBack(state));
  visible = true;
  pressBack();
  assert.equal(dismissed, 1);
  assert.deepEqual(calls, []);
  pressBack();
  assert.deepEqual(calls, ['close']);
  state.editing = undefined;
  state.selecting = true;
  hooks.render(() => useMemoBack(state));
  pressBack();
  state.selecting = false;
  state.trashOpen = true;
  hooks.render(() => useMemoBack(state));
  pressBack();
  assert.deepEqual(calls, ['close', 'selection', 'trash']);
});

test('dragging memo text does not summon the keyboard; a completed tap does', () => {
  const calls = [];
  const input = { current: { blur: () => calls.push('blur'), focus: () => calls.push('focus') } };
  const render = () => hooks.render(() => useMemoInputFocus(input));
  const touch = (pageX, pageY) => ({ nativeEvent: { pageX, pageY } });
  let focus = render();
  focus.onTouchStart(touch(30, 200));
  focus.onTouchMove(touch(30, 140));
  focus.onTouchEnd(touch(30, 140));
  frames.flush();
  assert.equal(render().allowKeyboard, false);
  assert.deepEqual(calls, []);
  focus.onTouchStart(touch(30, 200));
  focus.onTouchMove(touch(32, 201));
  focus.onTouchEnd(touch(32, 201));
  focus = render();
  assert.equal(focus.allowKeyboard, true);
  frames.flush();
  assert.deepEqual(calls, ['blur', 'focus']);
  keyboardListeners.get('keyboardDidHide')();
  assert.equal(render().allowKeyboard, false);
});

test('a swipe with only a final coordinate never opens the memo keyboard', () => {
  const input = { current: { blur() {}, focus: () => assert.fail('unexpected focus') } };
  const focus = hooks.render(() => useMemoInputFocus(input));
  focus.onTouchStart({ nativeEvent: { pageX: 5, pageY: 10 } });
  focus.onTouchEnd({ nativeEvent: { pageX: 5, pageY: 80 } });
  frames.flush();
  assert.equal(hooks.render(() => useMemoInputFocus(input)).allowKeyboard, false);
});

test('opening the keyboard clears an earlier exit confirmation even when Android handles back natively', () => {
  hooks.render(() => useExitBack(() => false));
  pressBack();
  keyboardListeners.get('keyboardDidShow')();
  // Android can consume the keyboard-closing back press before JS sees it.
  pressBack();
  assert.equal(exits, 0);
  assert.equal(toasts.length, 2);
});

test('cancelled memo taps release pending focus and the next tap can still edit', () => {
  const calls = [];
  const input = { current: { blur() {}, focus: () => calls.push('focus') } };
  const render = () => hooks.render(() => useMemoInputFocus(input));
  const event = { nativeEvent: { pageX: 10, pageY: 10 } };
  let focus = render();
  focus.onTouchStart(event);
  focus.onTouchEnd({ nativeEvent: { pageX: 10, pageY: 10 } });
  focus = render();
  focus.onTouchCancel();
  frames.flush();
  assert.equal(render().allowKeyboard, false);
  assert.deepEqual(calls, []);
  focus = render();
  focus.onTouchStart(event);
  focus.onTouchEnd({ nativeEvent: { pageX: 10, pageY: 10 } });
  render();
  frames.flush();
  assert.deepEqual(calls, ['focus']);
});

test('keyboard hide and editor unmount cancel scheduled focus before it can reopen the keyboard', () => {
  for (const reason of ['hide', 'unmount']) {
    hooks.reset();
    frames.reset();
    let focused = 0;
    const input = { current: { blur() {}, focus: () => focused++ } };
    const focus = hooks.render(() => useMemoInputFocus(input));
    focus.onTouchStart({ nativeEvent: { pageX: 10, pageY: 10 } });
    focus.onTouchEnd({ nativeEvent: { pageX: 10, pageY: 10 } });
    if (reason === 'hide') keyboardListeners.get('keyboardDidHide')();
    else hooks.unmount();
    frames.flush();
    assert.equal(focused, 0, reason);
  }
});
