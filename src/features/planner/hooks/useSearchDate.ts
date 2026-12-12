import { useLocalSearchParams } from 'expo-router';
import { useRouteDate } from './useRouteDate';

// 검색 결과의 날짜 경로를 월 화면 이동에 연결.
export function useSearchDate(onNavigate: (date: string) => void) {
  const { searchDate, searchKey } = useLocalSearchParams<{
    searchDate?: string;
    searchKey?: string;
  }>();

  useRouteDate(searchDate, searchKey, onNavigate);
}
