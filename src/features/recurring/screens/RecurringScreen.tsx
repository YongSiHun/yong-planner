import Feather from '@expo/vector-icons/Feather';
import { randomUUID } from 'expo-crypto';
import { useLocalSearchParams } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Label, design, useTheme } from '../../../components/ui';
import { layout, screen } from '../../../components/ui/layout.styles';
import { useInlineKeyboard } from '../../../hooks/useInlineKeyboard';
import { usePlanner } from '../../../stores/planner';
import { today } from '../../../utils/date';
import { formatScheduleTime } from '../../planner/services/time';
import type { RecurringPlan, TimeFormat } from '../../planner/types';
import { RecurringForm } from '../components/RecurringForm';
import { getRecurringSummary } from '../services/presentation';
import * as styles from './RecurringScreen.styles';

// 저장된 반복 일정 하나의 요약과 수정 동작 표시.
function RecurringRow({
  plan,
  timeFormat,
  onEdit,
}: {
  plan: RecurringPlan;
  timeFormat: TimeFormat;
  onEdit(plan: RecurringPlan): void;
}) {
  const theme = useTheme();
  const time = formatScheduleTime(plan.time, timeFormat);
  const period = plan.endDate ? plan.startDate + ' ~ ' + plan.endDate : plan.startDate + '부터';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="반복 일정 수정"
      style={styles.plan(theme)}
      onPress={() => onEdit(plan)}
    >
      <View style={styles.details}>
        <Label style={styles.planTitle}>{plan.title}</Label>
        <Label muted>{[time, getRecurringSummary(plan)].filter(Boolean).join(' · ')}</Label>
        <Label muted>{period}</Label>
      </View>
      <Feather name="chevron-right" size={design.icon.header} color={theme.accent} />
    </Pressable>
  );
}

// 반복 일정 목록과 추가 버튼 표시.
function RecurringList({ onEdit }: { onEdit(plan: RecurringPlan): void }) {
  const plans = usePlanner((state) => state.data.recurringPlans);
  const timeFormat = usePlanner((state) => state.data.settings.timeFormat ?? '24h');
  const ordered = useMemo(
    () =>
      [...plans].sort(
        (a, b) => b.startDate.localeCompare(a.startDate) || a.title.localeCompare(b.title, 'ko'),
      ),
    [plans],
  );

  return (
    <View style={layout.page}>
      <View style={styles.listHeader}>
        <Button title="반복 일정 추가" selected onPress={() => onEdit(newPlan())} />
      </View>
      <FlatList
        data={ordered}
        keyExtractor={(plan) => plan.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <RecurringRow plan={item} timeFormat={timeFormat} onEdit={onEdit} />
        )}
        ListEmptyComponent={
          <Label muted style={styles.empty}>
            등록한 반복 일정이 없어요.
          </Label>
        }
      />
    </View>
  );
}

// 기본값으로 새 반복 일정 편집 시작.
function newPlan(): RecurringPlan {
  return {
    id: randomUUID(),
    title: '',
    time: null,
    startDate: today(),
    endDate: null,
    weekdays: [1, 2, 3, 4, 5],
    holidayPolicy: 'include',
  };
}

// 반복 일정 편집 양식을 스크롤 영역에 배치.
function RecurringEditor({ plan, onClose }: { plan: RecurringPlan; onClose(): void }) {
  const headerHeight = useHeaderHeight();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const { handleInputFocus, scheduleReveal, handleKeyboardScroll } = useInlineKeyboard(scrollRef);

  return (
    <KeyboardAvoidingView
      behavior="padding"
      keyboardVerticalOffset={headerHeight}
      style={layout.page}
    >
      <ScrollView
        ref={scrollRef}
        onLayout={scheduleReveal}
        onContentSizeChange={scheduleReveal}
        onScroll={handleKeyboardScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={layout.pageContent}
      >
        <RecurringForm
          key={plan.id}
          initial={plan}
          onInputFocus={handleInputFocus}
          onInputLayout={scheduleReveal}
          onClose={onClose}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// 선택 상태에 맞춰 목록 또는 편집 양식 표시.
function RecurringContent({ initialId }: { initialId?: string }) {
  const [draft, setDraft] = useState<RecurringPlan | null>(
    () => usePlanner.getState().data.recurringPlans.find((plan) => plan.id === initialId) ?? null,
  );

  return draft ? (
    <RecurringEditor
      plan={draft}
      onClose={() => {
        Keyboard.dismiss();
        setDraft(null);
      }}
    />
  ) : (
    <RecurringList onEdit={setDraft} />
  );
}

// 반복 일정 화면과 키보드 영역을 구성.
export default function RecurringScreen() {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const initialId = typeof id === 'string' ? id : undefined;

  return (
    <SafeAreaView style={screen(theme)} edges={['left', 'right', 'bottom']}>
      <RecurringContent key={initialId ?? 'list'} initialId={initialId} />
    </SafeAreaView>
  );
}
