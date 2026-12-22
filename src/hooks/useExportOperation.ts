import { useState } from 'react';
import type { ExportProgress } from '../services/export/types';
import { useAsyncOperation } from './useAsyncOperation';

const stages = { compress: '압축 중', write: '파일 저장 중' };

export function useExportOperation(unavailable = false) {
  const operation = useAsyncOperation(unavailable);
  const [progress, setProgress] = useState('');

  const update: ExportProgress = (stage, percent) => {
    setProgress(stage === 'share' ? '공유 중…' : stages[stage] + ' ' + percent + '%');
  };

  function runExport(action: (report: ExportProgress) => Promise<void>) {
    return operation.run(async () => {
      setProgress('내보내기 준비 중…');
      try {
        await new Promise((resolve) => setTimeout(resolve, 0));
        await action(update);
      } finally {
        setProgress('');
      }
    });
  }

  return { ...operation, progress, runExport };
}
