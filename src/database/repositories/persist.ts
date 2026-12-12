import type { PlannerData } from '../../features/planner/types';
import { readDailyItem } from '../../services/backup/dailyValidation';
import { validateData, type ValidatedPlannerSnapshot } from '../../services/backup/validation';
import { getDatabase, loadData, replaceData } from './planner';
let previous: ValidatedPlannerSnapshot | undefined;

// Only planner snapshots use this cache. External backups are always parsed afresh.
const dailySnapshots = new WeakMap<object, ReturnType<typeof readDailyItem>>();

// SQLite 일정 행을 일정 모델로 변환.
function readPlannerDailyItem(value: unknown) {
  const object = typeof value === 'object' && value !== null;
  const cached = object ? dailySnapshots.get(value) : undefined;

  if (cached) {
    return cached;
  }
  const item = readDailyItem(value);

  dailySnapshots.set(value as object, item);

  return item;
}

// Remove old rows first so replacements preserve key and foreign-key constraints.
async function synchronizeRows<T>(
  before: T[],
  after: T[],
  key: (item: T) => string,
  remove: (item: T) => Promise<unknown>,
  save: (item: T) => Promise<unknown>,
): Promise<void> {
  const unchanged = before === after;

  if (unchanged) {
    return;
  }
  const remaining = new Map(before.map((item) => [key(item), item]));
  const changed = after.filter((item) => {
    const id = key(item);
    const old = remaining.get(id);

    remaining.delete(id);

    return old !== item && JSON.stringify(old) !== JSON.stringify(item);
  });

  for (const item of remaining.values()) {
    await remove(item);
  }
  for (const item of changed) {
    await save(item);
  }
}

// 현재 스냅샷을 트랜잭션으로 저장.
export async function persistData(input: PlannerData): Promise<void> {
  const data = validateData(input, readPlannerDailyItem, previous);
  const db = await getDatabase();
  const before = previous?.data ?? (await loadData());

  // 저장: FK 활성 연결·직렬 큐 공유.
  await db.withTransactionAsync(async () => {
    // 부모 삭제 → FK CASCADE로 예외 삭제.
    await synchronizeRows(
      before.recurringPlans,
      data.recurringPlans,
      (p) => p.id,
      (p) => db.runAsync('DELETE FROM recurring_plans WHERE id = ?', p.id),
      (p) =>
        db.runAsync(
          'INSERT INTO recurring_plans VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET startDate=excluded.startDate, endDate=excluded.endDate, payload=excluded.payload',
          p.id,
          p.startDate,
          p.endDate,
          JSON.stringify(p),
        ),
    );
    await synchronizeRows(
      before.dailyPlanItems,
      data.dailyPlanItems,
      (p) => p.id,
      (p) => db.runAsync('DELETE FROM daily_plan_items WHERE id = ?', p.id),
      (p) =>
        db.runAsync(
          'INSERT INTO daily_plan_items (id, date, content, createdAt, time, important, alarm) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET date=excluded.date, content=excluded.content, createdAt=excluded.createdAt, time=excluded.time, important=excluded.important, alarm=excluded.alarm',
          p.id,
          p.date,
          p.content,
          p.createdAt,
          p.time ?? null,
          Number(Boolean(p.important)),
          Number(Boolean(p.alarm)),
        ),
    );
    await synchronizeRows(
      before.recurringPlanExceptions,
      data.recurringPlanExceptions,
      (p) => JSON.stringify([p.recurringPlanId, p.date]),
      (p) =>
        db.runAsync(
          'DELETE FROM recurring_plan_exceptions WHERE recurringPlanId = ? AND date = ?',
          p.recurringPlanId,
          p.date,
        ),
      (p) =>
        db.runAsync(
          'INSERT INTO recurring_plan_exceptions VALUES (?, ?, ?) ON CONFLICT(recurringPlanId, date) DO UPDATE SET payload=excluded.payload',
          p.recurringPlanId,
          p.date,
          JSON.stringify(p),
        ),
    );
    await synchronizeRows(
      before.dailyPlanOrders,
      data.dailyPlanOrders,
      (p) => p.date,
      (p) => db.runAsync('DELETE FROM daily_plan_orders WHERE date = ?', p.date),
      (p) =>
        db.runAsync(
          'INSERT INTO daily_plan_orders VALUES (?, ?) ON CONFLICT(date) DO UPDATE SET payload=excluded.payload',
          p.date,
          JSON.stringify(p),
        ),
    );
    await synchronizeRows(
      before.holidayOverrides,
      data.holidayOverrides,
      (p) => p.date,
      (p) => db.runAsync('DELETE FROM holiday_overrides WHERE date = ?', p.date),
      (p) =>
        db.runAsync(
          'INSERT INTO holiday_overrides VALUES (?, ?) ON CONFLICT(date) DO UPDATE SET payload=excluded.payload',
          p.date,
          JSON.stringify(p),
        ),
    );
    await synchronizeRows(
      before.memos ?? [],
      data.memos ?? [],
      (memo) => memo.id,
      (memo) => db.runAsync('DELETE FROM memos WHERE id = ?', memo.id),
      (memo) =>
        db.runAsync(
          'INSERT INTO memos VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload',
          memo.id,
          JSON.stringify(memo),
        ),
    );
    const settingsChanged =
      before.settings !== data.settings &&
      JSON.stringify(before.settings) !== JSON.stringify(data.settings);

    if (settingsChanged) {
      await db.runAsync(
        "INSERT INTO settings VALUES ('app', ?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload",
        JSON.stringify(data.settings),
      );
    }
  });
  previous = { input, data };
}

// 검증된 복원 스냅샷을 데이터베이스에 적용.
export async function restoreData(input: PlannerData): Promise<void> {
  const data = await replaceData(input);

  previous = { input, data };
}
