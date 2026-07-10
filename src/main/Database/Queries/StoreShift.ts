const StoreShiftEntityCreation = `CREATE TABLE IF NOT EXISTS StoreShift
( id INTEGER PRIMARY KEY AUTOINCREMENT,
  actualAmount INTEGER,
  expectedAmount INTEGER,
  closingBalance INTEGER,
  openingBalance INTEGER,
  openingTime TEXT,
  closingTime TEXT,
  date TEXT,
  employeeId TEXT,
  orderCode TEXT,
  isMaster INTEGER,
  FOREIGN KEY (employeeId) REFERENCES Employees(id) ON DELETE CASCADE);
`;

export default StoreShiftEntityCreation;
