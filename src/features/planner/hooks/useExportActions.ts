import { exportPlannerMonth } from '../controllers/export';

const actions = { exportMonth: exportPlannerMonth };

// 플래너의 월별 내보내기 명령 노출.
export function useExportActions() {
  return actions;
}
