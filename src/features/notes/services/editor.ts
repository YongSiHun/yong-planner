import type { Memo } from '../../planner/types';
import { memoFields, type MemoDraft } from './memo';

export type MemoCloseAction = 'close' | 'save' | 'confirm-discard';

// 닫기 정책을 UI와 저장 IO에서 분리한다. 휴지통 미리보기는 항상 바로 닫는다.
export function memoCloseAction(
  editing: Memo | null | undefined,
  draft: MemoDraft,
): MemoCloseAction {
  const trashed = editing?.deletedAt !== undefined;

  if (trashed) {
    return 'close';
  }
  const original = memoFields(editing);
  const unchanged = draft.title === original.title && draft.body === original.body;

  if (unchanged) {
    return 'close';
  }
  const existing = editing != null;

  return existing ? 'save' : 'confirm-discard';
}
