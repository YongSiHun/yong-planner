import { useCallback, useEffect, useRef } from 'react';
import { report } from '../../../components/ui';
import type { ScheduleEditSession } from '../services/ScheduleEditSession';
import { usePlannerActions } from './usePlannerActions';

// Application boundary: serialization is deferred until the staged command commits.
export function useScheduleDraft(date: string, session: ScheduleEditSession) {
  const { stageDailyNote, finishDailyNote, flush } = usePlannerActions();
  const finalized = useRef(false);
  // 활성 입력 초안을 지연 저장 대상으로 등록.
  const stage = useCallback(() => {
    finalized.current = false;
    stageDailyNote(date, () => session.serialize(), true);
  }, [date, session, stageDailyNote]);
  // 현재 날짜 일정의 저장을 확정.
  const finish = useCallback(() => {
    const done = finalized.current;

    if (done) {
      return;
    }
    finalized.current = true;
    finishDailyNote(date);

    void flush().catch(report);
  }, [date, finishDailyNote, flush]);

  useEffect(() => finish, [finish]);

  return { stage, finish };
}
