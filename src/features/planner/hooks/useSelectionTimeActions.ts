import { useCallback, useRef } from 'react';
import { showToast } from '../../../components/ui';
import {
  authorizeScheduleAlarm,
  clearScheduleAlarms,
} from '../../notifications/controllers/notifications';
import { useNoteSelectionStore as ui } from '../../../stores/noteSelection';
import { usePlanner } from '../../../stores/planner';
import { usePlannerActions } from './usePlannerActions';

// 선택 일정의 시간·알람 편집 명령 노출.
export function useSelectionTimeActions(clear: () => void) {
  const { saveDailyTimes, setDailyAlarms } = usePlannerActions();
  const savingAlarm = useRef(false);
  // 알람 권한 확인과 저장을 한 번만 실행.
  const saveAlarm = useCallback(
    async (time: string | null) => {
      const unavailable = savingAlarm.current;

      if (unavailable) {
        return;
      }
      const selected = new Set(ui.getState().selected);

      savingAlarm.current = true;
      try {
        await applyAlarm(selected, time, setDailyAlarms);
        clear();
      } catch (error) {
        showToast(error instanceof Error ? error.message : String(error));
      } finally {
        savingAlarm.current = false;
      }
    },
    [clear, setDailyAlarms],
  );
  // 선택 모드에 따라 시간이나 알람 저장.
  const saveTime = useCallback(
    (time: string | null) => {
      const alarmSetting = ui.getState().alarmSetting;

      if (alarmSetting) {
        void saveAlarm(time);

        return;
      }
      const id = ui.getState().timeId;
      const hasItem = id !== null;

      if (hasItem) {
        saveDailyTimes(ui.getState().selected, time);
      }
      clear();
    },
    [clear, saveDailyTimes, saveAlarm],
  );

  return {
    saveTime,
    // 선택된 일정의 시간 설정 열기.
    openTime: useCallback(
      () => ui.setState({ timeId: [...ui.getState().selected][0] ?? null, alarmSetting: false }),
      [],
    ),
    // 선택된 일정의 알람 설정 열기.
    toggleAlarm: useCallback(() => {
      const selected = ui.getState().selected;
      const items = selectedItems(selected);

      const empty = items.length === 0;

      if (empty) {
        return;
      }
      ui.setState({ timeId: items[0]!.id, alarmSetting: true });
    }, []),
    // 시간·알람 설정 대화상자 닫기.
    closeTime: useCallback(() => ui.setState({ timeId: null, alarmSetting: false }), []),
  };
}

// ID에 해당하는 최신 일정 항목 조회.
function selectedItems(ids = ui.getState().selected) {
  return usePlanner.getState().data.dailyPlanItems.filter((item) => ids.has(item.id));
}

// 알람을 해제하거나 권한 확인 후 예약 상태 저장.
async function applyAlarm(
  ids: ReadonlySet<string>,
  time: string | null,
  save: (ids: ReadonlySet<string>, alarm: boolean, time: string) => void,
) {
  const removing = time === null;

  if (removing) {
    await clearScheduleAlarms(ids);

    return;
  }
  await authorizeScheduleAlarm();
  save(ids, true, time);
}
