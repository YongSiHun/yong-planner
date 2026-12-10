import Feather from '@expo/vector-icons/Feather';
import { HeaderBar } from '../../../components/navigation/HeaderBar';
import { Keyboard, Pressable, Text, View } from 'react-native';
import { design, useTheme } from '../../../components/ui';
import { monthLabel } from '../../../utils/date';
import * as styles from './PlannerHeader.styles';

function HeaderIcon({
  label,
  children,
  onPress,
  disabled = false,
  leading = false,
}: {
  label: string;
  children: React.ReactNode;
  onPress(): void;
  disabled?: boolean;
  leading?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      accessibilityState={{ disabled }}
      onPress={() => {
        Keyboard.dismiss();
        onPress();
      }}
      style={styles.icon(leading, disabled)}
    >
      {children}
    </Pressable>
  );
}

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

  return (
    <HeaderBar>
      <View style={styles.navigation}>
        <HeaderIcon
          leading
          label="이전 달"
          disabled={month.startsWith('0001-01')}
          onPress={() => onMonth(-1)}
        >
          <Text style={styles.monthArrow(theme)}>‹</Text>
        </HeaderIcon>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="연도와 월 선택"
          onPress={() => {
            Keyboard.dismiss();
            onChooseMonth();
          }}
          style={styles.monthTrigger}
        >
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.65}
            style={styles.monthTitle(theme)}
          >
            {monthLabel(month)}
          </Text>
        </Pressable>
        <HeaderIcon
          label="다음 달"
          disabled={month.startsWith('9999-12')}
          onPress={() => onMonth(1)}
        >
          <Text style={styles.monthArrow(theme)}>›</Text>
        </HeaderIcon>
      </View>
      <HeaderIcon label="일정 검색" onPress={onSearch}>
        <Feather name="search" size={design.icon.header} color={theme.accent} />
      </HeaderIcon>
      <HeaderIcon label="사용 가이드 열기" onPress={onGuide}>
        <Feather name="help-circle" size={design.icon.header} color={theme.accent} />
      </HeaderIcon>
      <HeaderIcon label="메뉴 열기" onPress={onMenu}>
        <Feather name="menu" size={design.icon.header} color={theme.accent} />
      </HeaderIcon>
    </HeaderBar>
  );
}
