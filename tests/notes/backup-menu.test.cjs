const { assert, test } = require('../support/test.cjs');
const { createModuleMock } = require('../support/mock-module.cjs');
const { emptyData } = require('../../src/features/planner/types/index.ts');
const { parseBackup } = require('../../src/services/backup/index.ts');
const mock = createModuleMock(require);
let data, shared, picked, writes;
const usePlanner = (select) => select(usePlanner.getState());
usePlanner.getState = () => ({ ready: true, data });
mock('../../src/stores/planner.ts', { usePlanner });
mock('../../src/data/export/backupFiles.ts', { chooseBackup: async () => picked });
mock('../../src/data/export/files.ts', {
  shareFile: async (...args) => {
    shared = args;
  },
});
mock('../../src/features/planner/controllers/persistence.ts', {
  flushPlanner: async () => {},
  updatePlanner: (change) => {
    data = change(data);
    writes++;
  },
});
const {
  exportMemoBackup,
  importMemoBackup,
} = require('../../src/features/notes/controllers/backup.ts');

test('notes menu export and restore round-trip live and trashed memos and merge by ID', async () => {
  const now = new Date().toISOString();
  const live = { id: 'one', content: 'original', updatedAt: now };
  const trash = { ...live, id: 'trash', deletedAt: now };
  data = { ...emptyData(), memos: [live, trash], settings: { theme: 'dark' } };
  await exportMemoBackup();
  assert.equal(shared[0], 'yongplanner-notes.json');
  picked = parseBackup(shared[1]);
  assert.equal(picked.kind, 'notes');
  const local = { ...live, id: 'local' };
  data = { ...emptyData(), memos: [local, { ...live, content: 'edited' }] };
  const expected = { ...data, memos: [local, live, trash] };
  writes = 0;
  assert.equal(await importMemoBackup(), true);
  assert.deepEqual(data.memos, expected.memos);
  assert.equal(writes, 1);
  picked = null;
  assert.equal(await importMemoBackup(), false);
  for (picked of [{ kind: 'full' }, { month: '2026-12' }]) {
    await assert.rejects(importMemoBackup());
  }
  assert.equal(writes, 1);
});

test('memo settings buttons share and restore through the common backup section', async () => {
  const { createHookHarness } = require('../support/hooks.cjs');
  const { expand, find } = require('../support/tree.cjs');
  const hooks = createHookHarness();
  const theme = require('../../src/components/ui/palette.ts').light;
  let notice;
  mock('react', hooks.react);
  mock('react-native', {
    View: 'View',
    Pressable: 'Pressable',
    StyleSheet: { create: (styles) => styles },
  });
  mock('@expo/vector-icons/Feather', 'Feather');
  mock('../../src/components/ui/Dialog.tsx', { Dialog: 'Dialog' });
  mock('../../src/components/ui/index.tsx', {
    Button: 'Button',
    Label: 'Label',
    useTheme: () => theme,
    design: require('../../src/components/ui/tokens.ts').design,
    showDialog: (title) => {
      notice = title;
    },
    report: (error) => {
      throw error;
    },
  });
  const {
    MemoBackupSettings,
  } = require('../../src/features/notes/components/MemoBackupSettings.tsx');
  const tree = hooks.render(() => expand(MemoBackupSettings()));
  const memo = { id: 'saved', content: 'round trip', updatedAt: new Date().toISOString() };
  data = { ...emptyData(), memos: [memo] };
  await find(tree, (node) => node.props?.title === '메모 내보내기 (JSON)').props.onPress();
  picked = parseBackup(shared[1]);
  data = emptyData();
  await find(tree, (node) => node.props?.title === 'JSON 파일로 복원').props.onPress();
  assert.deepEqual(data.memos, [memo]);
  assert.equal(notice, '메모 복원 완료');
});
