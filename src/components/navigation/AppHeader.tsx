import type { NativeStackHeaderProps } from 'expo-router/native-stack';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../ui/theme';
import { HeaderBar } from './HeaderBar';
import { HeaderIconButton } from './HeaderIconButton';
import * as styles from './AppHeader.styles';

// 뒤로 가기와 제목, 화면별 동작 표시.
export function AppHeader({ back, options, navigation, route }: NativeStackHeaderProps) {
  const theme = useTheme();
  const title = options.title ?? route.name;
  const props = { tintColor: theme.accent, canGoBack: Boolean(back) };
  const left = options.headerLeft
    ? options.headerLeft(props)
    : back && (
        <HeaderIconButton label="뒤로" icon="chevron-left" onPress={() => navigation.goBack()} />
      );
  const heading =
    typeof options.headerTitle === 'function' ? (
      options.headerTitle({ children: title, tintColor: theme.accent })
    ) : (
      <Text numberOfLines={1} accessibilityRole="header" style={styles.title(theme)}>
        {title}
      </Text>
    );

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea(theme)}>
      <HeaderBar>
        {left}
        <View style={styles.heading}>{heading}</View>
        <View style={styles.actions}>{options.headerRight?.(props)}</View>
      </HeaderBar>
    </SafeAreaView>
  );
}
