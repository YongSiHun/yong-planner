const { assert, test, beforeEach } = require('../support/test.cjs');
const { createModuleMock } = require('../support/mock-module.cjs');
const { Buffer } = require('node:buffer');
const content = new Map();
let picked;
let requested;
const files = [];
const fileShares = [];
let copied;
let writeFailure;
let truncate;
const mock = createModuleMock(require);
mock('expo-crypto', { randomUUID: require('node:crypto').randomUUID });
mock('expo-file-system', {
  Directory: class {
    constructor(parent, name) {
      this.uri = (parent.uri ?? parent) + '/' + name;
    }
    create() {}
    delete() {}
    list() {
      return [];
    }
  },
  File: class {
    constructor(directory, name) {
      this.name = name;
      this.uri = name ? (directory.uri ?? directory) + '/' + name : directory;
      files.push(this);
    }
    get size() {
      return content.get(this.uri)?.length ?? 0;
    }
    open(mode) {
      if (mode === 'w') {
        return {
          writeBytes: async (bytes) => {
            await new Promise((resolve) => setImmediate(resolve));
            if (writeFailure) throw writeFailure;
            this.parts ??= [];
            this.parts.push(truncate ? bytes.slice(1) : bytes);
          },
          close: () => {
            this.closed = true;
            this.store(Buffer.concat(this.parts ?? []));
          },
        };
      }
      return { readBytes: async (limit) => content.get(this.uri).subarray(0, limit), close() {} };
    }
    create() {}
    store(value) {
      content.set(this.uri, Buffer.from(value));
    }
  },
  Paths: { cache: 'cache' },
  FileMode: { ReadOnly: 'r', WriteOnly: 'w' },
});
mock('expo-sharing', {
  isAvailableAsync: async () => true,
  shareAsync: async (uri, options) => {
    assert.ok(content.has(uri), 'share must wait until the file write finishes');
    fileShares.push({ uri, ...options });
  },
});
mock('expo-clipboard', {
  setStringAsync: async (text) => {
    copied = text;
    return true;
  },
});
mock('expo-document-picker', {
  getDocumentAsync: async (options) => {
    requested = options;
    return picked;
  },
});
const { exportMonth, exportFullBackup } = require('../../src/data/export/files.ts');
const { chooseBackup } = require('../../src/data/export/backupFiles.ts');
const { emptyData } = require('../../src/features/planner/types/index.ts');
function fixture() {
  return {
    ...emptyData(),
    dailyPlanItems: [
      {
        id: 'daily',
        date: '2026-11-07',
        content: '회의\n장보기',
        createdAt: '2026-11-01T00:00:00.000Z',
      },
    ],
  };
}
beforeEach(() => {
  copied = undefined;
  writeFailure = undefined;
  truncate = false;
  content.clear();
  picked = undefined;
  requested = undefined;
  files.length = 0;
  fileShares.length = 0;
});

test('content copy writes the same Korean plain text without opening the share sheet', async () => {
  await exportMonth(fixture(), '2026-11-07', 'clipboard');
  assert.ok(copied.includes('회의'));
  assert.ok(copied.includes('장보기'));
  assert.equal(files.length, 0);
});

for (const [format, mimeType] of [['json', 'application/json']]) {
  test(format + ' uses the selected year and month in its filename', async () => {
    await exportMonth(fixture(), '2026-11-07', format);
    assert.equal(files[0].name, 'yongplanner-2026-11.' + format);
    assert.equal(fileShares[0].mimeType, mimeType);
    if (format === 'json') {
      const { parseBackup } = require('../../src/services/backup/index.ts');
      const backup = parseBackup(content.get(files[0].uri).toString('utf8'));
      assert.equal(backup.month, '2026-11');
      assert.equal(backup.dailyPlanItems[0].content, '회의\n장보기');
    }
  });
}

const { createBackup } = require('../../src/services/backup/index.ts');
const { createNotesBackup } = require('../../src/services/backup/notes.ts');
const { zipJson } = require('../../src/services/backup/zip.ts');
const memo = { id: 'memo', content: '장기 계획', updatedAt: '2026-11-14T00:00:00Z' };

function pick(name, bytes) {
  content.set('picked', Buffer.from(bytes));
  picked = { canceled: false, assets: [{ uri: 'picked', name }] };
}

test('full export shares a ZIP that the picker restores as all data', async () => {
  const data = { ...emptyData(), memos: [memo] };
  await exportFullBackup(data);
  assert.equal(fileShares[0].mimeType, 'application/zip');
  assert.equal(fileShares[0].UTI, 'public.zip-archive');
  pick('BACKUP.ZIP', content.get(fileShares[0].uri));
  const restored = await chooseBackup();
  assert.equal(restored.kind, 'full');
  assert.deepEqual(restored.memos, [memo]);
  assert.equal(requested.type, '*/*');
});

