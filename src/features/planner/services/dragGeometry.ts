export interface ChipBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ChipDropTarget {
  boundary: number;
  x: number;
  y: number;
  height: number;
}

// 터치에 가장 가까운 줄과 칩의 삽입 경계 계산.
export function dropTarget(
  bounds: ReadonlyMap<number, ChipBounds>,
  x: number,
  y: number,
): ChipDropTarget | null {
  let nearest: ChipDropTarget | null = null;
  let verticalDistance = Infinity;
  let horizontalDistance = Infinity;

  bounds.forEach((box, index) => {
    const dx = Math.max(box.x - x, 0, x - box.x - box.width);
    const dy = Math.max(box.y - y, 0, y - box.y - box.height);
    const isNearer = dy < verticalDistance || (dy === verticalDistance && dx < horizontalDistance);

    if (!isNearer) {
      return;
    }
    verticalDistance = dy;
    horizontalDistance = dx;
    const after = x >= box.x + box.width / 2;

    nearest = {
      boundary: index + Number(after),
      x: box.x + (after ? box.width + 3 : -3),
      y: box.y,
      height: box.height,
    };
  });

  return nearest;
}

export type DatedDropTarget = ChipDropTarget & { date: string };

export class MonthDropLayout {
  private chips = new Map<string, { boxes: ReadonlyMap<number, ChipBounds>; count: number }>();

  // 월의 날짜 행 배치를 드롭 영역에 연결.
  constructor(private rows: ReadonlyMap<string, { y: number; height: number }>) {}

  // 날짜별 칩 배치를 등록하고 해제 함수 반환.
  register(date: string, boxes: ReadonlyMap<number, ChipBounds>, count: number) {
    this.chips.set(date, { boxes, count });

    return () => {
      this.chips.delete(date);
    };
  }

  // 입력 좌표가 속한 날짜와 삽입 경계를 계산.
  resolve(source: string, x: number, y: number, rowPadding: number) {
    const origin = this.rows.get(source);

    if (!origin) {
      return null;
    }
    const absoluteY = origin.y + rowPadding + y;
    const match = rowAt(this.rows, absoluteY);

    if (!match) {
      return null;
    }
    const [date, row] = match;
    const chips = this.chips.get(date);
    const ready = chips && chips.boxes.size === chips.count;

    if (!ready) {
      return null;
    }
    const delta = row.y - origin.y;
    const target = dropTarget(chips.boxes, x, y - delta) ?? {
      boundary: 0,
      x: 0,
      y: 0,
      height: row.height - 2 * rowPadding,
    };

    return { ...target, date, y: target.y + delta };
  }
}

// 월 전체 배열을 복사하지 않고 좌표가 속한 날짜를 찾음.
function rowAt(rows: ReadonlyMap<string, { y: number; height: number }>, y: number) {
  for (const entry of rows) {
    const [, row] = entry;
    const contains = y >= row.y && y < row.y + row.height;

    if (contains) {
      return entry;
    }
  }

  return null;
}
