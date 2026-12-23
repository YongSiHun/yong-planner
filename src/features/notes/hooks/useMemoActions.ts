import { checkpointMemo, discardMemoDraft } from '../controllers/drafts';
import {
  saveMemo,
  deleteMemos,
  permanentlyDeleteMemos,
  restoreMemos,
  purgeMemoTrash,
  setMemoSort,
} from '../controllers/notes';

import { randomUUID } from 'expo-crypto';

const actions = {
  checkpointMemo,
  discardMemoDraft,
  createMemoId: randomUUID,
  saveMemo,
  deleteMemos,
  permanentlyDeleteMemos,
  restoreMemos,
  purgeMemoTrash,
  setMemoSort,
};

// 메모 화면에서 사용할 명령 노출.
export function useMemoActions() {
  return actions;
}
