import {
  saveMemo,
  deleteMemos,
  restoreMemos,
  purgeMemoTrash,
  setMemoSort,
} from '../controllers/notes';

const actions = { saveMemo, deleteMemos, restoreMemos, purgeMemoTrash, setMemoSort };

export function useMemoActions() {
  return actions;
}
