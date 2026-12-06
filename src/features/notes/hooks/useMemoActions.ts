import {
  saveMemo,
  deleteMemos,
  permanentlyDeleteMemos,
  restoreMemos,
  purgeMemoTrash,
  setMemoSort,
} from '../controllers/notes';

const actions = {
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