test('JSON picker identifies a month or notes and rejects a partial backup disguised as full ZIP', async () => {
  const data = { ...emptyData(), memos: [memo] };
  pick('month.json', createBackup(data, '2026-11'));
  assert.equal((await chooseBackup()).month, '2026-11');
  pick('memos.json', createNotesBackup(data));
  assert.equal((await chooseBackup()).kind, 'notes');
  pick('partial.zip', zipJson(createNotesBackup(data)));
  await assert.rejects(chooseBackup(), /전체 백업 ZIP/);
  picked = { canceled: true };
  assert.equal(await chooseBackup(), null);
});

let restoredData;
mock('../../src/features/planner/controllers/planner.ts', {
  restorePlanner: async (data) => {
    restoredData = data;
  },
});
mock('../../src/features/planner/controllers/persistence.ts', { flushPlanner: async () => {} });
const { usePlanner } = require('../../src/stores/planner.ts');
const { restorePlannerBackup } = require('../../src/features/settings/controllers/backup.ts');

test('restore controller routes notes, months and whole backups without crossing data scopes', async () => {
  const current = { ...emptyData(), memos: [memo], settings: { theme: 'dark' } };
  usePlanner.setState({ ready: true, data: current });
  await restorePlannerBackup({
    ...emptyData(),
    kind: 'notes',
    memos: [{ ...memo, content: '수정' }],
  });
  assert.equal(restoredData.memos[0].content, '수정');
  assert.deepEqual(restoredData.settings, current.settings);
  await restorePlannerBackup({ ...emptyData(), month: '2026-11' });
  assert.deepEqual(restoredData.memos, current.memos);
  assert.deepEqual(restoredData.settings, current.settings);
  await restorePlannerBackup({ ...emptyData(), kind: 'full' });
  assert.deepEqual(restoredData.memos, []);
  assert.deepEqual(restoredData.settings, { theme: 'system' });
});

test('each share gets its own URI even when the user sees the same filename', async () => {
  await exportMonth(fixture(), '2026-11-07', 'json');
  await exportMonth(fixture(), '2026-11-07', 'json');
  assert.equal(files[0].name, files[1].name);
  assert.notEqual(fileShares[0].uri, fileShares[1].uri);
});

test('failed file writes reject the export without opening the share sheet', async () => {
  writeFailure = new Error('disk full');
  await assert.rejects(
    exportMonth(fixture(), '2026-11-01', 'json'),
    (error) => error.cause === writeFailure && !error.message.includes('disk full'),
  );
  assert.equal(files[0].closed, true);
  assert.equal(fileShares.length, 0);
});

test('shared filenames cannot traverse the cache directory', async () => {
  const { shareFile } = require('../../src/data/export/files.ts');
  for (const name of [
    '../backup.json',
    'folder/backup.json',
    'folder\\backup.json',
    'bad\u0000.json',
  ]) {
    await assert.rejects(() => shareFile(name, '{}', 'application/json'), /파일 이름/);
  }
  assert.equal(files.length, 0);
});

test('shared filenames reject directory aliases and embedded control characters', async () => {
  const { shareFile } = require('../../src/data/export/files.ts');
  for (const name of ['.', '..', 'backup' + String.fromCharCode(0) + '.json']) {
    await assert.rejects(() => shareFile(name, '{}', 'application/json'), /파일 이름/);
  }
  assert.equal(files.length, 0);
});

test('large Korean JSON is written in chunks and shared only after closing', async () => {
  const { shareFile } = require('../../src/data/export/files.ts');
  const json = JSON.stringify({ text: '한글😀'.repeat(90000) });
  const events = [];
  await shareFile('notes.json', json, 'application/json', (...event) => events.push(event));
  assert.ok(files[0].parts.length > 1);
  assert.ok(files[0].closed);
  assert.equal(content.get(fileShares[0].uri).toString(), json);
  assert.ok(events.some(([stage, value]) => stage === 'write' && value > 0 && value < 100));
  assert.deepEqual(events.slice(-2), [
    ['write', 100],
    ['share', 100],
  ]);
});

test('a silently truncated file never reaches sharing', async () => {
  truncate = true;
  await assert.rejects(exportMonth(fixture(), '2026-11-01', 'json'));
  assert.ok(files[0].closed);
  assert.equal(fileShares.length, 0);
});

test('multi-step compression reports progress and preserves all bytes across boundaries', async () => {
  const data = { ...emptyData(), memos: [{ ...memo, content: '일정😀'.repeat(20000) }] };
  const events = [];
  await exportFullBackup(data, (...event) => events.push(event));
  assert.ok(events.some(([stage, value]) => stage === 'compress' && value > 0 && value < 100));
  assert.deepEqual(events.at(-1), ['share', 100]);
  pick('backup.zip', content.get(fileShares[0].uri));
  assert.deepEqual((await chooseBackup()).memos, data.memos);
});
