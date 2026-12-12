import { router } from 'expo-router';
import { Keyboard } from 'react-native';
import type { SearchResult } from '../services/search';

// 검색 결과 종류에 적합한 이동 동작 제공.
export function useSearchNavigation() {
  // 검색 결과를 메모·반복 일정·날짜 화면에서 열기.
  function openResult(result: SearchResult) {
    Keyboard.dismiss();
    const isMemo = result.memoId !== undefined;

    if (isMemo) {
      router.push({
        pathname: '/notes',
        params: { memoId: result.memoId, memoKey: String(Date.now()) },
      });

      return;
    }
    const isSeries = result.kind === 'recurring';

    if (isSeries) {
      router.push({ pathname: '/recurring', params: { id: result.recurringId } });

      return;
    }
    router.dismissTo({
      pathname: '/',
      params: { searchDate: result.date, searchKey: String(Date.now()) },
    });
  }

  return { openResult };
}
