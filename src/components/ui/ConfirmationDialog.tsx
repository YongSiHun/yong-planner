import { View } from 'react-native';
import type { DialogAction } from '../../stores/dialog';
import { Dialog } from './Dialog';
import { Button, Label, design } from './index';
import * as styles from './Dialog.styles';

interface ConfirmationDialogProps {
  title: string;
  message: string;
  actions: readonly DialogAction[];
  onChoose(action?: DialogAction): void;
  highlightDelete?: boolean;
  dismissOnPress?: boolean;
}

// 확인 요청을 공통 대화상자로 표시.
export function ConfirmationDialog({
  title,
  message,
  actions,
  onChoose,
  highlightDelete,
  dismissOnPress,
}: ConfirmationDialogProps) {
  const cancel = actions.find((action) => action.style === 'cancel');

  return (
    <Dialog
      title={title}
      titleSize={design.type.title}
      dismissOnPress={dismissOnPress}
      onClose={() => onChoose(cancel)}
      footer={
        <View style={styles.actions}>
          {actions.map((action, index) => (
            <Button
              key={index}
              title={action.text}
              labelSize={design.type.body}
              bold
              danger={action.style === 'destructive'}
              dialogDanger={highlightDelete && action.style === 'destructive'}
              onPress={() => onChoose(action)}
              style={styles.action}
            />
          ))}
        </View>
      }
    >
      <Label style={styles.confirmationMessage}>{message}</Label>
    </Dialog>
  );
}
