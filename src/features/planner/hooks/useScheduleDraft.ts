import { useCallback, useEffect, useRef } from 'react';
import { report, showToast } from '../../../components/ui';
import type { ScheduleEditSession } from '../services/ScheduleEditSession';
import { usePlannerActions } from './usePlannerActions';

// Application boundary: serialization is deferred until the staged command commits.
export function useScheduleDraft(date: string, session: ScheduleEditSession) {
  const { stageDailyNote, finishDailyNote, flush } = usePlannerActions();
  const changed = useRef(false);
  const finalized = useRef(false);
  const stage = useCallback(() => {
    changed.current = true;
    finalized.current = false;
    stageDailyNote(date, () => session.serialize(), true);
  }, [date, session, stageDailyNote]);
  const finish = useCallback(() => {
    const done = finalized.current;

    if (done) {
      return;
    }
    finalized.current = true;
    finishDailyNote(date);

    const notify = changed.current;

    changed.current = false;
    void flush()
      .then(() => {
        if (notify) {
          showToast('저장되었습니다');
        }
      })
      .catch(report);
  }, [date, finishDailyNote, flush]);

  useEffect(() => finish, [finish]);

  return { stage, finish };
}
