import { ipcMain } from 'electron';

import { Employee } from 'utils/types';
import {
  employeeClockIn,
  employeeClockOut,
  fetchEmployeeCount,
  insertEmployees,
  verifyEmployee,
} from '../Database/Services/employee.service';
import CHANNELS from '../../utils/Channels';

const initializeEmployeeEvents = () => {
  ipcMain.handle(CHANNELS.VERIFY_EMPLOYEE, async (_event, pin: string) => {
    return verifyEmployee(pin);
  });
  ipcMain.handle(
    CHANNELS.INSERT_EMPLOYEES,
    async (_event, employees: Employee[]): Promise<any> => {
      const result = await insertEmployees(employees);
      return result;
    },
  );
  ipcMain.handle(
    CHANNELS.CLOCK_IN,
    async (
      _event,
      employee: { empId: string; role: string; name: string; pin: string },
    ): Promise<boolean> => {
      const response = await employeeClockIn(employee);
      return response;
    },
  );
  ipcMain.handle(
    CHANNELS.CLOCK_OUT,
    async (
      _event,
      employee: { empId: string; pin: string },
    ): Promise<boolean> => {
      const response = await employeeClockOut(employee);
      return response;
    },
  );
  ipcMain.handle(CHANNELS.EMPLOYEES_COUNT, async (_event): Promise<boolean> => {
    const response = await fetchEmployeeCount();
    return response;
  });
};

export default initializeEmployeeEvents;
