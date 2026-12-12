import { useEffect } from 'react';
import { AppState } from 'react-native';
import { usePlannerActions } from './usePlannerActions';

// 저장 데이터 초기화와 앱 생명주기 저장 연결.
export function usePlannerInit(): void {
  const { initialize, flush } = usePlannerActions();

  useEffect(() => {
    void initialize().catch(() => {});
    const subscription = AppState.addEventListener('change', (state) => {
      const isBackground = state !== 'active';

      if (!isBackground) {
        return;
      }
      void flush().catch(() => {});
    });

    return () => subscription.remove();
  }, [initialize, flush]);
}
