import { themedPage } from '../../../components/ui/layout.styles';
import { buttonLabelSize } from '../../../components/ui/settings.styles';
import { useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Label, styles as layoutStyles, useTheme } from '../../../components/ui';
import { Toggle } from '../../../components/ui/Toggle';
import { usePlanner } from '../../../stores/planner';
import { useAlarmSettings } from '../../settings/hooks/useAlarmSettings';
import { useNotificationSettings } from '../hooks/useNotificationSettings';
import type { NotificationPermissionState } from '../types';
import * as styles from './NotificationsScreen.styles';

// 알림 옵션 이름과 전환 스위치 표시.
function PreferenceSwitch({
  title,
  value,
  disabled,
  onChange,
}: {
  title: string;
  value: boolean;
  disabled: boolean;
  onChange(enabled: boolean): Promise<void>;
}) {
  const [draft, setDraft] = useState<boolean | null>(null);
  const pending = useRef(false);

  // 시스템 알림 설정 변경 실행.
  async function change(enabled: boolean) {
    const saving = pending.current;

    if (saving) {
      return;
    }
    pending.current = true;
    setDraft(enabled);
    try {
      await onChange(enabled);
    } finally {
      pending.current = false;
      setDraft(null);
    }
  }

  return (
    <View style={styles.row}>
      <Label style={styles.title}>{title}</Label>
      <Toggle
        accessibilityLabel={title}
        value={draft ?? value}
        disabled={disabled}
        onValueChange={(enabled) => {
          void change(enabled);
        }}
      />
    </View>
  );
}
// 알림 권한·일정 요약·알람 설정 표시.
export default function NotificationsScreen() {
  const theme = useTheme();
  const state = useNotificationSettings();
  const disabled = !state.ready || state.busy;
  const permissionLabel = permissionStatus(state.permission);

  return (
    <SafeAreaView style={layoutStyles.surface} edges={['left', 'right', 'bottom']}>
      <ScrollView style={themedPage(theme)} contentContainerStyle={styles.content}>
        <View style={styles.displaySection}>
          <PreferenceSwitch
            title="오늘 일정 알림"
            value={state.preferences.summary}
            disabled={!state.ready}
            onChange={(value) => state.change('summary', value)}
          />
        </View>
        <View style={styles.divider(theme)} />
        <View style={styles.permissionSection}>
          <View style={styles.permissionHeadingRow}>
            <Label style={styles.heading}>알림 권한</Label>
            <Label muted style={styles.permissionValue}>
              {permissionLabel}
            </Label>
          </View>
          <Button
            labelSize={buttonLabelSize}
            title="기기에서 알림 설정 열기"
            style={styles.textAction(theme)}
            onPress={() => {
              void state.openSettings();
            }}
          />
        </View>
        <View style={styles.divider(theme)} />
        <AlarmSettings
          counts={state.error || !state.permission?.granted ? null : state.alarmCounts}
        />
        <NotificationError
          message={state.error}
          disabled={disabled}
          onRetry={() => {
            void state.retry();
          }}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

// 현재 권한 상태를 표시 문구로 변환.
function permissionStatus(permission: NotificationPermissionState | null) {
  if (!permission) {
    return '확인 필요';
  }

  return permission.granted ? '허용됨' : '꺼짐';
}

// 알림 오류와 다시 시도 동작 표시.
function NotificationError({
  message,
  disabled,
  onRetry,
}: {
  message: string | null;
  disabled: boolean;
  onRetry(): void;
}) {
  const theme = useTheme();

  if (!message) {
    return null;
  }

  return (
    <View style={styles.error}>
      <Label style={styles.errorLabel(theme)}>{message}</Label>
      <Button
        labelSize={buttonLabelSize}
        style={styles.textAction(theme)}
        title="다시 시도"
        disabled={disabled}
        onPress={onRetry}
      />
    </View>
  );
}

// 일정 알람의 권한 설정과 해제 동작 표시.
function AlarmSettings({ counts }: { counts: { scheduled: number; unscheduled: number } | null }) {
  const theme = useTheme();
  const { busy, requestDelete } = useAlarmSettings();
  const unavailable = usePlanner((state) => !state.ready || state.restoring);

  return (
    <View style={styles.permissionSection}>
      <Label style={styles.heading}>알람</Label>
      {counts && (
        <Label muted>
          예약 {counts.scheduled}개 · 미예약 {counts.unscheduled}개
        </Label>
      )}
      {counts && counts.unscheduled > 0 && (
        <Label style={styles.errorLabel(theme)}>
          예약 한도에 도달해 가까운 알람부터 예약했어요. 예약 자리가 생긴 뒤 앱을 다시 열면 남은
          알람을 예약해요.
        </Label>
      )}
      <Button
        labelSize={buttonLabelSize}
        title="모든 알람 삭제"
        danger
        style={styles.textAction(theme)}
        disabled={busy || unavailable}
        onPress={requestDelete}
      />
    </View>
  );
}
