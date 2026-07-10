import { ipcMain } from 'electron';
import CHANNELS from '../../utils/Channels';
import { TERMINAL_CONFIG } from '../../utils/types';
import startShift, {
  closeShift,
  updateOrderCode,
} from '../Database/Services/shift.service';

const initializeShiftEvents = () => {
  ipcMain.handle(
    CHANNELS.SHIFT_START,
    async (
      _event,
      data: {
        employeeId: string;
        openingBalance: number;
      },
    ) => {
      return startShift(data);
    },
  );
  ipcMain.handle(
    CHANNELS.SHIFT_CLOSE,
    async (
      _event,
      data: {
        expectedAmount: number;
        actualAmount: number;
        terminalConfigs?: TERMINAL_CONFIG[];
      },
    ) => {
      return closeShift(data);
    },
  );
  ipcMain.handle(CHANNELS.UPDATE_ORDER_CODE_IN_SHIFT, async () => {
    await updateOrderCode();
  });
};

export default initializeShiftEvents;
