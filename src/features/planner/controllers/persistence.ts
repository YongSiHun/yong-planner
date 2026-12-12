import { pruneMemoTrash } from '../../notes/services/trash';
import { emptySelection, useNoteSelectionStore } from '../../../stores/noteSelection';
import { persistData, restoreData } from '../../../database/repositories/persist';
import { loadData } from '../../../database/repositories/planner';
import { validateData } from '../../../services/backup/validation';
import { usePlanner } from '../../../stores/planner';
import { type PlannerData } from '../types';
import { WriteQueue } from '../../../services/WriteQueue';

const queue = new WriteQueue();

let timer: ReturnType<typeof setTimeout> | undefined;
let draftTimer: ReturnType<typeof setTimeout> | undefined;
const pendingChanges = new Map<string, (data: PlannerData) => PlannerData>();

// Live editor drafts are consumed by finish, background flush, or the next planner command.
export function stagePlannerChange(
  key: string,
  change: (data: PlannerData) => PlannerData,
  timing: 'pause' | 'finish' = 'pause',
) {
  const state = usePlanner.getState();
  const unavailable = !state.ready || state.restoring;

  if (unavailable) {
    return;
  }
  pendingChanges.set(key, change);
  const waitForFinish = timing === 'finish';

  if (waitForFinish) {
    return;
  }
  clearTimeout(draftTimer);
  draftTimer = setTimeout(commitPlannerChanges, 250);
}

// 대기 중인 초안을 최신 스냅샷에 적용.
function applyPendingChanges(data: PlannerData): PlannerData {
  return [...pendingChanges.values()].reduce((current, change) => change(current), data);
}

// 대기 중인 편집을 플래너 상태에 반영.
export function commitPlannerChanges(): void {
  updatePlanner((data) => data);
}

let initializing: Promise<void> | undefined;

// 저장소에서 플래너 데이터를 한 번에 로드.
export const initializePlanner = () => {
  const isReady = usePlanner.getState().ready;

  if (isReady) {
    return Promise.resolve();
  }

  const pendingInitialization = initializing;
  const isInitializing = pendingInitialization !== undefined;

  if (isInitializing) {
    return pendingInitialization;
  }

  initializing = loadData()
    .then((data) => {
      usePlanner.setState({ data, ready: true, error: null });
    })
    .catch((error: unknown) => {
      usePlanner.setState({
        error: '데이터를 열지 못했어요. 앱이 최신 버전인지 확인한 뒤 다시 시도해 주세요.',
      });
      throw error;
    })
    .finally(() => {
      initializing = undefined;
    });

  return initializing;
};

// 변경을 상태에 반영하고 SQLite 저장을 예약.
export const updatePlanner = (change: (data: PlannerData) => PlannerData, immediate = false) => {
  const state = usePlanner.getState();
  const isUnavailable = !state.ready || state.restoring;

  if (isUnavailable) {
    return;
  }
  const data = change(applyPendingChanges(state.data));

  clearTimeout(draftTimer);
  pendingChanges.clear();
  const isUnchanged = data === state.data;

  if (isUnchanged) {
    return;
  }

  usePlanner.setState({ data, dirty: true, revision: usePlanner.getState().revision + 1 });
  clearTimeout(timer);
  if (immediate) {
    void flushPlanner().catch(() => {});

    return;
  }

  timer = setTimeout(() => {
    void flushPlanner().catch(() => {});
  }, 500);
};

// 저장 큐를 통해 최신 플래너 스냅샷을 확정.
export const flushPlanner = async () => {
  commitPlannerChanges();
  clearTimeout(timer);
  await queue.enqueue(async () => {
    const hasPendingChanges = usePlanner.getState().dirty;

    if (!hasPendingChanges) {
      return;
    }
    usePlanner.setState({ saving: true });
    try {
      // 날짜 이동 전 추가 입력까지 커밋.
      while (usePlanner.getState().dirty) {
        const snapshot = usePlanner.getState();

        await persistData(snapshot.data);
        commitPlannerChanges();
        usePlanner.setState({
          dirty: usePlanner.getState().revision !== snapshot.revision,
          error: null,
        });
      }
    } catch (error) {
      const message = '변경 사항을 저장하지 못했어요. 다시 저장해 주세요.';

      usePlanner.setState({ error: message });
      throw new Error(message, { cause: error });
    } finally {
      usePlanner.setState({ saving: false });
    }
  });
};

// 유효한 백업을 트랜잭션으로 복원하고 상태 동기화.
export const restorePlanner = async (input: unknown) => {
  const data = pruneMemoTrash(validateData(input));
  const isRestoring = usePlanner.getState().restoring;

  if (isRestoring) {
    throw new Error('이미 복원 중입니다.');
  }
  commitPlannerChanges();
  usePlanner.setState({ restoring: true });
  try {
    await flushPlanner();
    await queue.enqueue(async () => {
      await restoreData(data);
      usePlanner.setState({
        data,
        dirty: false,
        error: null,
        revision: usePlanner.getState().revision + 1,
      });
      useNoteSelectionStore.setState(emptySelection());
    });
  } finally {
    usePlanner.setState({ restoring: false });
  }
};
