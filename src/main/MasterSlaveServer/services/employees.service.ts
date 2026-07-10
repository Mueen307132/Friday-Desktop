import moment from 'moment';
import {
  employeeClockIn,
  employeeClockOut,
  fetchEmployeeAttendanceListing,
  fetchEmployeeCount,
  verifyEmployee,
} from '../../Database/Services/employee.service';
import { PaginationHelper } from '../utils';
import executeFetchCommand from './servicesHelper';
import startShift from '../../Database/Services/shift.service';

const SEARCH_FIELDS = [
  'storeName',
  'address',
  'role',
  'phoneNumber',
  'email',
  'name',
] as const;

const buildSearchClause = (searchKeyword?: string) => {
  if (!searchKeyword?.trim()) {
    return { clause: '', args: [] as string[] };
  }
  const term = `%${searchKeyword.trim().toLowerCase()}%`;
  const clause = SEARCH_FIELDS.map(
    (field) => `LOWER(TRIM(${field})) LIKE ?`,
  ).join(' OR ');
  return { clause: `WHERE (${clause})`, args: SEARCH_FIELDS.map(() => term) };
};

class EmployeeService {
  static async CheckTodayOpenShift(employeeId?: string) {
    try {
      const query =
        'SELECT * FROM StoreShift WHERE date<=? AND closingTime IS NULL;';
      const checkTodayOpenShiftResult = await executeFetchCommand({
        sql: query,
        args: [moment().utc().format('YYYY-MM-DD')],
        type: 'get',
      });

      return checkTodayOpenShiftResult;
    } catch (error: any) {
      throw new Error('emps', error?.message);
    }
  }

  static async employeeLogin(pin: number) {
    try {
      const loggedEmployee = await executeFetchCommand({
        sql: 'SELECT * FROM Employees WHERE pin = ? LIMIT 1',
        args: [pin],
        type: 'get',
      });
      if (!loggedEmployee) throw new Error('No employee found!');
      const shiftDetails = await EmployeeService.CheckTodayOpenShift(
        loggedEmployee?.id,
      );
      return { ...loggedEmployee, shiftDetails };
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }
  static async employeeClockInCaller(employee: {
    empId: string;
    role: string;
    name: string;
    pin: string;
  }) {
    try {
      const clockedIn = await employeeClockIn(employee);
      return clockedIn;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async employeeClockOutCaller(employee: {
    empId: string;
    pin: string;
  }) {
    try {
      const clockedOut = await employeeClockOut(employee);
      return clockedOut;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async verifyEmployeeCaller(pin: string) {
    try {
      const verifyEmployees = await verifyEmployee(pin);
      return verifyEmployees;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async startEmployeeShift({
    employeeId,
    openingBalance,
    isMaster,
  }: {
    isMaster: boolean;
    employeeId?: any;
    openingBalance?: any;
  }) {
    try {
      const shiftResult = await startShift({
        employeeId,
        openingBalance,
        isMaster,
      });

      return shiftResult;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async fetchEmployeeCountCaller() {
    try {
      const employeeCount = await fetchEmployeeCount();
      return employeeCount;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async fetchEmployeeAttendanceListingCaller() {
    try {
      const employeeAttendance = await fetchEmployeeAttendanceListing();
      return employeeAttendance;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async fetchTodaysAttendanceByEmployee(
    employeeId: string,
  ): Promise<any> {
    const todayDate = moment().utc().format('YYYY-MM-DD');

    try {
      const attendanceData = await executeFetchCommand({
        sql: 'SELECT * FROM EmployeesAttendance WHERE employeeId = ? AND date = ?',
        args: [employeeId, todayDate],
        type: 'all',
      });

      return attendanceData?.[0] || null;
    } catch (error: any) {
      console.error('Error fetching attendance:', error.message);
      throw new Error('Failed to fetch attendance data');
    }
  }
  static async EmployeeById(id: string) {
    try {
      const employee = await executeFetchCommand({
        sql: 'SELECT * FROM Employees WHERE id = ?',
        args: [id],
        type: 'get',
      });

      if (!employee) throw new Error(`No Employee record found!`);
      return employee;
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }
  static async getEmployees(filters: any) {
    try {
      const { pageSize, pageIndex, offset } =
        PaginationHelper.usePagination(filters);
      const { clause, args: searchArgs } = buildSearchClause(
        filters?.SearchKeyword,
      );

      const countRow = await executeFetchCommand({
        sql: `SELECT COUNT(*) AS count FROM Employees ${clause}`,
        args: searchArgs,
        type: 'get',
      });

      const rows = await executeFetchCommand({
        sql: `SELECT * FROM Employees ${clause} LIMIT ? OFFSET ?`,
        args: [...searchArgs, pageSize, offset],
        type: 'all',
      });

      const paginationInfo = PaginationHelper.calculatePagination(
        pageSize,
        Number(countRow?.count ?? 0),
        pageIndex,
      );

      return {
        status: true,
        message: 'employees retrieved successfully',
        result: rows ?? [],
        pagination: paginationInfo,
      };
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }
}

export default EmployeeService;
