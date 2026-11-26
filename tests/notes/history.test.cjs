const { assert, test } = require('../support/test.cjs');
const {
  createMemoHistory,
  changeMemoHistory,
  undoMemoHistory,
  redoMemoHistory,
  MEMO_HISTORY_LIMIT,
} = require('../../src/features/notes/services/history.ts');
const { memoCloseAction } = require('../../src/features/notes/services/editor.ts');

test('no-op input preserves the history reference and redo branch', () => {
  let history = createMemoHistory({ title: '제목', body: '원본' });
  assert.equal(undoMemoHistory(history), history);
  assert.equal(redoMemoHistory(history), history);
  history = changeMemoHistory(history, { body: '수정' });
  history = undoMemoHistory(history);
  const repeated = changeMemoHistory(history, { body: '원본', title: '제목' });
  assert.equal(repeated, history);
  assert.equal(redoMemoHistory(repeated).present.body, '수정');
});

test('history remains bounded and the oldest retained draft is reachable after undo and redo', () => {
  let history = createMemoHistory();
  for (let index = 1; index <= MEMO_HISTORY_LIMIT + 20; index++) {
    history = changeMemoHistory(history, { body: String(index) });
  }
  assert.equal(history.past.length, MEMO_HISTORY_LIMIT);
  for (let index = 0; index < MEMO_HISTORY_LIMIT; index++) history = undoMemoHistory(history);
  assert.equal(history.present.body, '20');
  assert.equal(undoMemoHistory(history), history);
  for (let index = 0; index < MEMO_HISTORY_LIMIT; index++) history = redoMemoHistory(history);
  assert.equal(history.present.body, '120');
  assert.equal(redoMemoHistory(history), history);
});

test('new drafts ask before discard, saved changes auto-save, and unchanged or trashed drafts close', () => {
  const original = { title: '제목', body: '본문' };
  const saved = { id: 'memo', title: original.title, content: original.body };
  assert.equal(memoCloseAction(null, { title: '', body: '' }), 'close');
  assert.equal(memoCloseAction(null, original), 'confirm-discard');
  assert.equal(memoCloseAction(saved, original), 'close');
  assert.equal(memoCloseAction(saved, { ...original, body: '수정' }), 'save');
  assert.equal(
    memoCloseAction({ ...saved, deletedAt: '2026-11-01T00:00:00Z' }, { title: '', body: '' }),
    'close',
  );
});
