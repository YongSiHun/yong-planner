import { useDialogStore, type DialogAction } from '../../stores/dialog';
import { ConfirmationDialog } from './ConfirmationDialog';

// 저장소의 대화상자 요청을 화면에 표시.
export function DialogHost() {
  const request = useDialogStore((state) => state.request);

  if (!request) {
    return null;
  }

  // 선택한 버튼의 명령을 실행하고 닫음.
  function choose(action?: DialogAction) {
    useDialogStore.setState({ request: null });
    action?.onPress?.();
  }

  return <ConfirmationDialog {...request} onChoose={choose} />;
}
