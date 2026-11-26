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
const compareText = (a: string, b: string) => a.localeCompare(b);
const creationDate = (memo: Memo) => memo.createdAt ?? memo.updatedAt;
const updateDate = (memo: Memo) => memo.updatedAt;
const SORT_RULES: Record<MemoSort, SortRule> = {
  'title-asc': { key: memoTitle, direction: 1, compare: titleCollator.compare },
  'title-desc': { key: memoTitle, direction: -1, compare: titleCollator.compare },
  'created-asc': { key: creationDate, direction: 1, compare: compareText },
  'created-desc': { key: creationDate, direction: -1, compare: compareText },
  'updated-desc': { key: updateDate, direction: -1, compare: compareText },
};
const TRASH_SORT: SortRule = {
  key: (memo) => memo.deletedAt ?? memo.updatedAt,
  direction: -1,
  compare: compareText,
};

export function isMemoSort(value: unknown): value is MemoSort {
  return typeof value === 'string' && Object.hasOwn(SORT_RULES, value);
}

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
