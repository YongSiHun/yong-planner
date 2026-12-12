import { Alert } from 'react-native';
import { useNotificationStore as ui } from '../../../stores/notifications';
import { openSystemNotificationSettings, readNotificationPermissions } from '../data/native';
import { saveNotificationPreferences } from '../data/preferences';
import { runPreferenceChange } from './notificationChanges';
import { ensureExactPermission, ensurePermission } from './notificationPermissions';
import { PermissionError } from './notificationState';

// 알람 저장에 필요한 시스템 권한 승인 처리.
export async function authorizeScheduleAlarm(): Promise<void> {
  await runPreferenceChange(async () => {
    await offerAlarmPermission();
    await ensurePermission({ ...ui.getState().preferences, alarms: true });
    await ensureExactPermission();
    const next = {
      ...ui.getState().preferences,
      alarms: true,
      exact: ui.getState().permission?.exact === true,
    };

    await saveNotificationPreferences(next);
    ui.setState({ preferences: next });
  });
}

// 권한 설정 여부를 사용자에게 확인.
function confirmAlarmPermission(): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      '알림 권한 설정',
      '알람을 저장하려면 알림 권한이 필요해요. 알림을 허용할까요?',
      [
        { text: '취소', style: 'cancel', /* 권한 요청 취소 처리. */ onPress: () => resolve(false) },
        { text: '설정하기', /* 설정 진행 선택 처리. */ onPress: () => resolve(true) },
      ],
      { cancelable: true, /* 대화상자를 닫으면 요청 취소. */ onDismiss: () => resolve(false) },
    );
  });
}

// 권한 상태에 따라 안내 또는 시스템 설정 열기.
async function offerAlarmPermission(): Promise<void> {
  const permission = await readNotificationPermissions();

  ui.setState({ permission });
  const granted = permission.granted;

  if (granted) {
    return;
  }
  const accepted = await confirmAlarmPermission();

  if (!accepted) {
    throw new PermissionError('알림 권한이 없어 알람을 저장하지 않았어요.');
  }
  const canAskAgain = permission.canAskAgain;

  if (canAskAgain) {
    return;
  }
  await openSystemNotificationSettings();
  // 설정 앱에서 복귀한 뒤 저장을 다시 시도한다.
  throw new PermissionError('알림 권한을 허용한 후 다시 저장해 주세요.');
}
