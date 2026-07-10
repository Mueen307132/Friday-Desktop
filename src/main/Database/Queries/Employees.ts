const EmployeesEntityCreation = `CREATE TABLE IF NOT EXISTS Employees
( id TEXT PRIMARY KEY,
  email TEXT,
  name TEXT,
  disable INTEGER,
  pin INTEGER,
  role TEXT,
  address TEXT,
  storeName TEXT,
  phoneNumber TEXT,
  hourlyRate INTEGER,
  companyId TEXT );
`;

export default EmployeesEntityCreation;
