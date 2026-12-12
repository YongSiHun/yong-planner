import { useCallback } from 'react';
import { showToast } from '../components/ui';
import { scheduleLengthError } from '../services/schedule';

// 일정 이름과 본문의 길이 제한이 있는 입력 핸들러 생성.
export function useScheduleText(onChange: (value: string) => void) {
  return useCallback(
    (value: string) => {
      const error = scheduleLengthError(value);

      if (error) {
        showToast(error);

        return;
      }
      onChange(value);
    },
    [onChange],
  );
}
