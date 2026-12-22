import { deflate, deflateSteps, inflate } from './deflate';
import { MAX_BACKUP_BYTES, MAX_ZIP_BACKUP_BYTES } from './limits';
import { ensureValid } from './readers';

const encoder = new TextEncoder();
const filename = encoder.encode('yongplanner-backup.json');
const crcTable = Uint32Array.from({ length: 256 }, (_, index) => crcEntry(index));

// ZIP 체크섬의 CRC 테이블 항목 계산.
function crcEntry(value: number): number {
  let crc = value;

  for (let i = 0; i < 8; i++) {
    crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }

  return crc >>> 0;
}

// 데이터에서 CRC-32 체크섬 계산.
function checksum(input: Uint8Array, previous = 0) {
  let crc = previous ^ 0xffffffff;

  for (const byte of input) {
    crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255]!;
  }

  return (crc ^ 0xffffffff) >>> 0;
}

// JSON 한 개를 담는 ZIP 아카이브 작성.
function zipInput(json: string) {
  const input = encoder.encode(json);
  const validSize = input.length <= MAX_BACKUP_BYTES;

  ensureValid(validSize, '백업 파일은 압축 전 50MB 이하여야 합니다.');

  return input;
}

export function zipJson(json: string): Uint8Array {
  const input = zipInput(json);

  return archive(input, deflate(input), checksum(input));
}

// 같은 압축 스트림을 이어 쓰면서 UI가 갱신될 시간을 확보한다.
export async function zipJsonAsync(json: string, progress: (percent: number) => void) {
  progress(0);
  await new Promise((resolve) => setTimeout(resolve, 0));
  const input = zipInput(json);
  const steps = deflateSteps(input);
  let start = 0;
  let crc = 0;
  let step = steps.next();

  while (!step.done) {
    const end = step.value;

    crc = checksum(input.subarray(start, end), crc);
    start = end;
    progress(Math.floor((100 * end) / input.length));
    await new Promise((resolve) => setTimeout(resolve, 0));
    step = steps.next();
  }

  return archive(input, step.value, crc);
}

function archive(input: Uint8Array, deflated: Uint8Array, crc: number) {
  const smaller = deflated.length < input.length;
  const compressed = smaller ? deflated : input;
  const method = smaller ? 8 : 0;
  const localSize = 30 + filename.length + compressed.length;
  const centralSize = 46 + filename.length;
  const output = new Uint8Array(localSize + centralSize + 22);
  const view = new DataView(output.buffer);

  view.setUint32(0, 0x04034b50, true);
  view.setUint16(4, 20, true);
  view.setUint16(6, 0x800, true);
  view.setUint16(8, method, true);
  view.setUint16(12, 33, true);
  view.setUint32(14, crc, true);
  view.setUint32(18, compressed.length, true);
  view.setUint32(22, input.length, true);
  view.setUint16(26, filename.length, true);
  output.set(filename, 30);
  output.set(compressed, 30 + filename.length);
  view.setUint32(localSize, 0x02014b50, true);
  view.setUint16(localSize + 4, 20, true);
  output.set(output.subarray(4, 30), localSize + 6);
  output.set(filename, localSize + 46);
  const end = localSize + centralSize;

  view.setUint32(end, 0x06054b50, true);
  view.setUint16(end + 8, 1, true);
  view.setUint16(end + 10, 1, true);
  view.setUint32(end + 12, centralSize, true);
  view.setUint32(end + 16, localSize, true);

  return output;
}

// ZIP 중앙 목록의 종료 레코드 검색.
function endOfDirectory(view: DataView): number {
  const minimum = Math.max(0, view.byteLength - 65557);

  for (let at = view.byteLength - 22; at >= minimum; at--) {
    const matches =
      view.getUint32(at, true) === 0x06054b50 &&
      at + 22 + view.getUint16(at + 20, true) === view.byteLength;

    if (matches) {
      return at;
    }
  }
  throw new Error('올바른 ZIP 백업이 아닙니다.');
}

// ZIP의 단일 JSON 항목을 검증하고 압축 해제.
export function unzipJson(bytes: Uint8Array): string {
  const validSize = bytes.length >= 22 && bytes.length <= MAX_ZIP_BACKUP_BYTES;

  ensureValid(validSize, 'ZIP 백업의 크기가 올바르지 않습니다.');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const end = endOfDirectory(view);
  const singleFile =
    view.getUint16(end + 8, true) === 1 &&
    view.getUint16(end + 10, true) === 1 &&
    view.getUint32(end + 4, true) === 0;

  ensureValid(singleFile, '하나의 JSON 파일이 들어 있는 전체 ZIP 백업을 선택해 주세요.');
  const central = view.getUint32(end + 16, true);
  const validCentral = central + 46 <= end && view.getUint32(central, true) === 0x02014b50;

  ensureValid(validCentral, 'ZIP 백업의 목록이 올바르지 않습니다.');

  validateDirectory(view, central, end);

  return readEntry(bytes, view, central);
}

