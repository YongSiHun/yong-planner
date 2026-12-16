import { create } from 'zustand';

export interface DialogAction {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?(): void;
}
export interface DialogRequest {
  title: string;
  message: string;
  actions: DialogAction[];
  highlightDelete?: boolean;
  dismissOnPress?: boolean;
}

export const useDialogStore = create<{ request: DialogRequest | null }>(() => ({ request: null }));
