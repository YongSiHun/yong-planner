const { assert, beforeEach, test } = require('../support/test.cjs');
const { createHookHarness } = require('../support/hooks.cjs');
const { createModuleMock } = require('../support/mock-module.cjs');
const { deleteConfirmation } = require('../../src/services/confirmation.ts');
const hooks = createHookHarness();
const mock = createModuleMock(require);
let appStateChange;
const drafts = new Map();
mock('expo-sqlite/kv-store', require('../support/drafts.cjs')(drafts));
mock('react-native', {
  AppState: {
    addEventListener: (_, handler) => {
      appStateChange = handler;
      return { remove() {} };
    },
  },
});
let nextId = 0;
let toast, dialog, reported, deleted, restored, saved, fail, store;
mock('react', hooks.react);
mock('../../src/hooks/useKeyboardVisible.ts', { useKeyboardVisible: () => false });
mock('../../src/components/ui/index.tsx', {
  showToast: (message) => {
    toast = message;
  },
  showDeleteDialog: (message, onConfirm) => {
    dialog = deleteConfirmation(message, onConfirm);
  },
  report: (error) => {
    reported = error;
  },
  showDialog: (title, message, actions) => {
    dialog = { title, message, actions };
  },
});
mock('../../src/stores/planner.ts', { usePlanner: (select) => select(store) });
mock('../../src/features/notes/hooks/useMemoActions.ts', {
  useMemoActions: () => ({
    ...require('../../src/features/notes/controllers/drafts.ts'),
    createMemoId: () => 'draft-' + ++nextId,
    deleteMemos: async (ids) => {
      if (fail) throw Error('write failed');
      deleted = [...ids];
    },
    restoreMemos: async (ids) => {
      if (fail) throw Error('restore failed');
      restored = [...ids];
    },
    saveMemo: async (...args) => {
      saved = args;
      if (fail) throw Error('write failed');
      return { id: args[0], content: args[1], title: args[2] };
    },
  }),
});
const readState = require('../../src/features/notes/hooks/useMemoState.ts').useMemoState;
function render() {
  return hooks.render(readState);
}
async function confirmDelete() {
  dialog.actions.find((action) => action.style === 'destructive').onPress();
  await new Promise((resolve) => setImmediate(resolve));
}
beforeEach(() => {
  hooks.reset();
  drafts.clear();
  toast = dialog = reported = deleted = restored = saved = undefined;
  fail = false;
  store = {
    ready: true,
    restoring: false,
    data: {
      memos: [
        { id: 'a', content: '첫 메모', updatedAt: '2026-11-01T00:00:00Z' },
        { id: 'b', content: '다음 메모', updatedAt: '2026-11-02T00:00:00Z' },
        { id: 'c', content: '보관', updatedAt: '2026-11-03T00:00:00Z' },
      ],
    },
  };
});

test('long press enters selection; taps toggle IDs; confirmed bulk delete exits selection', async () => {
  render().toggleSelection('a');
  assert.equal(render().selecting, true);
  render().toggleSelection('b');
  render().toggleSelection('a');
  assert.deepEqual([...render().selected], ['b']);
  render().toggleSelection('a');
  render().requestDelete();
  assert.equal(deleted, undefined);
  assert.match(dialog.message, /2개/);
  await confirmDelete();
  assert.deepEqual(deleted.sort(), ['a', 'b']);
  assert.equal(render().selecting, false);
  assert.equal(render().selected.size, 0);
});

test('cancellation does not delete and stale IDs are excluded', () => {
  render().toggleSelection('missing');
  assert.equal(render().selected.size, 0);
  render().cancelSelection();
  assert.equal(render().selecting, false);
  assert.equal(deleted, undefined);
});

test('failed deletion keeps selection for retry and reports the error', async () => {
  render().toggleSelection('a');
  fail = true;
  render().requestDelete();
  await confirmDelete();
  assert.match(reported.message, /write failed/);
  assert.equal(render().selecting, true);
  assert.deepEqual([...render().selected], ['a']);
  assert.equal(render().busy, false);
});

test('unsaved editor changes require discard; failed saves retain the draft', async () => {
  render().open(null);
  render().setContent('작성 중');
  render().closeEditor();
  assert.equal(render().editing, null);
  assert.equal(render().content, '작성 중');
  fail = true;
  dialog.actions.find((action) => action.text === '저장').onPress();
  await new Promise(setImmediate);
  assert.equal(render().editing, null);
  assert.equal(render().content, '작성 중');
  dialog.actions.find((action) => action.style === 'destructive').onPress();
  assert.equal(render().editing, undefined);
});

test('restoring data disables editor and selection mutations', () => {
  store.restoring = true;
  render().open(null);
  render().toggleSelection('a');
  assert.equal(render().editing, undefined);
  assert.equal(render().selecting, false);
});

test('editor deletes only the open saved memo after confirmation', async () => {
  render().open(store.data.memos[0]);
  render().requestEditorDelete();
  assert.equal(deleted, undefined);
  await confirmDelete();
  assert.deepEqual(deleted, ['a']);
  assert.equal(render().editing, undefined);
});

