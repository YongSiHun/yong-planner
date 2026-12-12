import { useState } from 'react';
import { Keyboard } from 'react-native';
import { router } from 'expo-router';
import { report } from '../../../components/ui';
import { useScheduleText } from '../../../hooks/useScheduleText';
import { usePlanner } from '../../../stores/planner';
import { validTime } from '../../../utils/date';
import { displayPlanEntry } from '../services/time';
import type { PlanEntry } from '../types';
import { usePlannerActions } from './usePlannerActions';

// 하루 반복 일정 예외의 편집 동작 관리.
export function useRecurringNote(entry: PlanEntry, date: string) {
  const format = usePlanner((state) => state.data.settings.timeFormat ?? '24h');
  const { saveException } = usePlannerActions();
  const displayContent = displayPlanEntry(entry, format);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState('');
  const changeTitle = useScheduleText(setTitle);
  const [time, setTime] = useState('');

  // 규칙과 기존 예외에서 편집할 값을 로드.
  function startEditing() {
    Keyboard.dismiss();
    const data = usePlanner.getState().data;
    const plan = data.recurringPlans.find((item) => item.id === entry.sourceId);
    const missing = plan === undefined;

    if (missing) {
      report(new Error('삭제된 반복 일정입니다. 화면을 다시 열어 주세요.'));

      return;
    }
    const exception = data.recurringPlanExceptions.find(
      (item) => item.recurringPlanId === plan.id && item.date === date,
    );

    setTitle(exception?.title ?? plan.title);
    setTime((exception?.time === undefined ? plan.time : exception.time) ?? '');
    setEditing(true);
  }

  // 해당 날짜의 제목·시간 예외를 검증하고 저장.
  function save() {
    const savedTime = time || null;
    const isValid = title.trim().length > 0 && validTime(savedTime);

    if (!isValid) {
      report(new Error('일정 이름과 시간 형식(예: 08:30)을 확인해 주세요.'));

      return;
    }
    try {
      saveException(entry.sourceId, date, {
        recurringPlanId: entry.sourceId,
        date,
        cancelled: false,
        title,
        time: savedTime,
      });
      Keyboard.dismiss();
      setEditing(false);
    } catch (error) {
      report(error);
    }
  }

  // 키보드를 닫고 반복 예외 편집 종료.
  function close() {
    Keyboard.dismiss();
    setEditing(false);
  }

  // 해당 날짜에 한해 반복 일정 취소 저장.
  function cancel() {
    try {
      saveException(entry.sourceId, date, {
        recurringPlanId: entry.sourceId,
        date,
        cancelled: true,
      });
      close();
    } catch (error) {
      report(error);
    }
  }

  // 반복 일정 전체 규칙 편집으로 이동.
  function openSeries() {
    Keyboard.dismiss();
    router.push({ pathname: '/recurring', params: { id: entry.sourceId } });
  }

  return {
    displayContent,
    editing,
    title,
    changeTitle,
    time,
    setTime,
    startEditing,
    save,
    close,
    cancel,
    openSeries,
  };
}
