import { pruneMemoTrash } from '../../features/notes/services/trash';
import { emptyData, type PlannerData } from '../../features/planner/types';
import { ensureValid, validateData } from './validation';
import { fitsUtf8Limit } from '../../utils/utf8';
import { MAX_BACKUP_BYTES } from './limits';

// 메모만 포함하는 JSON 백업 생성.
export function createNotesBackup(data: PlannerData): string {
  const validated = pruneMemoTrash(validateData({ ...emptyData(), memos: data.memos }));
  const json = JSON.stringify(
    {
      version: 6,
      kind: 'notes',
      exportedAt: new Date().toISOString(),
      ...emptyData(),
      memos: validated.memos,
    },
    null,
    2,
  );

  ensureValid(fitsUtf8Limit(json, MAX_BACKUP_BYTES), '백업 파일은 50MB 이하여야 합니다.');

  return json;
}

// ID를 기준으로 백업 메모를 현재 메모에 병합.
export function mergeNotesBackup(current: PlannerData, backup: PlannerData): PlannerData {
  const incoming = new Map((backup.memos ?? []).map((memo) => [memo.id, memo]));
  const existing = (current.memos ?? []).filter((memo) => !incoming.has(memo.id));

  return validateData({ ...current, memos: [...existing, ...incoming.values()] });
}
