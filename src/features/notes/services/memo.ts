import type { Memo, PlannerData } from '../../planner/types';

export interface MemoDraft {
  readonly title: string;
  readonly body: string;
}

// 별도 제목이 없는 구형 메모만 첫 줄을 제목으로 해석한다.
export function memoTitle(memo: Memo): string {
  const hasSeparateTitle = memo.title !== undefined;

  if (hasSeparateTitle) {
    return memo.title ?? '';
  }
  const lineEnd = memo.content.indexOf('\n');
  const singleLine = lineEnd < 0;

  if (singleLine) {
    return memo.content;
  }

  return memo.content.slice(0, lineEnd).replace(/\r$/, '');
}

// 저장된 메모에서 제목과 본문 추출.
export function memoFields(memo: Memo | null | undefined): MemoDraft {
  if (!memo) {
    return { title: '', body: '' };
  }
  const hasSeparateTitle = memo.title !== undefined;

  if (hasSeparateTitle) {
    return { title: memo.title ?? '', body: memo.content };
  }
  const lineEnd = memo.content.indexOf('\n');

  return { title: memoTitle(memo), body: legacyBody(memo.content, lineEnd) };
}

// 구형 메모의 저장 형태에서 본문 분리.
function legacyBody(content: string, lineEnd: number): string {
  const singleLine = lineEnd < 0;

  if (singleLine) {
    return '';
  }

  return content.slice(lineEnd + 1).replace(/\r\n/g, '\n');
}

export function applyMemo(data: PlannerData, memo: Memo): PlannerData {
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
}
