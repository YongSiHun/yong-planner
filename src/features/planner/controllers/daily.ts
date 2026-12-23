import { randomUUID } from 'expo-crypto';
import { dailyNoteLengthError } from '../services/noteText';
import { parseDate, validTime } from '../../../utils/date';
import { timeChangeClearsAlarm, updateDailyAlarms } from '../services/alarms';
import { applyDailyNote, dailyNoteItems, finalizeDailyNote } from '../services/noteItems';
import { moveDailyNote as reorderDailyNote, moveSelectedNotes } from '../services/noteMove';
import { copyNotesToDates, deleteSelectedNotes } from '../services/noteSelection';
import { stagePlannerChange, updatePlanner } from './persistence';
import type { PlannerData } from '../types';

// 입력 텍스트를 일정으로 검증해 저장.
export function saveDailyNote(date: string, text: string, replaceTimes = false): void {
  updatePlanner(dailyNoteChange(date, text, replaceTimes));
}

// 활성 입력 내용을 지연 저장 대상으로 등록.
export function stageDailyNote(
  date: string,
  text: string | (() => string),
  replaceTimes = false,
  timing: 'pause' | 'finish' = 'pause',
): void {
  const deferred = typeof text === 'function';

  if (deferred) {
    stagePlannerChange(date, (data) => dailyNoteChange(date, text(), replaceTimes)(data), 'finish');

    return;
  }
  stagePlannerChange(date, dailyNoteChange(date, text, replaceTimes), timing, {
    kind: 'schedule',
    date,
    text,
    replaceTimes,
  });
}

// 하루 일정 입력을 데이터 변경 명령으로 변환.
function dailyNoteChange(date: string, text: string, replaceTimes: boolean) {
  parseDate(date);
  const error = dailyNoteLengthError(text);

  if (error) {
    throw new Error(error);
  }

  return (data: PlannerData) => applyDailyNote(data, date, text, randomUUID, replaceTimes);
}

// ID로 선택된 일정을 데이터에서 제거.
export function deleteDailyNotes(ids: ReadonlySet<string>) {
  updatePlanner((data) => deleteSelectedNotes(data, ids), true);
}

// 일정 하나나 선택 묶음을 드롭 위치로 옮김.
export function moveDailyNote(
  date: string,
  from: number,
  boundary: number,
  destination = date,
  selected?: ReadonlySet<string>,
): void {
  updatePlanner(
    (data) =>
      selected
        ? moveSelectedNotes(data, selected, destination, boundary)
        : reorderDailyNote(data, date, from, boundary),
    true,
  );
}

// 선택한 일정을 지정 날짜에 복제.
export function copyDailyNotes(ids: ReadonlySet<string>, dates: string[], cutting = false) {
  updatePlanner((data) => copyNotesToDates(data, ids, dates, randomUUID, cutting), true);
}

// 선택한 일정의 시간을 저장.
export function saveDailyTimes(ids: ReadonlySet<string>, time: string | null) {
  const valid = validTime(time);

  if (!valid) {
    throw new Error('시간을 확인해 주세요.');
  }
  updatePlanner(
    (data) => ({
      ...data,
      dailyPlanItems: data.dailyPlanItems.map((item) =>
        ids.has(item.id)
          ? { ...item, time, alarm: timeChangeClearsAlarm(item, time) ? undefined : item.alarm }
          : item,
      ),
    }),
    true,
  );
}

// 선택한 일정의 중요 상태 갱신.
export function setDailyImportant(ids: ReadonlySet<string>, important: boolean) {
  updatePlanner(
    (data) => ({
      ...data,
      dailyPlanItems: data.dailyPlanItems.map((item) =>
        ids.has(item.id) ? { ...item, important: important || undefined } : item,
      ),
    }),
    true,
  );
}

// 선택한 일정의 시간과 알람 상태 저장.
export function setDailyAlarms(ids: ReadonlySet<string>, alarm: boolean, time?: string) {
  updatePlanner((data) => updateDailyAlarms(data, ids, alarm, time), true);
}

// 날짜 편집을 마치면서 임시 입력을 확정.
export function finishDailyNote(date: string): void {
  parseDate(date);
  updatePlanner((data) => finalizeDailyNote(data, date));
}

// 기존 반복 일정은 선택한 날짜만 일반 칩으로 분리한다.
export function detachOccurrence(date: string, recurringPlanId: string): number {
  let index = -1;

  updatePlanner((data) => {
    const plan = data.recurringPlans.find((item) => item.id === recurringPlanId);
    const previous = data.recurringPlanExceptions.find(
      (item) => item.recurringPlanId === recurringPlanId && item.date === date,
    );
    const unavailable = !plan || previous?.cancelled;

    if (unavailable) {
      return data;
    }
    const item = {
      id: randomUUID(),
      date,
      content: previous?.title ?? plan.title,
      time: previous?.time === undefined ? plan.time : previous.time,
      createdAt: new Date().toISOString(),
    };
    const next = {
      ...data,
      dailyPlanItems: [...data.dailyPlanItems, item],
      recurringPlanExceptions: [
        ...data.recurringPlanExceptions.filter((entry) => entry !== previous),
        { recurringPlanId, date, cancelled: true },
      ],
      dailyPlanOrders: data.dailyPlanOrders.map((order) =>
        order.date === date
          ? {
              date,
              itemIds: order.itemIds.map((id) =>
                id === 'recurring:' + recurringPlanId ? 'daily:' + item.id : id,
              ),
            }
          : order,
      ),
    };

    index = dailyNoteItems(next, date).indexOf(item);

    return next;
  }, true);

  return index;
}
