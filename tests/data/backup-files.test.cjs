const { assert, beforeEach, test } = require('../support/test.cjs');
const { createModuleMock } = require('../support/mock-module.cjs');
const { Buffer } = require('node:buffer');
const mock = createModuleMock(require);
let options, result, selectionError, readError, content, size;
let reads, closed, deleted;
mock('expo-document-picker', {
  getDocumentAsync: async (value) => {
    options = value;
    if (selectionError) throw selectionError;
    return result;
  },
});
mock('expo-file-system', {
  Directory: class {
    constructor(parent, name) {
      this.uri = parent + '/' + name;
    }
  },
  File: class {
    constructor(uri) {
      this.uri = uri;
    }
    get size() {
      return size;
    }
    get parentDirectory() {
      return { uri: this.uri.slice(0, this.uri.lastIndexOf('/')) };
    }
    open(mode) {
      assert.equal(mode, 'r');
      return {
        readBytes: async (limit) => {
          reads.push(limit);
          if (readError) throw readError;
          return content.subarray(0, limit);
        },
        close: () => closed++,
      };
    }
    delete() {
      deleted.push(this.uri);
    }
  },
  FileMode: { ReadOnly: 'r' },
  Paths: { cache: 'cache' },
});
const { chooseBackup } = require('../../src/data/export/backupFiles.ts');
const { createBackup } = require('../../src/services/backup/index.ts');
const { MAX_BACKUP_BYTES, MAX_ZIP_BACKUP_BYTES } = require('../../src/services/backup/limits.ts');
const { emptyData } = require('../../src/features/planner/types/index.ts');
const { zipJson } = require('../../src/services/backup/zip.ts');
const { BackupRestoreError, restoreErrorMessage } = require('../../src/services/backup/errors.ts');
const pickerUri = 'cache/DocumentPicker/backup.json';

beforeEach(() => {
  result = { canceled: false, assets: [{ uri: pickerUri, name: 'backup.json' }] };
  content = Buffer.from(createBackup(emptyData()));
  selectionError = readError = null;
  size = 0;
  closed = 0;
  reads = [];
  deleted = [];
});

test('the picker accepts missing size and restores JSON without trusting provider metadata', async () => {
  assert.deepEqual(await chooseBackup(), emptyData());
  assert.deepEqual(options, { type: '*/*', multiple: false, copyToCacheDirectory: false });
  assert.deepEqual(reads, [MAX_ZIP_BACKUP_BYTES + 1]);
  assert.deepEqual(deleted, [pickerUri]);
  assert.equal(closed, 1);
  result.canceled = true;
  assert.equal(await chooseBackup(), null);
});

test('ZIP restore is based on the file signature; provider originals remain in place', async () => {
  result.assets[0].uri = 'content://provider/backup';
  content = zipJson(content.toString('utf8'));
  assert.deepEqual(await chooseBackup(), { ...emptyData(), kind: 'full' });
  assert.deepEqual(deleted, []);
});

test('selection, read, format and size errors expose curated messages and clean temporary copies', async () => {
  const raw = new Error('EACCES: /private/token SQL native error');
  const reason = (key) => (error) => error.message === new BackupRestoreError(key).message;
  selectionError = raw;
  await assert.rejects(chooseBackup, reason('selection'));
  selectionError = null;
  readError = raw;
  await assert.rejects(chooseBackup, reason('read'));
  readError = null;
  content = Buffer.from([0xff]);
  await assert.rejects(chooseBackup, reason('format'));
  size = MAX_ZIP_BACKUP_BYTES + 1;
  await assert.rejects(chooseBackup, reason('size'));
  assert.equal(reads.length, 2);
  assert.equal(closed, 2);
  assert.deepEqual(deleted, [pickerUri, pickerUri, pickerUri]);
  assert.doesNotMatch(restoreErrorMessage(raw), /EACCES|private|SQL|native/);
});

test('actual JSON bytes are limited even if the reported size is zero', async () => {
  content = new Uint8Array(MAX_BACKUP_BYTES + 1);
  await assert.rejects(chooseBackup, /50MB/);
  assert.equal(closed, 1);
});

test('oversized provider metadata prevents opening the file', async () => {
  result.assets[0].size = MAX_ZIP_BACKUP_BYTES + 1;
  await assert.rejects(chooseBackup, /50MB/);
  assert.deepEqual(reads, []);
  assert.equal(closed, 0);
});
