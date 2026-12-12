// 허프먼 코드의 비트 순서 뒤집기.
function reversed(value: number, count: number) {
  let result = 0;

  for (let i = 0; i < count; i++) {
    result = (result << 1) | ((value >>> i) & 1);
  }

  return result;
}

export { reversed };

// 길이표로 정규 허프먼 코드를 구성.
export function codes(sizes: number[]) {
  const counts = new Array<number>(16).fill(0);
  const next = new Array<number>(16).fill(0);

  sizes.forEach((size) => {
    const hasCode = size > 0;

    if (hasCode) {
      counts[size] = counts[size]! + 1;
    }
  });
  for (let i = 1; i <= 15; i++) {
    next[i] = (next[i - 1]! + counts[i - 1]!) << 1;
    const oversubscribed = next[i]! + counts[i]! > 1 << i;

    if (oversubscribed) {
      throw new Error('잘못된 압축 코드입니다.');
    }
  }

  return sizes.map((size) => (size === 0 ? 0 : reversed(next[size]!++, size)));
}

export class Writer {
  private output = new Uint8Array(65536);
  private at = 0;
  private buffer = 0;
  private count = 0;

  // 지정 비트 수를 출력 바이트에 추가.
  bits(value: number, size: number) {
    this.buffer |= value << this.count;
    this.count += size;
    while (this.count >= 8) {
      this.write(this.buffer & 255);
      this.buffer >>>= 8;
      this.count -= 8;
    }
  }

  // 허프먼 기호를 코드의 비트로 기록.
  private write(value: number) {
    const full = this.at === this.output.length;

    if (full) {
      const expanded = new Uint8Array(this.output.length * 2);

      expanded.set(this.output);
      this.output = expanded;
    }
    this.output[this.at++] = value;
  }

  // 남은 비트를 기록하고 출력 배열 반환.
  finish() {
    const remaining = this.count > 0;

    if (remaining) {
      this.write(this.buffer & 255);
    }

    return this.output.slice(0, this.at);
  }
}

export class Reader {
  private bit = 0;

  // 압축 입력과 비트 읽기 위치 초기화.
  constructor(private input: Uint8Array) {}

  // 압축 입력에서 지정 비트 수 읽기.
  bits(size: number) {
    const truncated = this.bit + size > this.input.length * 8;

    if (truncated) {
      throw new Error('압축 파일이 잘렸습니다.');
    }
    let value = 0;

    for (let i = 0; i < size; i++) {
      value |= ((this.input[this.bit >>> 3]! >>> (this.bit & 7)) & 1) << i;
      this.bit++;
    }

    return value;
  }

  // 다음 바이트 경계로 읽기 위치 이동.
  align() {
    this.bit = Math.ceil(this.bit / 8) * 8;
  }
}

export type Tree = Map<number, number>;

// 코드 길이 배열을 허프먼 탐색 트리로 변환.
export function tree(sizes: number[]): Tree {
  const values = codes(sizes);
  const result: Tree = new Map();

  sizes.forEach((size, symbol) => {
    const hasCode = size > 0;

    if (hasCode) {
      result.set((1 << size) | values[symbol]!, symbol);
    }
  });

  return result;
}

// 압축 비트를 따라 다음 허프먼 기호 읽기.
export function symbol(reader: Reader, table: Tree): number {
  let value = 0;

  for (let size = 1; size <= 15; size++) {
    value |= reader.bits(1) << (size - 1);
    const result = table.get((1 << size) | value);
    const found = result !== undefined;

    if (found) {
      return result;
    }
  }
  throw new Error('잘못된 압축 코드입니다.');
}
