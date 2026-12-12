import { useToastStore } from '../stores/toast';

// 새 토스트 메시지를 표시 상태에 등록.
export function showToast(message: string): void {
  useToastStore.setState((state) => ({ message, revision: state.revision + 1 }));
}
