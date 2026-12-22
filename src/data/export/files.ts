import * as Clipboard from 'expo-clipboard';
import { randomUUID } from 'expo-crypto';
import { Directory, File, FileMode, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { PlannerData } from '../../features/planner/types';
import { createBackup, createFullBackup } from '../../services/backup';
import { monthTxt } from '../../services/export';
import type { ExportFormat, ExportProgress } from '../../services/export/types';
import { createHolidayService } from '../../services/holiday';

type MonthExporter = (
  data: PlannerData,
  month: string,
  progress?: ExportProgress,
) => Promise<unknown>;

const monthExporters = {
  // 월 데이터를 복원 가능한 JSON으로 직렬화.
  json: async (data, month, progress) =>
    shareFile(
      'yongplanner-' + month.slice(0, 7) + '.json',
      createBackup(data, month),
      'application/json',
      progress,
    ),
  clipboard: copyMonthText,
} satisfies Record<ExportFormat, MonthExporter>;

// 월 일정 텍스트를 클립보드에 복사.
async function copyMonthText(data: PlannerData, month: string) {
  const holidays = createHolidayService(data.holidayOverrides);
  const copied = await Clipboard.setStringAsync(monthTxt(data, month, holidays));

  if (!copied) {
    throw new Error('일정을 복사하지 못했어요. 다시 시도해 주세요.');
  }
}

const fileTypes = {
  'application/json': 'public.json',
  'application/zip': 'public.zip-archive',
};

type SharedMimeType = keyof typeof fileTypes;

const SHARE_CACHE_AGE = 24 * 60 * 60 * 1000;

// 내보낸 파일을 기기 공유 시트에 전달.
export async function shareFile(
  name: string,
  content: string | Uint8Array,
  mimeType: SharedMimeType,
  progress?: ExportProgress,
): Promise<void> {
  const validName = /^[A-Za-z0-9][A-Za-z0-9._-]{0,199}$/.test(name);

  if (!validName) {
    throw new Error('공유 파일 이름을 확인해 주세요.');
  }
  const canShare = await Sharing.isAvailableAsync();

  if (!canShare) {
    throw new Error('이 기기에서는 파일을 공유할 수 없어요.');
  }
  const directory = createShareDirectory();
  const file = new File(directory, name);

  try {
    file.create();
    await writeBackup(file, content, progress);
    progress?.('share', 100);
    await Sharing.shareAsync(file.uri, { mimeType, UTI: fileTypes[mimeType] });
  } catch (error) {
    removeShareDirectory(directory);
    throw new Error('백업 파일을 공유하지 못했어요. 다시 시도해 주세요.', { cause: error });
  }
}

const CHUNK_SIZE = 256 * 1024;

async function writeBackup(file: File, content: string | Uint8Array, progress?: ExportProgress) {
  const bytes = typeof content === 'string' ? new TextEncoder().encode(content) : content;
  const handle = file.open(FileMode.WriteOnly);

  try {
    progress?.('write', 0);
    for (let offset = 0; offset < bytes.length; offset += CHUNK_SIZE) {
      const end = Math.min(bytes.length, offset + CHUNK_SIZE);

      await handle.writeBytes(bytes.slice(offset, end));
      progress?.('write', Math.floor((100 * end) / bytes.length));
    }
  } finally {
    handle.close();
  }
  const incomplete = file.size !== bytes.length;

  if (incomplete) {
    throw new Error('백업 파일 크기가 일치하지 않습니다.');
  }
}

// 공유 작업별 임시 디렉터리 생성.
function createShareDirectory() {
  const root = new Directory(Paths.cache, 'planner-shares');
  const now = Date.now();

  root.create({ idempotent: true, intermediates: true });
  // A share target can retain its URI after the Android chooser closes.
  pruneOldShares(root, now);
  const directory = new Directory(root, now + '-' + randomUUID());

  directory.create();

  return directory;
}

// 오래된 공유 디렉터리 정리.
function pruneOldShares(root: Directory, now: number) {
  for (const entry of root.list()) {
    const start = /^(\d+)-[a-f0-9-]{36}$/i.exec(entry.name)?.[1];
    const expired = entry instanceof Directory && now - Number(start) >= SHARE_CACHE_AGE;

    if (expired) {
      removeShareDirectory(entry);
    }
  }
}

// 지정한 임시 공유 디렉터리 정리.
function removeShareDirectory(directory: Directory) {
  try {
    directory.delete();
  } catch {
    // Cleanup is best effort and must preserve the original share error.
  }
}

// 요청 형식으로 월 일정 내보내기.
export async function exportMonth(
  data: PlannerData,
  month: string,
  format: ExportFormat,
  progress?: ExportProgress,
): Promise<void> {
  await monthExporters[format](data, month, progress);
}

// 전체 백업을 ZIP으로 공유.
export async function exportFullBackup(
  data: PlannerData,
  progress?: ExportProgress,
): Promise<void> {
  const zip = await createFullBackup(data, (percent) => progress?.('compress', percent));

  await shareFile('yongplanner-backup.zip', zip, 'application/zip', progress);
}
