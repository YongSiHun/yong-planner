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
