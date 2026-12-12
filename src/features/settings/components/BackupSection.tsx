import {
  buttonLabelSize,
  section,
  heading,
  filledButton,
  headingRow,
} from '../../../components/ui/settings.styles';
import Feather from '@expo/vector-icons/Feather';
import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Button, Label, design, useTheme } from '../../../components/ui';
import { Dialog } from '../../../components/ui/Dialog';
import * as styles from './BackupSettings.styles';

type BackupSectionProps = {
  disabled: boolean;
  title: string;
  helpTitle: string;
  restoreLabel: string;
  backupLabel: string;
  description: string;
  onRestore(): void;
  onBackup(): void;
  children: ReactNode;
};

// 백업 섹션과 실행 상태 표시.
export function BackupSection({
  disabled,
  title,
  helpTitle,
  restoreLabel,
  backupLabel,
  description,
  onRestore,
  onBackup,
  children,
}: BackupSectionProps) {
  const theme = useTheme();
  const [guideOpen, setGuideOpen] = useState(false);

  return (
    <View style={section}>
      <View style={headingRow}>
        <Label style={heading}>{title}</Label>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={helpTitle}
          style={styles.helpButton(theme)}
          onPress={() => setGuideOpen(true)}
        >
          <Feather name="help-circle" size={18} color={theme.accent} />
        </Pressable>
      </View>
      <Button
        labelSize={buttonLabelSize}
        title={restoreLabel}
        style={filledButton(theme)}
        disabled={disabled}
        onPress={onRestore}
      />
      <Button
        labelSize={buttonLabelSize}
        title={backupLabel}
        style={filledButton(theme)}
        disabled={disabled}
        onPress={onBackup}
      />
      <Label muted>{description}</Label>
      {guideOpen ? (
        <Dialog
          titleSize={design.type.title}
          title={helpTitle}
          compactHeader
          onClose={() => setGuideOpen(false)}
        >
          {children}
        </Dialog>
      ) : null}
    </View>
  );
}
