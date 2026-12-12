export const MEMO_TITLE_MAX_LENGTH = 1000;
export const MEMO_MAX_LENGTH = 100000;

// 메모 제목과 본문의 길이 제한 확인.
export function memoLengthError(content: string, title = ''): string | null {
  const titleTooLong = title.length > MEMO_TITLE_MAX_LENGTH;

  if (titleTooLong) {
    return '메모 제목은 최대 1,000자까지 입력할 수 있어요.';
  }
  const tooLong = title.length + content.length > MEMO_MAX_LENGTH;

  if (tooLong) {
    return '메모 제목과 본문은 합쳐서 최대 100,000자까지 입력할 수 있어요.';
  }

  return null;
}

// 현재 메모 입력의 검증 오류 반환.
export function memoInputError(content: string, title = ''): string | null {
  const lengthError = memoLengthError(content, title);
  const empty = (title + content).trim().length === 0;

  return lengthError ?? (empty ? '메모 제목이나 본문을 입력해 주세요.' : null);
}

// 입력 제한에 가까운 경우 안내 문구 반환.
export function memoLimitNotice(content: string, title: string): string | null {
  const titleAtLimit = title.length === MEMO_TITLE_MAX_LENGTH;
  const totalAtLimit = title.length + content.length === MEMO_MAX_LENGTH;

  if (totalAtLimit) {
    return '제목과 본문 합계 100,000자에 도달했어요.';
  }

  return titleAtLimit ? '제목 최대 길이 1,000자에 도달했어요.' : null;
}
