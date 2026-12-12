import { screen, themedPage } from '../../../components/ui/layout.styles';
import { Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../../components/ui';
import { AppInfo } from '../components/AppInfo';
import { MemoBackupSettings } from '../../notes/components/MemoBackupSettings';
import { BackupSettings } from '../components/BackupSettings';
import { HolidayOverrides } from '../components/HolidayOverrides';
import { ThemeSettings } from '../components/ThemeSettings';
import { TimeFormatSettings } from '../components/TimeFormatSettings';
import * as styles from '../../../components/ui/settings.styles';

// 테마·시간 표기·공휴일·백업 설정 표시.
export default function SettingsScreen() {
  const theme = useTheme();

  const { scope } = useLocalSearchParams<{ scope?: string }>();
  const memoSettings = scope === 'notes';

  return (
    <SafeAreaView style={screen(theme)} edges={['left', 'right', 'bottom']}>
      <ScrollView style={themedPage(theme)} contentContainerStyle={styles.content}>
        {memoSettings ? (
          <>
            <Stack.Screen options={{ title: '메모 설정' }} />
            <MemoBackupSettings />
          </>
        ) : (
          <>
            <ThemeSettings />
            <View style={styles.divider(theme)} />
            <TimeFormatSettings />
            <View style={styles.divider(theme)} />

            <BackupSettings />
            <View style={styles.divider(theme)} />

            <HolidayOverrides />
            <View style={styles.divider(theme)} />
            <AppInfo />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
