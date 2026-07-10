export type Employee = {
  id: string;
  email: string;
  name: string;
  disable: number;
  pin: number;
  role: string;
  companyId: string;
  hourlyRate?: number;
  address?: string;
  storeName?: string;
  phoneNumber?: string;
};

export type EmployeesAttendance = {
  name: string;
  role: string;
  date: string;
  clockIn: string;
  clockOut: string;
  isSynced: 0 | 1;
  hours: number;
  employeeId: string;
};
