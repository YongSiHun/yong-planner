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

export function dropTarget(
  bounds: ReadonlyMap<number, ChipBounds>,
  x: number,
  y: number,
): ChipDropTarget | null {
  let nearest: ChipDropTarget | null = null;
  let distance = Infinity;

  bounds.forEach((box, index) => {
    const dx = Math.max(box.x - x, 0, x - box.x - box.width);
    const dy = Math.max(box.y - y, 0, y - box.y - box.height);
    const next = dx * dx + dy * dy;
    const isNearer = next < distance;

    if (!isNearer) {
      return;
    }
    distance = next;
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

  constructor(private rows: ReadonlyMap<string, { y: number; height: number }>) {}

  register(date: string, boxes: ReadonlyMap<number, ChipBounds>, count: number) {
    this.chips.set(date, { boxes, count });

    return () => {
      this.chips.delete(date);
    };
  }

  resolve(source: string, x: number, y: number, rowPadding: number) {
    const origin = this.rows.get(source);

    if (!origin) {
      return null;
    }
    const absoluteY = origin.y + rowPadding + y;
    const match = [...this.rows].find(
      ([, row]) => absoluteY >= row.y && absoluteY < row.y + row.height,
    );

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
