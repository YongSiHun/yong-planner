import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, FileMode, Paths } from 'expo-file-system';
import { parseBackupBytes, type PlannerBackup } from '../../services/backup';
import { BackupRestoreError } from '../../services/backup/errors';
import { MAX_ZIP_BACKUP_BYTES } from '../../services/backup/limits';

// 선택 파일을 읽어 백업 종류와 내용을 검증.
export async function chooseBackup(): Promise<PlannerBackup | null> {
  const result = await pickBackup();
  const cancelled = result.canceled;

  if (cancelled) {
    return null;
  }
  const [asset] = result.assets;
  const valid = asset !== undefined && result.assets.length === 1;

  try {
    if (!valid) {
      throw new BackupRestoreError('selection');
    }
    const bytes = await readBackupFile(asset);

    return parseBackupBytes(bytes);
  } finally {
    result.assets.forEach(({ uri }) => removePickerCopy(uri));
  }
}

// 기기 파일 선택기를 열고 실패를 분류.
async function pickBackup() {
  try {
    // Some providers report backup files as plain text or generic binary.
    return await DocumentPicker.getDocumentAsync({
      type: '*/*',
      multiple: false,
      copyToCacheDirectory: false,
    });
  } catch {
    throw new BackupRestoreError('selection');
  }
}

// 백업 크기와 파일 읽기 오류 검사.
async function readBackupFile(asset: DocumentPicker.DocumentPickerAsset) {
  try {
    const file = new File(asset.uri);
    const tooLarge = Math.max(asset.size ?? 0, file.size) > MAX_ZIP_BACKUP_BYTES;

    if (tooLarge) {
      throw new BackupRestoreError('size');
    }

    return await readBounded(file);
  } catch (error) {
    const known = error instanceof BackupRestoreError;

    throw known ? error : new BackupRestoreError('read');
  }
}

// 제한을 초과하는지 확인하며 파일을 읽음.
async function readBounded(file: File) {
  const handle = file.open(FileMode.ReadOnly);

  try {
    // Read one extra byte so a missing or inaccurate size cannot bypass the limit.
    return await handle.readBytes(MAX_ZIP_BACKUP_BYTES + 1);
  } finally {
    handle.close();
  }
}

// 앱이 만든 파일 선택기 캐시 사본 정리.
function removePickerCopy(uri: string) {
  try {
    const file = new File(uri);
    const pickerDirectory = new Directory(Paths.cache, 'DocumentPicker');
    const isPickerCopy = file.parentDirectory.uri === pickerDirectory.uri;

    if (isPickerCopy) {
      file.delete();
    }
  } catch {
    // A provider's original file must stay in place even when cache cleanup fails.
  }
}
