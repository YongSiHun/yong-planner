import { exportPlannerMonth } from '../controllers/export';
import {
  detachOccurrence,
  copyDailyNotes,
  saveDailyTimes,
  setDailyImportant,
  setDailyAlarms,
  deleteDailyNotes,
  flushPlanner,
  initializePlanner,
  moveDailyNote,
  removeHolidayOverride,
  saveDailyNote,
  stageDailyNote,
  commitPlannerChanges,
  finishDailyNote,
  saveHolidayOverride,
  setTheme,
  setTimeFormat,
} from '../controllers/planner';

// 모듈 명령: 참조 고정·구독 및 렌더 시 래퍼 생성 없음.
const actions = {
  exportMonth: exportPlannerMonth,
  initialize: initializePlanner,
  flush: flushPlanner,
  detachOccurrence,
  copyDailyNotes,
  saveDailyTimes,
  setDailyImportant,
  setDailyAlarms,
  saveDailyNote,
  stageDailyNote,
  commitPlannerChanges,
  finishDailyNote,
  deleteDailyNotes,
  moveDailyNote,
  setTheme,
  setTimeFormat,
  saveHolidayOverride,
  removeHolidayOverride,
};

// 플래너 화면에 일정·설정·저장 명령 노출.
export function usePlannerActions() {
  return actions;
}
