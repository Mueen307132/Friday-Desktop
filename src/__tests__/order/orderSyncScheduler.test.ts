/**
 * Order sync scheduler: verifies jobs register and invoke sync helpers with expected payloads.
 */
import { syncOrdersMethod } from '../../main/Database/helper/sync.helper';
import {
  orderSyncScheduler,
  refundOrderSyncScheduler,
} from '../../main/scheduler/orderSyncScheduler';

jest.mock('../../main/Database/helper/sync.helper', () => ({
  syncOrdersMethod: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('node-schedule', () => {
  const RecurrenceRule = jest
    .fn()
    .mockImplementation(function RecurrenceRule(this: { minute?: unknown }) {
      this.minute = undefined;
    });
  const Range = jest
    .fn()
    .mockImplementation((start: number, end: number, step: number) => ({
      start,
      end,
      step,
    }));
  return {
    scheduleJob: jest.fn(),
    RecurrenceRule,
    Range,
  };
});

import { scheduleJob } from 'node-schedule';

const scheduleJobMock = scheduleJob as jest.MockedFunction<typeof scheduleJob>;

describe('orderSyncScheduler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('registers a recurring job and syncs non-refunded orders (single batch)', async () => {
    orderSyncScheduler();

    expect(scheduleJobMock).toHaveBeenCalledTimes(1);
    const [, callback] = scheduleJobMock.mock.calls[0];
    expect(typeof callback).toBe('function');

    await callback();

    expect(syncOrdersMethod).toHaveBeenCalledWith({
      type: 'single',
      isRefunded: false,
    });
  });

  it('registers refund sync with isRefunded true', async () => {
    refundOrderSyncScheduler();

    expect(scheduleJobMock).toHaveBeenCalledTimes(1);
    const [, callback] = scheduleJobMock.mock.calls[0];
    await callback();

    expect(syncOrdersMethod).toHaveBeenCalledWith({
      type: 'single',
      isRefunded: true,
    });
  });
});
