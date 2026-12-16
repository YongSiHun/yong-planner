import { deleteConfirmation } from '../services/confirmation';
import { useDialogStore, type DialogAction } from '../stores/dialog';

// 버튼과 메시지가 있는 대화상자 등록.
export function showDialog(
  title: string,
  message: string,
  actions: DialogAction[] = [{ text: '확인' }],
  options: { dismissOnPress?: boolean } = {},
): void {
  useDialogStore.setState({ request: { title, message, actions, ...options } });
}

// 삭제 확인과 확정 콜백 등록.
export function showDeleteDialog(
  message: string,
  onConfirm: () => void,
  options: { highlightDelete?: boolean } = {},
): void {
  useDialogStore.setState({ request: { ...deleteConfirmation(message, onConfirm), ...options } });
}

// 오류 메시지를 공통 대화상자에 표시.
export function report(error: unknown): void {
  showDialog('확인해 주세요', error instanceof Error ? error.message : String(error));
}
