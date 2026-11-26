const { assert, beforeEach, afterEach, test } = require('../support/test.cjs');
const { createHookHarness } = require('../support/hooks.cjs');
const { createModuleMock } = require('../support/mock-module.cjs');
const hooks = createHookHarness();
const mock = createModuleMock(require);
mock('react', hooks.react);
const { useMemoHistory } = require('../../src/features/notes/hooks/useMemoHistory.ts');
const { useMemoShortcuts } = require('../../src/features/notes/hooks/useMemoShortcuts.ts');
const editing = { id: 'memo' };
let listener, registered, removed, disabled;
const previousDocument = global.document;
function render() {
  return hooks.render(() => {
    const history = useMemoHistory();
    useMemoShortcuts({ ...history, editing, disabled });
    return history;
  });
}
beforeEach(() => {
  hooks.reset();
  registered = removed = 0;
  disabled = false;
  global.document = {
    addEventListener: (_, callback) => {
      listener = callback;
      registered++;
    },
    removeEventListener: (_, callback) => {
      assert.equal(callback, listener);
      removed++;
    },
  };
});
afterEach(() => {
  hooks.unmount();
  global.document = previousDocument;
});

test('typing retains command references and a single keyboard subscription with the latest history', () => {
  const initial = render();
  initial.setTitle('제목');
  render().setContent('원본');
  render().setContent('수정');
  const current = render();
  for (const command of ['setTitle', 'setContent', 'undo', 'redo', 'reset']) {
    assert.equal(current[command], initial[command]);
  }
  assert.equal(registered, 1);
  assert.equal(removed, 0);
  let prevented = 0;
  listener({ key: 'z', ctrlKey: true, preventDefault: () => prevented++ });
  assert.equal(render().content, '원본');
  listener({ key: 'Z', metaKey: true, shiftKey: true, preventDefault: () => prevented++ });
  assert.equal(render().content, '수정');
  assert.equal(prevented, 2);
  assert.equal(registered, 1);
  disabled = true;
  render();
  assert.equal(removed, 1);
});
