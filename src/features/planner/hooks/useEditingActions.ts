import { closePlannerEditor, editPlannerDate, finishPlannerDate } from '../controllers/editing';

const actions = { closePlannerEditor, editPlannerDate, finishPlannerDate };

// 플래너 편집을 제어할 명령 노출.
export function useEditingActions() {
  return actions;
}
