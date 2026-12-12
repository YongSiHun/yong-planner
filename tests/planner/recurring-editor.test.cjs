const { assert, test, beforeEach } = require('../support/test.cjs');
const { createHookHarness } = require('../support/hooks.cjs');
const { createModuleMock } = require('../support/mock-module.cjs');
const hooks = createHookHarness();
const mock = createModuleMock(require);
const messages = [];
let removal, dialog, saved, failSave;
mock('react', hooks.react);
mock('react-native', { Keyboard: { dismiss() {} } });
mock('expo-router', { router: { push() {} } });
mock('expo-router/react-navigation', {
  usePreventRemove: (blocked, onPrevented) => {
    removal = { blocked, onPrevented };
  },
});
mock('../../src/components/ui/index.tsx', {
  report: (error) => messages.push(error.message),
  showToast() {},
  showDialog: (title, message, actions) => {
    dialog = { title, message, actions };
  },
});
mock('../../src/stores/planner.ts', {
  usePlanner: Object.assign((selector) => selector({ ready: true, data: { settings: {} } }), {
    getState: () => ({ data: { recurringPlans: [], recurringPlanExceptions: [] } }),
  }),
});
mock('../../src/features/planner/hooks/usePlannerActions.ts', {
  usePlannerActions: () => ({
    saveException() {},
    saveRecurring: (plan) => {
      saved = plan;
    },
    flush: async () => {
      if (failSave) throw new Error('save failed');
    },
  }),
});
const { useRecurringNote } = require('../../src/features/planner/hooks/useRecurringNote.ts');
const { useRecurringDraft } = require('../../src/features/recurring/hooks/useRecurringDraft.ts');
const template = {
  id: 'repeat',
  title: '',
  time: null,
  startDate: '2026-12-12',
  endDate: null,
  weekdays: [1],
  holidayPolicy: 'include',
};
beforeEach(() => {
  hooks.reset();
  messages.length = 0;
  removal = dialog = saved = undefined;
  failSave = false;
});

test('a stale recurring row reports a removed plan instead of dereferencing undefined', () => {
  const editor = hooks.render(() =>
    useRecurringNote(
      { sourceId: 'deleted', content: '회의', time: null, kind: 'recurring' },
      '2026-11-21',
    ),
  );
  assert.doesNotThrow(() => editor.startEditing());
  assert.match(messages[0], /삭제된 반복 일정/);
});

test('recurring drafts confirm before being discarded by navigation', () => {
  let closed = 0;
  let repeated = 0;
  const render = () => hooks.render(() => useRecurringDraft(template, () => closed++));
  render().change({ title: '매주 점검' });
  render();
  assert.equal(removal.blocked, true);
  removal.onPrevented({ repeat: () => repeated++ });
  assert.equal(closed, 0);
  assert.equal(repeated, 0);
  dialog.actions.find((action) => action.style === 'destructive').onPress();
  assert.equal(closed, 1);
  assert.equal(repeated, 1);
});

test('recurring draft save validates time and keeps the form open after a write failure', async () => {
  let closed = 0;
  const render = () => hooks.render(() => useRecurringDraft(template, () => closed++));
  render().change({ title: '매주 점검', time: '24:30' });
  await render().save();
  assert.equal(saved, undefined);
  render().change({ time: '08:30' });
  failSave = true;
  await render().save();
  assert.equal(closed, 0);
  assert.equal(render().draft.time, '08:30');
  assert.deepEqual(messages, ['save failed']);
  failSave = false;
  await render().save();
  assert.equal(closed, 1);
  assert.equal(saved.time, '08:30');
});
