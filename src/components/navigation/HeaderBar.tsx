import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useTheme } from '../ui';
import * as styles from './AppHeader.styles';

// 헤더 양쪽 슬롯과 제목을 정렬.
export function HeaderBar({ children }: { children: ReactNode }) {
  const theme = useTheme();

  return (
    <View style={styles.surface(theme)}>
      <View style={styles.bar}>{children}</View>
    </View>
  );
}
