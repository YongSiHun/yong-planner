import { Pressable, Text, View } from 'react-native';
import { HeaderBar } from '../../../components/navigation/HeaderBar';
import { HeaderIconButton } from '../../../components/navigation/HeaderIconButton';
import { useTheme } from '../../../components/ui';
import { monthLabel } from '../../../utils/date';
import * as styles from './PlannerHeader.styles';

// 월 이동·검색·메뉴 접근 동작을 헤더에 배치.
export function PlannerHeader({
  month,
  onMonth,
  onMenu,
  onGuide,
  onSearch,
  onChooseMonth,
}: {
  month: string;
  onMonth(amount: number): void;
  onMenu(): void;
  onGuide(): void;
  onSearch(): void;
  onChooseMonth(): void;
}) {
  const theme = useTheme();
  const label = monthLabel(month);

  return (
    <HeaderBar>
      <View style={styles.navigation}>
        <HeaderIconButton
          icon="chevron-left"
          label="이전 달"
          disabled={month.startsWith('0001-01')}
          onPress={() => onMonth(-1)}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label + ', 연도와 월 선택'}
          onPress={onChooseMonth}
          style={styles.monthTrigger}
        >
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.65}
            style={styles.monthTitle(theme)}
          >
            {label}
          </Text>
        </Pressable>
        <HeaderIconButton
          icon="chevron-right"
          label="다음 달"
          disabled={month.startsWith('9999-12')}
          onPress={() => onMonth(1)}
        />
      </View>
      <HeaderIconButton label="일정과 메모 검색" icon="search" onPress={onSearch} />
      <HeaderIconButton label="사용 가이드 열기" icon="help-circle" onPress={onGuide} />
      <HeaderIconButton label="메뉴 열기" icon="menu" onPress={onMenu} />
    </HeaderBar>
  );
}
