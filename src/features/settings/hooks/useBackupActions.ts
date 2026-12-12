import {
  choosePlannerBackup,
  restorePlannerBackup,
  backupAllPlannerData,
} from '../controllers/backup';

const actions = {
  backup: backupAllPlannerData,
  choose: choosePlannerBackup,
  restore: restorePlannerBackup,
};

// 설정 화면의 파일 선택·백업·복원 명령 노출.
export function useBackupActions() {
  return actions;
}
