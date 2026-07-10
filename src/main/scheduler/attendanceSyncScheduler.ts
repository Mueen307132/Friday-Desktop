import { syncAttendanceMethod } from '../Database/helper/sync.helper';

const schedule = require('node-schedule');
// const axios = require('axios');

const attendanceSyncScheduler = () => {
  const rule = new schedule.RecurrenceRule();
  rule.minute = new schedule.Range(0, 59, 1);
  schedule.scheduleJob(rule, async () => {
    syncAttendanceMethod();
  });
};

export default attendanceSyncScheduler;