test('deleting an unsaved draft clears it without deleting persisted memos', async () => {
  render().open(null);
  render().setTitle('작성 중 제목');
  render().setContent('작성 중 본문');
  render().requestEditorDelete();
  await confirmDelete();
  assert.equal(deleted, undefined);
  assert.equal(render().editing, undefined);
  assert.equal(render().title, '');
  assert.equal(render().content, '');
});

test('failed editor deletion reports the error and retains the open draft', async () => {
  render().open(store.data.memos[0]);
  render().setContent('수정 중 본문');
  fail = true;
  render().requestEditorDelete();
  await confirmDelete();
  assert.match(reported.message, /write failed/);
  assert.equal(render().editing.id, 'a');
  assert.equal(render().content, '수정 중 본문');
});

test('list menu opens trash, clears selection, and lists only retained deleted memos', () => {
  const trash = {
    id: 'trash',
    title: '삭제한 메모',
    content: '내용',
    updatedAt: new Date().toISOString(),
    deletedAt: new Date().toISOString(),
  };
  store.data.memos.push(trash, { ...trash, id: 'expired', deletedAt: '2020-01-01T00:00:00Z' });
  assert.equal(render().memos.length, 3);
  render().toggleSelection('a');
  render().openListMenu();
  assert.equal(render().listMenuOpen, true);
  render().openTrash();
  assert.equal(render().listMenuOpen, false);
  assert.equal(render().trashOpen, true);
  assert.equal(render().selecting, false);
  assert.deepEqual(render().memos, [trash]);
  render().closeTrash();
  assert.equal(render().trashOpen, false);
  assert.equal(render().memos.length, 3);
});

test('trash supports individual and bulk restore and a failed restore keeps its preview', async () => {
  const trash = {
    id: 'trash',
    title: '제목',
    content: '본문',
    updatedAt: new Date().toISOString(),
    deletedAt: new Date().toISOString(),
  };
  store.data.memos.push(trash);
  render().openTrash();
  render().open(trash);
  fail = true;
  await render().restore();
  assert.equal(render().editing.id, 'trash');
  assert.match(reported.message, /restore failed/);
  fail = false;
  await render().restore();
  assert.deepEqual(restored, ['trash']);
  assert.equal(render().editing, undefined);
  render().toggleSelection('trash');
  await render().restore();
  assert.deepEqual(restored, ['trash']);
  assert.equal(render().selecting, false);
});

test('back saves an existing memo without a discard dialog and keeps failed changes for retry', async () => {
  render().open(store.data.memos[0]);
  render().setTitle('수정한 제목');
  render().setContent('수정한 본문');
  fail = true;
  render().closeEditor();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(render().editing.id, 'a');
  assert.equal(render().content, '수정한 본문');
  assert.equal(toast, undefined);
  assert.equal(dialog, undefined);
  fail = false;
  render().closeEditor();
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(saved, ['a', '수정한 본문', '수정한 제목']);
  assert.equal(toast, '저장되었습니다');
  assert.equal(render().editing, undefined);
});

test('memo history undoes title and body edits, redoes them, and clears redo after a new edit', () => {
  render().open(store.data.memos[0]);
  assert.equal(render().canUndo, false);
  render().setTitle('제목 변경');
  render().setContent('본문 변경');
  render().undo();
  assert.equal(render().content, '');
  assert.equal(render().title, '제목 변경');
  render().undo();
  assert.equal(render().title, '첫 메모');
  render().redo();
  assert.equal(render().title, '제목 변경');
  render().setContent('새 본문');
  assert.equal(render().canRedo, false);
  render().open(store.data.memos[1]);
  assert.equal(render().canUndo, false);
  assert.equal(render().canRedo, false);
});

test('retrying a new memo reuses the ID from the failed write', async () => {
  render().open(null);
  render().setContent('draft');
  fail = true;
  await render().save();
  const first = saved[0];
  assert.ok(first);
  fail = false;
  await render().save();
  assert.equal(saved[0], first);
  assert.equal(render().editing, undefined);
});

test('home saves a new memo and subsequent edits under the same ID without closing', async () => {
  render().open(null);
  const editor = render();
  editor.setTitle('title');
  editor.setContent('first');
  const [key] = drafts.keys();
  assert.equal(JSON.parse(drafts.get(key)).memo.content, 'first');
  appStateChange('inactive');
  appStateChange('background');
  await new Promise(setImmediate);
  const id = render().editing.id;
  assert.deepEqual(saved, [id, 'first', 'title']);
  assert.equal(drafts.size, 0);
  render().setContent('second');
  appStateChange('background');
  await new Promise(setImmediate);
  assert.deepEqual(saved, [id, 'second', 'title']);
  assert.equal(render().content, 'second');
  render().closeEditor();
  assert.equal(render().editing, undefined);
});

test('undo, discard and failed background saves preserve only recoverable edits', async () => {
  render().open(null);
  render().setContent('draft');
  render().undo();
  assert.equal(drafts.size, 0);
  render().redo();
  fail = true;
  appStateChange('background');
  await new Promise(setImmediate);
  assert.equal(drafts.size, 1);
  render().closeEditor();
  dialog.actions.find((action) => action.style === 'destructive').onPress();
  assert.equal(drafts.size, 0);
});
