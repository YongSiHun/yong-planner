// RFC 1951 fixed-Huffman compression; the decoder also accepts dynamic/stored blocks.
import { lengths, lengthBits, distances, distanceBits, fixedLengths } from './deflateTables';
import { codes, reversed, Writer } from './huffman';
export { inflate } from './inflate';

const literalCodes = codes(fixedLengths);

// 길이·거리 배열에서 값에 맞는 코드 조회.
function rangeCode(value: number, bases: number[]) {
  let index = bases.length - 1;

  while (bases[index]! > value) {
    index--;
  }

  return index;
}

// DEFLATE 고정 허프먼 기호를 출력.
function emit(writer: Writer, value: number) {
  writer.bits(literalCodes[value]!, fixedLengths[value]!);
}

// 앞서 본 바이트와 현재 위치의 일치 길이 계산.
function matchLength(input: Uint8Array, at: number, previous: number): number {
  const unavailable = previous < 0 || at - previous > 32768;

  if (unavailable) {
    return 0;
  }
  const maximum = Math.min(258, input.length - at);
  let length = 0;

  while (length < maximum && input[previous + length] === input[at + length]) {
    length++;
  }

  return length;
}

// 반복 구간을 길이·거리 코드로 출력.
function emitMatch(writer: Writer, length: number, distance: number) {
  const lengthCode = rangeCode(length, lengths);
  const distanceCode = rangeCode(distance, distances);

  emit(writer, 257 + lengthCode);
  writer.bits(length - lengths[lengthCode]!, lengthBits[lengthCode]!);
  writer.bits(reversed(distanceCode, 5), 5);
  writer.bits(distance - distances[distanceCode]!, distanceBits[distanceCode]!);
}

// 리터럴 또는 일치 구간을 압축 스트림에 기록.
function token(input: Uint8Array, at: number, last: Int32Array, writer: Writer) {
  const key = ((input[at]! * 251 + (input[at + 1] ?? 0)) * 251 + (input[at + 2] ?? 0)) & 65535;
  const previous = last[key]!;
  const length = matchLength(input, at, previous);
  const literal = length < 3;

  last[key] = at;
  if (literal) {
    emit(writer, input[at]!);

    return at + 1;
  }
  emitMatch(writer, length, at - previous);

  return at + length;
}

// 입력 바이트를 DEFLATE 고정 코드로 압축.
export function* deflateSteps(input: Uint8Array) {
  const writer = new Writer();
  const last = new Int32Array(65536).fill(-1);

  writer.bits(3, 3);
  let at = 0;

  while (at < input.length) {
    const end = Math.min(input.length, at + 65536);

    at = compressRange(input, at, end, last, writer);
    yield at;
  }
  emit(writer, 256);

  return writer.finish();
}

function compressRange(
  input: Uint8Array,
  at: number,
  end: number,
  last: Int32Array,
  writer: Writer,
) {
  while (at < end) {
    at = token(input, at, last, writer);
  }

  return at;
}

export function deflate(input: Uint8Array): Uint8Array {
  const steps = deflateSteps(input);
  let step = steps.next();

  while (!step.done) {
    step = steps.next();
  }

  return step.value;
}
