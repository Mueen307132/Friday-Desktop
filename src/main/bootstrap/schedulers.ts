import attendanceSyncScheduler from '../scheduler/attendanceSyncScheduler';

import {
  orderSyncScheduler,
  refundOrderSyncScheduler,
} from '../scheduler/orderSyncScheduler';

import { logsSyncScheduler } from '../scheduler/logsSchedular';

export function initializeSchedulers() {
  // SCHEDULE EVENTS
  orderSyncScheduler();
  attendanceSyncScheduler();
  refundOrderSyncScheduler();
  logsSyncScheduler();
}
