import { router } from 'expo-router';
import { View } from 'react-native';
import { Button, Label, design } from '../../../components/ui';
import { Dialog } from '../../../components/ui/Dialog';
import type { ExportFormat } from '../../../services/export/types';
import { monthLabel } from '../../../utils/date';
import type { PlannerMenuType } from '../types/presentation';
import * as styles from './PlannerMenu.styles';

const destinations = [
  { title: '메모', path: '/notes' },
  { title: '알림', path: '/notifications' },
  { title: '설정', path: '/settings' },
] as const;

const exportOptions = [
  { title: '일정 텍스트 복사', format: 'clipboard' },
  { title: 'JSON 백업 공유', format: 'json' },
] as const;

interface PlannerMenuProps {
  type: PlannerMenuType;
  month: string;
  exportProgress: string;
  onClose(): void;
  onShowExport(): void;
  onExport(format: ExportFormat): void;
}

// 현재 플래너 메뉴와 내보내기 항목 표시.
export function PlannerMenu({
  type,
  month,
  exportProgress,
  onClose,
  onShowExport,
  onExport,
}: PlannerMenuProps) {
  const isNavigationMenu = type === 'menu';
  const title = isNavigationMenu ? '메뉴' : monthLabel(month) + ' 내보내기';

  const actions = isNavigationMenu
    ? [
        ...destinations.map(({ title, path }) => ({
          title,
          // 선택한 화면으로 이동.
          onPress: () => {
            onClose();
            router.push(path);
          },
        })),
        { title: '이 달 일정 내보내기', onPress: onShowExport },
      ]
    : exportOptions.map(({ title, format }) => ({
        title,
        /* 선택한 파일 형식으로 월 일정 내보내기. */ onPress: () => onExport(format),
      }));
  const disabled = Boolean(exportProgress);

  function closeMenu() {
    if (!disabled) {
      onClose();
    }
  }

  return (
    <Dialog
      title={title}
      onClose={closeMenu}
      showHeader={!isNavigationMenu}
      maxWidth={isNavigationMenu ? design.layout.menuMaxWidth : undefined}
    >
      <View style={styles.items}>
        {exportProgress ? <Label>{exportProgress}</Label> : null}
        {actions.map(({ title, onPress }) => (
          <Button
            key={title}
            bold
            style={styles.item}
            title={title}
            disabled={disabled}
            onPress={onPress}
          />
        ))}
      </View>
    </Dialog>
  );
}
