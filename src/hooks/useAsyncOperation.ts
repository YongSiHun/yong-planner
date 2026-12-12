import { useCallback, useRef, useState } from 'react';
import { report } from '../components/ui';

// UI operations share one synchronous lock so rapid taps cannot start duplicate writes.
export function useAsyncOperation(unavailable = false) {
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  // 비동기 동작이 이미 실행 중인지 확인.
  const isRunning = useCallback(() => running.current, []);
  // 중복 실행을 잠그고 완료나 오류 뒤 잠금 해제.
  const run = useCallback(
    async (action: () => Promise<void>) => {
      const blocked = running.current || unavailable;

      if (blocked) {
        return;
      }
      running.current = true;
      setBusy(true);
      try {
        await action();
      } catch (error) {
        report(error);
      } finally {
        running.current = false;
        setBusy(false);
      }
    },
    [unavailable],
  );

  return { busy, run, isRunning };
}
