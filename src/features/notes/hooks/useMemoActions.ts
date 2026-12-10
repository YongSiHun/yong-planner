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

export function useMemoActions() {
  return actions;
}
