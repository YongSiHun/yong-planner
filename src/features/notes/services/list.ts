import type { Memo, MemoSort } from '../../planner/types';
import { memoExpired } from './trash';
import { memoTitle } from './memo';

export const MEMO_SORT_OPTIONS = [
  { value: 'title-asc', label: '제목 오름차순' },
  { value: 'title-desc', label: '제목 내림차순' },
  { value: 'created-asc', label: '생성일 오름차순' },
  { value: 'created-desc', label: '생성일 내림차순' },
  { value: 'updated-desc', label: '수정일 내림차순' },
] as const satisfies readonly { value: MemoSort; label: string }[];

interface SortRule {
  key(memo: Memo): string;
  direction: 1 | -1;
  compare(a: string, b: string): number;
}

// 옵션을 전달하는 localeCompare와 달리 비교마다 Collator를 만들지 않는다.
const titleCollator = new Intl.Collator('ko', { numeric: true });
// 날짜와 ID 문자열을 일관되게 비교.
const compareText = (a: string, b: string) => a.localeCompare(b);
// 구형 메모는 수정일로 생성일을 보완.
const creationDate = (memo: Memo) => memo.createdAt ?? memo.updatedAt;
// 메모의 최근 수정일 조회.
const updateDate = (memo: Memo) => memo.updatedAt;
const SORT_RULES: Record<MemoSort, SortRule> = {
  'title-asc': { key: memoTitle, direction: 1, compare: titleCollator.compare },
  'title-desc': { key: memoTitle, direction: -1, compare: titleCollator.compare },
  'created-asc': { key: creationDate, direction: 1, compare: compareText },
  'created-desc': { key: creationDate, direction: -1, compare: compareText },
  'updated-desc': { key: updateDate, direction: -1, compare: compareText },
};
const TRASH_SORT: SortRule = {
  // 휴지통 정렬의 삭제일 키 조회.
  key: (memo) => memo.deletedAt ?? memo.updatedAt,
  direction: -1,
  compare: compareText,
};

// 지원하는 메모 정렬 옵션인지 확인.
export function isMemoSort(value: unknown): value is MemoSort {
  return typeof value === 'string' && Object.hasOwn(SORT_RULES, value);
}

// 표시할 메모를 필터링하고 지정 순서로 정렬.
export function visibleMemos(
  memos: readonly Memo[],
  trashOpen: boolean,
  now = Date.now(),
  sort: MemoSort = 'updated-desc',
) {
  const rule = trashOpen ? TRASH_SORT : SORT_RULES[sort];

  // 긴 구형 메모도 본문 전체를 나누지 않고, 비교 키를 메모마다 한 번만 계산한다.
  return memos
    .filter((memo) => Boolean(memo.deletedAt) === trashOpen && !memoExpired(memo, now))
    .map((memo) => ({ memo, key: rule.key(memo) }))
    .sort(
      (a, b) => rule.direction * rule.compare(a.key, b.key) || compareText(a.memo.id, b.memo.id),
    )
    .map(({ memo }) => memo);
}
