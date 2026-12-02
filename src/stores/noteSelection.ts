import { create } from 'zustand';

export interface NoteSelectionState {
  active: boolean;
  selected: ReadonlySet<string>;
  deleteIds: ReadonlySet<string> | null;
  timeId: string | null;
  alarmSetting: boolean;
  cutting: boolean;
  copyId: string | null;
  copyDates: ReadonlySet<string>;
}

export function emptySelection(): NoteSelectionState {
  return {
    active: false,
    selected: new Set(),
    deleteIds: null,
    timeId: null,
    alarmSetting: false,
    cutting: false,
    copyId: null,
    copyDates: new Set(),
  };
}

export const useNoteSelectionStore = create<NoteSelectionState>(emptySelection);
