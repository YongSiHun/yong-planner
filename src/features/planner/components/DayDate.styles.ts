import type { Theme } from '../../../components/ui/palette';
import { design } from '../../../components/ui/tokens';

// 날짜 셀의 터치 영역과 선택 표시 설정.
export function dayDatePressableStyle(copyTarget: boolean, theme: Theme, disabled: boolean) {
  return {
    width: 56,
    minHeight: design.touchTarget,
    paddingTop: 9,
    paddingRight: 6,
    flexDirection: 'row',
    gap: 4,
    alignItems: 'flex-start',
    borderRadius: 6,
    backgroundColor: copyTarget ? theme.accent : 'transparent',
    opacity: copyDateOpacity(disabled),
  } as const;
}

// 날짜 숫자에 상태별 색과 글꼴 적용.
export function dayDateTextStyle(color: string, isToday: boolean) {
  return {
    color,
    fontSize: design.type.date + 1,
    lineHeight: design.lineHeights.body,
    fontFamily: dateFont(isToday),
    fontVariant: ['tabular-nums'] as const,
    textAlign: 'right',
    width: 26,
  } as const;
}

// 요일 글자의 크기와 색 설정.
export function dayDateTextStyle2(color: string) {
  return {
    color,
    fontFamily: design.font.regular,
    fontSize: design.type.caption + 1,
    lineHeight: design.lineHeights.caption,
    paddingTop: 1,
  } as const;
}

// 날짜 옆 상태 점의 크기와 색 설정.
export function dateDotViewStyle(theme: Theme) {
  return {
    position: 'absolute',
    top: 3,
    left: 20,
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: theme.accent,
  } as const;
}

// 이동 대상 선택 가능 여부에 맞춰 투명도 지정.
function copyDateOpacity(disabled: boolean) {
  return disabled ? 0.5 : 1;
}

// 오늘 날짜에 굵은 글꼴 적용.
function dateFont(isToday: boolean) {
  return isToday ? design.font.bold : design.font.medium;
}
