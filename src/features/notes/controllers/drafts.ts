import { removeDraft, writeDraft } from '../../../database/repositories/drafts';
import type { MemoDraft } from '../services/memo';

export function checkpointMemo(id: string, draft: MemoDraft | null) {
  if (!draft) {
    discardMemoDraft(id);

    return;
  }
  writeDraft({
    kind: 'memo',
    memo: {
      id,
      title: draft.title.trim(),
      content: draft.body.trim(),
      updatedAt: new Date().toISOString(),
    },
  });
}

export function discardMemoDraft(id: string) {
  removeDraft('memo:' + id);
}