// 목록 정보를 읽고 해제한 파일의 길이와 CRC 검증.
function readEntry(bytes: Uint8Array, view: DataView, central: number): string {
  const flags = view.getUint16(central + 8, true);
  const method = view.getUint16(central + 10, true);
  const size = view.getUint32(central + 24, true);
  const packed = view.getUint32(central + 20, true);
  const local = view.getUint32(central + 42, true);
  const nameLength = view.getUint16(central + 28, true);
  const nameBytes = bytes.subarray(central + 46, central + 46 + nameLength);
  const name = new TextDecoder().decode(nameBytes);
  const valid = size <= MAX_BACKUP_BYTES && (flags & 1) === 0 && /\.json$/i.test(name);

  ensureValid(valid, '지원하지 않는 ZIP 백업이거나 압축 전 크기가 50MB를 초과합니다.');
  const crc = view.getUint32(central + 16, true);
  const content = readPayload(bytes, view, central, {
    local,
    packed,
    method,
    size,
    flags,
    crc,
    nameBytes,
  });
  const intact = content.length === size && checksum(content) === crc;

  ensureValid(intact, 'ZIP 백업이 손상되었습니다.');

  return new TextDecoder('utf-8', { fatal: true }).decode(content);
}

// 로컬 헤더와 목록을 대조한 뒤 파일 내용 읽기.
function readPayload(
  bytes: Uint8Array,
  view: DataView,
  central: number,
  {
    local,
    packed,
    method,
    size,
    flags,
    crc,
    nameBytes,
  }: {
    local: number;
    packed: number;
    method: number;
    size: number;
    flags: number;
    crc: number;
    nameBytes: Uint8Array;
  },
) {
  const validLocal = local + 30 <= central && view.getUint32(local, true) === 0x04034b50;

  ensureValid(validLocal, 'ZIP 백업의 파일 정보가 올바르지 않습니다.');
  const matchingHeader =
    view.getUint16(local + 6, true) === flags && view.getUint16(local + 8, true) === method;

  ensureValid(matchingHeader, 'ZIP 백업의 압축 정보가 일치하지 않습니다.');
  const nameLength = view.getUint16(local + 26, true);
  const nameStart = local + 30;
  const start = nameStart + nameLength + view.getUint16(local + 28, true);
  const validPayload = start + packed <= central && [0, 8].includes(method);

  ensureValid(validPayload, '지원하지 않는 ZIP 압축 형식입니다.');
  validateLocalMetadata(view, local, { flags, crc, packed, size });
  validateLocalName(bytes.subarray(nameStart, nameStart + nameLength), nameBytes);
  const payload = bytes.subarray(start, start + packed);
  const content = method === 8 ? inflate(payload, size) : payload;

  return content;
}

// 로컬 파일 이름과 중앙 목록의 이름을 대조.
function validateLocalName(local: Uint8Array, listed: Uint8Array) {
  const same =
    local.length === listed.length && local.every((byte, index) => byte === listed[index]);

  ensureValid(same, 'ZIP 백업의 파일 이름이 목록과 일치하지 않습니다.');
}

// 데이터 설명자를 사용하는 ZIP은 중앙 목록과 실제 CRC를 기준으로 검증.
function validateLocalMetadata(
  view: DataView,
  local: number,
  { flags, crc, packed, size }: { flags: number; crc: number; packed: number; size: number },
) {
  const usesDescriptor = (flags & 8) !== 0;

  if (usesDescriptor) {
    return;
  }
  const matches =
    view.getUint32(local + 14, true) === crc &&
    view.getUint32(local + 18, true) === packed &&
    view.getUint32(local + 22, true) === size;

  ensureValid(matches, 'ZIP 백업의 파일 크기 또는 체크섬이 목록과 일치하지 않습니다.');
}

// ZIP 중앙 목록의 길이와 경계 검증.
function validateDirectory(view: DataView, central: number, end: number) {
  const directorySize = view.getUint32(end + 12, true);
  const entryEnd =
    central +
    46 +
    view.getUint16(central + 28, true) +
    view.getUint16(central + 30, true) +
    view.getUint16(central + 32, true);
  const validDirectory = entryEnd === central + directorySize && entryEnd <= end;

  ensureValid(validDirectory, 'ZIP 백업의 목록 길이가 올바르지 않습니다.');
}
