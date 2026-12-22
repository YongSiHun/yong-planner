export interface DailyPlanItem {
  id: string;
  date: string;
  content: string;
  important?: boolean;
  alarm?: boolean;
  time?: string | null;
  createdAt: string;
}
export type HolidayPolicy = 'include' | 'exclude' | 'only';
export interface RecurringPlan {
  sortKey?: string;
  id: string;
  title: string;
  time: string | null;
  startDate: string;
  endDate: string | null;
  weekdays: number[];
  holidayPolicy: HolidayPolicy;
}
export interface RecurringPlanException {
  recurringPlanId: string;
  date: string;
  cancelled: boolean;
  title?: string;
  time?: string | null;
}
export interface DailyPlanOrder {
  date: string;
  itemIds: string[];
}
export interface HolidayOverride {
  date: string;
  name: string | null;
}
export type TimeFormat = '12h' | '24h';
export type MemoSort = 'title-asc' | 'title-desc' | 'created-asc' | 'created-desc' | 'updated-desc';
export interface Settings {
  memoSort?: MemoSort;
  theme: 'system' | 'light' | 'dark';
  timeFormat?: TimeFormat;
}
export interface Memo {
  createdAt?: string;
  deletedAt?: string;
  id: string;
  title?: string;
  content: string;
  updatedAt: string;
}
export interface PlannerData {
  memos?: Memo[];
  dailyPlanItems: DailyPlanItem[];
  recurringPlans: RecurringPlan[];
  recurringPlanExceptions: RecurringPlanException[];
  dailyPlanOrders: DailyPlanOrder[];
  settings: Settings;
  holidayOverrides: HolidayOverride[];
}
export interface PlanEntry {
  alarm?: boolean;
  important?: boolean;
  id: string;
  sourceId: string;
  kind: 'daily' | 'recurring';
  content: string;
  time: string | null;
  sortKey: string;
}
// 일정이 비어 있는 플래너 초기 데이터 생성.
export const emptyData = (): PlannerData => ({
  memos: [],
  dailyPlanItems: [],
  recurringPlans: [],
  recurringPlanExceptions: [],
  dailyPlanOrders: [],
  settings: { theme: 'system' },
  holidayOverrides: [],
});
