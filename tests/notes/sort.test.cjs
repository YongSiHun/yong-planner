const { assert, test } = require('../support/test.cjs');
const { visibleMemos } = require('../../src/features/notes/services/list.ts');
const { emptyData } = require('../../src/features/planner/types/index.ts');
const { createBackup, parseBackup } = require('../../src/services/backup/index.ts');
const memos = [
  {
    id: 'a',
    title: '나',
    content: '본문',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-03-01T00:00:00Z',
  },
  {
    id: 'b',
    title: '가',
    content: '본문',
    createdAt: '2026-02-01T00:00:00Z',
    updatedAt: '2026-02-01T00:00:00Z',
  },
  { id: 'c', content: '다', updatedAt: '2026-01-15T00:00:00Z' },
];
test('all five sort modes use displayed titles and creation dates with a legacy fallback', () => {
  const expected = {
    'title-asc': ['b', 'a', 'c'],
    'title-desc': ['c', 'a', 'b'],
    'created-asc': ['a', 'c', 'b'],
    'created-desc': ['b', 'c', 'a'],
    'updated-desc': ['a', 'b', 'c'],
  };
  for (const [sort, ids] of Object.entries(expected)) {
    assert.deepEqual(
      visibleMemos(memos, false, undefined, sort).map((memo) => memo.id),
      ids,
    );
  }
  assert.deepEqual(
    memos.map((memo) => memo.id),
    ['a', 'b', 'c'],
  );
});
test('full backup restores sorting and creation dates and rejects invalid metadata', () => {
  const data = { ...emptyData(), memos, settings: { theme: 'system', memoSort: 'title-desc' } };
  assert.deepEqual(parseBackup(createBackup(data)), data);
  assert.throws(() =>
    parseBackup(createBackup({ ...data, settings: { ...data.settings, memoSort: 'invalid' } })),
  );
  assert.throws(() =>
    parseBackup(createBackup({ ...data, memos: [{ ...memos[0], createdAt: 'invalid' }] })),
  );
});
