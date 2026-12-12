const messages = {
  selection: '파일을 선택하지 못했어요. 백업을 기기에 내려받은 뒤 다시 선택해 주세요.',
  read: '파일을 읽을 수 없어요. 다운로드 폴더나 파일 앱으로 백업을 옮긴 뒤 다시 선택해 주세요.',
  format: '백업을 열 수 없어요. 이 앱에서 내보낸 JSON 또는 전체 백업 ZIP인지 확인해 주세요.',
  size: '백업 데이터는 압축을 풀었을 때 50MB 이하여야 해요.',
};

export class BackupRestoreError extends Error {
  // 복원 단계별 오류 코드 보존.
  constructor(reason: keyof typeof messages) {
    super(messages[reason]);
    this.name = 'BackupRestoreError';
  }
}

// 복원 오류 유형을 사용자용 메시지로 변환.
export function restoreErrorMessage(error: unknown): string {
  const knownError = error instanceof BackupRestoreError;

  if (knownError) {
    return error.message;
  }

  return '백업을 복원하지 못했어요. 잠시 후 다시 시도해 주세요.';
}
