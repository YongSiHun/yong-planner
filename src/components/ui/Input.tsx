import { useContext, useRef, useState, type ComponentRef } from 'react';
import { TextInput, type TextInputProps } from 'react-native';
import { DialogTextContext } from './Label';
import { InputFocusContext } from './InputFocusContext';
import * as styles from './Input.styles';
import { useTheme } from './theme';
import { design } from './tokens';

// 공통 입력 스타일과 포커스 보고를 연결.
export function Input({
  onInputFocus,
  shape,
  ...props
}: TextInputProps & {
  shape?: 'pill';
  onInputFocus?(input: ComponentRef<typeof TextInput> | null): void;
}) {
  const theme = useTheme();
  const inDialog = useContext(DialogTextContext);
  const minHeight = shape === 'pill' ? styles.pillMinHeight : design.controlHeight;
  const [contentHeight, setContentHeight] = useState<number>(minHeight);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const reportFocus = useContext(InputFocusContext);

  return (
    <TextInput
      {...props}
      ref={input}
      onFocus={(event) => {
        reportFocus?.(input.current);
        onInputFocus?.(input.current);
        props.onFocus?.(event);
      }}
      onBlur={(event) => {
        reportFocus?.(null);
        onInputFocus?.(null);
        props.onBlur?.(event);
      }}
      underlineColorAndroid={props.underlineColorAndroid ?? 'transparent'}
      selectionColor={theme.accent}
      cursorColor={theme.accent}
      placeholderTextColor={styles.placeholderColor(theme, inDialog)}
      scrollEnabled={props.multiline ? false : props.scrollEnabled}
      onContentSizeChange={(event) => {
        const isMultiline = Boolean(props.multiline);

        if (isMultiline) {
          setContentHeight(Math.max(minHeight, event.nativeEvent.contentSize.height));
        }
        props.onContentSizeChange?.(event);
      }}
      style={styles.input(theme, props.multiline, contentHeight, shape, props.style, inDialog)}
    />
  );
}
