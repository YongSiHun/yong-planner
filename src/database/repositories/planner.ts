import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';
import type { DailyPlanItem, PlannerData } from '../../features/planner/types';
import { emptyData } from '../../features/planner/types';
import { validateData } from '../../services/backup/validation';
import { migrate } from '../migrations';
import { replaceRows } from './transactions';
let database: Promise<SQLiteDatabase> | undefined;

// 플래너 DB를 열고 스키마를 준비.
async function openPlannerDatabase(): Promise<SQLiteDatabase> {
  const connection = await openDatabaseAsync('yong-planner.db');

  try {
    await migrate(connection);

    return connection;
  } catch (error) {
    await connection.closeAsync().catch(() => {});
    throw error;
  }
}

// 열린 DB 연결을 재사용.
export function getDatabase(): Promise<SQLiteDatabase> {
  const connection = database;
  const hasConnection = connection !== undefined;

  if (hasConnection) {
    return connection;
  }

  database = openPlannerDatabase().catch((error) => {
    database = undefined;
    throw error;
  });

  return database;
}

// 일정·메모와 설정을 플래너 모델로 읽음.
export async function loadData(): Promise<PlannerData> {
  const db = await getDatabase();
  const result = emptyData();

  const dailyRows = await db.getAllAsync<
    Omit<DailyPlanItem, 'important' | 'alarm'> & { important: number; alarm: number }
  >(
    'SELECT id, date, content, createdAt, time, important, alarm FROM daily_plan_items ORDER BY createdAt, id',
  );

  result.dailyPlanItems = dailyRows.map(({ important, alarm, ...item }) => ({
    ...item,
    ...(important ? { important: true } : {}),
    ...(alarm ? { alarm: true } : {}),
  }));
  // JSON 저장 행을 데이터 모델로 변환.
  const payloads = async <T>(table: string): Promise<T[]> =>
    (await db.getAllAsync<{ payload: string }>('SELECT payload FROM ' + table)).map(
      (r) => JSON.parse(r.payload) as T,
    );

  result.memos = await payloads('memos');
  result.recurringPlans = await payloads('recurring_plans');
  result.recurringPlanExceptions = await payloads('recurring_plan_exceptions');
  result.dailyPlanOrders = await payloads('daily_plan_orders');
  result.holidayOverrides = await payloads('holiday_overrides');
  result.settings = (await payloads<PlannerData['settings']>('settings'))[0] ?? result.settings;

  return validateData(result);
}
// The write queue keeps this transaction exclusive to the restore.
export async function replaceData(input: PlannerData): Promise<PlannerData> {
  const data = validateData(input);
  const db = await getDatabase();

  await db.withTransactionAsync(async () => {
    await replaceRows(db, data);
  });

  return data;
}
