import type { MemoSort } from '../../planner/types';
import { memoExpired, pruneMemoTrash } from '../services/trash';
import { randomUUID } from 'expo-crypto';
import { memoInputError } from '../services/validation';
import { updatePlanner, flushPlanner } from '../../planner/controllers/persistence';

// 메모를 검증하고 새로 저장하거나 수정.
export async function saveMemo(id: string | null, content: string, title?: string) {
  const error = memoInputError(content, title);

  if (error) {
    throw new Error(error);
  }
  const text = content.trim();
  const heading = title?.trim();
  const memo = {
    id: id ?? randomUUID(),
    content: text,
    updatedAt: new Date().toISOString(),
    ...(heading === undefined ? {} : { title: heading }),
  };

  updatePlanner((data) => {
    const trashed = data.memos?.some((item) => item.id === memo.id && item.deletedAt !== undefined);

    if (trashed) {
      throw new Error('휴지통의 메모는 복구 후 수정해 주세요.');
    }

    const original = data.memos?.find((item) => item.id === memo.id);

    return {
      ...data,
      memos: [
        ...(data.memos ?? []).filter((item) => item.id !== memo.id),
        {
          ...memo,
          createdAt: original?.createdAt ?? original?.updatedAt ?? memo.updatedAt,
        },
      ],
    };
  });
  await flushPlanner();
}

// 선택한 메모를 휴지통으로 이동.
export async function deleteMemos(ids: ReadonlySet<string>) {
  const deletedAt = new Date().toISOString();

  updatePlanner((data) => ({
    ...data,
    memos: (data.memos ?? []).map((item) =>
      ids.has(item.id) && !item.deletedAt ? { ...item, deletedAt } : item,
    ),
  }));
  await flushPlanner();
}

// 선택한 휴지통 메모를 영구 삭제.
export async function permanentlyDeleteMemos(ids: ReadonlySet<string>) {
  updatePlanner((data) => ({
    ...data,
    memos: (data.memos ?? []).filter((memo) => memo.deletedAt === undefined || !ids.has(memo.id)),
  }));
  await flushPlanner();
}

// 휴지통의 메모를 목록으로 복원.
export async function restoreMemos(ids: ReadonlySet<string>) {
  updatePlanner((data) => ({
    ...data,
    memos: (data.memos ?? [])
      .filter((item) => !memoExpired(item))
      .map((item) => {
        const restoring = ids.has(item.id) && item.deletedAt !== undefined;

        if (!restoring) {
          return item;
        }
        const { deletedAt: _deletedAt, ...memo } = item;

        return memo;
      }),
  }));
  await flushPlanner();
}

// 보관 기간이 지난 메모 제거.
export async function purgeMemoTrash() {
  updatePlanner(pruneMemoTrash);
  await flushPlanner();
}

// 메모 목록의 정렬 설정 저장.
export function setMemoSort(memoSort: MemoSort) {
  updatePlanner((data) => ({ ...data, settings: { ...data.settings, memoSort } }), true);
}
