import { View } from 'react-native';
import { Button, Label, useTheme } from '../../../components/ui';
import * as styles from './CopyBar.styles';

// 복사·이동 대상 날짜와 확정 동작 표시.
export function CopyBar({
  itemCount,
  cutting,
  count,
  onCopy,
  onCancel,
}: {
  itemCount: number;
  cutting: boolean;
  count: number;
  onCopy(): void;
  onCancel(): void;
}) {
  const theme = useTheme();
  const action = cutting ? '이동' : '복사';
  const title = count ? count + '일에 ' + action : action;

  return (
    <View style={styles.container(theme)}>
      <Label style={styles.heading}>
        {itemCount}개 일정 {action}
      </Label>
      <Label muted>{action}할 날짜를 선택하세요.</Label>
      <View style={styles.actions}>
        <Button compact title="취소" onPress={onCancel} />
        <Button
          compact
          title={title}
          disabled={count === 0}
          onPress={onCopy}
          textColor={theme.onAccent}
          style={styles.apply(theme)}
        />
      </View>
    </View>
  );
}
