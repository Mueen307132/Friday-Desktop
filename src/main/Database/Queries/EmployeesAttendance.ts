const EmployeesAttendanceEntityCreation = `CREATE TABLE IF NOT EXISTS EmployeesAttendance
( id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  role TEXT,
  date TEXT,
  clockIn TEXT,
  clockOut TEXT,
  isSynced INTEGER,
  hours REAL,
  employeeId TEXT,
  FOREIGN KEY (employeeId) REFERENCES Employees(id) ON DELETE CASCADE );
`;

export default EmployeesAttendanceEntityCreation;
