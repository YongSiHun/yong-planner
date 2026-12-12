const { assert, test } = require('../support/test.cjs');
const { DatabaseSync } = require('node:sqlite');
const {
  initialSchema,
  addDailyTime,
  addDailyImportance,
  addDailyAlarm,
} = require('../../src/database/migrations/index.ts');
const { replaceRows } = require('../../src/database/repositories/transactions.ts');
const { emptyData } = require('../../src/features/planner/types/index.ts');
const { validateData } = require('../../src/services/backup/validation.ts');
const sqlite = new DatabaseSync(':memory:');
sqlite.exec(
  'PRAGMA foreign_keys = ON;' +
    initialSchema +
    addDailyTime +
    addDailyImportance +
    addDailyAlarm +
    'CREATE TABLE memos (id TEXT PRIMARY KEY NOT NULL, payload TEXT NOT NULL);',
);
const statements = [];
let failNextWrite = false;
const database = {
  async execAsync(sql) {
    sqlite.exec(sql);
  },
  async runAsync(sql, ...params) {
    if (failNextWrite) {
      failNextWrite = false;
      throw new Error('write failed');
    }
    statements.push(sql);
    return sqlite.prepare(sql).run(...params);
  },
  async withTransactionAsync(task) {
    sqlite.exec('BEGIN');
    try {
      await task();
      sqlite.exec('COMMIT');
    } catch (error) {
      sqlite.exec('ROLLBACK');
      throw error;
    }
  },
};
// 실제 SQLite + Expo 연결 mock.
const { createModuleMock } = require('../support/mock-module.cjs');
const mock = createModuleMock(require);
mock('../../src/database/repositories/planner.ts', {
  getDatabase: async () => database,
  loadData: async () => emptyData(),
  replaceData: async (input) => {
    const data = validateData(input);
    await database.withTransactionAsync(() => replaceRows(database, data));
    return data;
  },
});
const { persistData, restoreData } = require('../../src/database/repositories/persist.ts');
const plan = {
  id: 'repeat',
  title: '일정',
  time: null,
  startDate: '2026-11-01',
  endDate: null,
  weekdays: [1],
  holidayPolicy: 'include',
};
const exception = { recurringPlanId: plan.id, date: '2026-11-09', cancelled: true };

async function seed() {
  const data = { ...emptyData(), recurringPlans: [plan], recurringPlanExceptions: [exception] };
  await restoreData(data);
  statements.length = 0;
  return data;
}

test('exception deletion runs once and unchanged settings are not rewritten', async () => {
  const data = await seed();
  await persistData({ ...data, recurringPlanExceptions: [] });
  assert.equal(
    statements.filter((sql) => sql.startsWith('DELETE FROM recurring_plan_exceptions')).length,
    1,
  );
  assert.equal(statements.filter((sql) => sql.startsWith('INSERT INTO settings')).length, 0);
  assert.equal(
    sqlite.prepare('SELECT count(*) AS count FROM recurring_plan_exceptions').get().count,
    0,
  );
});

test('parent deletion cascades correctly and changed settings are saved', async () => {
  const data = await seed();
  await persistData({
    ...data,
    recurringPlans: [],
    recurringPlanExceptions: [],
    settings: { theme: 'dark' },
  });
  assert.equal(sqlite.prepare('SELECT count(*) AS count FROM recurring_plans').get().count, 0);
  assert.equal(
    sqlite.prepare('SELECT count(*) AS count FROM recurring_plan_exceptions').get().count,
    0,
  );
  assert.deepEqual(JSON.parse(sqlite.prepare('SELECT payload FROM settings').get().payload), {
    theme: 'dark',
  });
});

test('failed transaction rolls back and the same change can be retried', async () => {
  const data = await seed();
  const next = {
    ...data,
    recurringPlans: [{ ...plan, title: '수정' }],
    recurringPlanExceptions: [],
  };
  failNextWrite = true;
  await assert.rejects(persistData(next), /write failed/);
  assert.equal(
    JSON.parse(sqlite.prepare('SELECT payload FROM recurring_plans').get().payload).title,
    '일정',
  );
  assert.equal(
    sqlite.prepare('SELECT count(*) AS count FROM recurring_plan_exceptions').get().count,
    1,
  );
  await persistData(next);
  assert.equal(
    JSON.parse(sqlite.prepare('SELECT payload FROM recurring_plans').get().payload).title,
    '수정',
  );
  assert.equal(
    sqlite.prepare('SELECT count(*) AS count FROM recurring_plan_exceptions').get().count,
    0,
  );
});

