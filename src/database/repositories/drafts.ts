import { SQLiteStorage } from 'expo-sqlite/kv-store';
import type { Memo } from '../../features/planner/types';

// 플래너의 비동기 트랜잭션이 롤백돼도 마지막 입력이 남도록 별도 DB를 쓴다.
const storage = new SQLiteStorage('yong-editor-drafts.db');

export type EditorDraft =
  | { kind: 'schedule'; date: string; text: string; replaceTimes: boolean }
  | { kind: 'memo'; memo: Memo };

export function writeDraft(draft: EditorDraft) {
  const key = draft.kind === 'memo' ? 'memo:' + draft.memo.id : draft.date;

  storage.setItemSync(key, JSON.stringify(draft));
}

export function readDrafts() {
  return storage.getAllKeysSync().map((key) => ({
    key,
    draft: JSON.parse(storage.getItemSync(key)!) as EditorDraft,
  }));
}

export function removeDraft(key: string) {
  storage.removeItemSync(key);
}

export function clearDrafts() {
  storage.clearSync();
}
