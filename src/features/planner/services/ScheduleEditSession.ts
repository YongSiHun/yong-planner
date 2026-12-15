import { normalizeScheduleLineEndings } from '../../../services/schedule';
import { dailyNoteLengthError } from './noteText';
import { initialScheduleEdit, scheduleEditorValue } from './noteEditor';
import { parseScheduleTimePrefix } from './time';

export interface EditorEntry {
  readonly key: number;
  readonly content: string;
  readonly important: boolean;
  readonly alarm: boolean;
}

export interface EditorSnapshot {
  readonly entries: readonly EditorEntry[];
  readonly active: number;
  readonly session: number;
  readonly text: string;
}

export interface ScheduleEditOptions {
  note: string;
  noteTimes?: readonly (string | null)[];
  noteImportant?: readonly boolean[];
  noteAlarms?: readonly boolean[];
  initialIndex?: number;
  initialSlot?: number;
}

export type EditorChange = { text: string; split: boolean } | { error: string } | null;

// Domain state machine. Native typing updates only the active draft, not the chip snapshot.
export class ScheduleEditSession {
  private snapshot: EditorSnapshot;
  private draft: string;
  private eventCount = -1;
  private committedPrefix = '';
  private nextKey = 0;

  // 처음 선택된 일정과 편집 항목의 안정된 키 구성.
  constructor(options: ScheduleEditOptions) {
    const initial = initialScheduleEdit(
      options.note,
      options.noteTimes ?? [],
      options.initialIndex,
      options.initialSlot,
    );
    const inserted = initial.inserting;
    const entries = initial.parts.map((content, index) => {
      const placeholder = inserted && index === initial.active;
      const original = index - Number(inserted && index > initial.active);

      return this.entry(
        content,
        !placeholder && Boolean(options.noteImportant?.[original]),
        !placeholder && Boolean(options.noteAlarms?.[original]),
      );
    });

    this.snapshot = { entries, active: initial.active, session: 0, text: initial.text };
    this.draft = initial.text;
  }

  // 현재 칩 목록과 활성 입력 세션 반환.
  view(): EditorSnapshot {
    return this.snapshot;
  }

  // 네이티브 입력에서 검증된 최신 초안 반환.
  text(): string {
    return this.draft;
  }

  // 이벤트가 현재 편집 세션에 속하는지 확인.
  isCurrent(session: number): boolean {
    return session === this.snapshot.session;
  }

  // 활성 초안을 포함한 날짜 일정 문자열 생성.
  serialize(): string {
    return this.snapshot.entries
      .map((entry, index) => (index === this.snapshot.active ? this.draft : entry.content))
      .join(',');
  }

  // 분할 후 수신되는 이전 네이티브 접두사 해제.
  releaseNativePrefix() {
    this.committedPrefix = '';
  }

  // 입력 이벤트 순서와 길이를 검증하고 분할 여부 결정.
  change(nativeText: string, count: number, session: number): EditorChange {
    const stale = !this.isCurrent(session) || count <= this.eventCount;

    if (stale) {
      return null;
    }
    this.eventCount = count;
    const native = normalizeScheduleLineEndings(nativeText);
    const text = this.activeNativeText(native);
    const split = text.includes(',');
    const value = scheduleEditorValue(text, split);
    const error = dailyNoteLengthError(value);

    if (error) {
      return { error };
    }
    if (split) {
      this.committedPrefix = native.slice(0, native.lastIndexOf(',') + 1);
      this.split(value.split(','));

      return { text: this.draft, split: true };
    }
    this.draft = text;

    return { text, split: false };
  }

  // 지정한 칩을 활성화하거나 편집 위치에 새 칩 추가.
  activate(target: number, insert = false): boolean {
    const same = !insert && target === this.snapshot.active;

    if (same) {
      return false;
    }
    const { entries, active } = this.snapshot;
    const next = [...entries];
    const committed = this.commit(entries[active]!, this.draft.trim());
    const empty = committed.content.length === 0;

    replaceActive(next, active, committed, empty);
    target -= Number(empty && target > active);
    target = Math.max(0, Math.min(target, next.length));

    if (insert) {
      next.splice(target, 0, this.entry(''));
    }
    this.eventCount = -1;
    this.committedPrefix = '';
    this.transition(next, target, this.snapshot.session + 1);

    return true;
  }

  // Events queued before a native text reset may still include the committed chips.
  private activeNativeText(native: string): string {
    const pending = this.committedPrefix.length > 0 && native.startsWith(this.committedPrefix);

    if (pending) {
      return native.slice(this.committedPrefix.length).replace(/^[ \t]*/, '');
    }
    this.committedPrefix = '';

    return native;
  }

  // 쉼표로 확정된 칩과 남은 입력 항목 구성.
  private split(parts: string[]) {
    const { entries, active } = this.snapshot;
    const source = entries[active]!;
    const last = parts.length - 1;
    const meaningful = parts.filter((part, index) => index === last || part.trim().length > 0);
    const replacements = meaningful.map((part, index) =>
      index === 0 ? this.commit(source, part) : this.entry(part),
    );
    const next = [...entries.slice(0, active), ...replacements, ...entries.slice(active + 1)];

    this.transition(next, active + replacements.length - 1);
  }

  // 새 편집 항목 참조와 활성 입력으로 스냅샷 전환.
  private transition(
    entries: readonly EditorEntry[],
    active: number,
    session = this.snapshot.session,
  ) {
    this.draft = entries[active]?.content ?? '';
    this.snapshot = { entries, active, session, text: this.draft };
  }

  // 편집 항목을 확정하고 알람 시간의 일치 여부 반영.
  private commit(entry: EditorEntry, content: string): EditorEntry {
    const unchanged = entry.content === content;

    if (unchanged) {
      return entry;
    }
    const alarm =
      entry.alarm &&
      parseScheduleTimePrefix(entry.content).time === parseScheduleTimePrefix(content).time;

    return { ...entry, content, alarm };
  }

  // 새 편집 칩에 고유 키와 표시 속성 부여.
  private entry(content: string, important = false, alarm = false): EditorEntry {
    return { key: this.nextKey++, content, important, alarm };
  }
}

function replaceActive(entries: EditorEntry[], active: number, entry: EditorEntry, empty: boolean) {
  if (empty) {
    entries.splice(active, 1);

    return;
  }
  entries[active] = entry;
}