test('daily time and format-only settings changes persist in SQLite', async () => {
  const data = await seed();
  const next = {
    ...data,
    dailyPlanItems: [
      {
        id: 'meal',
        date: '2026-11-07',
        content: '식사',
        createdAt: '2026-11-01T00:00:00.000Z',
        time: '13:00',
      },
    ],
    settings: { ...data.settings, timeFormat: '12h' },
  };
  await persistData(next);
  assert.equal(
    sqlite.prepare('SELECT time FROM daily_plan_items WHERE id = ?').get('meal').time,
    '13:00',
  );
  assert.equal(
    JSON.parse(sqlite.prepare('SELECT payload FROM settings').get().payload).timeFormat,
    '12h',
  );
});

test('important flags persist and can be cleared in SQLite', async () => {
  const data = await seed();
  const item = {
    id: 'star',
    date: '2026-11-08',
    content: '중요 일정',
    createdAt: '2026-11-01T00:00:00.000Z',
    important: true,
  };
  await persistData({ ...data, dailyPlanItems: [item] });
  assert.equal(
    sqlite.prepare('SELECT important FROM daily_plan_items WHERE id = ?').get('star').important,
    1,
  );
  await persistData({ ...data, dailyPlanItems: [{ ...item, important: false }] });
  assert.equal(
    sqlite.prepare('SELECT important FROM daily_plan_items WHERE id = ?').get('star').important,
    0,
  );
});

test('per-chip alarm flags survive writes and restore and can be disabled independently', async () => {
  const data = await seed();
  const item = {
    id: 'alarm',
    date: '2026-11-09',
    content: '회의',
    time: '13:10',
    alarm: true,
    createdAt: '2026-11-01T00:00:00.000Z',
  };
  const next = { ...data, dailyPlanItems: [item, { ...item, id: 'silent', alarm: undefined }] };
  await persistData(next);
  assert.deepEqual(
    sqlite
      .prepare('SELECT alarm FROM daily_plan_items ORDER BY id')
      .all()
      .map((row) => row.alarm),
    [1, 0],
  );
  await restoreData(next);
  assert.equal(
    sqlite.prepare('SELECT alarm FROM daily_plan_items WHERE id = ?').get('alarm').alarm,
    1,
  );
  await persistData({
    ...next,
    dailyPlanItems: next.dailyPlanItems.map((p) => ({ ...p, alarm: false })),
  });
  assert.equal(sqlite.prepare('SELECT SUM(alarm) AS n FROM daily_plan_items').get().n, 0);
});

test('notes persist, update and delete alongside schedules and survive a failed transaction', async () => {
  const base = await seed();
  const memo = { id: 'memo', content: '장기 계획', updatedAt: '2026-11-14T00:00:00Z' };
  await persistData({ ...base, memos: [memo] });
  assert.deepEqual(JSON.parse(sqlite.prepare('SELECT payload FROM memos').get().payload), memo);
  const updated = { ...memo, content: '수정', updatedAt: '2026-11-15T00:00:00Z' };
  failNextWrite = true;
  await assert.rejects(persistData({ ...base, memos: [updated] }));
  assert.equal(
    JSON.parse(sqlite.prepare('SELECT payload FROM memos').get().payload).content,
    '장기 계획',
  );
  await persistData({ ...base, memos: [updated] });
  assert.deepEqual(JSON.parse(sqlite.prepare('SELECT payload FROM memos').get().payload), updated);
  await persistData({ ...base, memos: [] });
  assert.equal(sqlite.prepare('SELECT count(*) AS count FROM memos').get().count, 0);
});

test('persisted snapshot reuse rechecks exceptions when their parent list changes', async () => {
  const data = await seed();
  await persistData({ ...data, settings: { theme: 'dark' } });
  await assert.rejects(persistData({ ...data, recurringPlans: [] }), /반복 예외/);
  assert.equal(
    sqlite.prepare('SELECT count(*) AS count FROM recurring_plan_exceptions').get().count,
    1,
  );
});

test('memo trash metadata survives SQLite persistence, restoration, and permanent expiry removal', async () => {
  const { pruneMemoTrash } = require('../../src/features/notes/services/trash.ts');
  const live = { id: 'live', title: '제목', content: '본문', updatedAt: new Date().toISOString() };
  const trash = { ...live, id: 'trash', deletedAt: new Date().toISOString() };
  const expired = { ...live, id: 'expired', deletedAt: '2020-01-01T00:00:00Z' };
  const data = { ...emptyData(), memos: [live, trash, expired] };
  await restoreData(data);
  const rows = () =>
    sqlite
      .prepare('SELECT payload FROM memos ORDER BY id')
      .all()
      .map((row) => JSON.parse(row.payload));
  assert.deepEqual(
    rows().find((memo) => memo.id === 'trash'),
    trash,
  );
  const pruned = pruneMemoTrash(data);
  await persistData(pruned);
  assert.deepEqual(
    rows().map((memo) => memo.id),
    ['live', 'trash'],
  );
  const { deletedAt, ...restored } = trash;
  await persistData({ ...pruned, memos: [live, restored] });
  assert.equal(rows().find((memo) => memo.id === 'trash').deletedAt, undefined);
});
