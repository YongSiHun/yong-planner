import { usePlannerEditing } from '../../../stores/plannerEditing';

// 날짜 편집 상태를 전환하고 이전 편집을 저장.
export function editPlannerDate(date: string) {
  usePlannerEditing.setState({ date });
}

// 지정 날짜의 편집을 끝내고 저장.
export function finishPlannerDate(date: string) {
  const active = usePlannerEditing.getState().date === date;

  if (active) {
    closePlannerEditor();
  }
}

// 현재 열려 있는 일정 편집을 닫음.
export function closePlannerEditor() {
  usePlannerEditing.setState({ date: null });
}
