import Feather from '@expo/vector-icons/Feather';
import { ActivityIndicator, Pressable, SectionList, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HeaderIconButton } from '../../../components/navigation/HeaderIconButton';
import { Input, Label, useTheme } from '../../../components/ui';
import { layout, screen } from '../../../components/ui/layout.styles';
import { monthLabel } from '../../../utils/date';
import { usePlannerSearch } from '../hooks/usePlannerSearch';
import { useSearchNavigation } from '../hooks/useSearchNavigation';
import type { SearchResult } from '../services/search';
import { formatScheduleTime } from '../services/time';
import type { TimeFormat } from '../types';
import * as styles from './SearchScreen.styles';

// 일정과 메모의 검색창과 결과 목록 표시.
export default function SearchScreen() {
  const theme = useTheme();
  const state = usePlannerSearch();
  const { openResult } = useSearchNavigation();

  return (
    <SafeAreaView style={screen(theme)} edges={['left', 'right', 'bottom']}>
      <View style={layout.page}>
        <SearchField query={state.query} searching={state.searching} onChange={state.setQuery} />
        <SectionList
          sections={state.sections}
          keyExtractor={(result) => result.key}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={styles.list}
          stickySectionHeadersEnabled
          renderSectionHeader={({ section }) => (
            <Label style={styles.sectionTitle(theme)}>{sectionLabel(section.month)}</Label>
          )}
          renderItem={({ item }) => (
            <ResultRow
              result={item}
              timeFormat={state.timeFormat}
              disabled={state.searching}
              onPress={() => openResult(item)}
            />
          )}
          ListEmptyComponent={<SearchEmpty hasQuery={state.hasQuery} searching={state.searching} />}
        />
      </View>
    </SafeAreaView>
  );
}

// 검색어 입력·지우기 동작 표시.
function SearchField({
  query,
  searching,
  onChange,
}: {
  query: string;
  searching: boolean;
  onChange(text: string): void;
}) {
  const theme = useTheme();
  const canClear = query.length > 0;

  return (
    <View style={styles.searchBox}>
      <Input
        autoFocus
        accessibilityLabel="일정과 메모 검색"
        placeholder="일정이나 메모 검색"
        value={query}
        onChangeText={onChange}
        autoCorrect={false}
        returnKeyType="search"
        style={styles.queryInput}
      />
      <View style={styles.queryActions} pointerEvents="box-none">
        {searching ? <ActivityIndicator accessibilityLabel="검색 중" color={theme.accent} /> : null}
        {canClear ? (
          <HeaderIconButton label="검색어 지우기" icon="x" onPress={() => onChange('')} />
        ) : null}
      </View>
    </View>
  );
}

// 검색 결과 그룹 제목에 개수 표시.
function sectionLabel(month: string) {
  const isDate = /^\d{4}-\d{2}$/.test(month);

  return isDate ? monthLabel(month + '-01') : month;
}

// 검색 결과의 요약과 이동 동작 표시.
function ResultRow({
  result,
  timeFormat,
  disabled,
  onPress,
}: {
  result: SearchResult;
  timeFormat: TimeFormat;
  disabled: boolean;
  onPress(): void;
}) {
  const theme = useTheme();
  const date = resultLabel(result);
  const formattedTime = formatScheduleTime(result.time, timeFormat);
  const time = formattedTime ? ' · ' + formattedTime : '';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={date + time + ', ' + result.content}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={styles.result(theme, disabled)}
    >
      <View style={styles.resultContent}>
        <Label muted style={styles.date}>
          {date}
          {time}
        </Label>
        <Text numberOfLines={3} style={styles.content(theme)}>
          {result.content}
        </Text>
      </View>
      <Feather name="chevron-right" size={20} color={theme.muted} />
    </Pressable>
  );
}

// 검색어 유무에 맞는 빈 화면 안내 표시.
function SearchEmpty({ hasQuery, searching }: { hasQuery: boolean; searching: boolean }) {
  const theme = useTheme();
  const message = hasQuery ? '검색 결과가 없어요.' : '휴지통의 메모도 검색할 수 있어요.';

  return (
    <View style={styles.empty}>
      <Text accessibilityLiveRegion="polite" style={styles.emptyLabel(theme)}>
        {searching ? '검색 중…' : message}
      </Text>
    </View>
  );
}

// 검색 결과 종류에 맞게 접근성 이름 구성.
function resultLabel(result: SearchResult) {
  const isSeries = result.kind === 'recurring';
  const isMemo = result.kind === 'memo';
  const isTrash = result.kind === 'trash';

  if (isSeries) {
    return '반복 · ' + result.date + ' ~ ' + (result.endDate ?? '종료일 없음');
  }
  if (isMemo) {
    return '메모 · ' + result.date;
  }
  if (isTrash) {
    return '휴지통 · ' + result.date;
  }

  return result.date;
}
