import { Employee } from 'utils/types';
// import moment from 'moment';
import moment from 'moment';
import {
  insertSingleRow,
  truncateAndBulkInsert,
} from '../Generics/GenericService';
import { sqLiteClient } from '..';
import { SQLiteDatabase } from '../types';
// import { ERROR_CONFIG_SERVER } from '../server.helper';

export type EmployeeType = {
  id: string;
  name: string;
  role: string;
};
export const insertEmployees = (employees: Employee[]) => {
  truncateAndBulkInsert(employees, 'Employees');
};

export const verifyEmployee = async (pin: string): Promise<EmployeeType> => {
  const dB = sqLiteClient.dB as SQLiteDatabase;
  const employeeData: any = await dB.get(
    `Select * from Employees where pin=?`,
    [pin],
  );

  if (employeeData) {
    const employee = {
      id: employeeData.id,
      name: employeeData.name,
      role: employeeData.role,
    };
    return employee;
  }
  return { id: '', name: '', role: '' };
};

export const employeeClockIn = async (employee: {
  empId: string;
  role: string;
  name: string;
  pin: string;
}) => {
  const dB = sqLiteClient.dB as SQLiteDatabase;
  const employeeData: any = await dB.get(
    `Select * from Employees where pin=? AND id=?`,
    [employee?.pin, employee.empId],
  );
  if (!employeeData) {
    return false;
  }
  const employeesAttendace = {
    name: employee?.name,
    role: employee?.role,
    date: moment().utc().format('YYYY-MM-DD'),
    clockIn: moment().utc().format('HH:mm'),
    isSynced: 0,
    employeeId: employee?.empId,
  };
  await insertSingleRow(employeesAttendace, 'EmployeesAttendance');
  return true;
};

export async function employeeClockOut(employee: {
  empId: string;
  pin: string;
}): Promise<boolean> {
  try {
    const dB = sqLiteClient.dB as SQLiteDatabase;
    const employeeData: any = await dB.get(
      `Select * from Employees where pin=? AND id=?`,
      [employee?.pin, employee.empId],
    );
    if (!employeeData) {
      return false;
    }
    const query =
      'SELECT * FROM EmployeesAttendance WHERE employeeId=? AND date=?';
    const employeeAttendanceData = await dB.get(query, [
      employee.empId,
      moment().utc().format('YYYY-MM-DD'),
    ]);
    if (!employeeAttendanceData) {
      return false;
    }
    const clockInTime = moment(employeeAttendanceData?.clockIn, 'HH:mm');
    const clockOutTime = moment().utc();

    const duration = moment.duration(clockOutTime.diff(clockInTime));
    const hours = duration.asHours().toFixed(2);

    const updateQuery = `
      UPDATE EmployeesAttendance
      SET clockOut = ?,
          hours = ?
      WHERE id=?;
    `;

    await dB.run(updateQuery, [
      clockOutTime.format('HH:mm'),
      hours,
      employeeAttendanceData.id,
    ]);

    return true;
  } catch (ex) {
    console.log(ex);
    throw new Error(`SQLiteClient: ${ex}`);
  }
}

export const fetchEmployeeAttendanceListing = async () => {
  const dB = sqLiteClient.dB as SQLiteDatabase;
  const attendanceList: any = await dB?.all(
    'SELECT * FROM EmployeesAttendance WHERE isSynced=? AND clockIn IS NOT NULL AND clockOut IS NOT NULL',
    [0],
  );
  return attendanceList;
};
export const fetchEmployeeCount = async () => {
  const dB = sqLiteClient.dB as SQLiteDatabase;
  const result: any = await dB?.get('SELECT COUNT(*) as count FROM Employees');
  const employeeCount = result?.count;
  return employeeCount;
};
// export async function updateEmployeeInformation(
//   email: string,
//   name: string,
//   employeeId: string,
// ): Promise<void> {
//   try {
//     const db = sqLiteClient.dB;
//     const updateQuery = `
//     UPDATE Employees
//     SET email = COALESCE(?, email),
//       name = COALESCE(?, name)
//     WHERE id = ?;
//   `;

//     await db?.transactionAsync(async (ctx) => {
//       await ctx.executeSqlAsync(updateQuery, [email, name, employeeId]);
//     });

//     console.log('Employee updated successfully');
//   } catch (ex) {
//     throw new Error(`SQLiteClient: ${ex}`);
//   }
// }

export const syncEmployeeAttendaceUpdate = async (employeeIds: number[]) => {
  const dB = sqLiteClient.dB as SQLiteDatabase;
  const query = `UPDATE EmployeesAttendance
    SET isSynced=1
    WHERE id IN (${employeeIds.join(',')})`;
  try {
    await dB.run(query, []);
  } catch (ex) {
    console.error(ex);
  }
};
