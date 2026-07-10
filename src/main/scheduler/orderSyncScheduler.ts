import { syncOrdersMethod } from '../Database/helper/sync.helper';

const schedule = require('node-schedule');

export const orderSyncScheduler = () => {
  const rule = new schedule.RecurrenceRule();
  rule.minute = new schedule.Range(0, 59, 1);
  schedule.scheduleJob(rule, async () => {
    syncOrdersMethod({ type: 'single', isRefunded: false });
  });
};

export const refundOrderSyncScheduler = () => {
  const rule = new schedule.RecurrenceRule();
  rule.minute = new schedule.Range(0, 59, 1);
  schedule.scheduleJob(rule, async () => {
    syncOrdersMethod({ type: 'single', isRefunded: true });
  });
};
