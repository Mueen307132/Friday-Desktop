const LogEntityCreation = `CREATE TABLE IF NOT EXISTS Logs
(
  id INTEGER PRIMARY KEY,
  employeeId TEXT NOT NULL,
  date TEXT NOT NULL,
  employeeName TEXT NOT NULL,
  role TEXT NOT NULL,
  actionType TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  orderId INTEGER,
  storeId INTEGER,
  value INTEGER,
  isSynced INTEGER DEFAULT 0
);
`;

export default LogEntityCreation;
