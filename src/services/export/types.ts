export type ExportFormat = 'json' | 'clipboard';

export type ExportProgress = (stage: 'compress' | 'write' | 'share', percent: number) => void;
