import { create } from 'zustand';
import type { SelectionActionGroup } from '../features/planner/types/presentation';

export interface NoteSelectionState {
  active: boolean;
  actionGroup: SelectionActionGroup | null;
  selected: ReadonlySet<string>;
  deleteIds: ReadonlySet<string> | null;
  timeId: string | null;
  alarmSetting: boolean;
  cutting: boolean;
  copyId: string | null;
  copyDates: ReadonlySet<string>;
}

// 플래너의 일정 선택과 대화상자 초기 상태 생성.
export function emptySelection(): NoteSelectionState {
  return {
    active: false,
    actionGroup: null,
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
