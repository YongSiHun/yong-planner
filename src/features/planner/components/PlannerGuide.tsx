import Feather from '@expo/vector-icons/Feather';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Button, design, Label, useTheme } from '../../../components/ui';
import { Dialog } from '../../../components/ui/Dialog';
import * as styles from './PlannerGuide.styles';

// 가이드의 한 단계와 사용 동작 표시.
function GuideStep({ title, children }: { title: string; children: ReactNode }) {
  const theme = useTheme();

  return (
    <View style={styles.guideStepViewStyle(theme)}>
      <Label style={styles.guideStepLabelStyle}>{title}</Label>
      {children}
    </View>
  );
}

// 플래너 입력·선택·이동 사용법 표시.
export function PlannerGuide({
  onClose,
  dontShowAgain,
  onDontShowAgainChange,
}: {
  onClose(): void;
  dontShowAgain: boolean;
  onDontShowAgainChange(value: boolean): void;
}) {
  return (
    <Dialog
      title="사용 가이드"
      showsScrollIndicator={false}
      titleSize={design.type.title}
      onClose={onClose}
      footer={
        <GuideFooter onClose={onClose} checked={dontShowAgain} onChange={onDontShowAgainChange} />
      }
    >
      <View style={styles.guideContent}>
        <GuideStep title="일정 적기">
          <Label muted style={styles.plannerGuideLabelStyle}>
            빈 칸을 누르면 일정을 추가하고, 기존 일정을 누르면 수정할 수 있어요. 변경 내용은
            자동으로 저장돼요.
          </Label>
        </GuideStep>
        <GuideStep title="쉼표로 일정 나누기">
          <SplitExample />
          <Label muted style={styles.plannerGuideLabelStyle}>
            쉼표(,)로 일정을 나누세요. 한 일정 안에서 줄을 바꾸려면 줄바꿈 키를 누르세요.
          </Label>
        </GuideStep>
        <GuideStep title="여러 일정 정리하기">
          <Label muted style={styles.plannerGuideLabelStyle}>
            일정을 길게 누른 뒤 다른 일정도 선택하세요. 아래 메뉴에서 시간이나 알람을 설정하고, 다른
            날짜로 복사하거나 옮길 수 있어요.
          </Label>
        </GuideStep>
      </View>
    </Dialog>
  );
}

// 쉼표로 일정을 나누는 예제 표시.
function SplitExample() {
  const theme = useTheme();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      bounces={false}
      contentContainerStyle={styles.splitExampleScrollViewContentContainerStyle}
    >
      <Text numberOfLines={1} style={styles.splitExampleTextStyle(theme)}>
        회의, 장보기, 운동
      </Text>
      <Feather name="arrow-right" size={16} color={theme.accent} />
      {['회의', '장보기', '운동'].map((item) => (
        <Text key={item} numberOfLines={1} style={styles.exampleChip(theme)}>
          {item}
        </Text>
      ))}
    </ScrollView>
  );
}

// 사용법 닫기와 다시 보지 않기 표시.
function GuideFooter({
  onClose,
  checked,
  onChange,
}: {
  onClose(): void;
  checked: boolean;
  onChange(value: boolean): void;
}) {
  const theme = useTheme();

  return (
    <View style={styles.guideFooterViewStyle}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel="다시 보지 않음"
        accessibilityState={{ checked }}
        onPress={() => onChange(!checked)}
        style={styles.guideFooterPressableStyle}
      >
        <Feather name={checked ? 'check-square' : 'square'} size={22} color={theme.accent} />
        <Label muted style={styles.dontShowAgainLabel}>
          다시 보지 않음
        </Label>
      </Pressable>
      <Button
        title="일정 작성하기"
        labelSize={design.type.body}
        bold
        onPress={onClose}
        style={styles.action}
      />
    </View>
  );
}
