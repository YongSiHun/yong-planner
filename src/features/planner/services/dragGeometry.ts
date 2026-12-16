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
  const search = new ChipBoundarySearch(x, y);

  for (const [index, box] of bounds) {
    const hit = search.visit(index, box);

    if (hit) {
      break;
    }
  }

  return search.result();
}

// 드래그와 빈 공간 터치 모두 중간 좌표 맵 없이 보이는 칩만 검사.
export class ChipBoundarySearch {
  private nearest?: ChipBounds;
  private index = 0;
  private vertical = Infinity;
  private horizontal = Infinity;

  constructor(
    private x: number,
    private y: number,
  ) {}

  visit(index: number, box: ChipBounds) {
    const { x, y } = this;
    const dx = Math.max(box.x - x, 0, x - box.x - box.width);
    const dy = Math.max(box.y - y, 0, y - box.y - box.height);
    const nearer = dy < this.vertical || (dy === this.vertical && dx < this.horizontal);

    if (nearer) {
      this.vertical = dy;
      this.horizontal = dx;
      this.nearest = box;
      this.index = index;
    }

    return dx === 0 && dy === 0;
  }

  result() {
    return this.nearest ? boundaryAt(this.nearest, this.index, this.x) : null;
  }
}

function boundaryAt(box: ChipBounds, index: number, x: number) {
  const after = x >= box.x + box.width / 2;

  return {
    boundary: index + Number(after),
    x: box.x + (after ? box.width + 3 : -3),
    y: box.y,
    height: box.height,
  };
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

  leadingBoundary(date: string, y: number) {
    const chips = this.chips.get(date);

    return chips ? (dropTarget(chips.boxes, -1, y)?.boundary ?? 0) : 0;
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
