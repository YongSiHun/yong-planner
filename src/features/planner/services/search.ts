import { dateKey } from '../../../utils/date';
import { memoExpired } from '../../notes/services/trash';
import { memoFields } from '../../notes/services/memo';
import type { HolidayService } from '../../../services/holiday';
import type {
  DailyPlanItem,
  Memo,
  PlannerData,
  RecurringPlan,
  RecurringPlanException,
} from '../types';
import { recurringEntry } from './recurrence';

export interface SearchResult {
  key: string;
  date: string;
  content: string;
  time: string | null;
  kind: 'daily' | 'recurring' | 'exception' | 'memo' | 'trash';
  memoId?: string;
  recurringId?: string;
  endDate?: string | null;
}

type SearchData = Pick<
  PlannerData,
  'dailyPlanItems' | 'recurringPlans' | 'recurringPlanExceptions' | 'memos'
>;

const memoSearchTexts = new WeakMap<Memo, string>();

// 메모 제목과 본문을 검색 문자열로 구성.
function memoSearchText(memo: Memo): string {
  const cached = memoSearchTexts.get(memo);
  const hasCachedText = cached !== undefined;

  if (hasCachedText) {
    return cached;
  }
  const text = searchText((memo.title ?? '') + '\n' + memo.content);

  memoSearchTexts.set(memo, text);

  return text;
}

// 비교에 사용할 문자열의 대소문자와 공백 정리.
function searchText(value: string) {
  return value.normalize('NFC').toLowerCase();
}

const dailySearchTexts = new WeakMap<{ content: string }, string>();

// 일정 내용을 검색 기준에 맞게 정규화.
function dailySearchText(item: { content: string }) {
  const cached = dailySearchTexts.get(item);
  const present = cached !== undefined;

  if (present) {
    return cached;
  }
  const text = searchText(item.content);

  dailySearchTexts.set(item, text);

  return text;
}

// A refined query can filter the previous matches in their existing order.
const dailySearchCache = new WeakMap<
  DailyPlanItem[],
  { needle: string; results: SearchResult[] }
>();

// 일치하는 일반 일정의 검색 결과 생성.
function searchDaily(items: DailyPlanItem[], needle: string): SearchResult[] {
  const previous = dailySearchCache.get(items);
  const narrowing = previous !== undefined && needle.includes(previous.needle);
  // 정규화한 일반 일정이 검색어와 일치하는지 확인.
  const matches = (item: { content: string }) => dailySearchText(item).includes(needle);
  const results = narrowing
    ? previous.results.filter(matches)
    : items.filter(matches).map(dailyResult).sort(compareResults);

  dailySearchCache.set(items, { needle, results });

  return results;
}

// 검색어와 일치하는 일정·메모를 찾아 정렬.
export function searchPlans(
  data: SearchData,
  query: string,
  holidays: HolidayService,
): SearchResult[] {
  const needle = searchText(query.trim());
  const empty = needle.length === 0;

  if (empty) {
    return [];
  }
  // 내용이 정규화된 검색어를 포함하는지 확인.
  const matches = (text: string) => searchText(text).includes(needle);
  const daily = searchDaily(data.dailyPlanItems, needle);
  // A recurring series is one result with its full period, including open-ended series.
  const recurring = data.recurringPlans.filter((plan) => matches(plan.title)).map(recurringResult);
  const plans = new Map(data.recurringPlans.map((plan) => [plan.id, plan]));
  const exceptions = data.recurringPlanExceptions
    .filter((exception) => exception.title !== undefined && matches(exception.title))
    .flatMap((exception) => exceptionResult(exception, plans, holidays));

  const memos: SearchResult[] = (data.memos ?? [])
    .filter((memo) => !memoExpired(memo) && memoSearchText(memo).includes(needle))
    .map(memoResult);

  const onlyDaily = recurring.length + exceptions.length + memos.length === 0;

  return onlyDaily
    ? [...daily]
    : [...daily, ...recurring, ...exceptions, ...memos].sort(compareResults);
}

// 메모의 검색 결과와 이동 위치 구성.
function memoResult(memo: Memo): SearchResult {
  const fields = memoFields(memo);

  return {
    key: 'memo:' + memo.id,
    date: dateKey(new Date(memo.deletedAt ?? memo.updatedAt)),
    content: [fields.title, fields.body].filter(Boolean).join('\n'),
    time: null,
    kind: memo.deletedAt ? 'trash' : 'memo',
    memoId: memo.id,
  };
}

// 일반 일정의 검색 결과와 날짜 구성.
function dailyResult(item: DailyPlanItem): SearchResult {
  return {
    key: `daily:${item.id}`,
    date: item.date,
    content: item.content,
    time: item.time ?? null,
    kind: 'daily',
  };
}

// 반복 일정 규칙의 검색 결과 구성.
function recurringResult(plan: RecurringPlan): SearchResult {
  return {
    key: `recurring:${plan.id}`,
    date: plan.startDate,
    content: plan.title,
    time: plan.time,
    kind: 'recurring',
    recurringId: plan.id,
    endDate: plan.endDate,
  };
}

// 하루 반복 일정 예외의 검색 결과 구성.
function exceptionResult(
  exception: RecurringPlanException,
  plans: Map<string, RecurringPlan>,
  holidays: HolidayService,
): SearchResult[] {
  const plan = plans.get(exception.recurringPlanId);
  const hasTitleOverride = plan !== undefined && exception.title !== undefined;

  if (!hasTitleOverride) {
    return [];
  }
  const entry = recurringEntry(plan, exception.date, holidays, exception);
  const visible = entry !== null;

  if (!visible) {
    return [];
  }

  return [
    {
      key: `exception:${plan.id}:${exception.date}`,
      date: exception.date,
      content: exception.title ?? plan.title,
      time: entry.time,
      kind: 'exception',
    },
  ];
}

// 검색 결과 그룹과 표시 우선순위 비교.
function compareResults(first: SearchResult, second: SearchResult) {
  return (
    compareKey(second.date, first.date) ||
    compareKey(first.time ?? '', second.time ?? '') ||
    first.key.localeCompare(second.key)
  );
}

// 문자열 정렬 키의 선후 관계 비교.
function compareKey(first: string, second: string) {
  const equal = first === second;

  if (equal) {
    return 0;
  }

  return first < second ? -1 : 1;
}

// 검색 결과가 들어갈 표시 그룹을 결정.
function sectionKey(result: SearchResult) {
  const isMemo = result.kind === 'memo';

  if (isMemo) {
    return '메모';
  }

  return result.kind === 'trash' ? '휴지통' : result.date.slice(0, 7);
}

// 검색 결과를 표시 그룹별로 묶음.
export function groupSearchResults(results: SearchResult[]) {
  const groups = new Map<string, SearchResult[]>();

  results.forEach((result) => {
    const month = sectionKey(result);
    const items = groups.get(month) ?? [];

    items.push(result);
    groups.set(month, items);
  });

  return [...groups].map(([month, data]) => ({ month, data }));
}
