import { synLogs } from '../../main/Database/helper/sync.helper';

const schedule = require('node-schedule');

export const logsSyncScheduler = () => {
  const rule = new schedule.RecurrenceRule();
  rule.minute = new schedule.Range(0, 59, 1);
  schedule.scheduleJob(rule, async () => {
    synLogs();
  });
};
