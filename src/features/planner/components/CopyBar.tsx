import { Text, View } from 'react-native';
import { Button, Label, useTheme } from '../../../components/ui';
import * as styles from './CopyBar.styles';

export function CopyBar({
  content,
  cutting,
  count,
  onCopy,
  onCancel,
}: {
  content: string;
  cutting: boolean;
  count: number;
  onCopy(): void;
  onCancel(): void;
}) {
  const theme = useTheme();

  return (
    <View style={styles.copyBarViewStyle(theme)}>
      <View style={styles.copyBarViewStyle2}>
        <Text numberOfLines={1} style={styles.copyBarTextStyle(theme)}>
          {content}
        </Text>
        <Button compact title="취소" onPress={onCancel} />
      </View>
      <Label muted style={styles.copyBarLabelStyle}>
        {cutting
          ? '붙여넣을 날짜를 누르세요.'
          : '복사할 날짜를 누르세요. 월을 바꿔도 선택은 유지돼요.'}
      </Label>
      <Button
        compact
        title={cutting ? count + '일에 붙여넣기' : count + '일에 복사'}
        disabled={count === 0}
        onPress={onCopy}
        textColor={theme.onAccent}
        style={styles.copyBarButtonStyle(theme)}
      />
    </View>
  );
}
