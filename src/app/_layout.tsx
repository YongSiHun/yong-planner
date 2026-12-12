import { useMemoRetention } from '../features/notes/hooks/useMemoRetention';
import { useNotificationLifecycle } from '../features/notifications/hooks/useNotificationLifecycle';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme, View, Image } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as styles from '../components/navigation/RootLayout.styles';
import { Button, dark, Label, light, ThemeContext, useTheme } from '../components/ui';
import { DialogHost } from '../components/ui/DialogHost';
import { ToastHost } from '../components/ui/ToastHost';
import { appFonts } from '../components/ui/fonts';
import { usePlannerActions } from '../features/planner/hooks/usePlannerActions';
import { usePlannerInit } from '../features/planner/hooks/usePlannerInit';
import { usePlanner } from '../stores/planner';

// 앱 초기 로딩 상태 표시.
function LoadingScreen() {
  const { initialize } = usePlannerActions();
  const theme = useTheme();
  const error = usePlanner((state) => state.error);

  return (
    <View style={styles.loadingScreenViewStyle(theme)}>
      <Image
        source={require('../../assets/mark-dragon.png')}
        accessibilityIgnoresInvertColors
        accessibilityLabel="안경 쓴 청룡이 메모장에 쓰는 모습"
        style={styles.splashImage}
        resizeMode="contain"
      />
      {error ? (
        <>
          <Label>{error}</Label>
          <Button
            title="다시 시도"
            onPress={() => {
              void initialize().catch(() => {});
            }}
          />
        </>
      ) : null}
    </View>
  );
}

// 공통 화면과 화면 전환을 구성.
function RootNavigation() {
  const theme = useTheme();
  const isReady = usePlanner((state) => state.ready);

  if (!isReady) {
    return <LoadingScreen />;
  }

  return (
    <Stack screenOptions={styles.rootNavigationStackScreenOptions(theme)}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="recurring" options={{ title: '반복 일정' }} />
      <Stack.Screen name="notes" options={{ title: '메모' }} />
      <Stack.Screen name="search" options={{ title: '검색' }} />
      <Stack.Screen name="settings" options={{ title: '설정' }} />
      <Stack.Screen name="notifications" options={{ title: '알림' }} />
    </Stack>
  );
}

// 메모 휴지통 정리 주기를 연결.
function MemoMaintenance() {
  useMemoRetention();

  return null;
}

// 테마와 초기화 상태를 앱에 적용.
export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(appFonts);
  const canShowContent = fontsLoaded || fontError !== null;
  const setting = usePlanner((state) => state.data.settings.theme);
  const systemTheme = useColorScheme();
  const isDarkTheme = usesDarkTheme(setting, systemTheme);
  const theme = isDarkTheme ? dark : light;

  usePlannerInit();
  useNotificationLifecycle();

  return (
    <SafeAreaProvider>
      <ThemeContext.Provider value={theme}>
        <StatusBar style={styles.rootLayoutStatusBarStyle(isDarkTheme)} />
        {canShowContent ? (
          <RootNavigation />
        ) : (
          <View style={styles.loadingScreenViewStyle(theme)}>
            <Image
              source={require('../../assets/mark-dragon.png')}
              style={styles.splashImage}
              resizeMode="contain"
            />
          </View>
        )}
        <MemoMaintenance />
        <DialogHost />
        <ToastHost />
      </ThemeContext.Provider>
    </SafeAreaProvider>
  );
}

// 설정과 시스템 테마로 다크 모드를 결정.
function usesDarkTheme(setting: string, systemTheme: string | null | undefined): boolean {
  const selectedTheme = setting === 'system' ? systemTheme : setting;

  return selectedTheme === 'dark';
}
