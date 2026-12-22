import { pruneMemoTrash } from '../../features/notes/services/trash';
import type { PlannerData } from '../../features/planner/types';
import { fitsUtf8Limit } from '../../utils/utf8';
import { BackupRestoreError } from './errors';
import { MAX_BACKUP_BYTES, MAX_ZIP_BACKUP_BYTES } from './limits';
import { backupMonth, monthData, type PlannerBackup } from './month';
import { ensureValid, readRecord, readTimestamp, validateData } from './validation';
import { unzipJson, zipJsonAsync } from './zip';

export { mergeMonthBackup, type PlannerBackup } from './month';
export { validateData } from './validation';
export { MAX_BACKUP_BYTES } from './limits';

// JSON 백업 내용을 검증하고 종류를 판별.
export function parseBackup(json: string): PlannerBackup {
  ensureValid(fitsUtf8Limit(json, MAX_BACKUP_BYTES), '백업 파일은 50MB 이하여야 합니다.');

  return parseBackupJson(json);
}

// JSON 문자열을 백업 객체로 읽고 검증.
function parseBackupJson(json: string): PlannerBackup {
  const root = readRecord(JSON.parse(json));
  const version = root.version;
  const supported = typeof version === 'number' && [1, 2, 3, 4, 5, 6].includes(version);
  const monthly = version === 5;

  ensureValid(supported, '지원하지 않는 백업 버전입니다.');
  validateMetadata(root, monthly);
  readTimestamp(root.exportedAt);
  const data = pruneMemoTrash(validateData(root));

  const backup: PlannerBackup = monthly
    ? monthData(data, backupMonth(root.month))
    : addBackupKind(data, root.kind);

  return normalizeBackupAlarms(backup);
}

// 이전 백업에서 예약할 수 없는 알람만 해제하고 복원 안내에 반영.
function normalizeBackupAlarms(backup: PlannerBackup): PlannerBackup {
  const notesOnly = backup.kind === 'notes';

  if (notesOnly) {
    return backup;
  }
  const invalid = backup.dailyPlanItems.filter(
    (item) => item.alarm && (!item.time || !item.content.trim()),
  );

  invalid.forEach((item) => {
    delete item.alarm;
  });

  return invalid.length ? { ...backup, correctedAlarms: invalid.length } : backup;
}

// 백업 버전과 범위 메타데이터 검증.
function validateMetadata(root: Record<string, unknown>, monthly: boolean) {
  const kind = root.kind;
  const recognized = root.version === 6 && (kind === 'notes' || kind === 'full');

  ensureValid(kind === undefined || recognized, '지원하지 않는 백업 종류입니다.');
  ensureValid(monthly || root.month === undefined, '지원하지 않는 월별 백업 형식입니다.');
}

// 파싱한 백업에 복원 종류와 해당 월을 부여.
function addBackupKind(data: PlannerData, kind: unknown): PlannerBackup {
  const typed = kind === 'notes' || kind === 'full';

  return typed ? { ...data, kind } : data;
}

const ZIP_SIGNATURE = [0x50, 0x4b, 3, 4];

// 파일 바이트에서 JSON 또는 ZIP 백업 판별.
export function parseBackupBytes(bytes: Uint8Array): PlannerBackup {
  const zipped = ZIP_SIGNATURE.every((byte, index) => bytes[index] === byte);
  const limit = zipped ? MAX_ZIP_BACKUP_BYTES : MAX_BACKUP_BYTES;
  const tooLarge = bytes.byteLength > limit;

  if (tooLarge) {
    throw new BackupRestoreError('size');
  }
  try {
    return zipped
      ? readFullBackup(bytes)
      : parseBackupJson(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    throw new BackupRestoreError('format');
  }
}

// ZIP에서 전체 백업 데이터를 읽기.
function readFullBackup(bytes: Uint8Array): PlannerBackup {
  const backup = parseBackupJson(unzipJson(bytes));
  const entire = backup.month === undefined && backup.kind !== 'notes';

  ensureValid(entire, '전체 백업 ZIP 파일을 선택해 주세요.');

  return { ...backup, kind: 'full' };
}

// 플래너 스냅샷과 메타데이터로 백업 객체 생성.
function backupPayload(data: PlannerData, month?: string) {
  const monthly = month === undefined ? undefined : monthData(data, month);
  const validated = pruneMemoTrash(validateData(monthly ?? data));

  return {
    version: monthly ? 5 : 6,
    exportedAt: new Date().toISOString(),
    ...validated,
    ...(monthly ? { month: monthly.month } : {}),
  };
}

// 지정한 범위의 플래너 백업을 JSON으로 직렬화.
export function createBackup(data: PlannerData, month?: string): string {
  const json = JSON.stringify(backupPayload(data, month), null, 2);

  ensureValid(fitsUtf8Limit(json, MAX_BACKUP_BYTES), '백업 파일은 50MB 이하여야 합니다.');

  return json;
}

// 전체 플래너 백업을 ZIP 바이트로 패키징.
export function createFullBackup(
  data: PlannerData,
  progress: (percent: number) => void,
): Promise<Uint8Array> {
  // Sparse months stay sparse, and open-ended recurring rules are kept as rules.
  const months = [...new Set(data.dailyPlanItems.map((item) => item.date.slice(0, 7)))].sort();

  return zipJsonAsync(JSON.stringify({ ...backupPayload(data), kind: 'full', months }), progress);
}
