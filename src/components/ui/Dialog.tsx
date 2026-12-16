import Feather from '@expo/vector-icons/Feather';
import { useRef, type ComponentRef, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useInlineKeyboard } from '../../hooks/useInlineKeyboard';
import { useKeyboardVisible } from '../../hooks/useKeyboardVisible';
import { InputFocusContext } from './InputFocusContext';
import * as styles from './Dialog.styles';
import { ToastHost } from './ToastHost';
import { DialogTextContext, Label } from './Label';
import { useTheme } from './theme';

// 대화상자 오버레이와 닫기 동작 구성.
export function Dialog({
  title,
  headerNotice,
  titleSize,
  children,
  footer,
  onClose,
  showHeader = true,
  compactHeader = true,
  dismissOnPress = false,
  height,
  maxWidth,
  paddingVertical,
  contentGap,
  scrollable = true,
  showsScrollIndicator = true,
}: {
  title: string;
  headerNotice?: ReactNode;
  titleSize?: number;
  children: ReactNode;
  footer?: ReactNode;
  onClose(): void;
  showHeader?: boolean;
  compactHeader?: boolean;
  dismissOnPress?: boolean;
  height?: number;
  maxWidth?: number;
  paddingVertical?: number;
  contentGap?: number;
  scrollable?: boolean;
  showsScrollIndicator?: boolean;
}) {
  const theme = useTheme();
  const Surface = dismissOnPress ? Pressable : View;
  const keyboardVisible = useKeyboardVisible();

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <SafeAreaProvider>
        <KeyboardAvoidingView behavior="padding" style={styles.dialogKeyboardAvoidingViewStyle}>
          <SafeAreaView
            edges={keyboardVisible ? ['top', 'left', 'right'] : undefined}
            style={styles.dialogSafeAreaViewStyle(theme, keyboardVisible)}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="모달 닫기"
              onPress={onClose}
              style={styles.dialogPressableStyle}
            />
            <Surface
              accessibilityViewIsModal
              accessible={false}
              onPress={dismissOnPress ? onClose : undefined}
              style={styles.dialogViewStyle(
                theme,
                height,
                maxWidth,
                paddingVertical,
                contentGap,
                keyboardVisible,
              )}
            >
              <DialogTextContext.Provider value={true}>
                <DialogHeading
                  title={title}
                  notice={headerNotice}
                  titleSize={titleSize}
                  visible={showHeader}
                  showClose={!dismissOnPress}
                  compact={compactHeader}
                  onClose={onClose}
                />
                <DialogBody scrollable={scrollable} showsScrollIndicator={showsScrollIndicator}>
                  {children}
                </DialogBody>
                {footer ? <View style={styles.dialogFooter}>{footer}</View> : null}
              </DialogTextContext.Provider>
            </Surface>
            <ToastHost />
          </SafeAreaView>
        </KeyboardAvoidingView>
      </SafeAreaProvider>
    </Modal>
  );
}

// 대화상자 제목과 닫기 버튼 표시.
function DialogHeading({
  title,
  notice,
  titleSize,
  visible,
  showClose,
  compact,
  onClose,
}: {
  title: string;
  notice?: ReactNode;
  titleSize?: number;
  visible: boolean;
  showClose: boolean;
  compact: boolean;
  onClose(): void;
}) {
  const theme = useTheme();

  if (!visible) {
    return null;
  }

  return (
    <View style={styles.headingRow(showClose)}>
      <View style={styles.dialogHeadingContent}>
        <Label style={styles.dialogHeadingLabelStyle(titleSize)}>{title}</Label>
        {notice}
      </View>
      {showClose ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="닫기"
          onPress={onClose}
          style={styles.dialogHeadingCloseStyle(compact)}
        >
          <Feather name="x" size={20} color={theme.accent} />
        </Pressable>
      ) : null}
    </View>
  );
}

// 스크롤 여부에 따라 본문 배치.
function DialogBody({
  children,
  scrollable,
  showsScrollIndicator,
}: {
  children: ReactNode;
  scrollable: boolean;
  showsScrollIndicator: boolean;
}) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const keyboard = useInlineKeyboard(scrollRef);
  const body = scrollable ? (
    <ScrollView
      ref={scrollRef}
      showsVerticalScrollIndicator={showsScrollIndicator}
      style={styles.dialogScrollViewStyle}
      onLayout={keyboard.scheduleReveal}
      onContentSizeChange={keyboard.scheduleReveal}
      onScroll={keyboard.handleKeyboardScroll}
      scrollEventThrottle={16}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      nestedScrollEnabled
      contentContainerStyle={styles.dialogScrollViewContentContainerStyle}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={styles.fixedBody}>{children}</View>
  );

  return (
    <InputFocusContext.Provider value={keyboard.handleInputFocus}>
      {body}
    </InputFocusContext.Provider>
  );
}
